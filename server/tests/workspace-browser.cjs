const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

(async () => {
    const { openDatabase } = await import('../src/database.ts');
    const { AuthService } = await import('../src/auth.ts');
    const { WorkspaceService } = await import('../src/workspace.ts');
    const { SqliteWorkspaceRepository } = await import('../src/sqlite-workspace.ts');
    const { createApi } = await import('../src/http.ts');
    const { importDataset } = await import('../src/importer.ts');
    const root = await mkdtemp(join(tmpdir(), 'charter-workspace-browser-'));
    const db = openDatabase(join(root, 'db.sqlite'));
    const storage = join(root, 'images');
    const auth = new AuthService(db);
    const repository = new SqliteWorkspaceRepository(db);
    const workspace = new WorkspaceService(repository);
    const client = process.env.CHARTER_URL || 'http://localhost:8087';
    const api = createApi({
        auth,
        repository,
        workspace,
        storage,
        clientOrigin: new URL(client).origin,
        secureCookies: false,
    });
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const alice = await auth.createAccount(
            'alice@charter.test',
            'alice-browser-password',
            'labeler',
        );
        const bob = await auth.createAccount('bob@charter.test', 'bob-browser-password', 'labeler');
        await auth.createAccount('admin@charter.test', 'admin-browser-password', 'admin');
        await importDataset(db, storage, {
            directory: resolve('assets/samples'),
            source: 'browser-test',
            revision: '1',
            name: 'Private browser dataset',
        });
        api.listen(0, '127.0.0.1');
        await once(api, 'listening');
        const url = `http://localhost:${api.address().port}`;
        const errors = [];

        async function signIn(email, password) {
            const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
            const page = await context.newPage();
            page.on('pageerror', (error) => errors.push(error.message));
            await page.goto(client);
            await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
            await page.getByRole('textbox', { name: 'Server URL' }).fill(url);
            await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
            await page.getByLabel('Password', { exact: true }).fill(password);
            await page.getByRole('button', { name: 'Sign in', exact: true }).click();
            await page.waitForURL((path) => path.pathname === '/');
            await page.waitForFunction(() =>
                [...document.querySelectorAll('[aria-label="Chart"]')].some(
                    (el) =>
                        el.getClientRects().length && el.getAttribute('aria-disabled') !== 'true',
                ),
            );
            await page.getByRole('button', { name: 'Dismiss notification' }).click();
            await page.getByTestId('toast').waitFor({ state: 'detached' });
            assert.equal(
                await page.evaluate(() => localStorage.getItem('charter-session')),
                null,
                'browser does not store bearer tokens',
            );
            return page;
        }

        const a = await signIn(alice.email, 'alice-browser-password');
        const firstImage = workspace.snapshot(alice).images[0].id;
        const actionsBefore = await a
            .getByRole('button', { name: 'No Chart', exact: true })
            .boundingBox();
        await a.route('**/commands', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 600));
            await route.continue();
        });
        await a.getByRole('button', { name: 'Chart', exact: true }).click();
        await a.getByTestId('save-indicator').waitFor();
        const actionsDuring = await a
            .getByRole('button', { name: 'No Chart', exact: true })
            .boundingBox();
        assert.equal(actionsDuring.y, actionsBefore.y, 'saving never shifts the action row');
        assert.equal(
            await a.getByTestId('main-workspace').getByText('Saving…', { exact: true }).count(),
            0,
        );
        await a.evaluate(() => {
            window.progressSamples = [];
            window.progressTimer = setInterval(
                () =>
                    window.progressSamples.push(
                        new DOMMatrix(
                            getComputedStyle(
                                document.querySelector('[data-testid="progress-fill"]'),
                            ).transform,
                        ).a,
                    ),
                16,
            );
        });
        await a.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '1',
        );
        await a.getByTestId('progress-percent').filter({ hasText: '13%' }).waitFor();
        assert.ok(
            await a.evaluate(() => {
                clearInterval(window.progressTimer);
                return window.progressSamples.some((value) => value > 0.001 && value < 0.12);
            }),
            'progress interpolates through intermediate values',
        );
        await a.unroute('**/commands');
        assert.equal(workspace.snapshot(alice).state.decisions.length, 1);
        assert.equal(await a.getByTestId('toast').count(), 0, 'Chart does not toast');
        const b = await signIn(bob.email, 'bob-browser-password');
        await b.getByRole('button', { name: 'No Chart', exact: true }).click();
        await b.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '1',
        );
        assert.equal(workspace.snapshot(bob).state.decisions[0].image_id, firstImage);
        assert.equal(workspace.snapshot(bob).state.decisions[0].label, 'no_chart');
        assert.equal(await b.getByTestId('toast').count(), 0, 'No Chart does not toast');
        const secondDevice = await signIn(alice.email, 'alice-browser-password');
        await secondDevice.getByRole('button', { name: 'No Chart', exact: true }).click();
        await secondDevice.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '2',
        );
        await a.getByRole('button', { name: 'High Quality', exact: true }).click();
        await a
            .getByTestId('main-workspace')
            .getByText(/workspace changed on another device/)
            .waitFor();
        assert.equal(
            workspace.snapshot(alice).state.decisions.length,
            2,
            'stale mutation was rejected',
        );
        await a
            .getByTestId('main-workspace')
            .getByRole('button', { name: 'Retry', exact: true })
            .click();
        await a.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '2',
        );
        await a.getByRole('button', { name: 'High Quality', exact: true }).click();
        await a.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '3',
        );
        assert.equal(await a.getByTestId('toast').count(), 0, 'High Quality does not toast');
        await a.reload();
        await a.getByRole('button', { name: 'Settings', exact: true }).click();
        await a.getByText(alice.email + ' · labeler', { exact: true }).waitFor();
        const download = a.waitForEvent('download');
        await a.getByRole('button', { name: 'Download metadata.jsonl' }).click();
        assert.equal((await download).suggestedFilename(), 'metadata.jsonl');
        await a.getByRole('button', { name: 'Sign out', exact: true }).click();
        await a.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        await a.reload();
        await a.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await a.getByRole('button', { name: 'Settings', exact: true }).click();
        await a.getByText('Local demo · Saved on this device', { exact: true }).waitFor();
        assert.equal(
            workspace.snapshot(alice).state.decisions.length,
            3,
            'sign out retains server labels',
        );
        assert.equal(
            workspace.snapshot(bob).state.decisions.length,
            1,
            'other account is independent',
        );
        const owner = await signIn('admin@charter.test', 'admin-browser-password');
        await owner.getByRole('button', { name: 'Settings', exact: true }).click();
        await owner.getByRole('button', { name: 'Manage account', exact: true }).click();
        await owner.getByText('admin@charter.test (you)', { exact: true }).waitFor();
        await owner.getByRole('textbox', { name: 'New account email' }).fill('carol@charter.test');
        await owner.getByLabel('Initial password', { exact: true }).fill('carol-browser-password');
        await owner.getByRole('button', { name: 'Create account', exact: true }).click();
        await owner.getByText('carol@charter.test', { exact: true }).waitFor();
        const carol = await signIn('carol@charter.test', 'carol-browser-password');
        await carol.getByRole('button', { name: 'Settings', exact: true }).click();
        await carol.getByRole('button', { name: 'Manage account', exact: true }).click();
        assert.equal(
            await carol
                .getByRole('button', {
                    name: 'Create account',
                    exact: true,
                })
                .count(),
            0,
            'labelers cannot provision accounts',
        );
        await carol.getByLabel('Current password', { exact: true }).fill('carol-browser-password');
        await carol.getByLabel('New password', { exact: true }).fill('carol-updated-password');
        await carol
            .getByLabel('Confirm new password', { exact: true })
            .fill('carol-updated-password');
        await carol.getByRole('button', { name: 'Update password', exact: true }).click();
        await carol
            .getByText('Password changed. Other sessions signed out.', { exact: true })
            .waitFor();
        await carol.getByRole('button', { name: 'Sign out', exact: true }).click();
        await carol.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        const updatedCarol = await signIn('carol@charter.test', 'carol-updated-password');
        await owner
            .getByRole('button', { name: 'Revoke access for carol@charter.test', exact: true })
            .click();
        await owner.getByRole('button', { name: 'Confirm revoke', exact: true }).click();
        await owner.getByText('Access revoked', { exact: false }).first().waitFor();
        await updatedCarol.reload();
        await updatedCarol.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        assert.deepEqual(errors, []);
        console.log(
            'PASS: login-first/session restore, private images, independent accounts, conflicts/retries, stable saving layout, animated progress, JSONL export, sign-out, admin creation/revocation and password changes.',
        );
    } finally {
        await browser.close();
        api.closeAllConnections();
        await new Promise((resolve) => api.close(resolve));
        db.close();
        await rm(root, { recursive: true, force: true });
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
