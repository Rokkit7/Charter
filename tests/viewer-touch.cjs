const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const context = await browser.newContext({
            viewport: { width: 412, height: 915 },
            isMobile: true,
            hasTouch: true,
            deviceScaleFactor: 2,
        });
        const page = await context.newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const cdp = await context.newCDPSession(page);
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await page.getByRole('button', { name: 'Open image fullscreen' }).tap();
        const view = page.getByTestId('zoom-viewport');
        await view.waitFor();
        await page.waitForTimeout(500);
        const box = await view.boundingBox();
        const cx = box.x + box.width / 2,
            cy = box.y + box.height / 2;
        const finger = (id, x, y = cy) => ({ id, x, y });
        const touch = (type, touchPoints) =>
            cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
        const matrix = () =>
            page.getByTestId('zoom-image').evaluate((el) => {
                const m = new DOMMatrix(getComputedStyle(el).transform);
                return { scale: m.a, x: m.m41, y: m.m42 };
            });
        await touch('touchStart', [finger(0, cx - 60)]);
        await touch('touchStart', [finger(0, cx - 60), finger(1, cx + 60)]);
        for (let distance = 70; distance <= 145; distance += 15)
            await touch('touchMove', [finger(0, cx - distance), finger(1, cx + distance)]);
        assert.ok((await matrix()).scale > 1.8, 'mobile pinch enlarges image');
        await touch('touchEnd', [finger(1, cx + 145)]);
        const before = await matrix();
        for (let x = cx - 135; x <= cx - 85; x += 10) await touch('touchMove', [finger(0, x)]);
        assert.ok(
            (await matrix()).x > before.x + 25,
            'remaining finger pans without losing responder',
        );
        await touch('touchEnd', []);
        await touch('touchStart', [finger(0, cx - 135), finger(1, cx + 135)]);
        for (let distance = 120; distance >= 10; distance -= 10)
            await touch('touchMove', [finger(0, cx - distance), finger(1, cx + distance)]);
        const undershoot = await matrix();
        assert.ok(
            undershoot.scale < 0.95 && undershoot.scale > 0.65,
            'mobile pinch elastically shrinks below fit',
        );
        await touch('touchEnd', []);
        await page.waitForFunction(() => {
            const m = new DOMMatrix(
                getComputedStyle(document.querySelector('[data-testid="zoom-image"]')).transform,
            );
            return Math.abs(m.a - 1) < 0.005 && Math.abs(m.m41) < 1 && Math.abs(m.m42) < 1;
        });
        await page.getByRole('button', { name: 'Close fullscreen' }).tap();
        await page.getByRole('button', { name: 'Open image fullscreen' }).tap();
        await page.waitForTimeout(500);
        assert.ok(Math.abs((await matrix()).scale - 1) < 0.005, 'reopened viewer starts at fit');
        await touch('touchStart', [finger(0, cx, cy)]);
        await touch('touchMove', [finger(0, cx + 60, cy + 30)]);
        assert.ok((await matrix()).x > 0, 'fit image resists a drag rather than ignoring touch');
        await touch('touchCancel', []);
        await page.waitForFunction(
            () =>
                Math.abs(
                    new DOMMatrix(
                        getComputedStyle(document.querySelector('[data-testid="zoom-image"]'))
                            .transform,
                    ).m41,
                ) < 1,
        );
        assert.deepEqual(errors, []);
        console.log(
            'PASS: mobile touch pinch, pinch-to-pan, resisted undershoot, snap-to-fit, canceled touch, and reopened viewer.',
        );
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
