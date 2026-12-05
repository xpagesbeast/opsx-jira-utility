
import test from 'node:test';
import assert from 'node:assert/strict';
import { generateContext } from '../src/output/context-generator.js';

const story = {
    key: 'SCRUM-6',
    summary: 'Create Jira-to-OpenSpec context generator',
    issueType: 'Story',
    status: 'To Do',
    priority: 'Medium',
    description: 'As a developer, I want Jira requirements converted into OpenSpec context.'
};

const epic = {
    key: 'SCRUM-4',
    summary: 'Open Spec Jira Ingestion',
    description: 'Create a Jira ingestion utility.'
};

test('generates context containing story and parent Epic', () => {
    const markdown = generateContext({ story, epic });

    assert.match(markdown, /SCRUM-6/);
    assert.match(markdown, /SCRUM-4/);
    assert.match(markdown, /Story Description/);
    assert.match(markdown, /Parent Epic/);
    assert.match(markdown, /As a developer/);
});

test('generates context when no parent Epic exists', () => {
    const markdown = generateContext({ story, epic: null });

    assert.match(markdown, /SCRUM-6/);
    assert.match(markdown, /Parent Epic \| None/);
    assert.doesNotMatch(markdown, /SCRUM-4/);
});

test('requires a story key', () => {
    assert.throws(
        () => generateContext({ story: null, epic: null }),
        /Jira story is required/
    );
});
