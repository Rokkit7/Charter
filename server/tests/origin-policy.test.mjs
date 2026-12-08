import assert from 'node:assert/strict';
import test from 'node:test';
import { isAllowedOrigin } from '../src/http/origin-policy.ts';

const client = 'http://localhost:8087';

test('the configured client origin is always allowed', () => {
    assert.equal(isAllowedOrigin(client, client, false), true);
    assert.equal(isAllowedOrigin(client, client, true), true);
});

test('other origins are rejected unless local development origins are enabled', () => {
    assert.equal(isAllowedOrigin('http://localhost:8081', client, false), false);
    assert.equal(isAllowedOrigin('http://localhost:8081', client, true), true);
    assert.equal(isAllowedOrigin('http://127.0.0.1:8081', client, true), true);
    assert.equal(isAllowedOrigin('http://localhost', client, true), true);
});

test('development mode never admits foreign or look-alike origins', () => {
    for (const origin of [
        'https://attacker.test',
        'http://localhost.attacker.test',
        'http://localhost:8081.attacker.test',
        'http://attacker.test:8081',
        'https://localhost:8081',
        'http://localhost:abc',
        'null',
    ])
        assert.equal(isAllowedOrigin(origin, client, true), false, origin);
});
