import { apiPaths } from '../../src/domain/api-paths.ts';
import { securityPolicy } from './config/security.ts';
import { serverCopy } from './content/en.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AuthService } from './auth/auth.ts';
import type { Account } from '../../src/domain/workspace.ts';
import { ServiceError } from './errors.ts';
import {
    parseAccountId,
    parseLogin,
    parseNewAccount,
    parsePasswordChange,
} from './http/account-input.ts';
import { AttemptLimiter } from './http/attempt-limiter.ts';
import { readCredentials, sessionCookieHeader, type Credentials } from './http/credentials.ts';
import { sendImageFile } from './http/image-file.ts';
import { isAllowedOrigin } from './http/origin-policy.ts';
import { body, send } from './http/response.ts';
import {
    parseCommand,
    type WorkspaceRepository,
    type WorkspaceService,
} from './workspace/workspace.ts';

type ServerOptions = {
    auth: AuthService;
    workspace: WorkspaceService;
    repository: WorkspaceRepository;
    storage: string;
    clientOrigin: string;
    /** Also accept any localhost port as a browser origin (local development only). */
    allowLocalOrigins?: boolean;
    secureCookies: boolean;
};

type Request = {
    request: IncomingMessage;
    response: ServerResponse;
    path: string;
    credentials: Credentials;
};
type AuthenticatedRequest = Request & { account: Account; token: string };

const COMMAND_PATH = /^\/api\/datasets\/([a-f0-9]{64})\/commands$/;
const IMAGE_PATH = /^\/api\/images\/([a-f0-9]{64})$/;
const ACCOUNT_MUTATION_PATHS: readonly string[] = [
    apiPaths.createAccount,
    apiPaths.revokeAccount,
    apiPaths.changePassword,
];
const EXPORT_FILENAMES: Record<string, string> = {
    [apiPaths.personalExport]: 'metadata.jsonl',
    [apiPaths.teamExport]: 'team-metadata.jsonl',
};

export function createApi(options: ServerOptions) {
    const api = new ApiHandler(options);
    return createServer((request, response) => api.handle(request, response));
}

class ApiHandler {
    private readonly limiter = new AttemptLimiter();

    private readonly options: ServerOptions;

    constructor(options: ServerOptions) {
        this.options = options;
    }

    async handle(request: IncomingMessage, response: ServerResponse) {
        setSecurityHeaders(response);
        try {
            await this.route(request, response);
        } catch (error) {
            sendFailure(response, error);
        }
    }

    private async route(request: IncomingMessage, response: ServerResponse) {
        const origin = this.allowOrigin(request, response);
        if (request.method === 'OPTIONS') return sendPreflight(response);
        const path = new URL(request.url ?? '/', 'http://localhost').pathname;
        if (path === apiPaths.health && request.method === 'GET')
            return send(response, 200, { ok: true });
        const credentials = readCredentials(request);
        if (isCookieRequestWithoutOrigin(request, path, credentials, origin))
            throw new ServiceError(403, 'origin', serverCopy.anOriginHeaderIsRequired);
        const context = { request, response, path, credentials };
        if (path === apiPaths.login && request.method === 'POST') return this.login(context);
        const account = this.options.auth.authenticate(credentials.token);
        // authenticate() rejects a missing token, so one is present from here on.
        return this.routeAuthenticated({ ...context, account, token: credentials.token! });
    }

    /** Rejects foreign browser origins and enables credentialed CORS for the allowed one. */
    private allowOrigin(request: IncomingMessage, response: ServerResponse) {
        const origin = request.headers.origin;
        if (!origin) return undefined;
        if (!this.isAllowedOrigin(origin))
            throw new ServiceError(403, 'origin', serverCopy.thisClientOriginIsNotAllowed);
        response.setHeader('Access-Control-Allow-Origin', origin);
        response.setHeader('Access-Control-Allow-Credentials', 'true');
        return origin;
    }

    private isAllowedOrigin(origin: string) {
        const { clientOrigin, allowLocalOrigins = false } = this.options;
        return isAllowedOrigin(origin, clientOrigin, allowLocalOrigins);
    }

    private async routeAuthenticated(context: AuthenticatedRequest) {
        const { request, path } = context;
        const isGet = request.method === 'GET';
        const isPost = request.method === 'POST';
        const datasetId = path.match(COMMAND_PATH)?.[1];
        const imageId = path.match(IMAGE_PATH)?.[1];
        if (isGet && path === apiPaths.accounts) return this.listAccounts(context);
        if (isPost && ACCOUNT_MUTATION_PATHS.includes(path)) return this.mutateAccount(context);
        if (isPost && path === apiPaths.logout) return this.logout(context);
        if (isGet && path === apiPaths.workspace) return this.sendSnapshot(context);
        if (isPost && datasetId) return this.executeCommand(context, datasetId);
        if (isGet && path in EXPORT_FILENAMES) return this.sendExport(context);
        if (isGet && imageId) return this.sendImage(context, imageId);
        throw new ServiceError(404, 'not_found', serverCopy.endpointWasNotFound);
    }

    private async login({ request, response }: Request) {
        const { email, password } = parseLogin(await body(request));
        const key = `${request.socket.remoteAddress}:${email.trim().toLowerCase()}`;
        this.limiter.rejectWhenSaturated(key, serverCopy.signInIsTemporarilyBusyTry);
        this.limiter.register(key, serverCopy.tooManySignInAttemptsTry);
        const result = await this.options.auth.login(email, password);
        this.limiter.clear(key);
        this.setSessionCookie(response, result.token, securityPolicy.session.lifetimeMs / 1000);
        send(response, 200, result);
    }

    private logout({ response, token }: AuthenticatedRequest) {
        this.options.auth.logout(token);
        this.setSessionCookie(response, '', 0);
        send(response, 200, { ok: true });
    }

    private listAccounts({ response, account }: AuthenticatedRequest) {
        send(response, 200, { accounts: this.options.auth.listAccounts(account) });
    }

    private async mutateAccount(context: AuthenticatedRequest) {
        const { request, response, path, account } = context;
        const input = await body(request);
        if (input.expected_account_id !== account.id)
            throw new ServiceError(
                409,
                'account_changed',
                serverCopy.theSignedInAccountChangedReload,
            );
        if (path === apiPaths.createAccount)
            await this.options.auth.provision(account, parseNewAccount(input));
        else if (path === apiPaths.revokeAccount)
            this.options.auth.revokeAccount(account, parseAccountId(input));
        else await this.changePassword(context, input);
        send(response, 200, { ok: true });
    }

    private async changePassword(
        { account, token }: AuthenticatedRequest,
        input: Record<string, unknown>,
    ) {
        const { currentPassword, newPassword } = parsePasswordChange(input);
        const key = `password:${account.id}`;
        this.limiter.register(key, serverCopy.tooManyPasswordAttemptsTryAgain);
        await this.options.auth.changePassword(account, token, currentPassword, newPassword);
        this.limiter.clear(key);
    }

    private sendSnapshot({ response, account }: AuthenticatedRequest) {
        send(response, 200, this.options.workspace.snapshot(account));
    }

    private async executeCommand(
        { request, response, account }: AuthenticatedRequest,
        datasetId: string,
    ) {
        try {
            const command = parseCommand(await body(request));
            send(response, 200, this.options.workspace.execute(account, datasetId, command));
        } catch (error) {
            if (!isConflict(error)) throw error;
            // A stale device gets the current state so it can reload before deciding again.
            send(response, 409, {
                error: { code: error.code, message: error.message },
                snapshot: this.options.workspace.snapshot(account),
            });
        }
    }

    private sendExport({ response, path, account }: AuthenticatedRequest) {
        const content =
            path === apiPaths.personalExport
                ? this.options.workspace.export(account)
                : this.options.workspace.teamExport(account);
        response.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
        response.setHeader(
            'Content-Disposition',
            `attachment; filename="${EXPORT_FILENAMES[path]}"`,
        );
        response.end(content);
    }

    private sendImage({ response }: AuthenticatedRequest, imageId: string) {
        return sendImageFile(
            response,
            this.options.storage,
            this.options.repository.image(imageId),
        );
    }

    private setSessionCookie(response: ServerResponse, token: string, maxAgeSeconds: number) {
        response.setHeader(
            'Set-Cookie',
            sessionCookieHeader(token, maxAgeSeconds, this.options.secureCookies),
        );
    }
}

function setSecurityHeaders(response: ServerResponse) {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Vary', 'Origin');
}

function sendPreflight(response: ServerResponse) {
    response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
    response.statusCode = 204;
    response.end();
}

/** Browser state changes need an allowed Origin; native clients use explicit bearer auth. */
function isCookieRequestWithoutOrigin(
    request: IncomingMessage,
    path: string,
    { bearer, sessionCookie }: Credentials,
    origin: string | undefined,
) {
    const isStateChange = request.method === 'POST' && path !== apiPaths.login;
    return isStateChange && !!sessionCookie && !bearer && !origin;
}

function isConflict(error: unknown): error is ServiceError {
    return error instanceof ServiceError && error.status === 409;
}

function sendFailure(response: ServerResponse, error: unknown) {
    if (response.headersSent) {
        response.destroy();
        return;
    }
    if (error instanceof ServiceError) {
        send(response, error.status, { error: { code: error.code, message: error.message } });
        return;
    }
    console.error('API request failed', error instanceof Error ? error.message : 'Unknown error');
    send(response, 500, {
        error: { code: 'internal', message: 'The server could not complete this request.' },
    });
}
