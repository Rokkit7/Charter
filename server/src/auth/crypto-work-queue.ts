import { securityPolicy } from '../config/security.ts';
import { ServiceError } from '../errors.ts';
import { serverCopy } from '../content/en.ts';

let active = 0;
const waiting: (() => void)[] = [];
/** Bound memory-intensive authentication work independently of Node's global thread-pool size. */
export async function withPasswordWorker<T>(work: () => Promise<T>): Promise<T> {
    if (active >= securityPolicy.hashing.concurrency) {
        if (waiting.length >= securityPolicy.hashing.queueLimit)
            throw new ServiceError(503, 'busy', serverCopy.passwordServiceBusy);
        await new Promise<void>((resolve) => waiting.push(resolve));
    }
    active++;
    try {
        return await work();
    } finally {
        active--;
        waiting.shift()?.();
    }
}
