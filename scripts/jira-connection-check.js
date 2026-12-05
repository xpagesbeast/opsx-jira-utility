
import { jiraRequest } from '../src/jira/client.js';

try {
    await jiraRequest('/rest/api/3/myself');
    console.log('Jira authentication successful.');
} catch (error) {
    console.error('Jira connection failed:', error.message);
    process.exitCode = 1;
}