// Add a new profile when increasing cost; retain old profiles so existing hashes can be verified.
export const passwordProfiles = {
    v1: { N: 32768, r: 8, p: 3, maxmem: 64 * 1024 * 1024, saltBytes: 16, keyBytes: 64 },
} as const;
export const securityPolicy = {
    requests: {
        maxJsonBytes: 64 * 1024,
        attempts: 10,
        windowMs: 15 * 60 * 1000,
        cleanupThreshold: 1000,
        maxBuckets: 2000,
    },
    password: passwordProfiles.v1,
    legacyPassword: { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024, saltBytes: 16, keyBytes: 64 },
    hashing: { concurrency: 2, queueLimit: 32 },
    session: { tokenBytes: 32, lifetimeMs: 7 * 24 * 60 * 60 * 1000 },
    setup: {
        passwordBytes: 18,
    },
} as const;
