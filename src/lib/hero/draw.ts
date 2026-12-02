import type { HeroGraph, HeroGraphEdge } from './graph.ts';
import { sampleHeroPulse } from './motion.ts';

export interface HeroGraphPalette {
  ink: string;
  accent: string;
}

function paintHeroEdges(context: CanvasRenderingContext2D, graph: HeroGraph): void {
  context.globalAlpha = 0.19;
  context.lineWidth = 0.85;
  context.beginPath();

  for (const { start, end } of graph.edges) {
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
  }

  context.stroke();

  for (const { start, end } of graph.edges) {
    const glow = Math.max(start.glow, end.glow);
    if (glow < 0.06) continue;
    context.globalAlpha = glow * 0.48;
    context.beginPath();
    context.moveTo(start.x, start.y);
    context.lineTo(end.x, end.y);
    context.stroke();
  }
}

function paintHeroNodes(context: CanvasRenderingContext2D, graph: HeroGraph): void {
  context.globalAlpha = 0.45;
  context.beginPath();

  for (const { x, y, radius } of graph.nodes) {
    context.moveTo(x + radius, y);
    context.arc(x, y, radius, 0, 2 * Math.PI);
  }

  context.fill();
}

function paintHeroGlow(context: CanvasRenderingContext2D, graph: HeroGraph): void {
  for (const { x, y, radius, glow } of graph.nodes) {
    if (glow < 0.06) continue;
    context.globalAlpha = glow * 0.9;
    context.beginPath();
    context.arc(x, y, radius + 2.7 * glow, 0, 2 * Math.PI);
    context.fill();
  }
}

function paintHeroPulse(context: CanvasRenderingContext2D, edge: HeroGraphEdge, elapsedMs: number): void {
  const pulse = sampleHeroPulse(edge, elapsedMs);
  if (!pulse) return;

  const { start, end } = edge;
  const trail = Math.max(0, pulse.progress - 0.1);
  const alpha = Math.sin(Math.PI * pulse.progress);
  context.globalAlpha = alpha * 0.95;
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(start.x + (end.x - start.x) * trail, start.y + (end.y - start.y) * trail);
  context.lineTo(pulse.x, pulse.y);
  context.stroke();

  context.beginPath();
  context.arc(pulse.x, pulse.y, 2.4, 0, 2 * Math.PI);
  context.fill();
}

/** Paint the projected graph with an optional animation time. @example drawHeroGraph(context, graph, palette, 0) */
export function drawHeroGraph(context: CanvasRenderingContext2D, graph: HeroGraph, palette: HeroGraphPalette, elapsedMs: number | null): void {
  context.clearRect(0, 0, graph.width, graph.height);
  context.strokeStyle = palette.ink;
  context.fillStyle = palette.ink;
  paintHeroEdges(context, graph);
  paintHeroNodes(context, graph);

  if (elapsedMs !== null) {
    context.fillStyle = palette.accent;
    context.strokeStyle = palette.accent;
    paintHeroGlow(context, graph);
    for (const edge of graph.edges) {
      paintHeroPulse(context, edge, elapsedMs);
    }
  }

  context.globalAlpha = 1;
}
