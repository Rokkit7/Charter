import { accountPolicy } from '../../../src/config/account-policy.ts';
import { serverCopy } from '../content/en.ts';
import { requireValue } from '../errors.ts';
import type { NewAccount } from '../../../src/domain/accounts.ts';

type JsonObject = Record<string, unknown>;

export function parseLogin(input: JsonObject) {
    requireValue(
        typeof input.email === 'string' &&
            input.email.length <= accountPolicy.emailMaxLength &&
            typeof input.password === 'string' &&
            input.password.length <= accountPolicy.passwordMaxLength,
        serverCopy.emailAndPasswordAreRequired,
    );
    return { email: input.email, password: input.password };
}

export function parseNewAccount(input: JsonObject) {
    requireValue(
        typeof input.email === 'string' &&
            typeof input.password === 'string' &&
            (input.role === 'admin' || input.role === 'labeler'),
        serverCopy.emailPasswordAndRoleAreRequired,
    );
    return { email: input.email, password: input.password, role: input.role as NewAccount['role'] };
}

export function parseAccountId(input: JsonObject) {
    requireValue(typeof input.id === 'string', serverCopy.anAccountIDIsRequired);
    return input.id;
}

export function parsePasswordChange(input: JsonObject) {
    requireValue(
        typeof input.current_password === 'string' &&
            input.current_password.length <= accountPolicy.passwordMaxLength &&
            typeof input.new_password === 'string',
        serverCopy.currentAndNewPasswordsAreRequired,
    );
    return { currentPassword: input.current_password, newPassword: input.new_password };
}
