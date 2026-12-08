import assert from 'node:assert/strict';
import test from 'node:test';
import { rubberBand, ViewerGestures } from '../src/lib/gestures/viewer-gestures.ts';
import { swipeChoice, swipeRearmed } from '../src/lib/gestures/swipe.ts';

const point = (id, x, y = 400) => ({ id, x, y });

function viewer() {
    const controller = new ViewerGestures(() => {});
    controller.setViewport(400, 800);
    controller.setImage(400, 400);
    return controller;
}

test('pinch zoom keeps the off-center focal point under the fingers', () => {
    const v = viewer();
    v.begin([point(1, 100), point(2, 200)]);
    v.move([point(1, 50), point(2, 250)]);
    assert.equal(v.value.scale, 2);
    assert.equal(v.value.x, 50);
    assert.equal(v.value.y, 0);
});
test('lifting one finger continues smoothly as a pan; replacing fingers rebases without a jump', () => {
    const v = viewer();
    v.begin([point(1, 100), point(2, 200)]);
    v.move([point(1, 50), point(2, 250)]);
    v.end([point(1, 50)]);
    v.move([point(1, 80)]);
    assert.equal(v.value.x, 80);
    assert.equal(v.value.scale, 2);
    v.move([point(3, 120)]);
    assert.equal(v.value.x, 80);
    v.move([point(3, 140)]);
    assert.equal(v.value.x, 100);
});
test('pinching below fit is elastic until release then returns to centered fit', () => {
    const v = viewer();
    v.begin([point(1, 100), point(2, 300)]);
    v.move([point(1, 180), point(2, 220)]);
    assert.ok(v.value.scale < 1 && v.value.scale > 0.65);
    const smaller = v.value.scale;
    v.move([point(1, 190), point(2, 210)]);
    assert.ok(v.value.scale < smaller);
    v.end();
    assert.deepEqual(v.value, { scale: 1, x: 0, y: 0, rotation: 0 });
});
test('zoom and pan resist outer bounds and settle to actual contained-image bounds', () => {
    const v = viewer();
    v.begin([point(1, 190), point(2, 210)]);
    v.move([point(1, 0), point(2, 400)]);
    assert.ok(v.value.scale > 5 && v.value.scale < 5.75);
    v.end();
    assert.equal(v.value.scale, 5);
    v.begin([point(1, 200)]);
    v.move([point(1, 2000, 2500)]);
    v.end();
    assert.equal(v.value.x, 800);
    assert.equal(v.value.y, 600);
});
test('pan at fit has resistance and snaps back; a viewport resize recenters as needed', () => {
    const v = viewer();
    v.begin([point(1, 200)]);
    v.move([point(1, 250, 450)]);
    assert.ok(v.value.x > 0 && v.value.x < 50);
    assert.ok(v.value.y > 0 && v.value.y < 50);
    v.end();
    assert.deepEqual(v.value, { scale: 1, x: 0, y: 0, rotation: 0 });
    v.setViewport(800, 400);
    assert.deepEqual(v.value, { scale: 1, x: 0, y: 0, rotation: 0 });
});
test('wheel zoom is anchored and can undershoot then snap back', () => {
    const v = viewer();
    v.wheel(-200, { x: 100, y: 400 });
    assert.ok(v.value.scale > 1 && v.value.x > 0);
    for (let i = 0; i < 8; i++) {
        const previous = v.value.scale;
        v.wheel(250);
        assert.ok(v.value.scale < previous, 'continued scroll-out shrinks monotonically');
    }
    assert.ok(v.value.scale < 1 && v.value.scale > 0.65);
    v.settle();
    assert.deepEqual(v.value, { scale: 1, x: 0, y: 0, rotation: 0 });
});
test('rubber band is continuous at limits and bounded', () => {
    assert.equal(rubberBand(1, 1, 5, 0.35), 1);
    assert.equal(rubberBand(5, 1, 5, 0.75), 5);
    assert.ok(rubberBand(-1000, 1, 5, 0.35) > 0.65);
    assert.ok(rubberBand(1000, 1, 5, 0.75) < 5.75);
});
test('haptic and commit thresholds agree and have a rearm dead zone', () => {
    assert.equal(swipeChoice(90, 0), null);
    assert.equal(swipeChoice(91, 0), 'chart');
    assert.equal(swipeChoice(-91, 0), 'no_chart');
    assert.equal(swipeChoice(0, -76), 'pitfalls');
    assert.equal(swipeChoice(100, -120), 'pitfalls');
    assert.equal(swipeChoice(-110, -90), 'no_chart');
    assert.equal(swipeChoice(100, 110), null);
    assert.equal(swipeRearmed(85, 0), false);
    assert.equal(swipeRearmed(60, 0), true);
    assert.equal(swipeRearmed(0, -65), false);
    assert.equal(swipeRearmed(0, -50), true);
});

const twistPoints = (angle, radius = 100) => {
    const radians = (angle * Math.PI) / 180;
    return [
        point(1, 200 - Math.cos(radians) * radius, 400 - Math.sin(radians) * radius),
        point(2, 200 + Math.cos(radians) * radius, 400 + Math.sin(radians) * radius),
    ];
};
test('two-finger rotation always settles to the nearest quarter turn', () => {
    for (const [angle, expected] of [
        [86, 90],
        [-87, -90],
        [178, 180],
        [35, 0],
        [101, 90],
        [104, 90],
        [46, 90],
    ]) {
        const v = viewer();
        v.begin(twistPoints(0));
        v.move(twistPoints(angle));
        assert.ok(Math.abs(v.value.rotation - angle) < 1e-8);
        v.end();
        assert.ok(Math.abs(v.value.rotation - expected) < 1e-8);
    }
});
test('rotation crosses the angle wrap smoothly and continues after one finger lifts', () => {
    const v = viewer();
    v.begin(twistPoints(0));
    for (const angle of [45, 90, 135, 179, 225, 269]) v.move(twistPoints(angle));
    assert.ok(Math.abs(v.value.rotation - 269) < 1e-8);
    const one = twistPoints(269).slice(0, 1);
    v.end(one);
    v.move([{ ...one[0], x: one[0].x + 20 }]);
    assert.ok(Math.abs(v.value.rotation - 269) < 1e-8);
    v.end();
    assert.equal(v.value.rotation, 270);
});
test('rotated portrait images can shrink to fit rather than remaining cropped', () => {
    const v = viewer();
    v.setImage(200, 800);
    v.begin(twistPoints(0));
    v.move(twistPoints(89, 10));
    v.end();
    assert.equal(v.value.rotation, 90);
    assert.ok(Math.abs(v.value.scale - 0.5) < 1e-8);
    assert.ok(Math.abs(v.value.x) < 1e-8 && Math.abs(v.value.y) < 1e-8);
});
test('rotation keeps the focal point under an off-center pinch when pan bounds permit', () => {
    const v = new ViewerGestures(() => {});
    v.setViewport(400, 400);
    v.setImage(400, 400);
    v.sync({ scale: 2, x: 0, y: 0, rotation: 0 });
    v.begin([point(1, 100, 200), point(2, 200, 200)]);
    v.move([point(1, 150, 150), point(2, 150, 250)]);
    assert.ok(Math.abs(v.value.x + 50) < 1e-8 && Math.abs(v.value.y - 50) < 1e-8);
});
