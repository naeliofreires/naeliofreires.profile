import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeroFrameLoop } from '../src/lib/hero/frame-loop.ts';
import { FakeHeroFrameClock } from './support/hero-test-doubles.ts';

test('hero frames are single, cancellable, and stop when drawing is finished', (): void => {
  const clock = new FakeHeroFrameClock();
  const drawn: number[] = [];
  const loop = new HeroFrameLoop(clock, (timestamp): boolean => {
    drawn.push(timestamp);
    return timestamp < 1200;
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
  clock.flush(1300);
  assert.deepEqual(drawn, [100, 116, 1000, 1200]);
  assert.equal(clock.pending.size, 0);
});
