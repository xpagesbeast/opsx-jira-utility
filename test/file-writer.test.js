
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { writeContext } from '../src/output/file-writer.js';

test('writes Markdown into target repository', async () => {
    const tempDirectory = await fs.mkdtemp(
        path.join(os.tmpdir(), 'opsx-jira-')
    );

    try {
        const markdown = '# Jira Context: SCRUM-6';

        const outputFile = await writeContext({
            repositoryPath: tempDirectory,
            issueKey: 'SCRUM-6',
            markdown
        });

        const actual = await fs.readFile(outputFile, 'utf8');

        assert.equal(actual, markdown);
        assert.equal(
            path.basename(outputFile),
            'SCRUM-6.md'
        );
    } finally {
        await fs.rm(tempDirectory, {
            recursive: true,
            force: true
        });
    }
});

test('rejects invalid Jira issue keys', async () => {
    await assert.rejects(
        () => writeContext({
            repositoryPath: os.tmpdir(),
            issueKey: '../SCRUM-6',
            markdown: '# Test'
        }),
        /Invalid Jira issue key/
    );
});

test('rejects missing Markdown content', async () => {
    await assert.rejects(
        () => writeContext({
            repositoryPath: os.tmpdir(),
            issueKey: 'SCRUM-6',
            markdown: ''
        }),
        /Markdown content is required/
    );
});
