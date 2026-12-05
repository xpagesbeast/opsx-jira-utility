
export function findField(issue, fieldName) {
    const names = issue.names || {};

    const entry = Object.entries(names).find(
        ([, name]) =>
            name.toLowerCase() === fieldName.toLowerCase()
    );

    return entry
        ? issue.fields[entry[0]]
        : undefined;
}

export function getIssueMetadata(issue) {
    const fields = issue.fields;

    return {
        key: issue.key,
        summary: fields.summary,
        issueType: fields.issuetype?.name,
        status: fields.status?.name,
        priority: fields.priority?.name,
        description: fields.description,
        labels: fields.labels || [],
        components: (fields.components || []).map(
            component => component.name
        ),
        parentKey: fields.parent?.key || null,
        parentSummary: fields.parent?.fields?.summary || null,
        created: fields.created,
        updated: fields.updated,
        url: `${process.env.JIRA_BASE_URL}/browse/${issue.key}`
    };
}
