import { resolve } from 'node:path';

export function config() {
    const root = resolve(process.env.CHARTER_DATA_DIR ?? '.charter-server');
    return {
        root,
        database: resolve(root, 'charter.sqlite'),
        storage: resolve(root, 'images'),
        host: process.env.CHARTER_HOST ?? '127.0.0.1',
        port: Number(process.env.CHARTER_PORT ?? 8090),
        clientOrigin: process.env.CHARTER_CLIENT_ORIGIN ?? 'http://localhost:8087',
        secureCookies: process.env.NODE_ENV === 'production',
        allowLocalOrigins: process.env.NODE_ENV !== 'production',
    };
}
