import type { HeroGraph, HeroGraphEdge, HeroGraphNode, HeroGraphPoint } from './graph.ts';

interface HeroPointerInfluence {
  pointer: HeroGraphPoint | null;
  parallaxX: number;
  parallaxY: number;
  reach: number;
  easing: number;
}

interface HeroPulsePosition extends HeroGraphPoint {
  progress: number;
}

function steerHeroNode(node: HeroGraphNode, influence: HeroPointerInfluence): void {
  const { pointer, parallaxX, parallaxY, reach, easing } = influence;
  const dx = pointer ? pointer.x - node.originX : 0;
  const dy = pointer ? pointer.y - node.originY : 0;
  const distance = Math.hypot(dx, dy);
  const glow = pointer ? Math.max(0, 1 - distance / reach) ** 2 : 0;
  const pull = glow * 0.58;

  const targetX = node.originX + parallaxX * node.depth + dx * pull;
  const targetY = node.originY + parallaxY * node.depth + dy * pull;
  node.x += (targetX - node.x) * easing;
  node.y += (targetY - node.y) * easing;
  node.glow += (glow - node.glow) * easing;
}

/** Ease the projected nodes towards the pointer or rest. @example updateHeroGraphMotion(graph, { x: 200, y: 160 }, 16) */
export function updateHeroGraphMotion(graph: HeroGraph, pointer: HeroGraphPoint | null, deltaMs: number): void {
  const { width, height, nodes } = graph;
  const influence: HeroPointerInfluence = {
    pointer,
    parallaxX: pointer ? (pointer.x / width - 0.5) * 32 : 0,
    parallaxY: pointer ? (pointer.y / height - 0.5) * 24 : 0,
    reach: Math.min(142, Math.max(74, Math.min(width, height) * 0.23)),
    easing: 1 - Math.exp(-deltaMs / 92),
  };

  for (const node of nodes) {
    steerHeroNode(node, influence);
  }
}

/** Locate a timed pulse on the current edge rather than its resting geometry. @example sampleHeroPulse(edge, 420) */
export function sampleHeroPulse(edge: HeroGraphEdge, elapsedMs: number): HeroPulsePosition | null {
  const { pulse, start, end } = edge;
  if (!pulse) return null;

  const progress = (elapsedMs / pulse.durationMs + pulse.phase) % 1;
  const x = start.x + (end.x - start.x) * progress;
  const y = start.y + (end.y - start.y) * progress;

  return { x, y, progress };
}
