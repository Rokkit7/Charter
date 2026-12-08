import { securityPolicy } from '../config/security.ts';
import { ServiceError } from '../errors.ts';

type Attempt = { count: number; until: number };

/** In-memory throttle for credential checks. A successful attempt clears its key. */
export class AttemptLimiter {
    private readonly attempts = new Map<string, Attempt>();

    /** Refuses new keys while too many distinct callers are being tracked. */
    rejectWhenSaturated(key: string, message: string) {
        this.pruneExpired();
        if (this.isSaturated && !this.attempts.has(key)) throw rateLimited(message);
    }

    /** Counts an attempt for the key, or refuses it when the window's allowance is used up. */
    register(key: string, message: string) {
        this.pruneExpired();
        const active = this.activeAttempt(key);
        if (active && active.count >= securityPolicy.requests.attempts) throw rateLimited(message);
        this.attempts.set(key, {
            count: (active?.count ?? 0) + 1,
            until: Date.now() + securityPolicy.requests.windowMs,
        });
    }

    clear(key: string) {
        this.attempts.delete(key);
    }

    private get isSaturated() {
        return this.attempts.size >= securityPolicy.requests.maxBuckets;
    }

    private activeAttempt(key: string) {
        const attempt = this.attempts.get(key);
        return attempt && attempt.until > Date.now() ? attempt : undefined;
    }

    private pruneExpired() {
        if (this.attempts.size <= securityPolicy.requests.cleanupThreshold) return;
        for (const [key, attempt] of this.attempts)
            if (attempt.until < Date.now()) this.attempts.delete(key);
    }
}

const rateLimited = (message: string) => new ServiceError(429, 'rate_limit', message);
