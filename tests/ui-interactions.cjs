const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const os = require('node:os');

(async () => {
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const context = await browser.newContext({
            viewport: { width: 412, height: 915 },
            acceptDownloads: true,
        });
        await context.addInitScript(() => {
            window.hapticPulses = [];
            Object.defineProperty(navigator, 'vibrate', {
                configurable: true,
                value: (pattern) => {
                    window.hapticPulses.push(pattern);
                    return true;
                },
            });
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            // The sign-in page probing an offline default server is expected network noise.
            if (message.type() === 'error' && !/ERR_CONNECTION_REFUSED/.test(message.text()))
                errors.push(message.text());
        });
        const button = (name) => page.getByRole('button', { name, exact: true });
        const ready = () =>
            page.waitForFunction(
                () =>
                    document
                        .querySelector('[aria-label="High Quality"]')
                        ?.getAttribute('aria-disabled') !== 'true',
            );
        const count = (value) =>
            page.waitForFunction(
                (value) =>
                    JSON.parse(localStorage.getItem('charter:demo:v1'))?.decisions.length === value,
                value,
            );
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await button('High Quality').waitFor();
        await ready();
        for (const name of ['No Chart', 'Chart', 'Pitfalls', 'High Quality']) {
            assert.equal((await button(name).innerText()).trim(), name);
        }
        assert.equal(await page.getByRole('button', { name: /export/i }).count(), 0);
        assert.ok(!(await page.locator('body').innerText()).includes('remaining'));
        assert.ok(!(await page.locator('body').innerText()).includes('A LITTLE LABELING'));
        const image = () => page.locator('img[alt^="Unlabeled image:"]').first();
        await image().click();
        assert.ok(
            Number(
                await page.getByTestId('tap-ripple').evaluate((el) => getComputedStyle(el).opacity),
            ) > 0,
            'single tap ripples',
        );
        await page.waitForTimeout(400);
        assert.equal(await page.evaluate(() => localStorage.getItem('charter:demo:v1')), null);
        await image().dblclick({ delay: 70 });
        await page.waitForTimeout(100);
        assert.ok(
            Number(
                await page
                    .getByTestId('quality-animation')
                    .evaluate((el) => getComputedStyle(el).opacity),
            ) > 0.1,
        );
        await count(1);
        await ready();
        await button('Undo last decision').click();
        await count(0);
        await ready();
        const box = await image().boundingBox();
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 55, box.y + box.height / 2, { steps: 10 });
        const halfIcon = Number(
            await page
                .getByTestId('chart-swipe-icon')
                .evaluate((el) => getComputedStyle(el).opacity),
        );
        assert.ok(halfIcon > 0 && halfIcon < 1, 'directional icon gradually fades in');
        assert.equal(await page.evaluate(() => window.hapticPulses.length), 0);
        await page.mouse.move(box.x + box.width / 2 + 115, box.y + box.height / 2, { steps: 10 });
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            1,
            'threshold emits one haptic',
        );
        await page.mouse.move(box.x + box.width / 2 + 125, box.y + box.height / 2, { steps: 5 });
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            1,
            'holding beyond threshold does not repeat haptics',
        );
        assert.ok(
            Number(
                await page
                    .getByTestId('chart-swipe-icon')
                    .evaluate((el) => getComputedStyle(el).opacity),
            ) > 0.95,
        );
        await page.mouse.move(box.x + box.width / 2 + 85, box.y + box.height / 2, { steps: 4 });
        await page.mouse.move(box.x + box.width / 2 + 105, box.y + box.height / 2, { steps: 4 });
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            1,
            'small threshold jitter does not repeat',
        );
        await page.mouse.move(box.x + box.width / 2 + 40, box.y + box.height / 2, { steps: 5 });
        await page.mouse.move(box.x + box.width / 2 + 110, box.y + box.height / 2, { steps: 5 });
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            2,
            'returning inside rearms the next crossing',
        );
        await page.mouse.move(box.x + box.width / 2 - 110, box.y + box.height / 2, { steps: 10 });
        assert.ok(
            Number(
                await page
                    .getByTestId('no-chart-swipe-icon')
                    .evaluate((el) => getComputedStyle(el).opacity),
            ) > 0.95,
        );
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            3,
            'left threshold haptic',
        );
        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2 - 95, { steps: 10 });
        assert.ok(
            Number(
                await page
                    .getByTestId('pitfall-swipe-icon')
                    .evaluate((el) => getComputedStyle(el).opacity),
            ) > 0.95,
        );
        assert.equal(
            await page.evaluate(() => window.hapticPulses.length),
            4,
            'up threshold haptic',
        );
        await page.mouse.move(box.x + box.width / 2 + 125, box.y + box.height / 2, { steps: 10 });
        assert.ok(
            Number(
                await page.getByTestId('chart-tint').evaluate((el) => getComputedStyle(el).opacity),
            ) > 0.1,
        );
        await page.mouse.up();
        await page.waitForTimeout(100);
        const matrix = await page
            .getByTestId('image-card')
            .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
        assert.ok(matrix > 115, 'card continues flying after release');
        await count(1);
        await ready();
        await button('Open image fullscreen').click();
        await page.getByTestId('zoom-viewport').waitFor();
        await page.waitForTimeout(400);
        assert.equal(
            await page.getByRole('button', { name: /^(Zoom in|Zoom out|Reset zoom)$/ }).count(),
            0,
        );
        const viewport = await page.getByTestId('zoom-viewport').boundingBox();
        const zoomValue = () =>
            page
                .getByTestId('zoom-image')
                .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).a);
        const panValue = () =>
            page
                .getByTestId('zoom-image')
                .evaluate((el) => new DOMMatrix(getComputedStyle(el).transform).m41);
        const waitFit = () =>
            page.waitForFunction(
                () =>
                    Math.abs(
                        new DOMMatrix(
                            getComputedStyle(document.querySelector('[data-testid="zoom-image"]'))
                                .transform,
                        ).a - 1,
                    ) < 0.005,
            );
        await page.mouse.move(viewport.x + viewport.width / 2, viewport.y + viewport.height / 2);
        await page.mouse.wheel(0, -300);
        await page.waitForTimeout(200);
        assert.ok((await zoomValue()) > 1.4, 'wheel zooms without controls');
        await page.mouse.down();
        await page.mouse.move(
            viewport.x + viewport.width / 2 + 40,
            viewport.y + viewport.height / 2 + 30,
            { steps: 8 },
        );
        await page.mouse.up();
        assert.ok((await panValue()) > 20, 'mouse drags the enlarged image');
        await page.getByTestId('zoom-viewport').press('0');
        await waitFit();
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
        const cx = viewport.x + viewport.width / 2,
            cy = viewport.y + viewport.height / 2;
        const finger = (id, x, y = cy) => ({ id, x, y });
        const touch = (type, touchPoints) =>
            cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
        // Add fingers sequentially, like a real pinch, then lift one and continue panning.
        await touch('touchStart', [finger(0, cx - 60)]);
        await touch('touchStart', [finger(0, cx - 60), finger(1, cx + 60)]);
        for (let distance = 70; distance <= 120; distance += 10) {
            await touch('touchMove', [finger(0, cx - distance), finger(1, cx + distance)]);
        }
        assert.ok((await zoomValue()) > 1.6, 'two-finger touch pinch zooms');
        await touch('touchEnd', [finger(1, cx + 120)]);
        const panBefore = await panValue();
        await touch('touchMove', [finger(0, cx - 80)]);
        await touch('touchEnd', []);
        assert.ok((await panValue()) > panBefore + 20, 'pinch transitions to one-finger touch pan');
        await page.getByTestId('zoom-viewport').press('0');
        await waitFit();
        // Shrink below fit while held, then release and check the elastic snap back.
        await touch('touchStart', [finger(0, cx - 110), finger(1, cx + 110)]);
        for (let distance = 95; distance >= 15; distance -= 10) {
            await touch('touchMove', [finger(0, cx - distance), finger(1, cx + distance)]);
        }
        assert.ok(
            (await zoomValue()) < 0.95 && (await zoomValue()) > 0.65,
            'pinch allows resisted undershoot',
        );
        await touch('touchEnd', []);
        await waitFit();
        assert.ok(Math.abs(await panValue()) < 1, 'snap returns to centered fit');
        const download = page.waitForEvent('download');
        await button('Download image').click();
        const file = await download;
        assert.equal(file.suggestedFilename(), 'field-notes.png');
        const bytes = await fs.readFile(await file.path());
        assert.equal(bytes.subarray(1, 4).toString(), 'PNG');
        await button('Close fullscreen').click();
        await ready();
        assert.equal(
            (await page.evaluate(() => JSON.parse(localStorage.getItem('charter:demo:v1'))))
                .decisions.length,
            1,
        );
        await button('Pitfalls').click();
        await page.waitForTimeout(700);
        assert.equal(
            await page.getByRole('textbox', { name: 'Search categories or labels' }).count(),
            1,
        );
        assert.equal(await page.getByRole('button', { name: 'View (0)' }).isDisabled(), true);
        const panel = page.getByTestId('pitfall-panel');
        const initial = await panel.boundingBox();
        const handle = await page.getByTestId('pitfall-drag-handle').boundingBox();
        await page.mouse.move(handle.x + 80, handle.y + 12);
        await page.mouse.down();
        await page.mouse.move(handle.x + 80, handle.y - 120, { steps: 12 });
        await page.mouse.up();
        await page.waitForTimeout(600);
        await page.screenshot({ path: path.join(os.tmpdir(), 'charter-sheet-drag.png') });
        assert.ok(
            (await panel.boundingBox()).height > initial.height + 50,
            'dragging up expands sheet',
        );
        await page
            .getByRole('button', { name: 'Misinformation · M1: Inaccuracy', exact: true })
            .click();
        await page.getByRole('checkbox', { name: 'Data-visual disproportion' }).click();
        await button('Close pitfalls').click();
        await page.waitForTimeout(400);
        await button('Pitfalls').click();
        await page.waitForTimeout(600);
        const down = await page.getByTestId('pitfall-drag-handle').boundingBox();
        await page.mouse.move(down.x + 80, down.y + 12);
        await page.mouse.down();
        await page.mouse.move(down.x + 80, down.y + 170, { steps: 12 });
        await page.mouse.up();
        await panel.waitFor({ state: 'detached' });
        await button('Settings').click();
        assert.equal(await page.getByText('YOUR LABELING WORKSPACE', { exact: true }).count(), 0);
        await button('Appearance').click();
        await page.getByRole('radio', { name: 'Dark', exact: true }).click();
        await page.waitForFunction(() => localStorage.getItem('charter:appearance') === 'dark');
        await page.screenshot({
            path: path.join(os.tmpdir(), 'charter-settings-dark.png'),
            fullPage: true,
        });
        await page.reload();
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await page.getByRole('button', { name: 'Settings', exact: true }).click();
        await button('Appearance').click();
        await page.getByRole('radio', { name: 'Dark', exact: true, checked: true }).waitFor();
        assert.equal(await page.evaluate(() => document.documentElement.style.colorScheme), 'dark');
        await button('Back to settings').click();
        await button('Back to labeling').click();
        await ready();
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(os.tmpdir(), 'charter-main-dark.png') });
        await button('Settings').click();
        await button('Appearance').click();
        await page.getByRole('radio', { name: 'System', exact: true }).click();
        await page.waitForFunction(() => localStorage.getItem('charter:appearance') === 'system');
        await page.emulateMedia({ colorScheme: 'dark' });
        await page.waitForFunction(() => document.documentElement.style.colorScheme === 'dark');
        await page.emulateMedia({ colorScheme: 'light' });
        await page.waitForFunction(() => document.documentElement.style.colorScheme === 'light');
        await button('Back to settings').click();
        await button('Back to labeling').click();
        await ready();
        await page.waitForTimeout(500);
        await page.screenshot({ path: path.join(os.tmpdir(), 'charter-main-light.png') });
        assert.deepEqual(errors, []);
        console.log(
            'PASS: directional icons, haptic thresholds/rearm, touch pinch-to-pan, elastic zoom/snap-back, wheel/pan/download, icon controls, draggable sheet, persistent dark/system themes.',
        );
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
