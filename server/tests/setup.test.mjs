import assert from 'node:assert/strict';
import test from 'node:test';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const exec = promisify(execFile);
test('first-admin setup creates no dataset and refuses to reset existing access', async () => {
    const directory = await mkdtemp(join(tmpdir(), 'charter-setup-'));
    const env = { ...process.env, CHARTER_DATA_DIR: directory };
    const cli = resolve('server/src/cli.ts');
    const run = (...args) =>
        exec(process.execPath, ['--experimental-strip-types', cli, ...args], { env });
    try {
        const initial = await run('setup', 'owner@example.test');
        assert.match(initial.stdout, /Administrator created: owner@example.test/);
        assert.match(initial.stdout, /Initial password: [\w-]{24}/);
        const status = JSON.parse((await run('status')).stdout);
        assert.deepEqual(status, {
            accounts: [{ email: 'owner@example.test', role: 'admin', active: 1 }],
            dataset: null,
        });
        await assert.rejects(run('setup', 'other@example.test'), (error) =>
            /active administrator already exists/.test(error.stderr),
        );
        assert.deepEqual(JSON.parse((await run('status')).stdout), status);
    } finally {
        await rm(directory, { recursive: true, force: true });
    }
});
