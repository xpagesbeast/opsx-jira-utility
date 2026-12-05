
---
name: jira-import
description: Import Jira stories and their parent Epics into the current application repository as Markdown context for OpenSpec exploration. Use when a developer asks to import, retrieve, or prepare a Jira issue for OpenSpec.
---

# Jira Import Skill

## Purpose

Retrieve Jira requirements using the existing opsx-jira utility and prepare
the current application repository for OpenSpec exploration.

The Jira utility is the authoritative implementation for Jira API access,
ADF normalization, context generation, and file writing.

Do not recreate Jira API integration inside this skill.

## Inputs

Obtain the Jira issue key from the developer's request.

Expected format: PROJECT-123

If no issue key is provided, ask the developer for one.

## Workflow

### 1. Identify the target repository

Determine the root of the current application repository.

Use:

git rev-parse --show-toplevel

Do not assume the current working directory is the repository root.

If the command fails, ask the developer to open the application repository
or provide its path.

### 2. Verify the CLI

Check that the opsx-jira executable is available:

command -v opsx-jira

If it is unavailable, do not attempt to recreate the utility or access Jira
directly. Explain that the CLI must be installed and configured first.

### 3. Import the Jira issue

Execute:

opsx-jira ISSUE-KEY REPOSITORY-ROOT

Replace ISSUE-KEY with the requested Jira key and REPOSITORY-ROOT with
the resolved repository root.

Use the exact repository root discovered in step 1.

Do not expose Jira credentials, API tokens, or environment variables.

### 4. Verify the generated context

Verify that this file exists:

REPOSITORY-ROOT/.openspec/jira/ISSUE-KEY.md

Read the generated Markdown file.

Confirm that it contains:
- Jira issue key and summary
- Issue metadata
- Story description
- Acceptance criteria, when present in Jira
- Parent Epic information, when available
- Original Jira issue links

Do not invent missing requirements or acceptance criteria.

If generation fails, report the actual error and stop.

### 5. Prepare OpenSpec exploration

Once the context file is verified:

1. Summarize the imported Story and Parent Epic.
2. Identify any missing or ambiguous requirements.
3. Tell the developer the exact path to the generated context.
4. Recommend starting OpenSpec exploration using that context.

Do not automatically implement code or modify application source files
during Jira import.

## Expected output

The generated artifact is:

.openspec/jira/ISSUE-KEY.md

The developer should be able to use this document as source context
for the OpenSpec explore workflow.

## Safety

- Never display Jira API tokens or credentials.
- Never write outside the selected repository.
- Never overwrite application source files.
- Do not silently change Jira issues.
- Do not invent acceptance criteria.
- Do not claim success unless the generated file has been verified.
