import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mountHeroBackdrop } from '../src/lib/hero/backdrop.ts';
import { HeroBrowserFixture, HeroPointerFixture } from './support/hero-browser-fixture.ts';

function mountFixture(view: HeroBrowserFixture = new HeroBrowserFixture()): HeroBrowserFixture {
  mountHeroBackdrop(view.canvas as unknown as HTMLCanvasElement);
  return view;
}

test('an unavailable 2D context leaves the unpainted canvas and schedules no frames', (): void => {
  const browser = new HeroBrowserFixture();
  browser.canvas.context = null;
  mountFixture(browser);
  browser.hero.intersect(true);
  assert.equal(browser.canvas.width, 300);
  assert.equal(browser.clock.pending.size, 0);
});

test('layout changes refit the dot field at a capped pixel ratio', (): void => {
  const { canvas, clock } = mountFixture();
  const painter = canvas.context!;
  const wideCount = painter.dots.length;
  assert.equal(canvas.width, 2880);
  assert.equal(painter.ratio, 2);
  assert.equal(clock.pending.size, 0);

  canvas.resize(390);
  assert.equal(canvas.width, 780);
  assert.ok(painter.dots.length < wideCount / 2);
  const lastPaint = painter.clears;
  canvas.resize(390);
  assert.equal(painter.clears, lastPaint);
});

test('display resolution changes refit the backing pixels without a CSS resize', (): void => {
  const browser = mountFixture();
  const { canvas } = browser;

  browser.changePixelRatio(1);
  assert.equal(canvas.width, 1440);
  assert.equal(canvas.context!.ratio, 1);

  browser.changePixelRatio(1.5);
  assert.equal(canvas.width, 2160);
  assert.equal(canvas.context!.ratio, 1.5);
});

test('visibility and motion preference cancel active waves without restarting them', (): void => {
  const { canvas, clock, document, hero, motion } = mountFixture();
  const rest = canvas.context!.dots;
  hero.intersect(true);
  assert.equal(clock.pending.size, 0);

  const blockers = [document.toggleHidden.bind(document), motion.change.bind(motion),
    (blocked: boolean) => hero.intersect(!blocked)];
  for (const [index, block] of blockers.entries()) {
    const now = index * 1000;
    hero.dispatchEvent(new HeroPointerFixture(210, 110, 'mouse', now));
    clock.flush(now + 160);
    assert.notDeepEqual(canvas.context!.dots, rest);

    block(true);
    assert.equal(clock.pending.size, 0);
    assert.deepEqual(canvas.context!.dots, rest);
    hero.dispatchEvent(new HeroPointerFixture(270, 110, 'mouse', now + 250));
    assert.equal(clock.pending.size, 0);

    block(false);
    assert.equal(clock.pending.size, 0);
    assert.deepEqual(canvas.context!.dots, rest);
  }
});

test('mounting with reduced motion paints the same field and ignores mouse movement', (): void => {
  const rest = mountFixture().canvas.context!.dots;
  const browser = new HeroBrowserFixture();
  browser.motion.change(true);
  mountFixture(browser);
  browser.hero.intersect(true);
  browser.hero.dispatchEvent(new HeroPointerFixture(210, 110, 'mouse', 0));
  assert.equal(browser.clock.pending.size, 0);
  assert.deepEqual(browser.canvas.context!.dots, rest);
});

test('a mouse wave expands after pointer exit and leaves a static field when it dissipates', (): void => {
  const { canvas, clock, hero } = mountFixture();
  const painter = canvas.context!;
  const rest = painter.dots;
  const near = rest.findIndex(({ x, y }) => x === 250 && y === 110);
  const far = rest.findIndex(({ x, y }) => x === 310 && y === 110);
  hero.intersect(true);
  hero.dispatchEvent(new HeroPointerFixture(210, 110, 'mouse', 0));
  clock.flush(160);
  assert.ok(painter.dots[near].x > rest[near].x);
  assert.deepEqual(painter.dots[far], rest[far]);

  hero.dispatchEvent(new Event('pointerleave'));
  clock.flush(340);
  assert.deepEqual(painter.dots[near], rest[near]);
  assert.ok(painter.dots[far].x > rest[far].x);

  clock.flush(900);
  assert.deepEqual(painter.dots, rest);
  assert.equal(clock.pending.size, 0);
  const lastPaint = painter.clears;
  clock.flush(1000);
  assert.equal(painter.clears, lastPaint);
});

test('touch and scrolling under a stationary mouse do not start waves', (): void => {
  const browser = mountFixture();
  const { canvas, clock, hero } = browser;
  const rest = canvas.context!.dots;
  hero.intersect(true);
  hero.dispatchEvent(new HeroPointerFixture(210, 110, 'touch', 0));
  assert.equal(clock.pending.size, 0);
  assert.equal(canvas.context!.dots, rest);

  hero.dispatchEvent(new HeroPointerFixture(210, 110, 'mouse', 100));
  clock.flush(260);
  assert.notDeepEqual(canvas.context!.dots, rest);
  clock.flush(1000);
  canvas.top = -65;
  browser.dispatchEvent(new Event('scroll'));
  hero.dispatchEvent(new HeroPointerFixture(210, 110, 'mouse', 1100));
  assert.equal(clock.pending.size, 0);
  assert.deepEqual(canvas.context!.dots, rest);
});
