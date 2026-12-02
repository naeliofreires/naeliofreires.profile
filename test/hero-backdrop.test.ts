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

test('layout size changes regenerate a fitted, sparser graph at a capped pixel ratio', (): void => {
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

test('visibility signals govern one frame loop, with static reduced motion on change', (): void => {
  const { canvas, clock, document, hero, motion } = mountFixture();
  hero.intersect(true);
  hero.intersect(true);
  assert.equal(clock.pending.size, 1);
  clock.flush(100);
  assert.ok(canvas.context!.dots.some(({ color }) => color === '#c7ff01'));

  document.toggleHidden(true);
  assert.equal(clock.pending.size, 0);
  document.toggleHidden(false);
  hero.intersect(false);
  assert.equal(clock.pending.size, 0);
  hero.intersect(true);
  motion.change(true);
  assert.equal(clock.pending.size, 0);
  assert.ok(canvas.context!.dots.every(({ color }) => color === '#130537'));
  motion.change(false);
  assert.equal(clock.pending.size, 1);
});

test('mounting with reduced motion paints a static graph even when visible', (): void => {
  const browser = new HeroBrowserFixture();
  browser.motion.change(true);
  mountFixture(browser);
  browser.hero.intersect(true);
  assert.equal(browser.clock.pending.size, 0);
  assert.ok(browser.canvas.context!.dots.length > 0);
  assert.ok(browser.canvas.context!.dots.every(({ color }) => color === '#130537'));
});

test('mouse motion moves nearby nodes while touch and pointer exit leave nodes at rest', (): void => {
  const { canvas, clock, hero } = mountFixture();
  const painter = canvas.context!;
  const initial = painter.dots[0];
  hero.intersect(true);
  clock.flush(0);
  hero.dispatchEvent(new HeroPointerFixture(initial.x + 55, initial.y, 'touch'));
  clock.flush(50);
  assert.equal(painter.dots[0].x, initial.x);

  hero.dispatchEvent(new HeroPointerFixture(initial.x + 55, initial.y, 'mouse'));
  clock.flush(100);
  const displaced = Math.abs(painter.dots[0].x - initial.x);
  assert.ok(displaced > 0);
  hero.dispatchEvent(new Event('pointerleave'));
  clock.flush(150);
  assert.ok(Math.abs(painter.dots[0].x - initial.x) < displaced);
});

test('scrolling reprojects the stationary mouse into the moved canvas', (): void => {
  const scrolled = mountFixture();
  const moved = mountFixture();
  const node = scrolled.canvas.context!.dots[0];
  for (const browser of [scrolled, moved]) {
    browser.hero.intersect(true);
    browser.clock.flush(0);
    browser.hero.dispatchEvent(new HeroPointerFixture(node.x + 45, node.y, 'mouse'));
    browser.clock.flush(50);
  }

  scrolled.canvas.top = -65;
  scrolled.dispatchEvent(new Event('scroll'));
  moved.hero.dispatchEvent(new HeroPointerFixture(node.x + 45, node.y + 65, 'mouse'));
  scrolled.clock.flush(100);
  moved.clock.flush(100);
  assert.deepEqual(scrolled.canvas.context!.dots[0], moved.canvas.context!.dots[0]);
});

test('coarse pointer mode keeps pulses moving more gently', (): void => {
  const desktop = mountFixture();
  const touch = new HeroBrowserFixture();
  touch.coarse.change(true);
  mountFixture(touch);
  desktop.hero.intersect(true);
  touch.hero.intersect(true);

  desktop.clock.flush(0);
  touch.clock.flush(0);
  const start = desktop.canvas.context!.dots.find(({ color }) => color === '#c7ff01')!;
  desktop.clock.flush(50);
  touch.clock.flush(50);
  const desktopPulse = desktop.canvas.context!.dots.find(({ color }) => color === '#c7ff01')!;
  const touchPulse = touch.canvas.context!.dots.find(({ color }) => color === '#c7ff01')!;
  const touchStep = Math.hypot(touchPulse.x - start.x, touchPulse.y - start.y);
  const desktopStep = Math.hypot(desktopPulse.x - start.x, desktopPulse.y - start.y);
  assert.ok(touchStep > 0 && touchStep < desktopStep);
});
