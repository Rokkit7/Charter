import { securityPolicy } from '../config/security.ts';
import { serverCopy } from '../content/en.ts';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { requireValue, ServiceError } from '../errors.ts';

export async function body(request: IncomingMessage) {
    if (!request.headers['content-type']?.startsWith('application/json'))
        throw new ServiceError(415, 'content_type', serverCopy.jSONIsRequired);
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > securityPolicy.requests.maxJsonBytes)
            throw new ServiceError(413, 'too_large', serverCopy.requestIsTooLarge);
        chunks.push(Buffer.from(chunk));
    }
    try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        requireValue(
            value && typeof value === 'object' && !Array.isArray(value),
            serverCopy.aJSONObjectIsRequired,
        );
        return value as Record<string, unknown>;
    } catch {
        throw new ServiceError(400, 'json', serverCopy.invalidJSON);
    }
}

export function send(response: ServerResponse, status: number, value: unknown) {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(value));
}
