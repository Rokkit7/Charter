const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { mkdtemp, rm } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join, resolve } = require('node:path');

(async () => {
    const { openDatabase } = await import('../src/persistence/database.ts');
    const { AuthService } = await import('../src/auth/auth.ts');
    const { WorkspaceService } = await import('../src/workspace/workspace.ts');
    const { SqliteWorkspaceRepository } = await import('../src/workspace/sqlite-workspace.ts');
    const { createApi } = await import('../src/http.ts');
    const { importDataset } = await import('../src/import/importer.ts');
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
        api.listen(0, '127.0.0.1');
        await once(api, 'listening');
        const url = `http://localhost:${api.address().port}`;
        const errors = [];

        async function signIn(email, password, hasDataset = true, imageRequests = []) {
            const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
            const page = await context.newPage();
            page.on('pageerror', (error) => errors.push(error.message));
            page.on('request', (request) => {
                if (request.url().startsWith(`${url}/api/images/`))
                    imageRequests.push(request.url().split('/').at(-1));
            });
            await page.goto(client);
            await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
            await page.getByRole('textbox', { name: 'Server URL' }).fill(url);
            await page.getByRole('button', { name: 'Save server', exact: true }).click();
            const host = new URL(url).host;
            await page.getByRole('button', { name: `Server: ${host}`, exact: true }).waitFor();
            await page
                .getByText(/^Online · \d+ ms$/)
                .first()
                .waitFor();
            await page.getByRole('textbox', { name: 'Email', exact: true }).fill(email);
            await page.getByLabel('Password', { exact: true }).fill(password);
            assert.equal(
                await page.locator('input[autocomplete="username"]').count(),
                1,
                'username is password-manager discoverable',
            );
            assert.equal(await page.locator('input[autocomplete="current-password"]').count(), 1);
            assert.equal(
                await page.locator('form').count(),
                1,
                'login has form submission semantics',
            );
            await page.route('**/api/login', async (route) => {
                await new Promise((resolve) => setTimeout(resolve, 400));
                await route.continue();
            });
            await page.getByRole('button', { name: 'Sign in', exact: true }).click();
            await page.getByText('Connecting to your workspace…', { exact: true }).waitFor();
            await page.waitForURL((path) => path.pathname === '/');
            if (!hasDataset)
                await page.getByText('No dataset assigned yet', { exact: true }).waitFor();
            else
                await page.waitForFunction(() =>
                    [...document.querySelectorAll('[aria-label="Chart"]')].some(
                        (el) =>
                            el.getClientRects().length &&
                            el.getAttribute('aria-disabled') !== 'true',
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

        async function bufferedSources(page) {
            const buffered = page.getByTestId('buffered-card').locator('img');
            await page.waitForFunction(() => {
                const imgs = [...document.querySelectorAll('[data-testid="buffered-card"] img')];
                return imgs.length === 2 && imgs.every((img) => img.complete && img.naturalWidth);
            });
            return buffered.evaluateAll((images) => images.map((image) => image.src));
        }

        async function confirmSignOut(page) {
            const viewport = page.viewportSize();
            await page.setViewportSize({ width: 320, height: 568 });
            let logoutRequests = 0;
            const countLogout = (request) => {
                if (request.url().endsWith('/api/logout')) logoutRequests++;
            };
            page.on('request', countLogout);
            await page.getByRole('button', { name: 'Sign out', exact: true }).last().click();
            const confirmation = page.getByRole('button', {
                name: 'Confirm sign out',
                exact: true,
            });
            const bounds = await confirmation.boundingBox();
            assert.ok(
                bounds.x >= 0 && bounds.x + bounds.width <= 320,
                'confirmation fits a narrow phone',
            );
            await page.getByRole('button', { name: 'Cancel', exact: true }).click();
            assert.equal(logoutRequests, 0, 'cancelling sign-out sends no request');
            await page.getByRole('button', { name: 'Sign out', exact: true }).last().click();
            await page.getByRole('button', { name: 'Confirm sign out', exact: true }).click();
            await page.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
            assert.equal(logoutRequests, 1, 'confirming signs out exactly once');
            page.off('request', countLogout);
            await page.setViewportSize(viewport);
        }
        const emptyAdmin = await signIn('admin@charter.test', 'admin-browser-password', false);
        assert.equal(
            await emptyAdmin.getByText('All reviewed. Nicely done.', { exact: true }).count(),
            0,
            'unassigned is not completed',
        );
        await emptyAdmin.route('**/api/workspace', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 600));
            await route.continue();
        });
        const checkButton = emptyAdmin.getByRole('button', {
            name: 'Check for dataset',
            exact: true,
        });
        await emptyAdmin.setViewportSize({ width: 320, height: 568 });
        const checkBefore = await checkButton.boundingBox();
        assert.ok(
            checkBefore.y >= 0 && checkBefore.y + checkBefore.height <= 568,
            'empty-state controls fit a small viewport',
        );
        await emptyAdmin.getByText('Checking for a dataset…', { exact: true }).waitFor();
        assert.equal(
            (await checkButton.boundingBox()).y,
            checkBefore.y,
            'periodic check never shifts its button',
        );
        const feedback = await emptyAdmin.getByTestId('dataset-check-feedback').boundingBox();
        assert.ok(
            feedback.y >= checkBefore.y + checkBefore.height,
            'feedback is below the check button',
        );
        assert.ok(feedback.y + feedback.height <= 568, 'feedback fits a small viewport');
        await emptyAdmin.unroute('**/api/workspace');
        await emptyAdmin.setViewportSize({ width: 412, height: 915 });
        await emptyAdmin.getByRole('button', { name: 'Manage account', exact: true }).click();
        assert.equal(
            await emptyAdmin.getByLabel('Current password', { exact: true }).count(),
            0,
            'password form is a separate view',
        );
        await emptyAdmin.getByRole('button', { name: 'Team administration', exact: true }).click();
        await emptyAdmin.getByRole('button', { name: 'Create account', exact: true }).click();
        await emptyAdmin
            .getByRole('textbox', { name: 'New account email' })
            .fill('pending@charter.test');
        await emptyAdmin
            .getByLabel('Initial password', { exact: true })
            .fill('pending-browser-password');
        await emptyAdmin.getByRole('button', { name: 'Create account', exact: true }).click();
        await emptyAdmin.getByText('pending@charter.test', { exact: true }).waitFor();
        const pendingUser = await signIn('pending@charter.test', 'pending-browser-password', false);
        await pendingUser.reload();
        await pendingUser.getByText('No dataset assigned yet', { exact: true }).waitFor();
        await pendingUser.getByRole('button', { name: 'Manage account', exact: true }).click();
        await pendingUser.getByRole('button', { name: 'Change password', exact: true }).click();
        await pendingUser
            .getByLabel('Current password', { exact: true })
            .fill('pending-browser-password');
        await pendingUser
            .getByLabel('New password', { exact: true })
            .fill('pending-updated-password');
        await pendingUser
            .getByLabel('Confirm new password', { exact: true })
            .fill('pending-updated-password');
        await pendingUser.getByRole('button', { name: 'Update password', exact: true }).click();
        await pendingUser
            .getByText('Password changed. Other sessions signed out.', { exact: true })
            .waitFor();
        await pendingUser.getByRole('button', { name: 'Back to account', exact: true }).click();
        await confirmSignOut(pendingUser);
        await pendingUser.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        assert.equal(
            await pendingUser.getByRole('textbox', { name: 'Email', exact: true }).inputValue(),
            'pending@charter.test',
        );
        assert.equal(
            await pendingUser.getByLabel('Password', { exact: true }).inputValue(),
            '',
            'password is never restored from app storage',
        );
        assert.ok(
            !(await pendingUser.evaluate(() =>
                Object.values(localStorage).some((value) =>
                    value.includes('pending-updated-password'),
                ),
            )),
        );
        const pendingAgain = await signIn(
            'pending@charter.test',
            'pending-updated-password',
            false,
        );
        await emptyAdmin
            .getByRole('button', { name: 'Revoke access for pending@charter.test', exact: true })
            .click();
        await emptyAdmin.getByRole('button', { name: 'Confirm revoke', exact: true }).click();
        await emptyAdmin.getByText('Access revoked', { exact: false }).first().waitFor();
        await pendingAgain.reload();
        await pendingAgain.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        await importDataset(db, storage, {
            directory: resolve('assets/samples'),
            source: 'browser-test',
            revision: '1',
            name: 'Private browser dataset',
        });
        await emptyAdmin.getByRole('button', { name: 'Back to account', exact: true }).click();
        await emptyAdmin.getByRole('button', { name: 'Back to settings', exact: true }).click();
        await emptyAdmin.getByRole('button', { name: 'Back to labeling', exact: true }).click();
        // Discovery must notice the import without a manual refresh.
        await emptyAdmin.waitForFunction(() =>
            [...document.querySelectorAll('[aria-label="Chart"]')].some(
                (el) => el.getClientRects().length && el.getAttribute('aria-disabled') !== 'true',
            ),
        );
        console.log(
            'PASS: account creation, login, restore, password change, sign-out/revocation without a dataset; live import then enables labeling.',
        );
        const aliceImageRequests = [];
        const a = await signIn(alice.email, 'alice-browser-password', true, aliceImageRequests);
        const [firstImage, nextImage, thirdImage, fourthImage] = workspace
            .snapshot(alice)
            .images.map((image) => image.id);
        const [secondPreview, thirdPreview] = await bufferedSources(a);
        assert.deepEqual(
            [...aliceImageRequests].sort(),
            [firstImage, nextImage, thirdImage].sort(),
            'previews for the next two images finish before the first decision',
        );
        const actionsBefore = await a
            .getByRole('button', { name: 'No Chart', exact: true })
            .boundingBox();
        await a.route('**/commands', async (route) => {
            await new Promise((resolve) => setTimeout(resolve, 600));
            await route.continue();
        });
        await a.evaluate(() => {
            window.progressSamples = [];
            window.progressTimer = setInterval(
                () =>
                    window.progressSamples.push(
                        new DOMMatrix(
                            getComputedStyle(
                                document.querySelector(
                                    '[data-testid="main-workspace"] [data-testid="progress-fill"]',
                                ),
                            ).transform,
                        ).a,
                    ),
                16,
            );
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
        await a.waitForFunction(
            () =>
                document.querySelector('[role=progressbar]')?.getAttribute('aria-valuenow') === '1',
        );
        await a
            .getByTestId('main-workspace')
            .getByTestId('progress-percent')
            .filter({ hasText: '13%' })
            .waitFor();
        assert.ok(
            await a.evaluate(() => {
                clearInterval(window.progressTimer);
                return window.progressSamples.some((value) => value > 0.001 && value < 0.12);
            }),
            'progress interpolates through intermediate values',
        );
        await a.unroute('**/commands');
        assert.equal(
            await a.getByTestId('image-card').locator('img').getAttribute('src'),
            secondPreview,
        );
        assert.equal((await bufferedSources(a))[0], thirdPreview);
        assert.equal(aliceImageRequests.filter((id) => id === nextImage).length, 1);
        assert.equal(aliceImageRequests.filter((id) => id === fourthImage).length, 1);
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
            .getByTestId('toast')
            .getByText(/workspace changed on another device/)
            .waitFor();
        assert.equal(
            workspace.snapshot(alice).state.decisions.length,
            2,
            'stale mutation was rejected',
        );
        await a.getByTestId('toast').getByRole('button', { name: 'Retry', exact: true }).click();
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
        await a.getByRole('button', { name: 'Sign out', exact: true }).waitFor();
        await a.getByText(alice.email, { exact: true }).waitFor();
        await a.getByText('Labeler', { exact: true }).waitFor();
        await a.getByRole('button', { name: 'Review labels', exact: true }).click();
        const download = a.waitForEvent('download');
        await a.getByRole('button', { name: 'Download metadata.jsonl' }).click();
        assert.equal((await download).suggestedFilename(), 'metadata.jsonl');
        await a.getByRole('button', { name: 'Back to settings', exact: true }).click();
        await a.getByRole('button', { name: 'Manage account', exact: true }).click();
        await a.getByRole('heading', { name: 'Manage account', exact: true }).waitFor();
        await a.getByText(alice.email, { exact: true }).last().waitFor();
        // The download notice would sit over the sign-out row; clear it first.
        await a.getByRole('button', { name: 'Dismiss notification' }).click();
        await a.getByTestId('toast').waitFor({ state: 'detached' });
        await confirmSignOut(a);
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
        await owner.getByText('admin@charter.test', { exact: true }).waitFor();
        await owner.getByText('Administrator', { exact: true }).waitFor();
        // Personal and team review sit behind tabs.
        await owner.getByRole('button', { name: 'Review labels', exact: true }).click();
        await owner.getByRole('radio', { name: 'My labels', exact: true, checked: true }).waitFor();
        await owner.getByRole('radio', { name: 'Team labels', exact: true }).click();
        await owner
            .getByRole('radio', { name: 'Team labels', exact: true, checked: true })
            .waitFor();
        await owner.getByRole('button', { name: 'Back to settings', exact: true }).click();
        await owner.getByRole('button', { name: 'Manage account', exact: true }).click();
        assert.equal(
            await owner.getByLabel('Current password', { exact: true }).count(),
            0,
            'password form is a separate view',
        );
        await owner.getByRole('button', { name: 'Team administration', exact: true }).click();
        await owner.getByText('admin@charter.test (you)', { exact: true }).waitFor();
        await owner.getByRole('button', { name: 'Create account', exact: true }).click();
        await owner.getByRole('textbox', { name: 'New account email' }).fill('carol@charter.test');
        await owner.getByLabel('Initial password', { exact: true }).fill('carol-browser-password');
        await owner.getByRole('button', { name: 'Create account', exact: true }).click();
        await owner.getByText('carol@charter.test', { exact: true }).waitFor();
        const carol = await signIn('carol@charter.test', 'carol-browser-password');
        await carol.getByRole('button', { name: 'Settings', exact: true }).click();
        await carol.getByRole('button', { name: 'Manage account', exact: true }).click();
        await carol.getByRole('button', { name: 'Change password', exact: true }).click();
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
        await carol.getByRole('button', { name: 'Back to account', exact: true }).click();
        await confirmSignOut(carol);
        await carol.getByRole('button', { name: 'Sign in', exact: true }).waitFor();
        const carolImageRequests = [];
        const updatedCarol = await signIn(
            'carol@charter.test',
            'carol-updated-password',
            true,
            carolImageRequests,
        );
        const [pitfallNextPreview] = await bufferedSources(updatedCarol);
        await updatedCarol.getByRole('button', { name: 'Pitfalls', exact: true }).click();
        await updatedCarol.getByRole('button', { name: 'Expand all', exact: true }).click();
        await updatedCarol.getByRole('checkbox').first().click();
        await updatedCarol.getByRole('button', { name: 'View (1)', exact: true }).click();
        await updatedCarol.getByRole('button', { name: 'Submit (1)', exact: true }).click();
        await updatedCarol.getByTestId('pitfall-panel').waitFor({ state: 'detached' });
        assert.equal(
            await updatedCarol.getByTestId('image-card').locator('img').getAttribute('src'),
            pitfallNextPreview,
        );
        await bufferedSources(updatedCarol);
        assert.equal(carolImageRequests.filter((id) => id === firstImage).length, 1);
        assert.equal(carolImageRequests.filter((id) => id === nextImage).length, 1);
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
