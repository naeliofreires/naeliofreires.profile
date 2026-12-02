import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  computeEcosystemNodes,
  computeFibonacciSpherePoints,
  computePillarCorePositions,
  createCoreParticleTargets,
  interpolateParticleCloud,
} from '../src/lib/expertise/constellation.ts';
import type { Vec3 } from '../src/lib/expertise/constellation.ts';

const axes = ['x', 'y', 'z'] as const;

function radius(point: Vec3): number {
  const { x, y, z } = point;
  return Math.hypot(x, y, z);
}

function averageRadius(points: readonly Vec3[]): number {
  const distance = points.map(radius);
  return distance.reduce((sum, value) => sum + value, 0) / points.length;
}

test('Fibonacci points span every hemisphere at the requested radius', (): void => {
  const points = computeFibonacciSpherePoints(16, 2.9);
  assert.equal(points.length, 16);
  assert.ok(points.every((point) => Math.abs(radius(point) - 2.9) < 1e-5));

  for (const axis of axes) {
    assert.ok(points.every((point) => Number.isFinite(point[axis])));
    assert.ok(points.some((point) => point[axis] > 0));
    assert.ok(points.some((point) => point[axis] < 0));
  }
  assert.deepEqual(computeFibonacciSpherePoints(0, 2.9), []);
});

test('pillar cores occupy four symmetric quadrants with two depth planes', (): void => {
  const { architecture, mobile, quality, bots } = computePillarCorePositions();
  assert.ok(architecture.x < 0 && architecture.y > 0);
  assert.deepEqual(mobile, { ...architecture, x: -architecture.x });
  assert.deepEqual(quality, { ...architecture, y: -architecture.y, z: -0.25 });
  assert.deepEqual(bots, { ...mobile, y: -mobile.y, z: -0.25 });
  assert.equal(architecture.z, 0.35);
});

test('particle targets are deterministic with separate radii for each state', (): void => {
  const { dispersed, cohesive } = createCoreParticleTargets('mobile', 64);
  assert.equal(dispersed.length, 64);
  assert.equal(cohesive.length, 64);
  assert.ok(averageRadius(dispersed) > averageRadius(cohesive));
  assert.ok(dispersed.every((point) => radius(point) >= 0.75 && radius(point) <= 1.45));
  assert.ok(cohesive.every((point) => radius(point) >= 0.42 && radius(point) <= 0.52));
  assert.deepEqual(createCoreParticleTargets('mobile', 64), { dispersed, cohesive });
  assert.notDeepEqual(createCoreParticleTargets('mobile', 64, 7).dispersed, dispersed);
});

function assertBetween(start: Vec3, end: Vec3, midpoint: Vec3): void {
  for (const axis of axes) {
    const coordinate = midpoint[axis];
    assert.ok(coordinate >= Math.min(start[axis], end[axis]));
    assert.ok(coordinate <= Math.max(start[axis], end[axis]));
  }
}

test('particle interpolation clamps endpoints and eases monotonically between them', (): void => {
  const { dispersed, cohesive } = createCoreParticleTargets('mobile', 64);
  const halfway = interpolateParticleCloud(dispersed, cohesive, 0.5);
  halfway.forEach((point, index) => assertBetween(dispersed[index], cohesive[index], point));
  assert.deepEqual(interpolateParticleCloud(dispersed, cohesive, 0), dispersed);
  assert.deepEqual(interpolateParticleCloud(dispersed, cohesive, 1), cohesive);
  assert.deepEqual(interpolateParticleCloud(dispersed, cohesive, -1), dispersed);
  assert.deepEqual(interpolateParticleCloud(dispersed, cohesive, 2), cohesive);

  const start = [{ x: 0, y: 0, z: 0 }];
  const end = [{ x: 1, y: 1, z: 1 }];
  assert.deepEqual(interpolateParticleCloud(start, end, 0.25), [{ x: 0.15625, y: 0.15625, z: 0.15625 }]);
  assert.throws(() => interpolateParticleCloud(start, [], 0.5), /Received 0 cohesive points. Expected 1/);
});

test('focusing a pillar highlights its primary and shared nodes and dims the rest', (): void => {
  const focused = computeEcosystemNodes('mobile', 'hybrid');
  const idle = computeEcosystemNodes(null, 'fibonacci');
  const mobileStack = focused.filter(({ isHighlighted }) => isHighlighted).map(({ id }) => id);
  assert.deepEqual(mobileStack, ['react-native', 'typescript', 'realm', 'expo']);
  assert.ok(focused.every(({ isHighlighted, isDimmed }) => isHighlighted !== isDimmed));
  assert.equal(new Set(idle.map(({ id }) => id)).size, 16);
  assert.ok(idle.every(({ isHighlighted, isDimmed }) => !isHighlighted && !isDimmed));
});

test('focused and explicit core layouts cluster around the primary anchor', (): void => {
  const clustered = computeEcosystemNodes(null, 'cores');
  const focused = computeEcosystemNodes('mobile', 'fibonacci');
  const sphere = computeEcosystemNodes(null, 'hybrid', 3.5);
  assert.deepEqual(focused.map(({ position }) => position), clustered.map(({ position }) => position));
  assert.ok(sphere.every(({ position }) => Math.abs(radius(position) - 3.5) < 1e-5));

  for (const { position, coreAnchor, pillar } of clustered) {
    assert.deepEqual(coreAnchor, computePillarCorePositions()[pillar]);
    const offset = { x: position.x - coreAnchor.x, y: position.y - coreAnchor.y, z: position.z - coreAnchor.z };
    assert.ok(radius(offset) > 0.7 && radius(offset) < 1.2);
  }
});
