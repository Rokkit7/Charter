import type { IncomingMessage } from 'node:http';

const SESSION_COOKIE = 'charter_session';
const BEARER_PATTERN = /^Bearer ([\w-]{40,100})$/;

export type Credentials = {
    /** Explicit token sent by native clients. */
    bearer?: string;
    /** Token from the browser session cookie. */
    sessionCookie?: string;
    /** The bearer token wins over the cookie. */
    token?: string;
};

export function readCredentials(request: IncomingMessage): Credentials {
    const bearer = request.headers.authorization?.match(BEARER_PATTERN)?.[1];
    const sessionCookie = readSessionCookie(request);

    return {
        bearer,
        sessionCookie,
        token: bearer ?? sessionCookie,
    };
}

/** Builds the Set-Cookie value; a zero lifetime clears the cookie. */
export function sessionCookieHeader(token: string, maxAgeSeconds: number, secure: boolean) {
    const attributes = ['Path=/api', 'HttpOnly', 'SameSite=Lax', `Max-Age=${maxAgeSeconds}`];

    if (secure) attributes.push('Secure');

    return `${SESSION_COOKIE}=${token}; ${attributes.join('; ')}`;
}

function readSessionCookie(request: IncomingMessage) {
    const prefix = `${SESSION_COOKIE}=`;
    return request.headers.cookie
        ?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(prefix))
        ?.slice(prefix.length);
}
