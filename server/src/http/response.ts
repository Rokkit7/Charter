import type { IncomingMessage, ServerResponse } from 'node:http';
import { requireValue, ServiceError } from '../errors.ts';

export async function body(request: IncomingMessage) {
    if (!request.headers['content-type']?.startsWith('application/json'))
        throw new ServiceError(415, 'content_type', 'JSON is required.');
    const chunks: Buffer[] = [];
    let size = 0;
    for await (const chunk of request) {
        size += chunk.length;
        if (size > 64 * 1024) throw new ServiceError(413, 'too_large', 'Request is too large.');
        chunks.push(Buffer.from(chunk));
    }
    try {
        const value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        requireValue(
            value && typeof value === 'object' && !Array.isArray(value),
            'A JSON object is required.',
        );
        return value as Record<string, unknown>;
    } catch {
        throw new ServiceError(400, 'json', 'Invalid JSON.');
    }
}

export function send(response: ServerResponse, status: number, value: unknown) {
    response.statusCode = status;
    response.setHeader('Content-Type', 'application/json; charset=utf-8');
    response.end(JSON.stringify(value));
}
