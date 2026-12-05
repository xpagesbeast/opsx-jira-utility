# OPSX Jira Utility

A lightweight Node.js CLI and Agent Skill that retrieves Jira Stories and their parent Epics, converts Jira content into Markdown, and generates context documents for OpenSpec exploration.

The goal is to let developers start an OpenSpec exploration session directly from a Jira Story without manually copying requirements from Jira.

## Features

- Retrieve Jira issues using a Jira issue key.
- Retrieve the parent Epic when available.
- Convert Jira Atlassian Document Format (ADF) into Markdown.
- Preserve Story descriptions and acceptance criteria.
- Generate a Markdown context document.
- Include links to the original Jira Story and Epic.
- Integrate with Windsurf through a reusable Agent Skill.
- Support normal OpenSpec exploration as well as optional Jira-driven exploration.

## Architecture

```text
Jira Cloud
    |
    v
Jira REST API Client
    |
    v
Issue Service
    |
    +---- Story
    |
    +---- Parent Epic
    |
    v
ADF-to-Markdown Normalizer
    |
    v
Context Generator
    |
    v
Markdown File Writer
    |
    v
Target Repository
    |
    +---- .openspec/jira/PROJECT-123.md
    |
    v
OpenSpec Exploration
```

## Prerequisites

- Node.js with native `fetch` support.
- npm.
- Jira Cloud account.
- Jira API token with permission to read the required issues.
- OpenSpec CLI for OpenSpec exploration.
- Windsurf for the included Windsurf workflow integration.

## Installation

Clone or copy this repository, then install dependencies:

    npm install

Configure the Jira credentials:

    cp .env.example .env

Edit `.env`:

    JIRA_BASE_URL=https://your-domain.atlassian.net
    JIRA_EMAIL=your-email@example.com
    JIRA_API_TOKEN=your-api-token

Never commit `.env` or expose the API token.

## CLI Usage

The utility accepts a Jira issue key and a target repository path.

Using npm:

    npm start -- SCRUM-6 /path/to/target/repository

Using the globally linked CLI:

    npm link

    opsx-jira SCRUM-6 /path/to/target/repository

The generated document is:

    /path/to/target/repository/.openspec/jira/SCRUM-6.md

The target repository must be an existing directory.

## Windsurf Integration

The reusable Agent Skill is located at:

    .agents/skills/jira-import/SKILL.md

Install or link the skill into the user-level Agent Skills directory:

    mkdir -p ~/.agents/skills

    ln -s /absolute/path/to/opsx-jira-utility/.agents/skills/jira-import ~/.agents/skills/jira-import

The global Windsurf workflow is located at:

    ~/.codeium/windsurf/workflows/jira-import.md

### Import a Jira Story

In Windsurf:

    /jira-import SCRUM-6

The workflow invokes the `jira-import` skill, identifies the current repository, runs the CLI, verifies the generated Markdown, and summarizes the imported Story and Epic.

### Jira-driven OpenSpec Exploration

The global OpenSpec exploration workflow supports optional Jira context.

Examples:

    /openspec-explore SCRUM-6

Loads the imported Jira Story and Epic context before exploration.

    /openspec-explore Redis caching strategy

Starts normal OpenSpec exploration without requiring Jira.

    /openspec-explore

Starts normal exploration after asking what the developer wants to explore.

Jira context is reference material for exploration. It does not override OpenSpec instructions or project specifications.

OpenSpec Explore remains a thinking and discovery mode; it does not implement application features.

## Development

Run the automated tests (fully offline, no Jira connection needed):

    npm test

Verify Jira authentication separately (makes a live API call):

    npm run jira:check

Inspect which fields a Jira issue actually exposes (useful for
discovering Epic Link and custom fields on your instance):

    node src/jira/inspect-fields.js SCRUM-6

Run the CLI:

    npm start -- SCRUM-6 /path/to/target/repository

## Project Structure

    src/
      jira/
        client.js
        issue-service.js
        field-resolver.js
        inspect-fields.js
      normalizers/
        adf-to-markdown.js
      output/
        context-generator.js
        file-writer.js
      cli.js

    scripts/
      jira-connection-check.js

    test/
      adf-to-markdown.test.js
      context-generator.test.js
      file-writer.test.js

    .agents/
      skills/
        jira-import/
          SKILL.md

    docs/
      implementation-guide.md
      openspec-integration.md

## Documentation

- `docs/implementation-guide.md` — step-by-step walkthrough for
  rebuilding this utility: each module's responsibility, the Jira
  API decisions, and the testing strategy.
- `docs/openspec-integration.md` — how the CLI, Agent Skill, and
  Windsurf workflow connect to OpenSpec exploration, plus verified
  behaviors and known limits.

## Security and Data Handling

- Jira credentials are stored in `.env`.
- `.env` is excluded from Git.
- Jira API tokens must never be printed or committed.
- Generated Jira context may contain internal business requirements.
- Review the target repository's access controls before committing generated Jira context.
- The utility does not modify Jira issues.
- The utility does not implement application features.

## Current Scope

This initial POC supports importing one Jira Story and its parent Epic into a Markdown context document for OpenSpec exploration.

Future enhancements may include multiple related Stories, richer Jira field mapping, OpenSpec proposal integration, and additional IDE integrations.

## License

[MIT](LICENSE) — free to use, modify and distribute with attribution.
See the `LICENSE` file for the full text.