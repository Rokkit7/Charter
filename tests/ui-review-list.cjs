const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const page = await (
            await browser.newContext({ viewport: { width: 390, height: 520 } })
        ).newPage();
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
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');

        // The password can be revealed and hidden again on the sign-in page.
        await page.getByRole('textbox', { name: 'Server URL' }).waitFor();
        const password = page.getByLabel('Password', { exact: true });
        assert.equal(await password.getAttribute('type'), 'password');
        await button('Show password').click();
        assert.notEqual(await password.getAttribute('type'), 'password');
        await button('Hide password').click();
        assert.equal(await password.getAttribute('type'), 'password');
        // The eye is a bare icon, not a filled button.
        assert.equal(
            await button('Show password').evaluate((el) => getComputedStyle(el).backgroundColor),
            'rgba(0, 0, 0, 0)',
        );

        await page.getByRole('button', { name: 'Use local demo', exact: true }).click();
        await ready();
        for (let i = 0; i < 8; i++) {
            await button(i % 3 === 0 ? 'No Chart' : 'Chart').click();
            await page.waitForTimeout(450);
            if (i < 7) await ready();
        }

        await page.getByRole('button', { name: 'Settings', exact: true }).click();
        assert.equal(await page.getByText('High quality', { exact: true }).count(), 0, 'no tally');
        await button('Review labels').click();
        await page.getByText('sales-by-region.png', { exact: true }).waitFor();

        // Titles in list order; image order runs either way, outcome groups verdicts.
        const titles = () =>
            page
                .locator('[aria-label^="Show details for"]')
                .evaluateAll((els) =>
                    els.map((el) => el.getAttribute('aria-label').replace('Show details for ', '')),
                );
        const sortBy = async (name) => {
            await page.getByRole('button', { name: /^Sort:/ }).click();
            await page.getByRole('radio', { name, exact: true }).click();
        };
        assert.equal(await page.getByRole('radio', { name: 'Name' }).count(), 0, 'no name sort');
        const forward = await titles();
        await sortBy('Image order (last to first)');
        assert.deepEqual(await titles(), [...forward].reverse(), 'descending reverses the order');
        await sortBy('Outcome');
        assert.equal((await titles()).length, forward.length);
        await sortBy('Image order (first to last)');
        assert.deepEqual(await titles(), forward);

        // Rows are flat with a faint gradient inside: no stripe, no outward glow, no rounding.
        const rowLook = await page.evaluate(() => {
            const all = [...document.querySelectorAll('div')];
            return {
                gradients: all.filter((n) =>
                    getComputedStyle(n).backgroundImage.includes('linear-gradient'),
                ).length,
                glowing: all.filter((n) => getComputedStyle(n).boxShadow !== 'none').length,
                striped: all.filter((n) => getComputedStyle(n).borderLeftWidth === '5px').length,
            };
        });
        assert.ok(rowLook.gradients >= forward.length, 'each row carries a gradient');
        assert.equal(rowLook.glowing, 0, 'nothing glows outwards');
        assert.equal(rowLook.striped, 0, 'no left stripe');

        // The scrubber follows the list and drags through all of it.
        const scrubber = page.getByTestId('list-scrubber');
        await scrubber.waitFor();
        const box = await scrubber.boundingBox();
        await page.mouse.move(box.x + box.width - 8, box.y + 24);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width - 8, box.y + box.height - 4, { steps: 10 });
        const bubble = page.getByText(/^\d+ \/ \d+$/);
        await bubble.waitFor();
        // The bubble must lay out on a single readable line inside the viewport.
        const bubbleBox = await bubble.boundingBox();
        const viewport = page.viewportSize();
        assert.ok(bubbleBox.height < 24, `bubble text wrapped: ${bubbleBox.height}px tall`);
        assert.ok(bubbleBox.x >= 0 && bubbleBox.x + bubbleBox.width <= viewport.width);
        await page.mouse.up();
        const lastTitle = (await titles()).at(-1);
        assert.ok(await page.getByText(lastTitle, { exact: true }).last().isVisible());

        // Several decisions can be picked and reverted in one go.
        await page.evaluate(() => window.scrollTo(0, 0));
        await button('Select').click();
        await button('Revert (0)').waitFor();
        assert.equal(await button('Revert (0)').isDisabled(), true);
        const rows = page.getByRole('checkbox', { name: /^Select (?!all)/ });
        const before = await rows.count();
        await rows.nth(0).click();
        await rows.nth(1).click();
        await page.getByText('2 selected', { exact: true }).waitFor();
        await button('Revert (2)').click();
        await page.getByText('Revert 2 decisions?', { exact: true }).waitFor();
        await button('Cancel').click();
        await button('Revert (2)').click();
        await button('Revert').click();
        await page.getByText('2 charts sent back for re-review.', { exact: true }).waitFor();
        await button('Select').waitFor();
        assert.ok((await titles()).length < forward.length, `list shrank from ${before}`);
        assert.deepEqual(errors, []);
        console.log(
            'PASS: password icon, no tally, two-way image order, gradient rows, scrubber bubble, bulk revert.',
        );
    } finally {
        await browser.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
