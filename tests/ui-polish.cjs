const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');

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
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        page.on('console', (message) => {
            // The sign-in page probing an offline default server is expected network noise.
            if (message.type() === 'error' && !/ERR_CONNECTION_REFUSED/.test(message.text()))
                errors.push(message.text());
        });
        const button = (name) => page.getByRole('button', { name, exact: true });
        const ready = async () => {
            await button('High Quality').waitFor();
            await page.waitForFunction(
                () =>
                    document
                        .querySelector('[aria-label="High Quality"]')
                        ?.getAttribute('aria-disabled') !== 'true',
            );
        };
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await ready();
        for (const height of [915, 640, 568]) {
            await page.setViewportSize({ width: height === 568 ? 320 : 360, height });
            await page.waitForTimeout(150);
            assert.ok(
                await page
                    .getByTestId('main-workspace')
                    .evaluate((el) => el.scrollHeight <= el.clientHeight + 1),
                'workspace fits viewport',
            );
            const action = await button('High Quality').boundingBox();
            assert.ok(
                action.y >= 0 &&
                    action.y + action.height < height &&
                    action.x >= 0 &&
                    action.x + action.width <= (height === 568 ? 320 : 360),
                'controls stay on screen',
            );
            const before = action.y;
            await page.mouse.move(20, 35);
            await page.mouse.wheel(0, 400);
            assert.ok(
                Math.abs((await button('High Quality').boundingBox()).y - before) < 1,
                'main page does not scroll',
            );
        }
        await page.setViewportSize({ width: 412, height: 915 });
        await button('Pitfalls').click();
        await page.waitForTimeout(600);
        const preview = page.getByTestId('pitfall-image-space');
        const panel = page.getByTestId('pitfall-panel');
        const initial = await preview.boundingBox();
        assert.ok(
            initial.y + initial.height <= (await panel.boundingBox()).y + 1,
            'image sits above panel',
        );
        const fit = () =>
            preview.locator('img').evaluate((img) => {
                const rect = img.getBoundingClientRect();
                const scale = Math.min(
                    rect.width / img.naturalWidth,
                    rect.height / img.naturalHeight,
                );
                return {
                    width: img.naturalWidth * scale,
                    height: img.naturalHeight * scale,
                    ratio: img.naturalWidth / img.naturalHeight,
                    fit: getComputedStyle(img).objectFit,
                };
            });
        const initialFit = await fit();
        assert.equal(initialFit.fit, 'contain');
        await page.screenshot({ path: path.join(os.tmpdir(), 'charter-pitfall-reference.png') });
        const handle = await page.getByTestId('pitfall-drag-handle').boundingBox();
        await page.mouse.move(handle.x + 80, handle.y + 12);
        await page.mouse.down();
        await page.mouse.move(handle.x + 80, handle.y - 135, { steps: 12 });
        await page.mouse.up();
        await page.waitForTimeout(600);
        const smaller = await fit();
        assert.ok(
            smaller.width < initialFit.width && smaller.height < initialFit.height,
            'image shrinks with available space',
        );
        assert.ok(
            Math.abs(smaller.width / smaller.height - initialFit.ratio) < 0.001,
            'image keeps aspect ratio',
        );
        assert.ok(
            (await preview.boundingBox()).y + (await preview.boundingBox()).height <=
                (await panel.boundingBox()).y + 1,
        );
        await button('Close pitfalls').click();
        await ready();
        await button('Open image fullscreen').click();
        await page.getByTestId('zoom-viewport').waitFor();
        await page.waitForTimeout(350);
        const area = await page.getByTestId('zoom-viewport').boundingBox();
        const cx = area.x + area.width / 2,
            cy = area.y + area.height / 2;
        const cdp = await context.newCDPSession(page);
        await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true });
        const fingers = (angle) => {
            const r = (angle * Math.PI) / 180;
            return [
                { id: 0, x: cx - Math.cos(r) * 90, y: cy - Math.sin(r) * 90 },
                {
                    id: 1,
                    x: cx + Math.cos(r) * 90,
                    y: cy + Math.sin(r) * 90,
                },
            ];
        };
        const twist = async (angle) => {
            await cdp.send('Input.dispatchTouchEvent', {
                type: 'touchStart',
                touchPoints: fingers(0),
            });
            for (let value = 10; value < angle; value += 10)
                await cdp.send('Input.dispatchTouchEvent', {
                    type: 'touchMove',
                    touchPoints: fingers(value),
                });
            await cdp.send('Input.dispatchTouchEvent', {
                type: 'touchMove',
                touchPoints: fingers(angle),
            });
            await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        };
        await twist(86);
        await page.waitForFunction(() => {
            const m = new DOMMatrix(
                getComputedStyle(document.querySelector('[data-testid="zoom-image"]')).transform,
            );
            return Math.abs((Math.atan2(m.b, m.a) * 180) / Math.PI - 90) < 0.3;
        });
        await page.getByTestId('zoom-viewport').press('0');
        await page.waitForTimeout(500);
        await twist(35);
        await page.waitForTimeout(500);
        const freeAngle = await page.getByTestId('zoom-image').evaluate((el) => {
            const m = new DOMMatrix(getComputedStyle(el).transform);
            return (Math.atan2(m.b, m.a) * 180) / Math.PI;
        });
        assert.ok(Math.abs(freeAngle) < 1, 'rotation always snaps to a quarter turn');
        await button('Close fullscreen').click();
        await ready();
        await button('High Quality').click();
        await page.waitForTimeout(180);
        const bursts = page.getByTestId('spark-burst');
        assert.ok((await bursts.count()) >= 2, 'spark origins at action star and card star');
        const star = await page.getByTestId('quality-star').boundingBox();
        const origin = await page
            .getByTestId('quality-star')
            .getByTestId('spark-burst')
            .boundingBox();
        assert.ok(
            Math.abs(origin.x + origin.width / 2 - star.x - star.width / 2) < 1 &&
                Math.abs(origin.y + origin.height / 2 - star.y - star.height / 2) < 1,
            'central spark layer is anchored to the star bounds',
        );
        assert.ok(
            await bursts
                .first()
                .locator('div')
                .evaluateAll((elements) =>
                    elements.some((el) => Number(getComputedStyle(el).opacity) > 0.1),
                ),
            'sparks are visible',
        );
        await page.waitForFunction(
            () => JSON.parse(localStorage.getItem('charter:demo:v1'))?.decisions.length === 1,
        );
        await ready();
        await button('Settings').click();
        await button('Back to labeling').waitFor();
        await page.getByRole('radio', { name: 'Lo et al.' }).click();
        await page.getByTestId('toast').waitFor();
        await page.waitForFunction(
            () =>
                Math.abs(
                    new DOMMatrix(
                        getComputedStyle(document.querySelector('[data-testid="toast"]')).transform,
                    ).m42,
                ) < 0.3,
        );
        const toastY = (await page.getByTestId('toast').boundingBox()).y;
        await page.mouse.move(250, 500);
        await page.mouse.wheel(0, 600);
        await page.waitForTimeout(250);
        assert.ok(
            Math.abs((await page.getByTestId('toast').boundingBox()).y - toastY) < 1,
            'toast stays fixed while settings scrolls',
        );
        await button('Dismiss notification').click();
        await page.getByTestId('toast').waitFor({ state: 'detached' });
        const swipeToast = async (direction) => {
            const box = await page.getByTestId('toast').boundingBox();
            await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
            await page.mouse.down();
            await page.mouse.move(box.x + box.width / 2 + direction * 140, box.y + box.height / 2, {
                steps: 12,
            });
            await page.mouse.up();
            await page.getByTestId('toast').waitFor({ state: 'detached' });
        };
        await page.getByRole('radio', { name: 'Lan & Liu' }).click();
        await page.getByTestId('toast').waitFor();
        await swipeToast(-1);
        await page.getByRole('radio', { name: 'Lo et al.' }).click();
        await page.getByTestId('toast').waitFor();
        await swipeToast(1);
        await button('Review labels').click();
        const download = page.waitForEvent('download');
        await button('Download metadata.jsonl').click();
        const file = await download;
        assert.equal(file.suggestedFilename(), 'metadata.jsonl');
        const row = JSON.parse((await fs.readFile(await file.path(), 'utf8')).trim());
        assert.equal(row.high_quality, true);
        await button('Back to settings').click();
        await page.waitForTimeout(600); // let the slide back to settings finish
        // Samples the settings screen's horizontal position while a route transition runs.
        const trackBackButton = () =>
            page.evaluate(
                () =>
                    new Promise((resolve) => {
                        const xs = [];
                        const started = performance.now();
                        const tick = () => {
                            const el = document.querySelector('[aria-label="Back to labeling"]');
                            if (el) xs.push(Math.round(el.getBoundingClientRect().x));
                            if (performance.now() - started < 700) requestAnimationFrame(tick);
                            else resolve(xs);
                        };
                        tick();
                    }),
            );
        for (let i = 0; i < 2; i++) {
            const leaving = trackBackButton();
            await button('Back to labeling').click();
            const out = await leaving;
            assert.ok(
                Math.max(...out) > out[0] + 80,
                'going back slides the settings screen out to the right',
            );
            await ready();
            assert.equal(await button('Settings').isVisible(), true);
            await button('Settings').click();
            await button('Back to labeling').waitFor();
            const entering = await trackBackButton();
            assert.ok(entering[0] > entering.at(-1) + 80, 'a new screen slides in from the right');
        }
        assert.deepEqual(errors, []);
        console.log(
            'PASS: fixed main layout, adaptive pitfall image, rotation/snap, spark bursts, fixed/swipe/close toast, direct export, and route transitions.',
        );
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
