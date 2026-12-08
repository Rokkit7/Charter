import { apiPaths } from '@/domain/api-paths';
import { copy } from '@/content/en';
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
import { getSessionToken, setSessionToken } from '../session/session-token';

const LOCAL_HOSTS = ['localhost', '127.0.0.1'];
const invalidServerUrl = () => new WorkspaceError('server_url', copy.enterAServerOriginSuchAs);

/** Accepts a bare origin (no credentials, path, query or fragment) and returns it normalized. */
export function serverUrl(value: string) {
    const url = parseUrl(value);
    if (!isPlainOrigin(url)) throw invalidServerUrl();
    if (isInsecureRemote(url))
        throw new WorkspaceError('server_url', copy.aDeployedServerMustUseHTTPS);
    return url.origin;
}

function parseUrl(value: string) {
    try {
        return new URL(value.trim());
    } catch {
        throw invalidServerUrl();
    }
}

const isPlainOrigin = (url: URL) =>
    ['http:', 'https:'].includes(url.protocol) &&
    !url.username &&
    !url.password &&
    !url.search &&
    !url.hash &&
    url.pathname === '/';

/** Production builds only talk to remote servers over HTTPS. */
const isInsecureRemote = (url: URL) =>
    process.env.NODE_ENV === 'production' &&
    url.protocol !== 'https:' &&
    !LOCAL_HOSTS.includes(url.hostname);

const isManagedAccount = (account: ManagedAccount) =>
    !!account &&
    typeof account.id === 'string' &&
    typeof account.email === 'string' &&
    typeof account.active === 'boolean' &&
    ['admin', 'labeler'].includes(account.role);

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
            await this.request(apiPaths.login, {
                method: 'POST',
                body: JSON.stringify({ email, password }),
            })
        ).json()) as { token: string };
        if (typeof data.token !== 'string')
            throw new WorkspaceError('response', copy.invalidSignInResponse);
        await setSessionToken(this.url, data.token);
        this.token = await getSessionToken(this.url);
    }

    async load() {
        return this.decode(await (await this.request(apiPaths.workspace)).json());
    }

    async execute(command: WorkspaceCommand) {
        if (!this.datasetId) throw new WorkspaceError('workspace', copy.openADatasetBeforeLabeling);
        return this.decode(
            await (
                await this.request(apiPaths.commands(this.datasetId), {
                    method: 'POST',
                    body: JSON.stringify({ ...command, expected_account_id: this.accountId }),
                })
            ).json(),
        );
    }

    async manifest(team = false) {
        return (await this.request(team ? apiPaths.teamExport : apiPaths.personalExport)).text();
    }

    async listAccounts() {
        const data = (await (await this.request(apiPaths.accounts)).json()) as {
            accounts: ManagedAccount[];
        };
        if (!Array.isArray(data.accounts) || !data.accounts.every(isManagedAccount))
            throw new WorkspaceError('response', copy.theServerReturnedAnInvalidAccount);
        return data.accounts;
    }

    createAccount(input: NewAccount) {
        return this.accountCommand(apiPaths.createAccount, input);
    }

    revokeAccount(id: string) {
        return this.accountCommand(apiPaths.revokeAccount, { id });
    }

    changePassword(currentPassword: string, newPassword: string) {
        return this.accountCommand(apiPaths.changePassword, {
            current_password: currentPassword,
            new_password: newPassword,
        });
    }

    async logout() {
        this.dispose();
        try {
            await this.request(apiPaths.logout, { method: 'POST' });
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
            const response = await fetch(this.url + path, this.fetchOptions(init, controller));
            if (!response.ok) throw await errorFrom(response);
            return response;
        } catch (error) {
            if (error instanceof WorkspaceError) throw error;
            throw new WorkspaceError('connection', copy.couldNotReachTheServerRetry);
        } finally {
            clearTimeout(timeout);
            this.controllers.delete(controller);
        }
    }

    private fetchOptions(init: RequestInit, controller: AbortController): RequestInit {
        return {
            ...init,
            signal: controller.signal,
            credentials: 'include',
            headers: {
                ...(init.body ? { 'Content-Type': 'application/json' } : {}),
                ...this.authorizationHeader(),
                ...init.headers,
            },
        };
    }

    private authorizationHeader(): Record<string, string> {
        return this.token ? { Authorization: `Bearer ${this.token}` } : {};
    }

    private decode(input: unknown): WorkspaceData {
        let data;
        try {
            data = parseSnapshot(input);
        } catch {
            throw new WorkspaceError('response', copy.theServerReturnedAnInvalidWorkspace);
        }
        this.datasetId = data.dataset?.id ?? '';
        this.accountId = data.account.id;
        return {
            ...data,
            images: data.images.map((image) => ({
                ...image,
                source: {
                    uri: this.url + image.url,
                    ...(this.token ? { headers: this.authorizationHeader() } : {}),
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

async function errorFrom(response: Response) {
    const body = (await response.json().catch(() => null)) as ApiErrorBody | null;
    return new WorkspaceError(
        body?.error?.code ?? 'server',
        body?.error?.message ?? 'The server could not complete this request.',
    );
}
