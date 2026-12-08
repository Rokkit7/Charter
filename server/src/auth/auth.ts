import { accountPolicy } from '../../../src/config/account-policy.ts';
import { defaultTaxonomyId } from '../../../src/domain/taxonomy.ts';
import { securityPolicy } from '../config/security.ts';
import { hashPassword, verifyPassword, dummyPasswordHash } from './passwords.ts';
import { serverCopy } from '../content/en.ts';
import { sql } from '../persistence/sql.ts';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import type { Account } from '../../../src/domain/workspace.ts';
import type { ManagedAccount, NewAccount } from '../../../src/domain/accounts.ts';
import { requireValue, ServiceError } from '../errors.ts';

const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
type AccountRow = Account & { active: number; password_hash: string };

export class AuthService {
    private db: DatabaseSync;

    constructor(db: DatabaseSync) {
        this.db = db;
    }

    async createInitialAdmin(email: string, password: string) {
        if (this.db.prepare(sql.activeAdministrator).get())
            throw new ServiceError(
                409,
                'admin_exists',
                serverCopy.anActiveAdministratorAlreadyExistsSign,
            );
        return this.createAccount(email, password, 'admin', true);
    }

    async createAccount(
        email: string,
        password: string,
        role: Account['role'],
        initialAdminOnly = false,
    ) {
        email = email.trim().toLowerCase();
        requireValue(
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
                email.length <= accountPolicy.emailMaxLength,
            serverCopy.aValidEmailIsRequired,
        );
        requireValue(
            password.length >= accountPolicy.passwordMinLength &&
                password.length <= accountPolicy.passwordMaxLength,
            serverCopy.passwordMustContain12256Characters,
        );
        requireValue(role === 'admin' || role === 'labeler', serverCopy.invalidAccountRole);
        const encoded = await hashPassword(password);
        const account = { id: randomUUID(), email, role };
        try {
            const created = this.db
                .prepare(initialAdminOnly ? sql.createInitialAdmin : sql.createAccount)
                .run(account.id, email, encoded, role, defaultTaxonomyId);
            if (created.changes !== 1)
                throw new ServiceError(
                    409,
                    'admin_exists',
                    serverCopy.anActiveAdministratorAlreadyExistsSign,
                );
        } catch (error) {
            if (this.db.prepare(sql.accountIdByEmail).get(email))
                throw new ServiceError(
                    409,
                    'account_exists',
                    serverCopy.anAccountWithThisEmailAlready,
                );
            throw error;
        }
        return account;
    }

    async login(email: string, password: string) {
        const row = this.db.prepare(sql.credentialsByEmail).get(email.trim().toLowerCase()) as
            AccountRow | undefined;
        const verification = await verifyPassword(
            password,
            row?.password_hash ?? dummyPasswordHash,
        );
        if (!row?.active || !verification.valid)
            throw new ServiceError(401, 'credentials', serverCopy.emailOrPasswordIsIncorrect);
        if (verification.needsUpgrade) {
            const upgraded = await hashPassword(password);
            const result = this.db
                .prepare(sql.upgradePasswordHash)
                .run(upgraded, row.id, row.password_hash);
            if (result.changes !== 1)
                throw new ServiceError(401, 'credentials', serverCopy.emailOrPasswordIsIncorrect);
            row.password_hash = upgraded;
        }
        const token = randomBytes(securityPolicy.session.tokenBytes).toString('base64url');
        this.db.prepare(sql.deleteExpiredSessions).run(Date.now());
        const issued = this.db
            .prepare(sql.issueSession)
            .run(
                tokenHash(token),
                Date.now() + securityPolicy.session.lifetimeMs,
                row.id,
                row.password_hash,
            );
        if (issued.changes !== 1)
            throw new ServiceError(401, 'credentials', serverCopy.emailOrPasswordIsIncorrect);
        return { token, account: { id: row.id, email: row.email, role: row.role } };
    }

    authenticate(token: string | undefined): Account {
        const row = token
            ? (this.db.prepare(sql.authenticatedAccount).get(tokenHash(token), Date.now()) as
                  Account | undefined)
            : undefined;
        if (!row) throw new ServiceError(401, 'unauthorized', serverCopy.signInToOpenYourWorkspace);
        return row;
    }

    logout(token: string) {
        this.db.prepare(sql.deleteSession).run(tokenHash(token));
    }

    listAccounts(actor: Account): ManagedAccount[] {
        this.requireAdmin(actor);
        const rows = this.db.prepare(sql.listAccounts).all() as (Account & {
            active: number;
        })[];
        return rows.map((row) => ({ ...row, active: row.active === 1 }));
    }

    async provision(actor: Account, input: NewAccount) {
        this.requireAdmin(actor);
        await this.createAccount(input.email, input.password, input.role);
    }

    revokeAccount(actor: Account, id: string) {
        this.requireAdmin(actor);
        requireValue(actor.id !== id, serverCopy.youCannotRevokeYourOwnAccount);
        const row = this.db.prepare(sql.accountEmailById).get(id) as { email: string } | undefined;
        if (!row) throw new ServiceError(404, 'not_found', serverCopy.accountWasNotFound);
        this.revoke(row.email);
    }

    async changePassword(
        account: Account,
        token: string,
        currentPassword: string,
        newPassword: string,
    ) {
        requireValue(
            newPassword.length >= accountPolicy.passwordMinLength &&
                newPassword.length <= accountPolicy.passwordMaxLength,
            serverCopy.passwordMustContain12256Characters,
        );
        requireValue(currentPassword !== newPassword, serverCopy.chooseADifferentPassword);
        const row = this.db.prepare(sql.activePasswordHash).get(account.id) as
            | {
                  password_hash: string;
              }
            | undefined;
        if (!row) throw new ServiceError(401, 'unauthorized', serverCopy.signInAgain);
        if (!(await verifyPassword(currentPassword, row.password_hash)).valid)
            throw new ServiceError(400, 'credentials', serverCopy.currentPasswordIsIncorrect);
        await this.replacePassword(account.id, row.password_hash, newPassword, tokenHash(token));
    }

    async resetAdminPassword(email: string, newPassword: string) {
        requireValue(
            newPassword.length >= accountPolicy.passwordMinLength &&
                newPassword.length <= accountPolicy.passwordMaxLength,
            serverCopy.passwordMustContain12256Characters,
        );
        const row = this.db.prepare(sql.credentialsByEmail).get(email.trim().toLowerCase()) as
            AccountRow | undefined;
        if (!row?.active || row.role !== 'admin')
            throw new ServiceError(404, 'not_found', serverCopy.activeAdminWasNotFound);
        await this.replacePassword(row.id, row.password_hash, newPassword);
        return row.email;
    }

    private async replacePassword(
        accountId: string,
        currentHash: string,
        newPassword: string,
        keepSessionHash?: string,
    ) {
        const encoded = await hashPassword(newPassword);
        this.db.exec(sql.beginTransaction);
        try {
            const result = this.db
                .prepare(sql.replacePasswordHash)
                .run(encoded, accountId, currentHash);
            if (result.changes !== 1)
                throw new ServiceError(
                    409,
                    'account_changed',
                    serverCopy.accountChangedSignInAgainBefore,
                );
            if (keepSessionHash)
                this.db.prepare(sql.deleteOtherSessions).run(accountId, keepSessionHash);
            else this.db.prepare(sql.deleteAccountSessions).run(accountId);
            this.db.exec(sql.commitTransaction);
        } catch (error) {
            this.db.exec(sql.rollbackTransaction);
            throw error;
        }
    }

    revoke(email: string) {
        const row = this.db.prepare(sql.accountIdByEmail).get(email.trim().toLowerCase()) as
            | {
                  id: string;
              }
            | undefined;
        requireValue(row, serverCopy.accountWasNotFound);
        this.db.prepare(sql.deactivateAccount).run(row.id);
        this.db.prepare(sql.deleteAccountSessions).run(row.id);
    }

    private requireAdmin(actor: Account) {
        if (actor.role !== 'admin')
            throw new ServiceError(
                403,
                'forbidden',
                serverCopy.onlyAdministratorsCanManageTeamAccounts,
            );
    }
}
