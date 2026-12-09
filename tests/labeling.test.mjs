import assert from 'node:assert/strict';
import test from 'node:test';
import {
    exportManifest,
    initialState,
    openImages,
    orderReviewQueue,
    parseSavedState,
    recordDecision,
    rereviewImages,
    rereviewProgress,
    revertDecision,
    undoDecision,
} from '../src/domain/labeling.ts';

const images = [
    { id: 'a', file_name: 'images/a.png' },
    { id: 'b', file_name: 'images/b.png' },
];
const decision = (changes = {}) => ({
    image_id: 'a',
    label: 'chart',
    high_quality: false,
    taxonomy_id: null,
    taxonomy_version: null,
    pitfall_ids: [],
    operation_id: 'op-1',
    updated_at: '2026-11-15T12:00:00Z',
    ...changes,
});

test('high quality exports the specified schema; undo reopens the image and removes its export', () => {
    const state = recordDecision(initialState, decision({ high_quality: true }));
    assert.deepEqual(
        openImages(images, state).map((i) => i.id),
        ['b'],
    );
    assert.deepEqual(JSON.parse(exportManifest(images, state)), {
        file_name: 'images/a.png',
        label: 'chart',
        high_quality: true,
        taxonomy_id: null,
        taxonomy_version: null,
        pitfall_ids: [],
    });
    const undone = undoDecision(state);
    assert.equal(exportManifest(images, undone), '');
    assert.equal(openImages(images, undone).length, 2);
});
test('retries are idempotent and conflicting reuse of an operation ID is rejected', () => {
    const d = decision();
    const state = recordDecision(initialState, d);
    assert.equal(recordDecision(state, d), state);
    assert.throws(() => recordDecision(state, { ...d, label: 'no_chart' }));
});
test('replacement keeps exactly one current label per image', () => {
    const state = recordDecision(
        recordDecision(initialState, decision()),
        decision({
            operation_id: 'op-2',
            label: 'no_chart',
        }),
    );
    assert.equal(state.decisions.length, 1);
    assert.equal(JSON.parse(exportManifest(images, state)).label, 'no_chart');
});
test('quality and pitfall invariants are enforced', () => {
    assert.throws(() =>
        recordDecision(initialState, decision({ label: 'no_chart', high_quality: true })),
    );
    assert.throws(() => recordDecision(initialState, decision({ pitfall_ids: ['p'] })));
    assert.throws(() =>
        recordDecision(initialState, decision({ taxonomy_id: 't', taxonomy_version: '1' })),
    );
    assert.throws(() =>
        recordDecision(
            initialState,
            decision({
                taxonomy_id: 't',
                taxonomy_version: '1',
                pitfall_ids: ['p', 'p'],
            }),
        ),
    );
    assert.throws(() =>
        recordDecision(
            initialState,
            decision({
                label: 'no_chart',
                taxonomy_id: 't',
                taxonomy_version: '1',
                pitfall_ids: ['p'],
            }),
        ),
    );
});
test('taxonomy preferences do not rewrite historical taxonomy IDs or versions', () => {
    const d = decision({
        taxonomy_id: 'lan-liu',
        taxonomy_version: '2025',
        pitfall_ids: ['p1', 'p2'],
    });
    const state = { ...recordDecision(initialState, d), activeTaxonomy: 'lo' };
    const row = JSON.parse(exportManifest(images, state));
    assert.equal(row.taxonomy_id, 'lan-liu');
    assert.deepEqual(row.pitfall_ids, ['p1', 'p2']);
    assert.equal(exportManifest(images, undoDecision(state)), '');
});
test('session skipping leaves the export and progress untouched', () => {
    assert.deepEqual(
        openImages(images, initialState, ['a']).map((i) => i.id),
        ['b'],
    );
    assert.equal(exportManifest(images, initialState), '');
    assert.equal(initialState.decisions.length, 0);
});
test('saved state round trips; corrupt and duplicate saved data fail without resetting progress', () => {
    const state = recordDecision(initialState, decision());
    assert.deepEqual(parseSavedState(JSON.stringify(state)), state);
    assert.throws(() => parseSavedState('{bad json'));
    assert.throws(() => parseSavedState(JSON.stringify({ ...state, version: 2 })));
    assert.throws(() =>
        parseSavedState(
            JSON.stringify({
                ...state,
                decisions: [...state.decisions, ...state.decisions],
            }),
        ),
    );
    assert.throws(() =>
        parseSavedState(
            JSON.stringify({ ...state, decisions: [decision({ high_quality: 'yes' })] }),
        ),
    );
});
test('unlabeled images never appear in a manifest', () => {
    const state = recordDecision(initialState, decision());
    const lines = exportManifest(images, state).trim().split('\n');
    assert.equal(lines.length, 1);
    assert.equal(JSON.parse(lines[0]).file_name, 'images/a.png');
});

test('review queue puts deferred images last and a focused image first', () => {
    const open = ['a', 'b', 'c', 'd'].map((id) => ({ id, file_name: `images/${id}.png` }));
    const ids = (queue) => queue.map((image) => image.id);
    assert.deepEqual(ids(orderReviewQueue(open, [], null)), ['a', 'b', 'c', 'd']);
    assert.deepEqual(ids(orderReviewQueue(open, ['a', 'c'], null)), ['b', 'd', 'a', 'c']);
    assert.deepEqual(ids(orderReviewQueue(open, ['a'], 'c')), ['c', 'b', 'd', 'a']);
    assert.deepEqual(ids(orderReviewQueue(open, ['gone'], 'missing')), ['a', 'b', 'c', 'd']);
});

test('reverting a decision queues the image; answering it flags the decision and clears the queue', () => {
    const decided = recordDecision(
        recordDecision(initialState, decision()),
        decision({ image_id: 'b', operation_id: 'op-2' }),
    );
    const reverted = revertDecision(decided, 'a');
    assert.deepEqual(reverted.rereview, ['a']);
    assert.deepEqual(
        reverted.decisions.map((d) => d.image_id),
        ['b'],
    );
    assert.deepEqual(openImages(images, reverted), [], 'a reverted image is not a new one');
    assert.deepEqual(
        rereviewImages(images, reverted).map((i) => i.id),
        ['a'],
    );
    assert.deepEqual(rereviewProgress(reverted), { answered: 0, total: 1 });
    const answered = recordDecision(reverted, decision({ operation_id: 'op-3' }));
    assert.deepEqual(answered.rereview, []);
    assert.equal(answered.decisions.at(-1).rereview, true);
    assert.deepEqual(rereviewProgress(answered), { answered: 1, total: 1 });
    assert.throws(() => revertDecision(initialState, 'a'), /No decision/);
});

test('undoing an answered re-review sends the image back to the queue', () => {
    const reverted = revertDecision(recordDecision(initialState, decision()), 'a');
    const answered = recordDecision(reverted, decision({ operation_id: 'op-3' }));
    const undone = undoDecision(answered);
    assert.deepEqual(undone.rereview, ['a']);
    assert.deepEqual(undone.decisions, []);
    const plain = undoDecision(
        recordDecision(initialState, decision({ image_id: 'b', operation_id: 'op-4' })),
    );
    assert.deepEqual(plain.rereview, [], 'undoing a new decision does not queue anything');
});

test('saved progress without a re-review queue loads and inconsistent queues are rejected', () => {
    const legacy = { version: 1, activeTaxonomy: 'lo', decisions: [decision()] };
    assert.deepEqual(parseSavedState(JSON.stringify(legacy)).rereview, []);
    assert.throws(
        () => parseSavedState(JSON.stringify({ ...legacy, rereview: ['a'] })),
        /re-review/,
    );
    assert.throws(
        () => parseSavedState(JSON.stringify({ ...legacy, decisions: [], rereview: ['a', 'a'] })),
        /re-review/,
    );
});
