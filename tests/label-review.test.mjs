import assert from 'node:assert/strict';
import test from 'node:test';
import {
    countVerdicts,
    groupByImage,
    parseManifest,
    resolvePitfalls,
    sortEntries,
    sortReviews,
    verdictOf,
} from '../src/domain/label-review.ts';

const line = (changes = {}) =>
    JSON.stringify({
        file_name: 'images/a.png',
        label: 'chart',
        high_quality: false,
        taxonomy_id: null,
        taxonomy_version: null,
        pitfall_ids: [],
        ...changes,
    });

test('parses personal and team manifest lines', () => {
    const entries = parseManifest(
        `${line()}\n\n${line({ file_name: 'images/b.png', account_id: 'u1', updated_at: 'now' })}\n`,
    );
    assert.equal(entries.length, 2);
    assert.equal(entries[0].accountId, undefined);
    assert.equal(entries[1].accountId, 'u1');
    assert.equal(entries[1].updatedAt, 'now');
});

test('an empty manifest has no entries', () => {
    assert.deepEqual(parseManifest(''), []);
});

test('rejects a line that is not a label and names the line', () => {
    assert.throws(() => parseManifest(`${line()}\nnot json\n`), /Line 2/);
    assert.throws(() => parseManifest(line({ label: 'maybe' })), /Line 1/);
});

test('each decision amounts to one verdict', () => {
    const verdict = (changes) => verdictOf(parseManifest(line(changes))[0]);
    assert.equal(verdict({ label: 'no_chart' }), 'no_chart');
    assert.equal(verdict({ high_quality: true }), 'high_quality');
    assert.equal(verdict({ pitfall_ids: ['x'] }), 'pitfalls');
    assert.equal(verdict({}), 'chart');
});

test('counts verdicts', () => {
    const entries = parseManifest(
        [line(), line({ label: 'no_chart' }), line({ high_quality: true }), line()].join('\n'),
    );
    assert.deepEqual(countVerdicts(entries), {
        chart: 2,
        high_quality: 1,
        pitfalls: 0,
        no_chart: 1,
    });
});

test('groups reviewers per image and flags chart / no chart splits', () => {
    const entries = parseManifest(
        [
            line({ account_id: 'a' }),
            line({ account_id: 'b', label: 'no_chart' }),
            line({ file_name: 'images/b.png', account_id: 'a' }),
            line({ file_name: 'images/b.png', account_id: 'b', high_quality: true }),
        ].join('\n'),
    );
    const [first, second] = groupByImage(entries);
    assert.equal(first.entries.length, 2);
    assert.equal(first.disagree, true);
    assert.equal(second.disagree, false, 'chart vs high quality chart is not a split');
});

test('resolves pitfall ids and keeps unknown ids visible', () => {
    const taxonomies = [
        {
            id: 't',
            name: 'T',
            version: '1',
            entries: [{ id: 't-1', label: 'Truncated axis', category: 'Misinformation' }],
        },
    ];
    const [entry] = parseManifest(
        line({ taxonomy_id: 't', taxonomy_version: '1', pitfall_ids: ['t-1', 't-9'] }),
    );
    assert.deepEqual(resolvePitfalls(entry, taxonomies), [
        { id: 't-1', label: 'Truncated axis', category: 'Misinformation' },
        { id: 't-9', label: 't-9', category: '' },
    ]);
});

test('image order runs first to last or last to first; outcome groups verdicts', () => {
    const entries = parseManifest(
        [
            line({ file_name: 'images/a.png', label: 'no_chart' }),
            line({ file_name: 'images/b.png', label: 'chart' }),
            line({ file_name: 'images/c.png', label: 'no_chart' }),
        ].join(String.fromCharCode(10)),
    );
    const names = (rows) => rows.map((row) => row.fileName);
    assert.deepEqual(names(sortEntries(entries, 'order')), names(entries));
    assert.deepEqual(names(sortEntries(entries, 'order-desc')), names(entries).reverse());
    assert.deepEqual(names(sortEntries(entries, 'outcome')), [
        'images/b.png',
        'images/a.png',
        'images/c.png',
    ]);
    assert.deepEqual(
        names(entries),
        ['images/a.png', 'images/b.png', 'images/c.png'],
        'input untouched',
    );
    const reviews = groupByImage(entries);
    assert.deepEqual(names(sortReviews(reviews, 'order-desc')), names(reviews).reverse());
});
