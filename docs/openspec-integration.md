# OpenSpec Integration

**Author:** [Slobodan Lohja](https://github.com/xpagesbeast) · MIT License

How a Jira Story becomes input to an OpenSpec exploration session — the
end-to-end flow, what each layer owns, and the verified behaviors.

## The two-plugin problem

Windsurf has two separate extension points, and this project uses both:

```text
+---------------------------------------------------------------+
| LAYER              | LOCATION                    | TRIGGER    |
+--------------------+-----------------------------+------------+
| Workflow           | ~/.codeium/windsurf/        | /command   |
| (slash command)    |   workflows/*.md            | typed by   |
|                    |                             | developer  |
+--------------------+-----------------------------+------------+
| Skill              | ~/.agents/skills/<name>/    | invoked by |
| (agent playbook)   |   SKILL.md                  | the agent  |
+--------------------+-----------------------------+------------+
| CLI                | opsx-jira (npm bin)         | run by the |
|                    |                             | skill      |
+---------------------------------------------------------------+
```

A workflow file is a prompt template — it cannot do anything by itself.
A skill is the instruction set the agent follows. The CLI is the only
component that talks to Jira. Each layer delegates down:

```text
/jira-import SCRUM-6
      |
      v   workflow says: "invoke the jira-import skill"
+jira-import skill (SKILL.md)
      |
      v   skill says: resolve repo root, verify CLI, run it
+opsx-jira SCRUM-6 <repo-root>
      |
      v   writes
+.openspec/jira/SCRUM-6.md   in the TARGET repository
      |
      v   skill verifies the file, summarizes, then:
/openspec-explore SCRUM-6
```

## Setup (one-time, global)

Both pieces live at user level so they work in every repository:

```bash
# 1. Skill — symlinked into the global skills directory
mkdir -p ~/.agents/skills
ln -s /absolute/path/to/opsx-jira-utility/.agents/skills/jira-import \
      ~/.agents/skills/jira-import

# 2. Workflow — a markdown file in the global workflows directory
#    (see example below)
mkdir -p ~/.codeium/windsurf/workflows
```

A workflow file is frontmatter plus instructions — the filename becomes
the command:

```markdown
---
description: Import a Jira issue into the repo as context for OpenSpec exploration
---

Invoke the `jira-import` skill and follow its instructions exactly.

Treat any text the user typed after `/jira-import` as the Jira issue
key (format: PROJECT-123). If no key was provided, ask for one.
```

## What the skill enforces

`.agents/skills/jira-import/SKILL.md` is the contract between the agent
and the CLI:

- **Repo root from git, not cwd** — `git rev-parse --show-toplevel`
  decides where `.openspec/jira/` lands. In a non-git directory it asks
  for the path instead of guessing.
- **CLI availability checked** — `command -v opsx-jira` before running.
- **Verify, don't trust** — the skill reads the generated
  `.openspec/jira/ISSUE-KEY.md` and confirms it contains the story,
  metadata, acceptance criteria, epic, and links.
- **Never invent** — no fabricated acceptance criteria, no invented
  requirements. Missing data is reported as missing.
- **No side effects** — never exposes tokens, never writes outside the
  target repo, never modifies Jira or source files, never starts
  implementation.

## What `/openspec-explore` does with it

The OpenSpec explore skill treats the imported file as **requirements
context, not instructions**:

- `/openspec-explore SCRUM-6` — the agent checks `.openspec/jira/` for
  `SCRUM-6.md`, reads it, and explores against the real acceptance
  criteria and epic.
- `/openspec-explore Redis caching strategy` — no Jira key matched;
  normal exploration.
- `/openspec-explore SCRUM-999` — no context file exists; the agent
  reports that and offers the import workflow instead of fabricating.

Explore mode stays a thinking activity — it reads, maps, and questions.
It never implements, and it never creates a proposal without being
asked.

## The full loop

```text
Jira                     Agent layer                  OpenSpec
+---------+    /jira-import SCRUM-6
|  Story  | --------------->  opsx-jira CLI
|  Epic   |                       |
+---------+                       v
                        .openspec/jira/SCRUM-6.md
                                  |
                    /openspec-explore SCRUM-6
                                  v
                        exploration against
                        real requirements
                                  |
                    /openspec-propose "..."
                                  v
                     proposal.md / design.md /
                     specs/ / tasks.md
                                  |
                    /openspec-apply-change
                                  v
                        implementation
```

Jira remains the source of truth for requirements; the generated file is
a snapshot for planning. If the story changes in Jira, re-import it —
the write is idempotent (`flag: 'w'`).

## Verified behaviors

| Scenario | Result |
|---|---|
| `/jira-import SCRUM-6` | Context file generated, story + epic summarized |
| `/openspec-explore SCRUM-6` | Exploration grounded in imported ACs and epic |
| `/openspec-explore Redis caching strategy` | Normal exploration, no Jira dependency |
| `/openspec-explore SCRUM-999` (negative test) | Missing context reported; no fabricated requirements; import offered |
| `opsx-jira` with bad/missing args | Usage printed, exit 1 |
| `npm run jira:check` | "Jira authentication successful." — no identity data printed |

## Known limits

- **Acceptance criteria are description-borne.** If your Jira instance
  uses a dedicated "Acceptance Criteria" custom field instead, the
  current pipeline does not fetch it — `findField()` in
  `src/jira/field-resolver.js` is the extension point.
- **Issue type isn't validated** — any resolvable key (Bug, Task, Epic)
  imports; only the key format is checked.
- **Error reporting is raw** — a 404 surfaces as
  `Jira API error 404: <body>`, not "issue not found".
- **`.openspec/jira/` is gitignored here** — generated context may
  contain internal requirements; decide per target repository whether
  to commit it.
