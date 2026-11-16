import { appConfig } from '@/config/app';
import {
    type WorkspaceData,
    WorkspaceError,
    type WorkspaceGateway,
} from '@/application/workspace-gateway';
import type { ApiErrorBody, WorkspaceCommand } from '@/domain/workspace';
import type { AccountGateway } from '@/application/account-gateway';
import type { ManagedAccount, NewAccount } from '@/domain/accounts';
import { parseSnapshot } from '@/domain/workspace-validation';
import { getSessionToken, setSessionToken } from './session-token';

export function serverUrl(value: string) {
    let url: URL;
    try {
        url = new URL(value.trim());
    } catch {
        throw new WorkspaceError(
            'server_url',
            'Enter a server origin, such as https://charter.example.org.',
        );
    }
    if (
        !['http:', 'https:'].includes(url.protocol) ||
        url.username ||
        url.password ||
        url.search ||
        url.hash ||
        url.pathname !== '/'
    )
        throw new WorkspaceError(
            'server_url',
            'Enter a server origin, such as https://charter.example.org.',
        );
    if (
        process.env.NODE_ENV === 'production' &&
        url.protocol !== 'https:' &&
        !['localhost', '127.0.0.1'].includes(url.hostname)
    )
        throw new WorkspaceError('server_url', 'A deployed server must use HTTPS.');
    return url.origin;
}

export class HttpWorkspace implements WorkspaceGateway, AccountGateway {
    readonly kind = 'server' as const;
    readonly url: string;
    private token: string | null;
    private datasetId = '';
    private accountId = '';
    private controllers = new Set<AbortController>();

    constructor(url: string, token: string | null) {
        this.url = serverUrl(url);
        this.token = token;
    }

    async login(email: string, password: string) {
        const data = (await (
            await this.request('/api/login', {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            })
        ).json()) as { token: string };
        if (typeof data.token !== 'string')
            throw new WorkspaceError('response', 'Invalid sign-in response.');
        await setSessionToken(this.url, data.token);
        this.token = await getSessionToken(this.url);
    }

    async load() {
        return this.decode(await (await this.request('/api/workspace')).json());
    }

    async execute(command: WorkspaceCommand) {
        if (!this.datasetId)
            throw new WorkspaceError('workspace', 'Open a dataset before labeling.');
        return this.decode(
            await (
                await this.request(`/api/datasets/${this.datasetId}/commands`, {
                    method: 'POST',
                    body: JSON.stringify({ ...command, expected_account_id: this.accountId }),
                })
            ).json(),
        );
    }

    async manifest(team = false) {
        return (await this.request(team ? '/api/team-export' : '/api/export')).text();
    }

    async listAccounts() {
        const data = (await (await this.request('/api/accounts')).json()) as {
            accounts: ManagedAccount[];
        };
        if (
            !Array.isArray(data.accounts) ||
            data.accounts.some(
                (a) =>
                    !a ||
                    typeof a.id !== 'string' ||
                    typeof a.email !== 'string' ||
                    typeof a.active !== 'boolean' ||
                    !['admin', 'labeler'].includes(a.role),
            )
        )
            throw new WorkspaceError('response', 'The server returned an invalid account list.');
        return data.accounts;
    }

    createAccount(input: NewAccount) {
        return this.accountCommand('/api/accounts/create', input);
    }

    revokeAccount(id: string) {
        return this.accountCommand('/api/accounts/revoke', { id });
    }

    changePassword(currentPassword: string, newPassword: string) {
        return this.accountCommand('/api/account/password', {
            current_password: currentPassword,
            new_password: newPassword,
        });
    }

    async logout() {
        this.dispose();
        try {
            await this.request('/api/logout', { method: 'POST' });
        } catch (error) {
            if (!(error instanceof WorkspaceError) || error.code !== 'unauthorized') throw error;
        }
        this.token = null;
        await setSessionToken(this.url, null);
    }

    dispose() {
        for (const controller of this.controllers) controller.abort();
        this.controllers.clear();
    }

    private async request(path: string, init: RequestInit = {}) {
        const controller = new AbortController();
        this.controllers.add(controller);
        const timeout = setTimeout(() => controller.abort(), appConfig.requestTimeoutMs);
        try {
            const response = await fetch(this.url + path, {
                ...init,
                signal: controller.signal,
                credentials: 'include',
                headers: {
                    ...(init.body ? { 'Content-Type': 'application/json' } : {}),
                    ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
                    ...init.headers,
                },
            });
            if (!response.ok) {
                const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
                throw new WorkspaceError(
                    body?.error?.code ?? 'server',
                    body?.error?.message ?? 'The server could not complete this request.',
                );
            }
            return response;
        } catch (error) {
            if (error instanceof WorkspaceError) throw error;
            throw new WorkspaceError(
                'connection',
                'Could not reach the server. Retry when your connection is available.',
            );
        } finally {
            clearTimeout(timeout);
            this.controllers.delete(controller);
        }
    }

    private decode(input: unknown): WorkspaceData {
        let data;
        try {
            data = parseSnapshot(input);
        } catch {
            throw new WorkspaceError('response', 'The server returned an invalid workspace.');
        }
        this.datasetId = data.dataset.id;
        this.accountId = data.account.id;
        return {
            ...data,
            images: data.images.map((image) => ({
                ...image,
                source: {
                    uri: this.url + image.url,
                    ...(this.token ? { headers: { Authorization: `Bearer ${this.token}` } } : {}),
                },
            })),
        };
    }

    private async accountCommand(path: string, input: object) {
        await this.request(path, {
            method: 'POST',
            body: JSON.stringify({ ...input, expected_account_id: this.accountId }),
        });
    }
}
