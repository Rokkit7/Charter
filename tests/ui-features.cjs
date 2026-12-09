const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');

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
        const opacity = (testId) =>
            page.getByTestId(testId).evaluate((el) => Number(getComputedStyle(el).opacity));
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await ready();
        await page.waitForTimeout(500);

        // A swipe indicator shows for one direction at a time, even on a diagonal drag.
        const box = await page.getByTestId('image-card').boundingBox();
        const cx = box.x + box.width / 2;
        const cy = box.y + box.height / 2;
        const drag = async (dx, dy) => {
            await page.mouse.move(cx, cy);
            await page.mouse.down();
            await page.mouse.move(cx + dx, cy + dy, { steps: 12 });
            await page.waitForTimeout(120);
        };
        const release = async () => {
            await page.mouse.move(cx, cy, { steps: 6 });
            await page.mouse.up();
            await page.waitForTimeout(450);
        };
        await drag(60, -80);
        assert.ok((await opacity('pitfall-swipe-icon')) > 0.5, 'vertical drag shows pitfalls');
        assert.ok((await opacity('chart-swipe-icon')) < 0.05, 'chart stamp hides');
        assert.ok((await opacity('no-chart-swipe-icon')) < 0.05, 'no-chart stamp hides');
        await release();
        await drag(110, -30);
        assert.ok((await opacity('chart-swipe-icon')) > 0.9, 'horizontal drag shows chart');
        assert.ok((await opacity('pitfall-swipe-icon')) < 0.05, 'pitfalls stamp hides');
        await release();
        await drag(-110, -30);
        assert.ok((await opacity('no-chart-swipe-icon')) > 0.9, 'left drag shows no chart');
        assert.ok((await opacity('chart-swipe-icon')) < 0.05);
        await release();

        // Arrow keys decide like swipes do, and Z takes the decision back.
        const percent = (text) =>
            page.waitForFunction(
                (expected) =>
                    document.querySelector('[data-testid="progress-percent"]')?.textContent ===
                    expected,
                text,
            );
        await page.keyboard.press('ArrowRight');
        await percent('13%');
        await ready();
        await page.keyboard.press('z');
        await percent('0%');
        await ready();

        // Label something of each kind for the review page.
        await ready();
        await button('Chart').click();
        await ready();
        await button('No Chart').click();
        await ready();
        await button('High Quality').click();
        await ready();
        await button('Pitfalls').click();
        const panel = page.getByTestId('pitfall-panel');
        await panel.getByRole('button', { name: 'Expand all', exact: true }).click();
        await panel.getByRole('checkbox', { name: 'Truncated axis', exact: true }).click();
        await page.getByRole('button', { name: /^View \(/ }).click();
        await page.getByRole('button', { name: /^Submit/ }).click();
        await ready();

        // The accent color is a persisted choice that recolors the app.
        await button('Settings').click();
        await button('Appearance').click();
        const primaryButton = () =>
            page
                .getByTestId('progress-fill')
                .last()
                .evaluate((el) => getComputedStyle(el).backgroundColor);
        const violet = await primaryButton();
        await page.getByRole('radio', { name: 'Teal', exact: true }).click();
        await page.waitForFunction((key) => localStorage.getItem(key) === 'teal', 'charter:accent');
        assert.notEqual(await primaryButton(), violet, 'accent changes the primary color');
        await page.reload();
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await button('Settings').click();
        await button('Appearance').click();
        await page.getByRole('radio', { name: 'Teal', exact: true, checked: true }).waitFor();
        await page.getByRole('radio', { name: 'Violet', exact: true }).click();
        await button('Back to settings').click();

        // The review page lists what the export will contain and filters it.
        await button('Review labels').click();
        await page.getByText('sales-by-region.png', { exact: true }).waitFor();
        assert.equal(await page.getByText('field-notes.png', { exact: true }).count(), 1);
        const filter = (name) => page.getByRole('checkbox', { name, exact: true });
        await filter('No chart').click();
        assert.equal(await page.getByText('field-notes.png', { exact: true }).count(), 1);
        assert.equal(await page.getByText('sales-by-region.png', { exact: true }).count(), 0);
        // A second chip adds to the first instead of replacing it.
        await filter('Pitfalls').click();
        assert.equal(await page.getByText('field-notes.png', { exact: true }).count(), 1);
        await filter('No chart').click();
        assert.equal(await page.getByText('field-notes.png', { exact: true }).count(), 0);
        const row = page.getByRole('button', { name: /^Show details/ });
        assert.equal(await page.getByText('Truncated axis', { exact: true }).count(), 0);
        await row.click();
        await page.getByText('Truncated axis', { exact: true }).waitFor();
        assert.equal(await page.getByRole('radio', { name: 'Team labels' }).count(), 0);
        // My labels spell out the bar's colors like the team page does.
        assert.equal(await page.getByText(/^High quality \d/).count(), 1);
        const download = page.waitForEvent('download');
        await button('Download metadata.jsonl').click();
        const lines = (await fs.readFile(await (await download).path(), 'utf8')).trim().split('\n');
        assert.equal(lines.length, 4, 'the page shows the same labels the file contains');
        await button('Back to settings').click();
        await button('Back to labeling').waitFor();
        assert.deepEqual(errors, []);
        console.log('PASS: exclusive swipe stamps, accent color picker, label review page.');
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
