import assert from 'node:assert/strict';
import test from 'node:test';
import { once } from 'node:events';
import { copyFile, mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { backup } from 'node:sqlite';
import { openDatabase } from '../src/persistence/database.ts';
import { AuthService } from '../src/auth/auth.ts';
import { importChartPf } from '../src/import/chartpf.ts';
import { importDataset } from '../src/import/importer.ts';
import { WorkspaceService } from '../src/workspace/workspace.ts';
import { SqliteWorkspaceRepository } from '../src/workspace/sqlite-workspace.ts';
import { createApi } from '../src/http.ts';

test('authenticated per-account labeling, durable retries, conflict checks, private files and exports', async () => {
    const root = await mkdtemp(join(tmpdir(), 'charter-api-'));
    const db = openDatabase(join(root, 'database.sqlite'));
    const storage = join(root, 'private-images');
    const auth = new AuthService(db);
    const repo = new SqliteWorkspaceRepository(db);
    const service = new WorkspaceService(repo);
    const server = createApi({
        auth,
        repository: repo,
        workspace: service,
        storage,
        clientOrigin: 'http://localhost:8087',
        secureCookies: false,
    });
    try {
        const admin = await auth.createInitialAdmin('admin@example.test', 'admin-test-password');
        const empty = service.snapshot(admin);
        assert.equal(empty.dataset, null);
        assert.deepEqual(empty.images, []);
        assert.deepEqual(empty.state.decisions, []);
        assert.throws(
            () => service.export(admin),
            (error) => error.code === 'no_dataset',
        );
        assert.throws(
            () => service.teamExport(admin),
            (error) => error.code === 'no_dataset',
        );
        await assert.rejects(
            auth.createInitialAdmin('second-admin@example.test', 'another-admin-password'),
            (error) => error.code === 'admin_exists',
        );
        const alice = await auth.createAccount(
            'alice@example.test',
            'alice-test-password',
            'labeler',
        );
        const bob = await auth.createAccount('bob@example.test', 'bob-test-password', 'labeler');
        const source = join(root, 'chartpf');
        const revision = 'a'.repeat(40);
        const manifest = join(source, 'manifest.jsonl');
        const originalName = 'images/01-chart.jpg';
        const gifName = 'images/02-chart.gif';
        const original = resolve('assets/samples/sales-by-region.png');
        await mkdir(join(source, 'images'), { recursive: true });
        const rows = [
            { id: 'chart-a', file_name: originalName, label: 'chart' },
            { id: 'chart-b', file_name: gifName, label: null },
        ].map((row) => JSON.stringify(row));
        await writeFile(manifest, [rows[0], rows[0]].join('\n'));
        await assert.rejects(importChartPf(db, storage, source, revision), /duplicate.*line 2/);
        await writeFile(
            manifest,
            JSON.stringify({ id: 'unsafe', file_name: 'images/../outside.png' }),
        );
        await assert.rejects(importChartPf(db, storage, source, revision), /invalid.*line 1/i);
        await writeFile(manifest, rows.join('\n'));
        await copyFile(original, join(source, originalName));
        await assert.rejects(importChartPf(db, storage, source, revision), /02-chart.gif: missing/);
        assert.equal(service.snapshot(alice).dataset, null);
        await writeFile(join(source, gifName), 'invalid');
        await assert.rejects(importChartPf(db, storage, source, revision), /02-chart.gif: invalid/);
        await writeFile(
            join(source, gifName),
            Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64'),
        );
        const imported = await importChartPf(db, storage, source, revision);
        assert.equal(imported.imported, 2);
        server.listen(0, '127.0.0.1');
        await once(server, 'listening');
        const base = `http://127.0.0.1:${server.address().port}`;
        const call = (path, token, payload, headers = {}) =>
            fetch(base + path, {
                method: payload === undefined ? 'GET' : 'POST',
                headers: {
                    ...(token ? { Authorization: `Bearer ${token}` } : {}),
                    ...(payload === undefined ? {} : { 'Content-Type': 'application/json' }),
                    ...headers,
                },
                ...(payload === undefined ? {} : { body: JSON.stringify(payload) }),
            });
        assert.equal((await call('/api/workspace')).status, 401);
        assert.equal((await call('/api/export')).status, 401);
        assert.equal(
            (await call('/api/login', null, { email: alice.email, password: 'wrong-password' }))
                .status,
            401,
        );
        const login = async (email, password) => {
            const response = await call('/api/login', null, { email, password });
            assert.equal(response.status, 200);
            assert.match(response.headers.get('set-cookie'), /HttpOnly/);
            return {
                ...(await response.json()),
                cookie: response.headers.get('set-cookie').split(';')[0],
            };
        };
        const a = await login(alice.email, 'alice-test-password');
        const b = await login(bob.email, 'bob-test-password');
        const owner = await login(admin.email, 'admin-test-password');
        const snapshot = await (await call('/api/workspace', a.token)).json();
        assert.deepEqual(snapshot.state.decisions, []);
        assert.equal(snapshot.dataset.revision, revision);
        const image = snapshot.images[0];
        assert.equal(image.file_name, originalName);
        assert.equal((await call(image.url)).status, 401);
        const privateImage = await call(image.url, a.token);
        assert.equal(privateImage.status, 200);
        assert.equal(privateImage.headers.get('cache-control'), 'no-store');
        assert.equal(privateImage.headers.get('content-type'), 'image/png');
        assert.ok((await privateImage.arrayBuffer()).byteLength > 100);
        const gif = await call(snapshot.images[1].url, a.token);
        assert.equal(gif.headers.get('content-type'), 'image/gif');
        await gif.arrayBuffer();
        const endpoint = `/api/datasets/${imported.datasetId}/commands`;
        const command = (id, revision, label, quality = false) => ({
            type: 'decision',
            operation_id: id,
            expected_revision: revision,
            decision: {
                image_id: image.id,
                label,
                high_quality: quality,
                taxonomy_id: null,
                taxonomy_version: null,
                pitfall_ids: [],
                operation_id: id,
                updated_at: '2020-01-01T00:00:00Z',
            },
        });
        const requestA = command('alice-operation-1', 0, 'chart', true);
        const requestB = command('bob-operation-1', 0, 'no_chart');
        const results = await Promise.all([
            call(endpoint, a.token, requestA),
            call(endpoint, b.token, requestB),
        ]);
        assert.deepEqual(
            results.map((r) => r.status),
            [200, 200],
        );
        const afterA = await results[0].json();
        assert.equal(afterA.state.decisions.length, 1);
        assert.notEqual(
            afterA.state.decisions[0].updated_at,
            '2020-01-01T00:00:00Z',
            'server owns timestamp',
        );
        const retried = await (await call(endpoint, a.token, requestA)).json();
        assert.equal(retried.revision, 1);
        assert.equal(db.prepare('SELECT count(*) n FROM labels').get().n, 2);
        assert.deepEqual(await importChartPf(db, storage, source, revision), imported);
        assert.equal(db.prepare('SELECT count(*) n FROM images').get().n, 2);
        assert.deepEqual(await (await call('/api/workspace', a.token)).json(), afterA);
        const conflict = await call(endpoint, a.token, command('alice-operation-2', 0, 'no_chart'));
        assert.equal(conflict.status, 409);
        assert.equal((await conflict.json()).snapshot.revision, 1);
        assert.equal(
            (
                await call(endpoint, a.token, {
                    ...requestA,
                    decision: { ...requestA.decision, label: 'no_chart', high_quality: false },
                })
            ).status,
            409,
        );
        assert.equal(
            (await call(endpoint, a.token, command('alice-operation-3', 1, 'no_chart', true)))
                .status,
            400,
        );
        assert.equal(
            (
                await call(endpoint, b.token, {
                    ...requestA,
                    expected_account_id: alice.id,
                })
            ).status,
            409,
            'cross-tab account switches cannot write to the wrong account',
        );
        const badTaxonomy = command('alice-operation-4', 1, 'chart');
        badTaxonomy.decision = {
            ...badTaxonomy.decision,
            taxonomy_id: 'lan-liu',
            taxonomy_version: '2025',
            pitfall_ids: ['lo-001'],
        };
        assert.equal((await call(endpoint, a.token, badTaxonomy)).status, 400);
        const personal = (await (await call('/api/export', a.token)).text())
            .trim()
            .split('\n')
            .map(JSON.parse);
        assert.equal(personal.length, 1);
        assert.equal(personal[0].high_quality, true);
        assert.equal((await call('/api/team-export', a.token)).status, 403);
        const team = (await (await call('/api/team-export', owner.token)).text())
            .trim()
            .split('\n')
            .map(JSON.parse);
        assert.equal(team.length, 2);
        assert.deepEqual(new Set(team.map((row) => row.account_id)), new Set([alice.id, bob.id]));
        const undo = { type: 'undo', operation_id: 'alice-undo-operation', expected_revision: 1 };
        assert.equal((await call(endpoint, a.token, undo)).status, 200);
        assert.equal((await call(endpoint, a.token, undo)).status, 200);
        assert.equal(await (await call('/api/export', a.token)).text(), '');
        assert.equal(
            (await (await call('/api/export', b.token)).text()).trim().split('\n').length,
            1,
        );
        await call(endpoint, a.token, requestA);
        assert.equal(
            await (await call('/api/export', a.token)).text(),
            '',
            'old retry does not resurrect an undone decision',
        );
        const taxonomy = {
            type: 'taxonomy',
            taxonomy_id: 'lo',
            operation_id: 'alice-taxonomy-1',
            expected_revision: 2,
        };
        assert.equal((await call(endpoint, a.token, taxonomy)).status, 200);
        const again = await login(alice.email, 'alice-test-password');
        assert.equal(
            (await (await call('/api/workspace', again.token)).json()).state.activeTaxonomy,
            'lo',
        );
        const workspaceOf = async (token) => (await call('/api/workspace', token)).json();
        const send = async (body) => (await call(endpoint, a.token, body)).json();
        const second = command('alice-rereview-1', 3, 'no_chart');
        await send(second);
        const reverted = await send({
            type: 'revert',
            image_id: image.id,
            operation_id: 'alice-revert-1',
            expected_revision: 4,
        });
        assert.deepEqual(reverted.state.rereview, [image.id]);
        assert.equal(reverted.state.decisions.length, 0);
        assert.deepEqual((await workspaceOf(a.token)).state.rereview, [image.id], 'queue persists');
        assert.deepEqual((await workspaceOf(b.token)).state.rereview, [], 'queue is per account');
        const answered = await send(command('alice-rereview-2', 5, 'chart'));
        assert.deepEqual(answered.state.rereview, []);
        assert.equal(answered.state.decisions[0].rereview, true);
        const undone = await send({
            type: 'undo',
            operation_id: 'alice-rereview-undo',
            expected_revision: 6,
        });
        assert.deepEqual(undone.state.rereview, [image.id], 'undo returns it to the queue');
        const missing = await call(endpoint, a.token, {
            type: 'revert',
            image_id: image.id,
            operation_id: 'alice-revert-missing',
            expected_revision: 7,
        });
        assert.equal(missing.status, 409, 'cannot revert an image without a decision');
        assert.equal((await call('/api/accounts')).status, 401);
        assert.equal((await call('/api/accounts', a.token)).status, 403);
        const newAccount = {
            email: 'carol@example.test',
            password: 'carol-test-password',
            role: 'labeler',
            expected_account_id: admin.id,
        };
        assert.equal(
            (
                await call('/api/accounts/create', a.token, {
                    ...newAccount,
                    expected_account_id: alice.id,
                })
            ).status,
            403,
        );
        assert.equal(
            (
                await call('/api/accounts/create', owner.token, {
                    ...newAccount,
                    expected_account_id: alice.id,
                })
            ).status,
            409,
        );
        assert.equal((await call('/api/accounts/create', owner.token, newAccount)).status, 200);
        assert.equal((await call('/api/accounts/create', owner.token, newAccount)).status, 409);
        const accountList = (await (await call('/api/accounts', owner.token)).json()).accounts;
        const carol = accountList.find((row) => row.email === newAccount.email);
        assert.equal(carol.active, true);
        assert.ok(
            accountList.every((row) => !('password_hash' in row) && !('token' in row)),
            'account list excludes secrets',
        );
        assert.equal(
            (
                await call('/api/accounts/revoke', owner.token, {
                    id: admin.id,
                    expected_account_id: admin.id,
                })
            ).status,
            400,
        );
        const c = await login(newAccount.email, newAccount.password);
        assert.equal(
            (
                await call('/api/accounts/revoke', owner.token, {
                    id: carol.id,
                    expected_account_id: admin.id,
                })
            ).status,
            200,
        );
        assert.equal(
            (await call('/api/workspace', c.token)).status,
            401,
            'revocation invalidates existing sessions',
        );
        assert.equal(
            (
                await call('/api/login', null, {
                    email: newAccount.email,
                    password: newAccount.password,
                })
            ).status,
            401,
        );
        const change = {
            current_password: 'alice-test-password',
            new_password: 'alice-updated-password',
            expected_account_id: alice.id,
        };
        assert.equal(
            (
                await call('/api/account/password', a.token, {
                    ...change,
                    current_password: 'wrong-password',
                })
            ).status,
            400,
        );
        assert.equal(
            (
                await call('/api/account/password', a.token, {
                    ...change,
                    expected_account_id: bob.id,
                })
            ).status,
            409,
        );
        assert.equal(
            (await call('/api/account/password', null, change, { Cookie: a.cookie })).status,
            403,
        );
        assert.equal((await call('/api/account/password', a.token, change)).status, 200);
        assert.equal(
            (await call('/api/workspace', a.token)).status,
            200,
            'password change keeps current session',
        );
        assert.equal(
            (await call('/api/workspace', again.token)).status,
            401,
            'password change revokes other sessions',
        );
        assert.equal(
            (
                await call('/api/login', null, {
                    email: alice.email,
                    password: change.current_password,
                })
            ).status,
            401,
        );
        await login(alice.email, change.new_password);
        const web = await call('/api/workspace', null, undefined, {
            Cookie: a.cookie,
            Origin: 'http://localhost:8087',
        });
        assert.equal(web.status, 200);
        assert.equal(
            (
                await call(endpoint, null, taxonomy, {
                    Cookie: a.cookie,
                    Origin: 'https://attacker.test',
                })
            ).status,
            403,
        );
        assert.equal((await call(endpoint, null, taxonomy, { Cookie: a.cookie })).status, 403);
        assert.equal((await call('/api/logout', a.token, {})).status, 200);
        assert.equal((await call('/api/workspace', a.token)).status, 401);
        auth.revoke(bob.email);
        assert.equal((await call('/api/workspace', b.token)).status, 401);
        const backupPath = join(root, 'backup.sqlite');
        await backup(db, backupPath);
        const restored = openDatabase(backupPath);
        try {
            assert.equal(
                new WorkspaceService(new SqliteWorkspaceRepository(restored)).snapshot(bob).state
                    .decisions.length,
                1,
                'backup restores persistent labels',
            );
        } finally {
            restored.close();
        }
    } finally {
        server.closeAllConnections();
        await new Promise((resolve) => server.close(resolve));
        db.close();
        await rm(root, { recursive: true, force: true });
    }
});

test('import rejects invalid files and changed source revisions without removing labels', async () => {
    const root = await mkdtemp(join(tmpdir(), 'charter-import-'));
    const db = openDatabase(join(root, 'db.sqlite'));
    try {
        const source = join(root, 'source');
        await mkdir(source);
        await copyFile(resolve('assets/samples/sales-by-region.png'), join(source, 'one.png'));
        await writeFile(join(source, 'invalid.png'), 'not an image');
        const input = {
            directory: source,
            source: 'private-test',
            revision: 'fixed-revision',
            name: 'Import test',
        };
        const first = await importDataset(db, join(root, 'images'), input);
        assert.equal(first.imported, 1);
        assert.equal(first.errors.length, 1);
        await copyFile(resolve('assets/samples/field-notes.png'), join(source, 'one.png'));
        await assert.rejects(importDataset(db, join(root, 'images'), input), /revision changed/);
        assert.equal(db.prepare('SELECT count(*) n FROM images').get().n, 1);
        await assert.rejects(importDataset(db, join(source, 'output'), input), /outside/);
    } finally {
        db.close();
        await rm(root, { recursive: true, force: true });
    }
});
