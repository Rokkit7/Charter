import { createHash, randomBytes, randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import type { DatabaseSync } from 'node:sqlite';
import type { Account } from '../../src/domain/workspace.ts';
import type { ManagedAccount, NewAccount } from '../../src/domain/accounts.ts';
import { requireValue, ServiceError } from './errors.ts';

const derive = promisify(scrypt);
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');
type AccountRow = Account & { active: number; password_hash: string };

export class AuthService {
    private db: DatabaseSync;

    constructor(db: DatabaseSync) {
        this.db = db;
    }

    async createAccount(email: string, password: string, role: Account['role']) {
        email = email.trim().toLowerCase();
        requireValue(
            /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254,
            'A valid email is required.',
        );
        requireValue(
            password.length >= 12 && password.length <= 256,
            'Password must contain 12–256 characters.',
        );
        requireValue(role === 'admin' || role === 'labeler', 'Invalid account role.');
        const salt = randomBytes(16).toString('hex');
        const hash = ((await derive(password, salt, 64)) as Buffer).toString('hex');
        const account = { id: randomUUID(), email, role };
        try {
            this.db
                .prepare('INSERT INTO accounts(id,email,password_hash,role) VALUES(?,?,?,?)')
                .run(account.id, email, `${salt}:${hash}`, role);
        } catch (error) {
            if (this.db.prepare('SELECT id FROM accounts WHERE email=?').get(email))
                throw new ServiceError(
                    409,
                    'account_exists',
                    'An account with this email already exists.',
                );
            throw error;
        }
        return account;
    }

    async login(email: string, password: string) {
        const row = this.db
            .prepare('SELECT * FROM accounts WHERE email=?')
            .get(email.trim().toLowerCase()) as AccountRow | undefined;
        // Derive even for an unknown email to avoid a fast account-enumeration path.
        const [salt, stored] = (row?.password_hash ?? `${'0'.repeat(32)}:${'0'.repeat(128)}`).split(
            ':',
        );
        const actual = (await derive(password, salt, 64)) as Buffer;
        if (!row?.active || !timingSafeEqual(Buffer.from(stored, 'hex'), actual))
            throw new ServiceError(401, 'credentials', 'Email or password is incorrect.');
        const token = randomBytes(32).toString('base64url');
        this.db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(Date.now());
        this.db
            .prepare('INSERT INTO sessions VALUES(?,?,?)')
            .run(tokenHash(token), row.id, Date.now() + 7 * 86400_000);
        return { token, account: { id: row.id, email: row.email, role: row.role } };
    }

    authenticate(token: string | undefined): Account {
        const row = token
            ? (this.db
                  .prepare(
                      'SELECT a.id,a.email,a.role FROM sessions s JOIN accounts a ON a.id=s.account_id WHERE s.token_hash=? AND s.expires_at>? AND a.active=1',
                  )
                  .get(tokenHash(token), Date.now()) as Account | undefined)
            : undefined;
        if (!row) throw new ServiceError(401, 'unauthorized', 'Sign in to open your workspace.');
        return row;
    }

    logout(token: string) {
        this.db.prepare('DELETE FROM sessions WHERE token_hash=?').run(tokenHash(token));
    }

    listAccounts(actor: Account): ManagedAccount[] {
        this.requireAdmin(actor);
        const rows = this.db
            .prepare('SELECT id,email,role,active FROM accounts ORDER BY email')
            .all() as (Account & {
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
        requireValue(actor.id !== id, 'You cannot revoke your own account.');
        const row = this.db.prepare('SELECT email FROM accounts WHERE id=?').get(id) as
            { email: string } | undefined;
        if (!row) throw new ServiceError(404, 'not_found', 'Account was not found.');
        this.revoke(row.email);
    }

    async changePassword(
        account: Account,
        token: string,
        currentPassword: string,
        newPassword: string,
    ) {
        requireValue(
            newPassword.length >= 12 && newPassword.length <= 256,
            'Password must contain 12–256 characters.',
        );
        requireValue(currentPassword !== newPassword, 'Choose a different password.');
        const row = this.db
            .prepare('SELECT password_hash FROM accounts WHERE id=? AND active=1')
            .get(account.id) as
            | {
                  password_hash: string;
              }
            | undefined;
        if (!row) throw new ServiceError(401, 'unauthorized', 'Sign in again.');
        const [salt, stored] = row.password_hash.split(':');
        const actual = (await derive(currentPassword, salt, 64)) as Buffer;
        if (!timingSafeEqual(Buffer.from(stored, 'hex'), actual))
            throw new ServiceError(400, 'credentials', 'Current password is incorrect.');
        const nextSalt = randomBytes(16).toString('hex');
        const nextHash = ((await derive(newPassword, nextSalt, 64)) as Buffer).toString('hex');
        this.db.exec('BEGIN IMMEDIATE');
        try {
            const result = this.db
                .prepare(
                    'UPDATE accounts SET password_hash=? WHERE id=? AND password_hash=? AND active=1',
                )
                .run(`${nextSalt}:${nextHash}`, account.id, row.password_hash);
            if (result.changes !== 1)
                throw new ServiceError(
                    409,
                    'account_changed',
                    'Account changed. Sign in again before updating the password.',
                );
            this.db
                .prepare('DELETE FROM sessions WHERE account_id=? AND token_hash<>?')
                .run(account.id, tokenHash(token));
            this.db.exec('COMMIT');
        } catch (error) {
            this.db.exec('ROLLBACK');
            throw error;
        }
    }

    revoke(email: string) {
        const row = this.db
            .prepare('SELECT id FROM accounts WHERE email=?')
            .get(email.trim().toLowerCase()) as
            | {
                  id: string;
              }
            | undefined;
        requireValue(row, 'Account was not found.');
        this.db.prepare('UPDATE accounts SET active=0 WHERE id=?').run(row.id);
        this.db.prepare('DELETE FROM sessions WHERE account_id=?').run(row.id);
    }

    private requireAdmin(actor: Account) {
        if (actor.role !== 'admin')
            throw new ServiceError(
                403,
                'forbidden',
                'Only administrators can manage team accounts.',
            );
    }
}
