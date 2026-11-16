import { body, send } from './http/response.ts';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { join } from 'node:path';
import type { AuthService } from './auth.ts';
import { requireValue, ServiceError } from './errors.ts';
import { parseCommand, type WorkspaceRepository, type WorkspaceService } from './workspace.ts';

type ServerOptions = {
    auth: AuthService;
    workspace: WorkspaceService;
    repository: WorkspaceRepository;
    storage: string;
    clientOrigin: string;
    secureCookies: boolean;
};

export function createApi(options: ServerOptions) {
    const attempts = new Map<string, { count: number; until: number }>();
    const cookie = (token: string, age: number) =>
        `charter_session=${token}; Path=/api; HttpOnly; SameSite=Lax; Max-Age=${age}${options.secureCookies ? '; Secure' : ''}`;
    return createServer(async (request, response) => {
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('X-Content-Type-Options', 'nosniff');
        response.setHeader('Vary', 'Origin');
        try {
            const origin = request.headers.origin;
            if (origin && origin !== options.clientOrigin)
                throw new ServiceError(403, 'origin', 'This client origin is not allowed.');
            if (origin) {
                response.setHeader('Access-Control-Allow-Origin', origin);
                response.setHeader('Access-Control-Allow-Credentials', 'true');
            }
            if (request.method === 'OPTIONS') {
                response.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
                response.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
                response.statusCode = 204;
                response.end();
                return;
            }
            const path = new URL(request.url ?? '/', 'http://localhost').pathname;
            if (path === '/health' && request.method === 'GET') {
                send(response, 200, { ok: true });
                return;
            }
            const bearer = request.headers.authorization?.match(/^Bearer ([\w-]{40,100})$/)?.[1];
            const sessionCookie = request.headers.cookie
                ?.split(';')
                .map((part) => part.trim())
                .find((part) => part.startsWith('charter_session='))
                ?.slice(16);
            const token = bearer ?? sessionCookie;
            // Browser state changes require an allowed Origin. Native clients use explicit bearer auth.
            if (
                request.method === 'POST' &&
                path !== '/api/login' &&
                sessionCookie &&
                !bearer &&
                !origin
            )
                throw new ServiceError(403, 'origin', 'An Origin header is required.');
            if (path === '/api/login' && request.method === 'POST') {
                const input = await body(request);
                requireValue(
                    typeof input.email === 'string' &&
                        input.email.length <= 254 &&
                        typeof input.password === 'string' &&
                        input.password.length <= 256,
                    'Email and password are required.',
                );
                const key = `${request.socket.remoteAddress}:${input.email.toLowerCase()}`;
                if (attempts.size > 1000)
                    for (const [id, entry] of attempts)
                        if (entry.until < Date.now()) attempts.delete(id);
                if (attempts.size >= 2000 && !attempts.has(key))
                    throw new ServiceError(
                        429,
                        'rate_limit',
                        'Sign-in is temporarily busy. Try again later.',
                    );
                const entry = attempts.get(key);
                if (entry && entry.until > Date.now() && entry.count >= 10)
                    throw new ServiceError(
                        429,
                        'rate_limit',
                        'Too many sign-in attempts. Try again later.',
                    );
                attempts.set(key, {
                    count: entry && entry.until > Date.now() ? entry.count + 1 : 1,
                    until: Date.now() + 15 * 60_000,
                });
                const result = await options.auth.login(input.email, input.password);
                attempts.delete(key);
                response.setHeader('Set-Cookie', cookie(result.token, 7 * 86400));
                send(response, 200, result);
                return;
            }
            const account = options.auth.authenticate(token);
            if (path === '/api/accounts' && request.method === 'GET') {
                send(response, 200, { accounts: options.auth.listAccounts(account) });
                return;
            }
            if (
                ['/api/accounts/create', '/api/accounts/revoke', '/api/account/password'].includes(
                    path,
                ) &&
                request.method === 'POST'
            ) {
                const input = await body(request);
                if (input.expected_account_id !== account.id)
                    throw new ServiceError(
                        409,
                        'account_changed',
                        'The signed-in account changed. Reload before continuing.',
                    );
                if (path === '/api/accounts/create') {
                    requireValue(
                        typeof input.email === 'string' &&
                            typeof input.password === 'string' &&
                            ['admin', 'labeler'].includes(input.role as string),
                        'Email, password, and role are required.',
                    );
                    await options.auth.provision(account, {
                        email: input.email,
                        password: input.password,
                        role: input.role as 'admin' | 'labeler',
                    });
                } else if (path === '/api/accounts/revoke') {
                    requireValue(typeof input.id === 'string', 'An account ID is required.');
                    options.auth.revokeAccount(account, input.id);
                } else {
                    requireValue(
                        typeof input.current_password === 'string' &&
                            input.current_password.length <= 256 &&
                            typeof input.new_password === 'string',
                        'Current and new passwords are required.',
                    );
                    const key = `password:${account.id}`;
                    const entry = attempts.get(key);
                    if (entry && entry.until > Date.now() && entry.count >= 10)
                        throw new ServiceError(
                            429,
                            'rate_limit',
                            'Too many password attempts. Try again later.',
                        );
                    attempts.set(key, {
                        count: entry && entry.until > Date.now() ? entry.count + 1 : 1,
                        until: Date.now() + 15 * 60_000,
                    });
                    await options.auth.changePassword(
                        account,
                        token!,
                        input.current_password,
                        input.new_password,
                    );
                    attempts.delete(key);
                }
                send(response, 200, { ok: true });
                return;
            }
            if (path === '/api/logout' && request.method === 'POST') {
                options.auth.logout(token!);
                response.setHeader('Set-Cookie', cookie('', 0));
                send(response, 200, { ok: true });
                return;
            }
            if (path === '/api/workspace' && request.method === 'GET') {
                send(response, 200, options.workspace.snapshot(account));
                return;
            }
            const commandPath = path.match(/^\/api\/datasets\/([a-f0-9]{64})\/commands$/);
            if (commandPath && request.method === 'POST') {
                try {
                    send(
                        response,
                        200,
                        options.workspace.execute(
                            account,
                            commandPath[1],
                            parseCommand(await body(request)),
                        ),
                    );
                } catch (error) {
                    if (error instanceof ServiceError && error.status === 409) {
                        send(response, 409, {
                            error: { code: error.code, message: error.message },
                            snapshot: options.workspace.snapshot(account),
                        });
                        return;
                    }
                    throw error;
                }
                return;
            }
            if (
                (path === '/api/export' || path === '/api/team-export') &&
                request.method === 'GET'
            ) {
                const content =
                    path === '/api/export'
                        ? options.workspace.export(account)
                        : options.workspace.teamExport(account);
                response.setHeader('Content-Type', 'application/x-ndjson; charset=utf-8');
                response.setHeader(
                    'Content-Disposition',
                    `attachment; filename="${path === '/api/export' ? 'metadata.jsonl' : 'team-metadata.jsonl'}"`,
                );
                response.end(content);
                return;
            }
            const imagePath = path.match(/^\/api\/images\/([a-f0-9]{64})$/);
            if (imagePath && request.method === 'GET') {
                const image = options.repository.image(imagePath[1]);
                if (!image || !/^[a-f0-9]{64}\.(png|jpe?g|webp)$/.test(image.storage_name))
                    throw new ServiceError(404, 'not_found', 'Image was not found.');
                const filename = join(options.storage, image.storage_name);
                const info = await stat(filename).catch(() => null);
                if (!info?.isFile())
                    throw new ServiceError(
                        404,
                        'missing_image',
                        'The original image is unavailable.',
                    );
                response.setHeader('Content-Type', image.mime);
                response.setHeader('Content-Length', info.size);
                const stream = createReadStream(filename);
                stream.on('error', () => response.destroy());
                stream.pipe(response);
                return;
            }
            throw new ServiceError(404, 'not_found', 'Endpoint was not found.');
        } catch (error) {
            if (response.headersSent) {
                response.destroy();
                return;
            }
            if (error instanceof ServiceError)
                send(response, error.status, {
                    error: {
                        code: error.code,
                        message: error.message,
                    },
                });
            else {
                console.error(
                    'API request failed',
                    error instanceof Error ? error.message : 'Unknown error',
                );
                send(response, 500, {
                    error: {
                        code: 'internal',
                        message: 'The server could not complete this request.',
                    },
                });
            }
        }
    });
}
