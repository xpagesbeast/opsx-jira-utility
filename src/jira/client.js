#!/usr/bin/env node

import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const currentDirectory = path.dirname(
    fileURLToPath(import.meta.url)
);

dotenv.config({
    path: path.resolve(currentDirectory, '../../.env')
});


const {
    JIRA_BASE_URL,
    JIRA_EMAIL,
    JIRA_API_TOKEN
} = process.env;

if (!JIRA_BASE_URL || !JIRA_EMAIL || !JIRA_API_TOKEN) {
    throw new Error('Missing Jira configuration in .env');
}

const credentials = Buffer
    .from(`${JIRA_EMAIL}:${JIRA_API_TOKEN}`)
    .toString('base64');

export async function jiraRequest(endpoint) {
    const url = `${JIRA_BASE_URL.replace(/\/$/, '')}${endpoint}`;

    const response = await fetch(url, {
        method: 'GET',
        headers: {
            Authorization: `Basic ${credentials}`,
            Accept: 'application/json'
        }
    });

    if (!response.ok) {
        const body = await response.text();

        throw new Error(
            `Jira API error ${response.status}: ${body}`
        );
    }

    return response.json();
}

export async function getIssue(issueKey) {
    const endpoint =
        `/rest/api/3/issue/${encodeURIComponent(issueKey)}` +
        '?fields=*all&expand=names';

    return jiraRequest(endpoint);
}
