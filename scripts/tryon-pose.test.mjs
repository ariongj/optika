// Run with Node 24: node --test scripts/tryon-pose.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { poseFromLandmarks, safeDims } from '../src/site/tryon/pose.ts';

const options = { dims: safeDims({}), aspect: 1 };
const close = (a, b) => assert.ok(Math.abs(a - b) < 1e-8, a + ' != ' + b);

// Synthetic rigid face. Rotate in image space before stage normalisation.
function face(aspect = 1, tilt = 0, turn = 0) {
  const points = [];
  const c = Math.cos(tilt), s = Math.sin(tilt);
  for (const [i, x, y] of [
    [33, -.15, 0], [133, -.05, 0], [263, .15, 0], [362, .05, 0],
    [468, -.1, 0], [473, .1, 0], [168, 0, -.015], [1, 0, .1],
    [234, -.22, .05], [454, .22, .05],
  ]) {
    const u = x * Math.cos(turn);
    points[i] = { x: .44 + c * u - s * y, y: .4 + aspect * (s * u + c * y) };
  }
  return points;
}

test('glancing sideways, blinking or losing iris landmarks does not move the frame', () => {
  const p = face();
  const neutral = poseFromLandmarks(p, options);
  close(neutral.x, .44);
  close(neutral.y, .411);
  p[468] = { x: .37, y: .41 };
  p[473] = { x: .56, y: .405 };
  p[159] = p[145] = p[468];
  assert.deepEqual(poseFromLandmarks(p, options), neutral);
  assert.deepEqual(poseFromLandmarks(p.slice(0, 468), options), neutral);
});

test('tilt without a matrix rotates the frame without false yaw or scale drift', () => {
  const flat = poseFromLandmarks(face(), options);
  for (const aspect of [9 / 16, 16 / 9]) {
    for (const tilt of [-.45, .45]) {
      const pose = poseFromLandmarks(face(aspect, tilt), { ...options, aspect });
      close(pose.roll, tilt);
      close(pose.yaw, 0);
      close(pose.scale, flat.scale);
      close(pose.x, .44 - .011 * Math.sin(tilt));
      close(pose.y, .4 + .011 * Math.cos(tilt) * aspect);
    }
  }
});

test('a turn is compensated once, then mirrored and manually adjusted in screen space', () => {
  const turn = .6, c = Math.cos(turn), s = Math.sin(turn);
  const matrix = [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1];
  const p = face(1, .2, turn);
  const photo = poseFromLandmarks(p, { ...options, matrix });
  const manual = { scale: .9, horizontal: .03, vertical: -.02, rotation: 9 };
  const live = poseFromLandmarks(p, { ...options, matrix, mirror: true, manual });
  close(photo.scale, poseFromLandmarks(face(), options).scale);
  close(live.scale, photo.scale * .9);
  close(live.x, 1 - photo.x + .03);
  close(live.y, photo.y - .02 * .2 * c * 2.4);
  close(live.yaw, -turn);
  close(live.roll, -.2 + Math.PI / 20);
});

test('partial eye tracks fall back to iris or lids; insufficient tracks return null', () => {
  const p = face();
  p[33] = p[133] = undefined;
  close(poseFromLandmarks(p, options).eyeDistance, .2);
  p[468] = undefined;
  p[159] = { x: .34, y: .38 };
  p[145] = { x: .34, y: .42 };
  close(poseFromLandmarks(p, options).eyeDistance, .2);
  p[159] = p[145] = undefined;
  assert.equal(poseFromLandmarks(p, options), null);
});
