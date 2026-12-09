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
    // One button shows the picks; only then do Edit selection and Submit appear.
    const view = () => page.getByRole('button', { name: /^View \(/ });
    const submit = () => page.getByRole('button', { name: /^Submit/ });
    const submitSelection = async () => {
        if (await view().count()) await view().click();
        await submit().click();
    };
    const panel = page.getByTestId('pitfall-panel');
    const search = panel.getByRole('textbox', { name: 'Search categories or labels' });
    const expandAll = panel.getByRole('button', { name: 'Expand all', exact: true });
    const collapseAll = panel.getByRole('button', { name: 'Collapse all', exact: true });
    await view().waitFor();
    assert.equal(await view().isDisabled(), true, 'empty selection blocked');
    assert.equal(await submit().count(), 0, 'submit waits for the selection view');
    assert.equal(await panel.getByRole('checkbox').count(), 0, 'categories start collapsed');
    const inaccuracy = panel.getByRole('button', {
        name: 'Misinformation · M1: Inaccuracy',
        exact: true,
    });
    assert.equal(await inaccuracy.getAttribute('aria-expanded'), 'false');
    await inaccuracy.click();
    assert.equal(await inaccuracy.getAttribute('aria-expanded'), 'true');
    await page.getByRole('checkbox', { name: 'Data-visual disproportion' }).click();
    await page.getByRole('checkbox', { name: 'Mathematical error' }).click();
    await page.getByRole('checkbox', { name: 'Data-visual disproportion' }).click();
    assert.equal(
        await page
            .getByRole('checkbox', { name: 'Data-visual disproportion' })
            .getAttribute('aria-checked'),
        'false',
    );
    await page.getByRole('button', { name: 'Close pitfalls', exact: true }).click();
    assert.equal((await read()).decisions.length, 2);
    await pitfalls().click();
    await search.fill('  mAtHeMaTiCaL eRrOr  ');
    assert.equal(await panel.getByRole('checkbox').count(), 1, 'label search filters the category');
    await page.getByRole('checkbox', { name: 'Mathematical error' }).click();
    await search.fill('Nonexistent label');
    await panel.getByText('No matching categories or labels.').waitFor();
    assert.equal(await expandAll.isDisabled(), true);
    assert.equal(await view().isEnabled(), true, 'search retains hidden selections');
    await search.fill('inaccuracy');
    assert.equal(
        await panel.getByRole('checkbox').count(),
        14,
        'category search shows all its labels',
    );
    await collapseAll.click();
    assert.equal(await panel.getByRole('checkbox').count(), 0);
    await expandAll.click();
    assert.equal(
        await panel.getByRole('checkbox').count(),
        14,
        'bulk action uses matching categories',
    );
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
    await submitSelection();
    await page
        .getByTestId('pitfall-panel')
        .getByText(/Could not save on this device/)
        .waitFor();
    assert.equal((await read()).decisions.length, 2);
    assert.equal(
        await page
            .getByRole('checkbox', { name: 'Mathematical error' })
            .getAttribute('aria-checked'),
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
    assert.deepEqual((await read()).decisions[2].pitfall_ids, ['lan-liu-004']);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('radio', { name: 'Lan & Liu', exact: true }).click();
    await page.waitForFunction(
        (key) => JSON.parse(localStorage.getItem(key)).activeTaxonomy === 'lan-liu',
        key,
    );
    await page.reload();
    await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('radio', { name: 'Lan & Liu', exact: true, checked: true }).waitFor();
    await page.getByRole('button', { name: 'Back to labeling' }).click();
    await waitEnabled(quality());
    await pitfalls().click();
    await panel.waitFor();
    await expandAll.click();
    assert.equal(await panel.getByRole('checkbox').count(), 76);
    assert.equal(
        await panel.getByText('Misinformation · M1: Inaccuracy', { exact: true }).count(),
        1,
    );
    await panel.getByRole('checkbox', { name: 'Truncated axis', exact: true }).click();
    await submitSelection();
    await waitCount(4);
    const data = await read();
    assert.equal(data.decisions[2].taxonomy_id, 'lan-liu');
    assert.equal(data.decisions[3].taxonomy_id, 'lan-liu');
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('button', { name: 'Review labels', exact: true }).click();
    const downloaded = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download metadata.jsonl', exact: true }).click();
    const file = await downloaded;
    assert.equal(file.suggestedFilename(), 'metadata.jsonl');
    const lines = (await fs.readFile(await file.path(), 'utf8')).trim().split('\n').map(JSON.parse);
    assert.equal(lines.length, 4);
    assert.equal(lines[0].high_quality, false);
    assert.equal(lines[1].label, 'no_chart');
    assert.equal(lines[2].taxonomy_version, '2025');
    assert.deepEqual(lines[2].pitfall_ids, ['lan-liu-004']);
    assert.equal(lines[3].taxonomy_version, '2025');
    assert.deepEqual(lines[3].pitfall_ids, ['lan-liu-003']);
    await page.getByRole('button', { name: 'Back to settings' }).click();
    await page.getByRole('button', { name: 'Back to labeling' }).click();
    await page.waitForURL((url) => url.pathname === '/');
    await waitEnabled(quality());
    await page.reload();
    await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
    await waitEnabled(quality());
    assert.equal((await read()).decisions.length, 4);
    await page.getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('radio', { name: 'Lo et al.', exact: true }).click();
    await page.getByRole('button', { name: 'Back to labeling' }).click();
    await waitEnabled(quality());
    await pitfalls().click();
    await expandAll.click();
    assert.equal(await panel.getByRole('checkbox').count(), 74);
    await search.fill('Truncated Axis');
    await panel.getByRole('checkbox', { name: 'Truncated Axis', exact: true }).click();
    await submitSelection();
    await waitCount(5);
    const loDecision = (await read()).decisions.at(-1);
    assert.equal(loDecision.taxonomy_id, 'lo');
    assert.equal(loDecision.taxonomy_version, '2022');
    assert.deepEqual(loDecision.pitfall_ids, ['lo-015']);
    for (let i = 6; i <= 8; i++) {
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
    let submitBounds = await view().boundingBox();
    assert.ok(
        submitBounds.y >= 0 && submitBounds.y + submitBounds.height <= 915,
        'sheet footer stays visible',
    );
    await page.screenshot({ path: require('node:os').tmpdir() + '/charter-pitfalls.png' });
    await page.getByRole('button', { name: 'Close pitfalls', exact: true }).click();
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
    await expandAll.click();
    await panel.getByRole('checkbox').first().click();
    await panel.getByRole('checkbox').last().click();
    submitBounds = await view().boundingBox();
    assert.ok(
        submitBounds.y >= 0 && submitBounds.y + submitBounds.height <= 640,
        'small screen sheet footer stays visible with selections across the full catalog',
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
