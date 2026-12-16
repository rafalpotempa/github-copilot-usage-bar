import * as http2 from 'http2';
import * as vscode from 'vscode';
import { CopilotQuota, parseCopilotUserResponse } from './copilotUserResponse';

const COPILOT_USER_URL = 'https://api.github.com/copilot_internal/user';
const GITHUB_AUTH_SCOPES = ['user:email'];
const USER_AGENT = 'copilot-usage-bar';
const REQUEST_TIMEOUT_MS = 15_000;

export async function getGitHubSession(interactive: boolean): Promise<vscode.AuthenticationSession | undefined> {
    return vscode.authentication.getSession('github', GITHUB_AUTH_SCOPES, interactive ? { createIfNone: true } : { silent: true });
}

export async function fetchCopilotQuota(session: vscode.AuthenticationSession, trace: (message: string) => void): Promise<CopilotQuota> {
    const { status, body } = await httpsGet(COPILOT_USER_URL, {
        authorization: `token ${session.accessToken}`,
        accept: 'application/json',
        'user-agent': USER_AGENT,
    }, trace);
    if (status < 200 || status >= 300) {
        throw new Error(`GitHub API returned ${status}: ${body}`);
    }
    return parseCopilotUserResponse(body);
}

function httpsGet(url: string, headers: Record<string, string>, trace: (message: string) => void): Promise<{ status: number; body: string }> {
    return new Promise((resolve, reject) => {
        const { origin, pathname, search } = new URL(url);
        const client = http2.connect(origin);
        const finish = (error?: Error, result?: { status: number; body: string }) => {
            clearTimeout(deadline);
            client.close();
            if (error) {
                client.destroy();
                reject(error);
            } else {
                resolve(result!);
            }
        };
        const deadline = setTimeout(() => finish(new Error(`Request timed out after ${REQUEST_TIMEOUT_MS / 1000}s`)), REQUEST_TIMEOUT_MS);
        client.on('connect', () => trace(`Connected to ${origin}`));
        client.on('error', (error) => finish(error));

        const request = client.request({ ':path': `${pathname}${search}`, ...headers });
        let status = 0;
        let body = '';
        request.setEncoding('utf8');
        request.on('response', (responseHeaders) => {
            status = Number(responseHeaders[':status']);
            trace(`HTTP ${status}`);
        });
        request.on('data', (chunk: string) => (body += chunk));
        request.on('end', () => finish(undefined, { status, body }));
        request.on('error', (error) => finish(error));
        request.end();
        trace(`Request sent to ${url}`);
    });
}
