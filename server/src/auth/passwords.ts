import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { securityPolicy, passwordProfiles } from '../config/security.ts';
import { withPasswordWorker } from './crypto-work-queue.ts';

const policy = securityPolicy.password;
const legacy = securityPolicy.legacyPassword;
const algorithm = 'scrypt';

function derive(password: string, salt: string, options: typeof policy | typeof legacy) {
    return withPasswordWorker(
        () =>
            new Promise<Buffer>((resolve, reject) =>
                scrypt(password, salt, options.keyBytes, options, (error, value) =>
                    error ? reject(error) : resolve(value),
                ),
            ),
    );
}

export async function hashPassword(password: string) {
    const salt = randomBytes(policy.saltBytes).toString('hex');
    const hash = await derive(password, salt, policy);
    return [algorithm, policy.N, policy.r, policy.p, salt, hash.toString('hex')].join('$');
}

export async function verifyPassword(password: string, encoded: string) {
    const old = encoded.includes(':');
    const parts = old ? encoded.split(':') : encoded.split('$');
    const salt = old ? parts[0] : parts[4];
    const hash = old ? parts[1] : parts[5];
    const profile =
        old && parts.length === 2
            ? legacy
            : parts.length === 6 && parts[0] === algorithm
              ? Object.values(passwordProfiles).find(
                    (profile) =>
                        profile.N === Number(parts[1]) &&
                        profile.r === Number(parts[2]) &&
                        profile.p === Number(parts[3]),
                )
              : undefined;
    if (
        !profile ||
        !salt ||
        !new RegExp(`^[a-f0-9]{${profile.saltBytes * 2}}$`).test(salt) ||
        !hash ||
        !new RegExp(`^[a-f0-9]{${profile.keyBytes * 2}}$`).test(hash)
    )
        return { valid: false, needsUpgrade: false };
    const actual = await derive(password, salt, profile);
    return {
        valid: timingSafeEqual(Buffer.from(hash, 'hex'), actual),
        needsUpgrade: old || profile !== policy,
    };
}

// Unknown accounts pay the current verification cost too; this is not a usable password hash.
export const dummyPasswordHash = [
    algorithm,
    policy.N,
    policy.r,
    policy.p,
    '0'.repeat(policy.saltBytes * 2),
    '0'.repeat(policy.keyBytes * 2),
].join('$');
