export interface HeroGraphSize {
  width: number;
  height: number;
}

export interface HeroGraphPoint {
  x: number;
  y: number;
}

export interface HeroGraphNode extends HeroGraphPoint {
  originX: number;
  originY: number;
  depth: number;
  radius: number;
  glow: number;
}

export interface HeroGraphPulse {
  phase: number;
  durationMs: number;
}

export interface HeroGraphEdge {
  start: HeroGraphNode;
  end: HeroGraphNode;
  pulse: HeroGraphPulse | null;
}

export interface HeroGraph extends HeroGraphSize {
  nodes: HeroGraphNode[];
  edges: HeroGraphEdge[];
}

type GraphRandom = () => number;

const COMPACT_HERO_WIDTH = 640;

function seededHeroRandom(seed: number): GraphRandom {
  let cursor = seed >>> 0;

  return (): number => {
    cursor = (Math.imul(1664525, cursor) + 1013904223) >>> 0;
    return cursor / 4294967296;
  };
}

function scatterHeroNodes(size: HeroGraphSize, random: GraphRandom): HeroGraphNode[] {
  const spacing = size.width < COMPACT_HERO_WIDTH ? 154 : 119;
  const columns = Math.min(12, Math.max(2, Math.round(size.width / spacing)));
  const rows = Math.min(8, Math.max(2, Math.round(size.height / spacing)));
  const cellWidth = size.width / columns;
  const cellHeight = size.height / rows;

  return Array.from({ length: rows * columns }, (_, index): HeroGraphNode => {
    const x = (index % columns + 0.18 + random() * 0.64) * cellWidth;
    const y = (Math.floor(index / columns) + 0.18 + random() * 0.64) * cellHeight;
    const depth = 0.35 + random() * 0.65;
    const radius = 1.15 + depth * 1.5;

    return { originX: x, originY: y, x, y, depth, radius, glow: 0 };
  });
}

function nearestHeroNodes(nodes: HeroGraphNode[], index: number): HeroGraphNode[] {
  const node = nodes[index];
  const earlierNodes = nodes.slice(0, index);
  const distances = earlierNodes.map((neighbor) => ({
    neighbor,
    distance: Math.hypot(neighbor.x - node.x, neighbor.y - node.y),
  }));
  distances.sort((first, second) => first.distance - second.distance);

  // Each node connects to an earlier one so small groups cannot detach from the graph.
  const [closest, next] = distances;
  if (next && next.distance <= closest.distance * 1.65) {
    return [closest.neighbor, next.neighbor];
  }
  return [closest.neighbor];
}

function linkHeroNodes(nodes: HeroGraphNode[], random: GraphRandom): HeroGraphEdge[] {
  const edges: HeroGraphEdge[] = [];

  for (let index = 1; index < nodes.length; index += 1) {
    const end = nodes[index];
    const neighbors = nearestHeroNodes(nodes, index);
    for (const start of neighbors) {
      const hasPulse = random() < 0.15 || edges.length === 0;
      const pulse = hasPulse ? { phase: random(), durationMs: 950 + random() * 1050 } : null;
      edges.push({ start, end, pulse });
    }
  }

  return edges;
}

/** Build a repeatable graph that adapts its density to the hero. @example createHeroGraph({ width: 1440, height: 800 }, 21) */
export function createHeroGraph(size: HeroGraphSize, seed: number): HeroGraph {
  const { width, height } = size;
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    throw new RangeError(`Hero dimensions ${width} × ${height}; expected positive finite widths and heights`);
  }

  const random = seededHeroRandom(seed);
  const nodes = scatterHeroNodes(size, random);
  const edges = linkHeroNodes(nodes, random);

  return { width, height, nodes, edges };
}
