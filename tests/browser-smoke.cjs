const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
(async () => {
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    const context = await browser.newContext({
        viewport: { width: 412, height: 915 },
        acceptDownloads: true,
    });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    const requests = [];
    page.on('request', (r) => {
        if (r.url().includes('.png')) requests.push(r.url());
    });
    const key = 'charter:demo:v1';
    const read = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key);
    const chart = () => page.getByRole('button', { name: 'Chart', exact: true });
    const noChart = () => page.getByRole('button', { name: 'No Chart', exact: true });
    const quality = () => page.getByRole('button', { name: 'High Quality', exact: true });
    const pitfalls = () => page.getByRole('button', { name: 'Pitfalls', exact: true });
    const undo = () => page.getByRole('button', { name: 'Undo last decision' });
    const waitEnabled = async (locator) => {
        await locator.waitFor();
        await page.waitForFunction(() =>
            Array.from(document.querySelectorAll('[role=button]')).some(
                (x) =>
                    x.getAttribute('aria-label') === 'High Quality' &&
                    x.getAttribute('aria-disabled') !== 'true',
            ),
        );
    };
    const waitCount = async (count) =>
        page.waitForFunction(
            ({ key, count }) => JSON.parse(localStorage.getItem(key))?.decisions.length === count,
            {
                key,
                count,
            },
        );
    await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
    await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
    await waitEnabled(quality());
    await page.waitForTimeout(1000);
    assert.equal(requests.length >= 3, true, 'current + two preloads');
    const image = () => page.locator('img[alt^="Unlabeled image:"]').first();
    await image().click();
    await page.waitForTimeout(400);
    assert.equal(await read(), null, 'single tap does not save');
    await image().dblclick({ delay: 90 });
    await waitCount(1);
    assert.equal((await read()).decisions[0].high_quality, true);
    assert.equal((await read()).decisions.length, 1);
    await undo().click();
    await waitCount(0);
    await waitEnabled(quality());
    let box = await image().boundingBox();
    const drag = async (dx, dy) => {
        box = await image().boundingBox();
        const x = box.x + box.width / 2,
            y = box.y + box.height / 2;
        await page.mouse.move(x, y);
        await page.mouse.down();
        await page.mouse.move(x + dx, y + dy, { steps: 12 });
        await page.mouse.up();
    };
    await drag(35, 0);
    await page.waitForTimeout(400);
    assert.equal((await read()).decisions.length, 0, 'short swipe does not save');
    await drag(125, 0);
    await waitCount(1);
    assert.equal((await read()).decisions[0].label, 'chart');
    await waitEnabled(quality());
    await drag(-125, 0);
    await waitCount(2);
    assert.equal((await read()).decisions[1].label, 'no_chart');
    await waitEnabled(quality());
    await drag(0, -110);
    const submit = () => page.getByRole('button', { name: /^Submit/ });
    await submit().waitFor();
    assert.equal(await submit().isDisabled(), true, 'empty selection blocked');
    await page.getByRole('checkbox', { name: 'Unclear labels' }).click();
    await page.getByRole('checkbox', { name: 'Missing context' }).click();
    await page.getByRole('checkbox', { name: 'Unclear labels' }).click();
    assert.equal(
        await page.getByRole('checkbox', { name: 'Unclear labels' }).getAttribute('aria-checked'),
        'false',
    );
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    assert.equal((await read()).decisions.length, 2);
    await pitfalls().click();
    assert.equal(await page.getByRole('textbox').count(), 0, 'no pitfall search');
    await page.getByRole('checkbox', { name: 'Missing context' }).click();
    // Fail the next local save once, and record both requests to verify identical operation IDs on retry.
    await page.evaluate((key) => {
        const original = Storage.prototype.setItem;
        window.saveAttempts = [];
        let fail = true;
        Storage.prototype.setItem = function (k, v) {
            if (k === key) {
                window.saveAttempts.push(JSON.parse(v));
                if (fail) {
                    fail = false;
                    throw new Error('simulated quota failure');
                }
            }
            return original.call(this, k, v);
        };
    }, key);
    await submit().click();
    await page
        .getByTestId('pitfall-panel')
        .getByText(/Could not save on this device/)
        .waitFor();
    assert.equal((await read()).decisions.length, 2);
    assert.equal(
        await page.getByRole('checkbox', { name: 'Missing context' }).getAttribute('aria-checked'),
        'true',
        'selection retained',
    );
    await page.getByRole('button', { name: 'Retry', exact: true }).last().click();
    await waitCount(3);
    await waitEnabled(quality());
    const attempts = await page.evaluate(() => window.saveAttempts);
    assert.equal(
        attempts[0].decisions.at(-1).operation_id,
        attempts[1].decisions.at(-1).operation_id,
    );
    assert.deepEqual((await read()).decisions[2].pitfall_ids, ['demo-ll-02']);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('radio', { name: 'Lo et al., preview vocabulary' }).click();
    await page.waitForFunction(
        (key) => JSON.parse(localStorage.getItem(key)).activeTaxonomy === 'lo-preview',
        key,
    );
    await page.reload();
    await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page
        .getByRole('radio', { name: 'Lo et al., preview vocabulary', checked: true })
        .waitFor();
    await page.getByRole('button', { name: 'Back to labeling' }).click();
    await waitEnabled(quality());
    await pitfalls().click();
    await page.getByRole('checkbox', { name: 'Omitted baseline' }).click();
    await submit().click();
    await waitCount(4);
    const data = await read();
    assert.equal(data.decisions[2].taxonomy_id, 'lan-liu-preview');
    assert.equal(data.decisions[3].taxonomy_id, 'lo-preview');
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download metadata.jsonl', exact: true }).click();
    const file = await downloaded;
    assert.equal(file.suggestedFilename(), 'metadata.jsonl');
    const lines = (await fs.readFile(await file.path(), 'utf8')).trim().split('\n').map(JSON.parse);
    assert.equal(lines.length, 4);
    assert.equal(lines[0].high_quality, false);
    assert.equal(lines[1].label, 'no_chart');
    assert.equal(lines[3].taxonomy_version, 'demo-1');
    await page.getByRole('button', { name: 'Back to labeling' }).click();
    await page.waitForURL((url) => url.pathname === '/');
    await waitEnabled(quality());
    await page.reload();
    await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
    await waitEnabled(quality());
    assert.equal((await read()).decisions.length, 4);
    for (let i = 5; i <= 8; i++) {
        await waitEnabled(quality());
        await noChart().click();
        await waitCount(i);
    }
    await page.getByText('All reviewed. Nicely done.').waitFor();
    await undo().click();
    await waitCount(7);
    await waitEnabled(quality());
    await page.screenshot({ path: require('node:os').tmpdir() + '/charter-verified.png' });
    await pitfalls().click();
    await page.waitForTimeout(400);
    let submitBounds = await submit().boundingBox();
    assert.ok(
        submitBounds.y >= 0 && submitBounds.y + submitBounds.height <= 915,
        'sheet footer stays visible',
    );
    await page.screenshot({ path: require('node:os').tmpdir() + '/charter-pitfalls.png' });
    await page.getByRole('button', { name: 'Cancel', exact: true }).click();
    await page.setViewportSize({ width: 360, height: 640 });
    await page.screenshot({
        path: require('node:os').tmpdir() + '/charter-small.png',
        fullPage: true,
    });
    assert.equal(
        await page.evaluate(() => document.documentElement.scrollWidth > innerWidth),
        false,
        'no horizontal overflow',
    );
    await pitfalls().click();
    await page.waitForTimeout(400);
    for (const option of await page.getByRole('checkbox').all()) await option.click();
    submitBounds = await submit().boundingBox();
    assert.ok(
        submitBounds.y >= 0 && submitBounds.y + submitBounds.height <= 640,
        'small screen sheet footer stays visible with all selected',
    );
    assert.deepEqual(errors, []);
    console.log(
        'PASS: preloading, single/double tap, short/right/left/up swipes, pitfalls/toggle/cancel, save failure/retry, taxonomy persistence/history, JSONL download, reload, completion/undo, small viewport; no page errors.',
    );
    await browser.close();
})().catch((e) => {
    console.error(e);
    process.exit(1);
});
