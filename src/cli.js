#!/usr/bin/env node

import { getIssueWithContext } from './jira/issue-service.js';
import { adfToMarkdown } from './normalizers/adf-to-markdown.js';
import { generateContext } from './output/context-generator.js';
import { writeContext } from './output/file-writer.js';

const issueKey = process.argv[2];
const repositoryPath = process.argv[3];

const JIRA_KEY_PATTERN = /^[A-Z][A-Z0-9_]*-\d+$/;

function printUsage() {
    console.log(`
Jira to OpenSpec Context Generator

Usage:
  npm start -- JIRA-123 /path/to/target/repository

Example:
  npm start -- SCRUM-6 /Users/tata/projects/my-application
`);
}

function normalizeIssue(issue) {
    if (!issue) {
        return null;
    }

    const baseUrl = process.env.JIRA_BASE_URL?.replace(/\/$/, '');

    return {
        key: issue.key,
        summary: issue.fields.summary,
        issueType: issue.fields.issuetype?.name,
        status: issue.fields.status?.name,
        priority: issue.fields.priority?.name,
        description: adfToMarkdown(issue.fields.description),
        url: `${baseUrl}/browse/${issue.key}`
    };
}

async function main() {
    if (!JIRA_KEY_PATTERN.test(issueKey || '') || !repositoryPath) {
        printUsage();
        process.exitCode = 1;
        return;
    }

    console.log(`Retrieving Jira issue: ${issueKey}`);
    console.log(`Target repository: ${repositoryPath}`);

    const { story, epic } = await getIssueWithContext(issueKey);

    if (!story) {
        throw new Error(`Jira issue not found: ${issueKey}`);
    }

    const normalizedStory = normalizeIssue(story);
    const normalizedEpic = normalizeIssue(epic);

    console.log('Generating OpenSpec context...');

    const markdown = generateContext({
        story: normalizedStory,
        epic: normalizedEpic
    });

    const outputFile = await writeContext({
        repositoryPath,
        issueKey,
        markdown
    });

    console.log('\nOpenSpec context generated successfully.');
    console.log(`Story: ${normalizedStory.key} - ${normalizedStory.summary}`);
    console.log(`Epic: ${normalizedEpic?.key || 'None'}`);
    console.log(`Output: ${outputFile}`);
}

main().catch(error => {
    console.error('\nJira ingestion failed:', error.message);
    process.exitCode = 1;
});
