const { chromium } = require('playwright');
const http = require('node:http');
const { once } = require('node:events');
const assert = require('node:assert/strict');

(async () => {
    const stub = http.createServer((request, response) => {
        response.setHeader('Access-Control-Allow-Origin', '*');
        response.setHeader('Content-Type', 'application/json');
        response.end(request.url === '/health' ? '{"ok":true}' : '{}');
    });
    stub.listen(0, '127.0.0.1');
    await once(stub, 'listening');
    const stubUrl = `http://127.0.0.1:${stub.address().port}`;
    const stubHost = new URL(stubUrl).host;
    const browser = await chromium.launch({
        channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
        headless: true,
    });
    try {
        const page = await (
            await browser.newContext({ viewport: { width: 390, height: 844 } })
        ).newPage();
        const errors = [];
        page.on('pageerror', (error) => errors.push(error.message));
        const button = (name) => page.getByRole('button', { name, exact: true });
        const online = () => page.getByText(/^Online · \d+ ms$/);
        await page.goto(process.env.CHARTER_URL || 'http://localhost:8087');
        await button('Sign in').waitFor();

        // Nothing is guessed: with no saved server only the address field is offered.
        const field = page.getByRole('textbox', { name: 'Server URL' });
        await field.waitFor();
        assert.equal(await page.getByText('localhost:8090').count(), 0);

        // A bad address is refused with the reason; a good one is saved, selected and checked.
        await field.fill('not a url');
        await button('Save server').click();
        await page.getByText(/Enter a server origin/).waitFor();
        await field.fill(stubUrl);
        await button('Save server').click();
        const trigger = button(`Server: ${stubHost}`);
        await trigger.waitFor();
        await online().waitFor();
        assert.equal(await field.count(), 0);

        // The choice survives a reload; the dropdown lists it and offers adding another.
        await page.reload();
        await trigger.waitFor();
        await online().waitFor();
        assert.equal(await trigger.getAttribute('aria-expanded'), 'false');
        await trigger.click();
        assert.equal(await trigger.getAttribute('aria-expanded'), 'true');
        await page.getByRole('radio', { name: stubHost, exact: true, checked: true }).waitFor();
        await button('Add server').waitFor();

        // Choosing a server closes the sheet; the backdrop closes it too.
        await page.getByRole('radio', { name: stubHost, exact: true }).click();
        await button('Add server').waitFor({ state: 'detached' });
        await trigger.click();
        await button('Close server list').click();
        await button('Add server').waitFor({ state: 'detached' });

        // A failed sign-in is a notification: it must not push the form around.
        await page.getByRole('textbox', { name: 'Email', exact: true }).fill('a@b.test');
        await page.getByLabel('Password', { exact: true }).fill('not-a-real-password');
        const signIn = button('Sign in');
        const before = (await signIn.boundingBox()).y;
        await signIn.click();
        const toast = page.getByTestId('toast');
        await toast.waitFor();
        assert.equal(await toast.getAttribute('role'), 'alert');
        assert.equal((await signIn.boundingBox()).y, before, 'error did not shift the form');
        await page.getByRole('button', { name: 'Dismiss notification' }).click();
        await toast.waitFor({ state: 'detached' });

        // Forgetting the only server brings the address field back.
        await trigger.click();
        await button(`Remove ${stubHost}`).click();
        await field.waitFor();
        assert.deepEqual(errors, []);
        console.log(
            'PASS: known servers are saved, checked live, chosen from a sheet and removed.',
        );
    } finally {
        await browser.close();
        stub.close();
    }
})().catch((error) => {
    console.error(error);
    process.exit(1);
});
