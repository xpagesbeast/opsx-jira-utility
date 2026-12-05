
import { getIssue } from './client.js';
import { findField } from './field-resolver.js';

function getEpicKey(issue) {
    const parent = issue.fields.parent;

    if (parent?.fields?.issuetype?.name === 'Epic') {
        return parent.key;
    }

    const epicLink = findField(issue, 'Epic Link');

    return typeof epicLink === 'string' ? epicLink : undefined;
}


export async function getIssueWithContext(issueKey) {
    const story = await getIssue(issueKey);

    const epicKey = getEpicKey(story);

    let epic = null;

    if (epicKey) {
        epic = await getIssue(epicKey);
    }

    return {
        story,
        epic,
        epicKey
    };
}
