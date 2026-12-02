import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHeroGraph } from '../src/lib/hero/graph.ts';
import { sampleHeroPulse, updateHeroGraphMotion } from '../src/lib/hero/motion.ts';
import { drawHeroGraph } from '../src/lib/hero/draw.ts';
import { RecordingHeroPainter } from './support/hero-test-doubles.ts';

const wideHero = { width: 1440, height: 800 };

test('a seeded graph distributes irregular, connected nodes and stays sparser at mobile width', (): void => {
  const graph = createHeroGraph(wideHero, 21);
  const compact = createHeroGraph({ width: 390, height: 800 }, 21);
  assert.deepEqual(createHeroGraph(wideHero, 21), graph);
  assert.notDeepEqual(createHeroGraph(wideHero, 22), graph);
  assert.ok(compact.nodes.length < graph.nodes.length / 2);
  assert.ok(graph.nodes.every(({ x, y }) => x > 0 && x < graph.width && y > 0 && y < graph.height));
  assert.ok(graph.edges.some(({ pulse }) => pulse !== null));

  const connected = new Set([graph.nodes[0]]);
  for (const { start, end } of graph.edges) {
    assert.ok(connected.has(start));
    connected.add(end);
  }
  assert.equal(connected.size, graph.nodes.length);
});

test('graph sizing identifies the invalid geometry in its error', (): void => {
  assert.throws(() => createHeroGraph({ width: 0, height: Infinity }, 21), /0 × Infinity.*positive finite/);
});

test('pointer depth shifts remote nodes, while nearby nodes get extra pull and glow', (): void => {
  const graph = createHeroGraph(wideHero, 21);
  const close = graph.nodes[0];
  const far = graph.nodes.at(-1)!;
  const pointer = { x: close.x + 50, y: close.y };
  updateHeroGraphMotion(graph, pointer, Infinity);

  const parallaxX = (pointer.x / graph.width - 0.5) * 32;
  assert.ok(Math.abs(far.x - far.originX - parallaxX * far.depth) < 1e-10);
  assert.equal(far.glow, 0);
  assert.ok(close.x - close.originX - parallaxX * close.depth > 0);
  assert.ok(close.glow > 0);

  const displaced = Math.hypot(close.x - close.originX, close.y - close.originY);
  updateHeroGraphMotion(graph, null, 92);
  const remaining = Math.hypot(close.x - close.originX, close.y - close.originY);
  assert.ok(remaining > 0 && remaining < displaced);
  updateHeroGraphMotion(graph, null, Infinity);
  assert.deepEqual([close.x, close.y, close.glow], [close.originX, close.originY, 0]);
});

test('timed pulses follow the edge between projected nodes', (): void => {
  const graph = createHeroGraph(wideHero, 21);
  const edge = graph.edges[0];
  const start = edge.start;
  const end = edge.end;
  updateHeroGraphMotion(graph, { x: start.x + 30, y: start.y }, Infinity);
  const projectedEdge = { ...edge, pulse: { phase: 0, durationMs: 1000 } };
  const first = sampleHeroPulse(projectedEdge, 250)!;
  const second = sampleHeroPulse(projectedEdge, 750)!;

  assert.equal(first.progress, 0.25);
  assert.equal(second.progress, 0.75);
  assert.equal(first.x, start.x + (end.x - start.x) / 4);
  assert.equal(second.y, start.y + (end.y - start.y) * 0.75);
  assert.equal(sampleHeroPulse({ ...edge, pulse: null }, 250), null);
});

test('drawing paints the graph in ink and includes motion accents only for animated frames', (): void => {
  const graph = createHeroGraph(wideHero, 21);
  const painter = new RecordingHeroPainter();
  const context = painter as unknown as CanvasRenderingContext2D;
  const palette = { ink: '#130537', accent: '#c7ff01' };

  drawHeroGraph(context, graph, palette, null);
  assert.equal(painter.dots.length, graph.nodes.length);
  assert.equal(painter.lines, graph.edges.length);
  assert.ok(painter.dots.every(({ color }) => color === palette.ink));

  updateHeroGraphMotion(graph, graph.nodes[0], Infinity);
  drawHeroGraph(context, graph, palette, 420);
  assert.ok(painter.lines > graph.edges.length);
  assert.ok(painter.dots.some(({ color, alpha }) => color === palette.accent && alpha > 0));
  assert.ok(painter.dots.some(({ color, radius }) => color === palette.accent && radius > 3));
  assert.equal(painter.globalAlpha, 1);
});
