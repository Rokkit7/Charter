const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const context = await browser.newContext({ viewport: { width: 412, height: 915 } });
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
        const progressText = async () =>
            page
                .getByText(/ reviewed$| re-reviewed$/)
                .last()
                .innerText();
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await ready();

        // Main buttons: revert, no chart, chart, high quality, pitfalls.
        const names = ['Undo last decision', 'No Chart', 'Chart', 'High Quality', 'Pitfalls'];
        const xs = [];
        for (const name of names) xs.push((await button(name).boundingBox()).x);
        assert.deepEqual(
            xs,
            [...xs].sort((a, b) => a - b),
            `buttons run left to right in the requested order: ${xs}`,
        );
        assert.equal(await page.getByRole('radiogroup', { name: 'Chart queue' }).count(), 0);

        await button('Chart').click();
        await ready();
        await button('No Chart').click();
        await ready();

        // Settings no longer offers downloads; it summarises the workspace.
        await button('Settings').click();
        await button('Review labels').waitFor();
        assert.equal(await button('Download metadata.jsonl').count(), 0);
        assert.equal(await button('Download team labels').count(), 0);
        assert.equal(await page.getByText(/waiting for re-review/).count(), 0);

        // A decision opens to show the chart and can be reverted into the re-review queue.
        await button('Review labels').click();
        const sales = page.getByRole('button', { name: 'Show details for sales-by-region.png' });
        await sales.click();
        assert.equal(await sales.getAttribute('aria-expanded'), 'true');
        await button('Revert decision').click();
        await page.getByText('sales-by-region.png', { exact: true }).waitFor({ state: 'detached' });
        assert.equal(await page.getByText('field-notes.png', { exact: true }).count(), 1);
        await button('Back to settings').click();
        await page.getByText('1 chart is waiting for re-review', { exact: true }).waitFor();
        await button('Back to labeling').click();

        // The main page tells the user and switches between new and re-review charts.
        const rereview = page.getByRole('radio', { name: '1 chart is waiting for re-review' });
        await rereview.waitFor();
        assert.match(await progressText(), /reviewed$/);
        const newProgress = await page
            .getByText(/\/ \d+ reviewed/)
            .last()
            .innerText();
        await rereview.click();
        await page.getByText(/\/ 1 re-reviewed/).waitFor();
        assert.match(await page.getByText(/\/ 1 re-reviewed/).innerText(), /^0 \/ 1/);
        await ready();
        await button('Chart').click();
        // Answering the last re-review returns to new charts; the tabs disappear.
        await page.getByRole('radiogroup', { name: 'Chart queue' }).waitFor({ state: 'detached' });
        await page
            .getByText(/\/ \d+ reviewed/)
            .last()
            .waitFor();
        assert.equal(
            await page
                .getByText(/\/ \d+ reviewed/)
                .last()
                .innerText(),
            newProgress,
            'answering a re-review does not change new-chart progress',
        );

        // Undoing an answered re-review sends the chart back and follows it there.
        await ready();
        await button('Undo last decision').click();
        await page
            .getByRole('radio', { name: '1 chart is waiting for re-review', checked: true })
            .waitFor();

        // The pitfall sheet keeps one toolbar line and grows for the selected chips.
        await ready();
        await page.getByRole('radio', { name: 'New', exact: true }).click();
        await ready();
        await button('Pitfalls').click();
        const panel = page.getByTestId('pitfall-panel');
        await panel.waitFor();
        await page.waitForTimeout(700);
        assert.equal(await panel.getByRole('heading', { name: 'Pitfalls' }).count(), 0);
        const search = panel.getByRole('textbox', { name: 'Search categories or labels' });
        const expand = panel.getByRole('button', { name: 'Expand all', exact: true });
        const close = panel.getByRole('button', { name: 'Close pitfalls', exact: true });
        const selectedFilter = (count) => panel.getByRole('button', { name: `View (${count})` });
        const [s, e, c] = await Promise.all([search, expand, close].map((x) => x.boundingBox()));
        const center = (b) => b.y + b.height / 2;
        for (const other of [e, c]) assert.ok(Math.abs(center(s) - center(other)) < 4);
        const space = page.getByTestId('pitfall-image-space');
        const before = { panel: await panel.boundingBox(), image: await space.boundingBox() };
        await expand.click();
        await panel.getByRole('checkbox', { name: 'Truncated axis', exact: true }).click();
        await panel.getByRole('checkbox', { name: '3D effect', exact: true }).click();
        await page.waitForTimeout(400);
        const after = { panel: await panel.boundingBox(), image: await space.boundingBox() };
        for (const [name, box] of Object.entries(before))
            for (const key of ['x', 'y', 'width', 'height'])
                assert.ok(
                    Math.abs(box[key] - after[name][key]) < 1,
                    `picking pitfalls does not move or resize the ${name} (${key})`,
                );
        // The count button narrows the list to the picks and back.
        const total = await panel.getByRole('checkbox').count();
        await selectedFilter(2).click();
        assert.equal(await panel.getByRole('checkbox').count(), 2);
        // In the selection view the footer offers going back to editing, or submitting.
        assert.equal(await panel.getByRole('button', { name: /^View \(/ }).count(), 0);
        await panel.getByRole('button', { name: 'Submit (2)', exact: true }).waitFor();
        await panel.getByRole('button', { name: 'Edit selection', exact: true }).click();
        assert.equal(await panel.getByRole('checkbox').count(), total);
        await selectedFilter(2).click();

        await panel.getByRole('checkbox', { name: '3D effect', exact: true }).click();
        assert.equal(await panel.getByRole('checkbox').count(), 1, 'unchecking drops it from view');
        await panel.getByRole('checkbox', { name: 'Truncated axis', exact: true }).click();
        assert.equal(
            await panel.getByRole('checkbox').count(),
            total,
            'the filter switches off with the last pick',
        );
        assert.deepEqual(errors, []);
        console.log('PASS: button order, revert and re-review queue, settings, pitfall sheet.');
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
