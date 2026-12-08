import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { AuthService } from '../src/auth/auth.ts';
import { openDatabase } from '../src/persistence/database.ts';
import { SqliteWorkspaceRepository } from '../src/workspace/sqlite-workspace.ts';
import { WorkspaceService } from '../src/workspace/workspace.ts';

const exec = promisify(execFile);
const cli = resolve('server/src/cli.ts');
const run = (directory, ...args) =>
    exec(process.execPath, ['--experimental-strip-types', cli, ...args], {
        env: { ...process.env, CHARTER_DATA_DIR: directory },
    });

test('first-admin setup creates no dataset and refuses to reset existing access', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'charter-setup-'));
    try {
        const initial = await run(directory, 'setup', 'owner@example.test');
        assert.match(initial.stdout, /Administrator created: owner@example.test/);
        assert.match(initial.stdout, /Initial password: [\w-]{24}/);
        const status = JSON.parse((await run(directory, 'status')).stdout);
        assert.deepEqual(status, {
            accounts: [{ email: 'owner@example.test', role: 'admin', active: 1 }],
            dataset: null,
        });
        await assert.rejects(run(directory, 'setup', 'other@example.test'), (error) =>
            /active administrator already exists/.test(error.stderr),
        );
        assert.deepEqual(JSON.parse((await run(directory, 'status')).stdout), status);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});

test('CLI resets an active admin in place and revokes only that account’s sessions', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'charter-admin-reset-'));
    const db = openDatabase(join(directory, 'charter.sqlite'));
    const reset = (...args) => run(directory, 'reset-admin-password', ...args);
    try {
        const auth = new AuthService(db);
        const workspace = new WorkspaceService(new SqliteWorkspaceRepository(db));
        const oldPassword = 'original-test-password';
        const admin = await auth.createInitialAdmin('admin@example.test', oldPassword);
        const labeler = await auth.createAccount('labeler@example.test', oldPassword, 'labeler');
        const revoked = await auth.createAccount('revoked@example.test', oldPassword, 'admin');
        auth.revoke(revoked.email);

        await run(directory, 'import', 'assets/samples', 'test-samples', '1', 'Test samples');
        const snapshot = workspace.snapshot(admin);
        const operationId = 'admin-reset-test-decision';
        workspace.execute(admin, snapshot.dataset.id, {
            type: 'decision',
            operation_id: operationId,
            expected_revision: snapshot.revision,
            decision: {
                image_id: snapshot.images[0].id,
                label: 'chart',
                high_quality: true,
                taxonomy_id: null,
                taxonomy_version: null,
                pitfall_ids: [],
                operation_id: operationId,
                updated_at: new Date().toISOString(),
            },
        });
        const before = workspace.snapshot(admin);
        const exported = workspace.export(admin);
        const first = await auth.login(admin.email, oldPassword);
        const second = await auth.login(admin.email, oldPassword);
        const other = await auth.login(labeler.email, oldPassword);

        await assert.rejects(reset(), { stderr: /Usage: reset-admin-password <admin-email>/ });
        for (const email of [labeler.email, revoked.email, 'missing@example.test'])
            await assert.rejects(reset(email), { stderr: /No active administrator/ });

        const { stdout } = await reset(' ADMIN@EXAMPLE.TEST ');
        assert.match(stdout, /Password reset for admin@example.test/);
        const password = stdout.match(/Initial password: ([\w-]{24})/)?.[1];
        assert.ok(password);
        assert.throws(() => auth.authenticate(first.token), { code: 'unauthorized' });
        assert.throws(() => auth.authenticate(second.token), { code: 'unauthorized' });
        assert.deepEqual({ ...auth.authenticate(other.token) }, labeler);
        await assert.rejects(auth.login(admin.email, oldPassword), { code: 'credentials' });

        const signedIn = await auth.login(admin.email, password);
        assert.deepEqual(signedIn.account, admin);
        assert.deepEqual(workspace.snapshot(signedIn.account), before);
        assert.equal(workspace.export(signedIn.account), exported);
    } finally {
        db.close();
        await rm(directory, { recursive: true, force: true });
    }
});
