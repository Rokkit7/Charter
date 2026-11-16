const { chromium } = require('playwright');
const assert = require('node:assert/strict');
(async () => {
    const b = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const context = await b.newContext({ viewport: { width: 412, height: 915 } });
        const p = await context.newPage();
        const blocked = '**/*sales-by-region.png*';
        await p.route(blocked, (r) => r.abort());
        await p.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await p.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await p.getByText('Image unavailable', { exact: true }).waitFor();
        await p.getByRole('button', { name: 'Skip', exact: true }).click();
        await p.getByText('field-notes.png', { exact: true }).waitFor();
        assert.equal(await p.evaluate(() => localStorage.getItem('charter:demo:v1')), null);
        for (let i = 1; i <= 7; i++) {
            const button = p.getByRole('button', { name: 'No Chart', exact: true });
            await p.waitForFunction(() =>
                Array.from(document.querySelectorAll('[role=button]')).some(
                    (x) =>
                        x.getAttribute('aria-label') === 'High Quality' &&
                        x.getAttribute('aria-disabled') !== 'true',
                ),
            );
            await button.click();
            await p.waitForFunction(
                (i) => JSON.parse(localStorage.getItem('charter:demo:v1'))?.decisions.length === i,
                i,
            );
        }
        await p.getByText('You’re through the queue.', { exact: true }).waitFor();
        await p.getByRole('button', { name: 'Review skipped images' }).click();
        await p.getByText('Image unavailable', { exact: true }).waitFor();
        await p.unroute(blocked);
        await p.getByRole('button', { name: 'Retry image', exact: true }).click();
        await p.getByRole('button', { name: 'High Quality', exact: true }).waitFor();
        await p.waitForFunction(() =>
            Array.from(document.querySelectorAll('[role=button]')).some(
                (x) =>
                    x.getAttribute('aria-label') === 'High Quality' &&
                    x.getAttribute('aria-disabled') !== 'true',
            ),
        );
        await p.getByRole('button', { name: 'High Quality', exact: true }).click();
        await p.getByText('All reviewed. Nicely done.').waitFor();
        assert.equal(
            (await p.evaluate(() => JSON.parse(localStorage.getItem('charter:demo:v1')))).decisions
                .length,
            8,
        );
        const manifest = await p.evaluate(async () => await (await fetch('/manifest.json')).json());
        assert.equal(manifest.display, 'standalone');
        console.log(
            'PASS: unavailable image, session-only Skip, skipped-queue recovery, Retry image, completion, manifest.',
        );
    } finally {
        await b.close();
    }
})().catch((e) => {
    console.error(e);
    process.exit(1);
});
