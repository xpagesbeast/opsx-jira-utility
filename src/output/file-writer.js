
import fs from 'node:fs/promises';
import path from 'node:path';

const JIRA_KEY_PATTERN = /^[A-Z][A-Z0-9_]*-\d+$/;

export async function writeContext({
                                       repositoryPath,
                                       issueKey,
                                       markdown
                                   }) {
    if (!repositoryPath) {
        throw new Error('Target repository path is required.');
    }

    if (!JIRA_KEY_PATTERN.test(issueKey || '')) {
        throw new Error(`Invalid Jira issue key: ${issueKey}`);
    }

    if (typeof markdown !== 'string' || !markdown.trim()) {
        throw new Error('Markdown content is required.');
    }

    const repository = path.resolve(repositoryPath);
    const outputDirectory = path.join(
        repository,
        '.openspec',
        'jira'
    );

    const outputFile = path.join(
        outputDirectory,
        `${issueKey}.md`
    );

    await fs.mkdir(outputDirectory, { recursive: true });

    await fs.writeFile(outputFile, markdown, {
        encoding: 'utf8',
        flag: 'w'
    });

    return outputFile;
}
