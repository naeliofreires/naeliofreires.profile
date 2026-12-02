import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeroFrameLoop } from '../src/lib/hero/frame-loop.ts';
import { FakeHeroFrameClock } from './support/hero-test-doubles.ts';

test('hero frame scheduling is single, cancellable, and resumes with its visible time', (): void => {
  const clock = new FakeHeroFrameClock();
  const drawn: [number, number][] = [];
  const loop = new HeroFrameLoop(clock, (elapsedMs, deltaMs): void => {
    drawn.push([elapsedMs, deltaMs]);
  });
  loop.start();
  loop.start();
  assert.equal(clock.pending.size, 1);
  clock.flush(100);
  clock.flush(116);
  loop.pause();
  loop.pause();
  assert.equal(clock.pending.size, 0);
  clock.flush(200);
  loop.start();
  clock.flush(1000);
  clock.flush(1200);
  assert.deepEqual(drawn, [[0, 0], [16, 16], [16, 0], [66, 50]]);
});
