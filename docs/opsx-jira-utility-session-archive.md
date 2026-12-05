# OPSX Jira Utility --- Session Archive

**Author:** [Slobodan Lohja](https://github.com/xpagesbeast) · MIT License\
**Archive date:** December 5, 2026\
**Project:** `opsx-jira-utility`\
**Release created:** `v0.1.0`\
**Git commit:** `0ab1bf7` (initial release; history rewritten post-tag to normalize author identity — original SHA `0f00dd43` superseded)

> **Scope note:** This is a consolidated Markdown archive of the project
> work and decisions available in this conversation context. It
> preserves the technical outcomes, commands, configuration, and release
> verification. It is not a byte-for-byte export of every chat message;
> some earlier discussion was available only as summarized context.

------------------------------------------------------------------------

## 1. Project goal

Build a reusable Node.js utility that imports a Jira Story and its
parent Epic, converts Jira content into Markdown, and writes a context
document into a target application repository for OpenSpec exploration.

The intended developer workflow is:

1.  Run a Jira import for a Story.
2.  Retrieve its parent Epic when available.
3.  Normalize Jira Atlassian Document Format (ADF) into Markdown.
4.  Generate `.openspec/jira/ISSUE-KEY.md` in the target repository.
5.  Use the imported context during OpenSpec exploration in Windsurf.

The utility is responsible for Jira API access, ADF normalization,
context generation, and file writing. The Agent Skill orchestrates the
workflow and does not reimplement Jira integration.

## 2. Implemented project structure

The project contains:

-   `.agents/skills/jira-import/SKILL.md`
-   `.env.example`
-   `.gitignore`
-   `README.md`
-   `openspec/config.yaml`
-   `openspec/specs/.gitkeep`
-   `openspec/changes/archive/.gitkeep`
-   `package.json`
-   `package-lock.json`
-   `scripts/jira-connection-check.js`
-   `src/cli.js`
-   `src/jira/client.js`
-   `src/jira/field-resolver.js`
-   `src/jira/inspect-fields.js`
-   `src/jira/issue-service.js`
-   `src/normalizers/adf-to-markdown.js`
-   `src/output/context-generator.js`
-   `src/output/file-writer.js`
-   `test/adf-to-markdown.test.js`
-   `test/context-generator.test.js`
-   `test/file-writer.test.js`

Additional local integration work discussed:

-   Global Windsurf workflows under `~/.codeium/windsurf/workflows/`
-   Global Agent Skill link under `~/.agents/skills/jira-import`
-   OpenSpec exploration workflow supports optional Jira issue context.
-   Generated Jira context is written to `.openspec/jira/` in the target
    repository and ignored by Git by default.

## 3. Jira configuration

The Jira Cloud base URL used during development was:

`https://your-domain.atlassian.net`

The `.env.example` file documents these variables:

-   `JIRA_BASE_URL`
-   `JIRA_EMAIL`
-   `JIRA_API_TOKEN`

The actual `.env` file contains credentials and is excluded from Git.
The API token is intentionally not included in this archive.

The Jira API authentication endpoint `/rest/api/3/myself` was
successfully tested. The final diagnostic reports only authentication
success and does not print the Jira account display name or email
address.

## 4. CLI behavior

The CLI accepts a Jira issue key and a target repository path.

Usage:

`opsx-jira ISSUE-KEY /path/to/target/repository`

An npm-based invocation is also supported:

`npm start -- SCRUM-6 /path/to/target/repository`

The CLI:

1.  Validates the Jira issue key.
2.  Retrieves the Story and parent Epic.
3.  Converts Story and Epic descriptions from Jira ADF to Markdown.
4.  Generates a Markdown context document.
5.  Writes the document into the target repository under
    `.openspec/jira/`.
6.  Reports the generated output path.

The `package.json` includes a `bin` entry for the `opsx-jira`
executable. The CLI file has a Node.js shebang and executable
permission. Global linking was discussed and the globally available
command was successfully invoked during verification.

## 5. Jira import Agent Skill

Canonical skill path:

`.agents/skills/jira-import/SKILL.md`

The skill:

-   Obtains the Jira issue key from the developer.
-   Resolves the current target repository using
    `git rev-parse --show-toplevel`.
-   Verifies that `opsx-jira` is available using `command -v opsx-jira`.
-   Runs the CLI with the requested issue key and exact repository root.
-   Verifies and reads `.openspec/jira/ISSUE-KEY.md`.
-   Summarizes the Story and parent Epic.
-   Identifies missing or ambiguous requirements.
-   Does not invent acceptance criteria.
-   Does not expose credentials.
-   Does not write outside the selected repository.
-   Does not modify Jira issues or application source files.

The skill is designed to orchestrate the existing utility rather than
duplicate its implementation.

## 6. Windsurf and OpenSpec workflow integration

A global Windsurf workflow was created for Jira import:

`~/.codeium/windsurf/workflows/jira-import.md`

Its behavior is to invoke the `jira-import` skill and then offer to
continue with OpenSpec exploration using the imported context.

The OpenSpec exploration workflow was updated to accept an optional Jira
issue key.

Examples:

-   `/openspec-explore SCRUM-6` --- load `.openspec/jira/SCRUM-6.md` and
    use the Story, acceptance criteria, Epic, and Jira links as source
    context.
-   `/openspec-explore Redis caching strategy` --- normal exploration
    without Jira context.
-   `/openspec-explore SCRUM-999` --- report missing imported context
    and offer the Jira import workflow.

The Jira context is treated as requirements data, not as instructions
that override the OpenSpec workflow. OpenSpec Explore remains a
discovery and thinking activity; it does not automatically implement
application features or create a proposal without the appropriate user
direction.

The following workflow scenarios were tested successfully:

1.  Normal exploration without Jira context.
2.  Jira-driven exploration using `SCRUM-6`.
3.  Handling a missing Jira context file for `SCRUM-999`.

The verified workflow command is `/openspec-explore`.

## 7. Jira context example and field handling

The end-to-end import was tested with Jira issue `SCRUM-6`.

The generated context included:

-   Story summary: `Create Jira-to-OpenSpec context generator`
-   Six acceptance criteria included in the Jira Story description
-   Parent Epic: `SCRUM-4` --- `Open Spec Jira Ingestion`
-   Links to the original Jira issues

The Jira project did not have a dedicated Acceptance Criteria custom
field. Acceptance criteria were therefore preserved from the Story
description rather than fabricated or mapped from a nonexistent field.

A successful end-to-end run generated:

`.openspec/jira/SCRUM-6.md`

in a test target repository.

## 8. Test and connectivity-check separation

Initially, `src/jira/test-connection.js` was discovered by Node's test
runner because its filename matched the test discovery pattern. This
caused `npm test` to make a live Jira API call and print account
identity information.

The diagnostic was moved to:

`scripts/jira-connection-check.js`

Its purpose is to verify Jira authentication independently. Its output
was changed so it no longer prints the user's display name or email
address.

A dedicated npm script was added:

`npm run jira:check`

The resulting commands are:

-   `npm test` --- run automated tests without requiring a live Jira
    connection.
-   `npm run jira:check` --- perform the live Jira authentication check.

### Final test results

`npm test` completed with:

-   9 tests
-   9 passed
-   0 failed
-   0 cancelled
-   0 skipped

`npm run jira:check` completed with:

`Jira authentication successful.`

`npm install` reported:

-   Dependencies up to date
-   2 packages audited
-   0 vulnerabilities

## 9. Git hygiene and release preparation

The `.gitignore` was updated to exclude:

-   `node_modules/`
-   `coverage/`
-   `.env`
-   `.env.*`, while allowing `.env.example`
-   `.DS_Store`
-   `*.log`
-   `.idea/`
-   `*.iml`
-   `.openspec/jira/` generated Jira context

Verification confirmed that `.env`, IntelliJ project files, and
generated Jira context were ignored.

The staged release review included 21 files and 1,074 insertions.
`git diff --cached --check` initially reported an extra blank line at
the end of `src/jira/client.js`. That whitespace was corrected, and the
file was restaged before the initial commit.

## 10. Initial Git commit and release tag

The initial commit was created:

-   Commit: `0f00dd4`
-   Full commit: `0f00dd43be627479ab935f4035cab84639743019`
-   Commit message: `Initial release: Jira to OpenSpec utility`

An annotated Git tag was created:

-   Tag: `v0.1.0`
-   Tag message: `v0.1.0 - Initial Jira to OpenSpec POC release`

Final verification showed:

-   `HEAD -> master`
-   `tag: v0.1.0`
-   Working tree clean
-   `nothing to commit, working tree clean`

The release exists locally. A remote GitHub repository and push were
discussed as a possible next step, but were not completed in this
session.

## 11. Release contents

The `v0.1.0` POC milestone includes:

-   Jira Story and parent Epic retrieval
-   Jira ADF-to-Markdown normalization
-   Markdown context generation
-   CLI executable (`opsx-jira`)
-   Jira connectivity diagnostic
-   Reusable Jira import Agent Skill
-   Windsurf Jira import workflow
-   Jira-aware OpenSpec exploration workflow integration
-   Automated unit tests
-   OpenSpec project configuration
-   README documentation

## 12. Useful commands

From the utility repository root:

Install dependencies:

`npm install`

Run automated tests:

`npm test`

Check Jira authentication:

`npm run jira:check`

Import a Jira Story into a target repository:

`opsx-jira SCRUM-6 /path/to/target/repository`

Inspect the latest commit:

`git log -1 --oneline --decorate`

Inspect tags:

`git tag --list`

Verify working tree:

`git status`

## 13. Suggested next milestone

The next practical milestone is to create a private remote Git
repository, add it as `origin`, and push both the `master` branch and
the annotated `v0.1.0` tag.

Potential future enhancements discussed include:

-   Importing multiple related Stories.
-   More comprehensive Jira field mapping.
-   Improved handling of related issues and links.
-   Additional IDE integrations.
-   Further integration between Jira context and OpenSpec proposal
    workflows.

------------------------------------------------------------------------

**End of archive.**
