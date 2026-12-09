import { apiPaths } from '@/domain/api-paths';

export type ServerStatus =
    { state: 'checking' } | { state: 'up'; latencyMs: number } | { state: 'down' };

export const checking: ServerStatus = { state: 'checking' };
const timeoutMs = 4_000;

/** Asks the server's health endpoint whether it is up and how long the answer took. */
export async function checkServer(url: string): Promise<ServerStatus> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const started = Date.now();
    try {
        const response = await fetch(`${url}${apiPaths.health}`, { signal: controller.signal });
        const body: unknown = await response.json();
        const healthy = response.ok && (body as { ok?: unknown } | null)?.ok === true;
        return healthy ? { state: 'up', latencyMs: Date.now() - started } : { state: 'down' };
    } catch {
        return { state: 'down' };
    } finally {
        clearTimeout(timer);
    }
}
