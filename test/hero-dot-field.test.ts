import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HeroDotField } from '../src/lib/hero/dot-field.ts';
import { RecordingHeroPainter } from './support/hero-test-doubles.ts';

const ink = '#130537';

test('the resting backdrop is a centered, regular lattice of unconnected ink dots', (): void => {
  const field = new HeroDotField({ width: 390, height: 240 });
  const painter = new RecordingHeroPainter();
  field.paint(painter as unknown as CanvasRenderingContext2D, ink);

  const { dots } = painter;
  const firstRow = dots.filter(({ y }) => y === dots[0].y);
  const gap = firstRow[1].x - firstRow[0].x;
  assert.ok(gap > 0);
  assert.equal(firstRow[0].x + firstRow.at(-1)!.x, 390);
  assert.equal(dots[0].y + dots.at(-1)!.y, 240);
  for (const [index, dot] of dots.entries()) {
    assert.equal(dot.x, firstRow[0].x + (index % firstRow.length) * gap);
    assert.equal(dot.y, dots[0].y + Math.floor(index / firstRow.length) * gap);
    assert.equal(dot.color, ink);
  }
  assert.equal(painter.lines, 0);
});

test('a ripple pushes and pulls on opposite sides of its origin as the ring passes', (): void => {
  const field = new HeroDotField({ width: 420, height: 220 });
  const painter = new RecordingHeroPainter();
  const context = painter as unknown as CanvasRenderingContext2D;
  field.paint(context, ink);
  const rest = painter.dots;
  const left = rest.findIndex(({ x, y }) => x === 170 && y === 110);
  const right = rest.findIndex(({ x, y }) => x === 250 && y === 110);
  const center = rest.findIndex(({ x, y }) => x === 210 && y === 110);

  field.emit(210, 110, 100);
  field.paint(context, ink, 260);
  assert.ok(painter.dots[left].x < rest[left].x);
  assert.ok(painter.dots[right].x > rest[right].x);
  assert.equal(painter.dots[left].x + painter.dots[right].x, 420);
  assert.equal(painter.dots[right].y, rest[right].y);
  assert.deepEqual(painter.dots[center], rest[center]);
  assert.equal(painter.lines, 0);

  field.paint(context, ink, 350);
  assert.ok(painter.dots[left].x > rest[left].x);
  assert.ok(painter.dots[right].x < rest[right].x);
});

test('overlapping waves keep every dot within a few pixels of rest', (): void => {
  const field = new HeroDotField({ width: 500, height: 240 });
  const painter = new RecordingHeroPainter();
  const context = painter as unknown as CanvasRenderingContext2D;
  field.paint(context, ink);
  const rest = painter.dots;

  for (let i = 0; i < 4; i++) field.emit(116 + i * 32, 110, i * 90);
  field.paint(context, ink, 380);

  const farthest = Math.max(...painter.dots.map(({ x, y }, i) => Math.hypot(x - rest[i].x, y - rest[i].y)));
  assert.ok(farthest > 0 && farthest <= 4.01, `maximum displacement: ${farthest}`);
});
