import test from 'node:test';
import assert from 'node:assert/strict';

import { adfToMarkdown } from '../src/normalizers/adf-to-markdown.js';

test('converts Jira paragraph to Markdown', () => {
    const adf = {
        type: 'doc',
        version: 1,
        content: [
            {
                type: 'paragraph',
                content: [
                    {
                        type: 'text',
                        text: 'Hello OpenSpec'
                    }
                ]
            }
        ]
    };

    assert.equal(
        adfToMarkdown(adf),
        'Hello OpenSpec'
    );
});

test('converts Jira bullet list to Markdown', () => {
    const adf = {
        type: 'doc',
        version: 1,
        content: [
            {
                type: 'bulletList',
                content: [
                    {
                        type: 'listItem',
                        content: [
                            {
                                type: 'paragraph',
                                content: [
                                    { type: 'text', text: 'First item' }
                                ]
                            }
                        ]
                    }
                ]
            }
        ]
    };

    assert.equal(
        adfToMarkdown(adf),
        '- First item'
    );
});

test('converts bold text to Markdown', () => {
    const adf = {
        type: 'doc',
        version: 1,
        content: [
            {
                type: 'paragraph',
                content: [
                    {
                        type: 'text',
                        text: 'Important',
                        marks: [{ type: 'strong' }]
                    }
                ]
            }
        ]
    };

    assert.equal(
        adfToMarkdown(adf),
        '**Important**'
    );
});