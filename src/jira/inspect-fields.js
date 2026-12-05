import { getIssue } from './client.js';

const issueKey = process.argv[2] || 'SCRUM-1';

const issue = await getIssue(issueKey);

console.log(`Fields for ${issueKey}:`);

for (const [fieldId, fieldName] of Object.entries(issue.names || {})) {
    const value = issue.fields[fieldId];

    if (value !== null && value !== undefined) {
        console.log(`${fieldId}: ${fieldName}`);

        if (/acceptance|criteria|epic|parent/i.test(fieldName)) {
            console.log(JSON.stringify(value, null, 2));
        }
    }
}