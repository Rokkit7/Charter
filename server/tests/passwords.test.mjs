import test from 'node:test';
import assert from 'node:assert/strict';
import { scryptSync } from 'node:crypto';
import { hashPassword, verifyPassword } from '../src/auth/passwords.ts';
import { AuthService } from '../src/auth/auth.ts';
import { openDatabase } from '../src/persistence/database.ts';

test('password hashes are salted, versioned, and support legacy account upgrades', async () => {
    const password = 'private-user-password';
    const first = await hashPassword(password),
        second = await hashPassword(password);
    assert.notEqual(first, second, 'unique salts for the same password');
    assert.match(first, /^scrypt\$/);
    assert.ok(!first.includes(password));
    assert.equal((await verifyPassword(password, first)).valid, true);
    assert.equal((await verifyPassword('incorrect-password', first)).valid, false);
    assert.equal((await verifyPassword(password, 'malformed-hash')).valid, false);
    const db = openDatabase(':memory:');
    try {
        const salt = 'ab'.repeat(16);
        const legacy = salt + ':' + scryptSync(password, salt, 64).toString('hex');
        db.prepare('INSERT INTO accounts(id,email,password_hash,role) VALUES(?,?,?,?)').run(
            'legacy-user',
            'legacy@example.test',
            legacy,
            'labeler',
        );
        const auth = new AuthService(db);
        await assert.rejects(auth.login('legacy@example.test', 'wrong-password'));
        assert.equal(
            db.prepare('SELECT password_hash FROM accounts WHERE id=?').get('legacy-user')
                .password_hash,
            legacy,
            'failed login never migrates',
        );
        const session = await auth.login('legacy@example.test', password);
        assert.equal(auth.authenticate(session.token).id, 'legacy-user');
        const upgraded = db
            .prepare('SELECT password_hash FROM accounts WHERE id=?')
            .get('legacy-user').password_hash;
        assert.match(upgraded, /^scrypt\$/);
        assert.equal((await verifyPassword(password, upgraded)).valid, true);
        assert.ok(
            !JSON.stringify(
                auth.listAccounts({ id: 'owner', email: 'owner@example.test', role: 'admin' }),
            ).includes(upgraded),
        );
    } finally {
        db.close();
    }
});
