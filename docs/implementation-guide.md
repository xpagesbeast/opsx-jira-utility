# Implementation Guide

**Author:** [Slobodan Lohja](https://github.com/xpagesbeast) · MIT License

How to build the same Jira-to-OpenSpec context generator from scratch.
Each stage lists what it does, the decisions that matter, and the module
that owns it in this repository.

## Overview

```text
Jira Cloud
    |  REST + Basic auth
    v
+--------------------+   src/jira/client.js
| 1. Jira API client |   env config, Basic auth, error handling
+--------------------+
    |
    v
+--------------------+   src/jira/issue-service.js
| 2. Issue service   |   story fetch + parent Epic resolution
+--------------------+
    |
    v
+--------------------+   src/normalizers/adf-to-markdown.js
| 3. ADF normalizer  |   Jira document format -> Markdown
+--------------------+
    |
    v
+--------------------+   src/output/context-generator.js
| 4. Context builder |   normalized data -> Markdown template
+--------------------+
    |
    v
+--------------------+   src/output/file-writer.js
| 5. File writer     |   .openspec/jira/ISSUE-KEY.md
+--------------------+
    |
    v
+--------------------+   src/cli.js
| 6. CLI entry       |   arg validation, orchestration, exit codes
+--------------------+
```

Every module is pure except the client and writer: the normalizer and
generator take data in and return strings, which is what makes them
trivially testable without a live Jira connection.

## Step 1 — Jira API client (`src/jira/client.js`)

One responsibility: authenticated `GET` requests.

Key decisions:

- **Config via environment only.** `JIRA_BASE_URL`, `JIRA_EMAIL`,
  `JIRA_API_TOKEN` loaded from `.env` with `dotenv`. Missing values fail
  fast at import time — the error surfaces before any API call.
- **Basic auth.** Jira Cloud accepts `email:api-token` base64-encoded.
  An API token is used instead of a password; it can be revoked without
  touching the account.
- **`expand=names` on the issue request.** Jira returns custom fields as
  opaque IDs (`customfield_10014`). `expand=names` adds a `names` map of
  field ID to display name, which is what lets `findField()` locate
  fields like "Epic Link" by name instead of hardcoding IDs that differ
  per Jira instance.
- **Raw fetch, no SDK.** Native `fetch` keeps the dependency tree at a
  single package (`dotenv`).

## Step 2 — Epic resolution (`src/jira/issue-service.js`,
`src/jira/field-resolver.js`)

Fetching a story is one call. Finding its Epic is Jira's messiest part —
there are two different mechanisms depending on how the Jira project was
created:

```text
story.fields.parent.issuetype == "Epic"   (team-managed projects)
        |
        |-- yes --> parent.key is the Epic
        |
        |-- no  --> findField(issue, "Epic Link")
                       |
                       |-- string --> Epic key (company-managed)
                       |-- else   --> no Epic
```

`findField(issue, name)` uses the `names` map from `expand=names` to
translate a display name into a field ID, then reads that field. The
same mechanism can resolve any custom field by name — for example
"Acceptance Criteria" — without knowing its `customfield_*` ID.

The second call to `getIssue(epicKey)` fetches full Epic content so its
description can be normalized too.

## Step 3 — ADF normalization (`src/normalizers/adf-to-markdown.js`)

Jira stores descriptions in Atlassian Document Format: a typed node
tree, not markup. The normalizer is a recursive `renderBlock` /
`renderInline` switch covering the common subset:

```text
doc            -> join blocks with blank lines
paragraph      -> inline children
heading        -> ## per level
bullet/ordered -> - / 1. with indentation
codeBlock      -> fenced with language
blockquote     -> > prefixed lines
table/row/cell -> | markdown table |
marks          -> ** * ` ~~ link
```

Design notes:

- **Unknown node types degrade, not crash.** The default branch renders
  children and drops the wrapper — a `panel` or `expand` loses its
  container but keeps its text.
- **Lossy by acceptance, not by accident.** `media` (attachments),
  `taskList` checkbox state, `emoji`, and `mention` have no Markdown
  equivalent and are currently dropped or flattened. Extend the switch
  if your Jira content needs them.
- **Marks reduce left-to-right** so nested marks compose:
  `["strong","em"]` -> `***text***`.

## Step 4 — Context document (`src/output/context-generator.js`)

Takes normalized `{ story, epic }` and produces the Markdown the agent
will later read. The template is intentionally fixed:

- Title + summary
- Metadata table (type, status, priority, parent epic link)
- `## Story Description` — full ADF-converted body, which is where
  acceptance criteria land when they live in the description
- `## Parent Epic` — key, summary, converted body (omitted when absent)
- `## Source Jira Issues` — clickable links back to Jira

Empty sections are omitted rather than emitted as blank headings. The
generator never invents content — if Jira has no acceptance criteria,
none appear.

## Step 5 — File writer (`src/output/file-writer.js`)

```text
<repositoryPath>/.openspec/jira/<ISSUE-KEY>.md
```

- Resolves the target path, creates `.openspec/jira/` recursively.
- Validates the issue key against `/^[A-Z][A-Z0-9_]*-\d+$/` — the key is
  used as a filename, so this is both validation and path traversal
  protection.
- `flag: 'w'` — re-importing the same issue overwrites the file.
- `.openspec/jira/` is gitignored in this repo; decide deliberately
  whether generated context should be committed in target repos
  (it may contain internal requirements).

## Step 6 — CLI (`src/cli.js`)

```text
opsx-jira ISSUE-KEY /path/to/target/repository
```

- `bin` entry in `package.json` + `#!/usr/bin/env node` shebang makes it
  a real executable; `npm link` exposes it globally.
- Validates both args before any API call — bad usage exits 1 with
  usage text, never a stack trace.
- `normalizeIssue()` is the boundary between raw Jira shapes and the
  generator: `{ key, summary, issueType, status, priority,
  description, url }` is all downstream code ever sees.
- Top-level `main().catch` prints `Jira ingestion failed: <message>`
  and exits 1 — the contract for both humans and the calling skill.

## Step 7 — Diagnostics without polluting tests

Two scripts deliberately live outside `test/`:

- `scripts/jira-connection-check.js` — hits `/rest/api/3/myself`, prints
  only "Jira authentication successful." Exposed as `npm run jira:check`.
  Anything named `*.test.js` or matching Node's test discovery would be
  run by `node --test` and hit the live API — a connectivity check
  previously lived in `src/jira/test-connection.js` and did exactly
  that, including printing account identity.
- `src/jira/inspect-fields.js` — dumps an issue's `names` map and field
  values; highlights acceptance/epic/parent fields. The tool for
  discovering what a given Jira instance actually exposes:
  `node src/jira/inspect-fields.js SCRUM-6`

## Step 8 — Testing (`node:test`, no live Jira)

```text
npm test      ->  node --test   (9 tests, fully offline)
npm run jira:check   ->  live auth check, run on demand only
```

- `adf-to-markdown.test.js` — ADF fixtures in, expected Markdown out.
  Pure function, so no mocking needed.
- `context-generator.test.js` — normalized fixtures, asserts sections,
  epic-omitted case.
- `file-writer.test.js` — writes into `os.tmpdir()`, asserts the file
  path and content, validates rejection of bad keys/paths.

The rule that makes this work: **Jira-dependent code stays in the
client; everything else accepts plain objects.** Tests never import
`client.js`, so `npm test` needs no `.env` and no network.

## Step 9 — Wire it into the agent

See `openspec-integration.md` for the skill + workflow layer. The
short version: the CLI is the only piece that knows Jira; the skill
orchestrates it; the workflow exposes it as `/jira-import`.
