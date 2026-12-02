import type { CSSProperties, ReactElement } from 'react';
import type { OrbitTopologyMode, PillarKey } from '../../../lib/expertise/constellation';
import { CoreBadge, TechBadge } from './OrbitBadges';
import { PILLAR_KEYS } from './orbit-types';
import type { OrbitContent } from './orbit-types';
import { isPillarSynchronized } from './pillar-interactions';

type DiagramPoint = readonly [x: number, y: number];
type DiagramLayer = { cores: Record<PillarKey, DiagramPoint>; tags: readonly DiagramPoint[] };

const DIAGRAM_CORES: Record<PillarKey, DiagramPoint> = {
  architecture: [27, 32], mobile: [73, 32], quality: [27, 70], bots: [73, 70],
};
const CLUSTER_CORES: Record<PillarKey, DiagramPoint> = {
  architecture: [27, 26], mobile: [73, 26], quality: [27, 66], bots: [73, 66],
};
const NARROW_ORBIT_CORES: Record<PillarKey, DiagramPoint> = {
  architecture: [26, 30], mobile: [74, 30], quality: [26, 66], bots: [74, 66],
};
const NARROW_CLUSTER_CORES: Record<PillarKey, DiagramPoint> = {
  architecture: [26, 14], mobile: [74, 14], quality: [26, 55], bots: [74, 55],
};
const HYBRID_SLOTS: readonly DiagramPoint[] = [
  [14, 15], [38, 12], [63, 12], [87, 15],
  [13, 44], [37, 44], [63, 44], [87, 44],
  [14, 55], [38, 55], [63, 55], [87, 55],
  [14, 86], [38, 89], [63, 89], [87, 86],
];
const FIBONACCI_SLOTS: readonly DiagramPoint[] = [
  [37, 12], [63, 12], [13, 19], [87, 19],
  [63, 42], [37, 42], [13, 46], [87, 46],
  [13, 56], [87, 56], [37, 57], [63, 57],
  [13, 83], [87, 83], [37, 90], [63, 90],
];

function clusterDiagramLayout(nodes: OrbitContent['nodes'], width: 'wide' | 'narrow'): DiagramLayer {
  const nextSlot = { architecture: 0, mobile: 0, quality: 0, bots: 0 };
  const cores = width === 'narrow' ? NARROW_CLUSTER_CORES : CLUSTER_CORES;
  const tags = nodes.map(({ pillar }): DiagramPoint => {
    const [anchorX, anchorY] = cores[pillar];
    const slot = nextSlot[pillar]++;
    if (width === 'narrow') return [anchorX, anchorY + 9 + slot * 6];
    const rowOffsets = [-13, 12, 23];
    const columnOffset = slot % 2 === 0 ? -12 : 12;
    return [anchorX + columnOffset, anchorY + rowOffsets[Math.floor(slot / 2)]];
  });
  return { cores, tags };
}

function compactOrbitSlots(nodes: OrbitContent['nodes'], mode: OrbitTopologyMode): DiagramPoint[] {
  const rows = [12, 21, 39, 48, 57, 75, 84, 93];
  return nodes.map((_, index): DiagramPoint => {
    const row = Math.floor(index / 2);
    const column = mode === 'fibonacci' ? (index + row) % 2 : index % 2;
    const drift = mode === 'fibonacci' ? Math.abs(row - 3.5) : 0;
    return [column === 0 ? 26 + drift : 74 - drift, rows[row]];
  });
}

function buildDiagramLayouts({ nodes, mode }: OrbitContent): { wide: DiagramLayer; narrow: DiagramLayer } {
  if (mode === 'cores') {
    return { wide: clusterDiagramLayout(nodes, 'wide'), narrow: clusterDiagramLayout(nodes, 'narrow') };
  }
  const wideTags = mode === 'hybrid' ? HYBRID_SLOTS : FIBONACCI_SLOTS;
  return {
    wide: { cores: DIAGRAM_CORES, tags: wideTags },
    narrow: { cores: NARROW_ORBIT_CORES, tags: compactOrbitSlots(nodes, mode) },
  };
}

type DiagramPositionStyle = CSSProperties & {
  '--orbit-wide-x': string; '--orbit-wide-y': string;
  '--orbit-narrow-x': string; '--orbit-narrow-y': string;
};

function diagramPosition(wide: DiagramPoint, narrow: DiagramPoint): DiagramPositionStyle {
  return {
    '--orbit-wide-x': `${wide[0]}%`, '--orbit-wide-y': `${wide[1]}%`,
    '--orbit-narrow-x': `${narrow[0]}%`, '--orbit-narrow-y': `${narrow[1]}%`,
  };
}

function OrbitDiagram({ content, layout, visibility }: { content: OrbitContent; layout: DiagramLayer; visibility: string }): ReactElement {
  const guidesVisible = content.mode !== 'cores';
  return (
    <svg aria-hidden="true" className={`pointer-events-none absolute inset-0 size-full ${visibility}`} viewBox="0 0 100 100" preserveAspectRatio="none" fill="none">
      {guidesVisible && <ellipse cx="50" cy="50" rx="44" ry="40" className="stroke-brand-ink/20" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />}
      {content.mode === 'fibonacci' && <ellipse cx="50" cy="50" rx="24" ry="40" className="stroke-brand-ink/20" strokeDasharray="3 5" vectorEffect="non-scaling-stroke" />}
      {content.nodes.map((node, index) => {
        const [x1, y1] = layout.tags[index];
        const [x2, y2] = layout.cores[node.pillar];
        const strokeClass = node.isHighlighted ? 'stroke-brand-lime stroke-2' : 'stroke-brand-ink/20';
        return <line key={node.id} x1={x1} y1={y1} x2={x2} y2={y2} className={strokeClass} vectorEffect="non-scaling-stroke" />;
      })}
    </svg>
  );
}

const BADGE_ANCHOR = 'absolute left-(--orbit-narrow-x) top-(--orbit-narrow-y) -translate-x-1/2 -translate-y-1/2 sm:left-(--orbit-wide-x) sm:top-(--orbit-wide-y)';

/** Keep the constellation interactive when WebGL is unavailable. Example: `<OrbitFallback content={content} unavailable />`. */
export function OrbitFallback({ content, unavailable }: { content: OrbitContent; unavailable: boolean }): ReactElement {
  const { wide, narrow } = buildDiagramLayouts(content);
  return (
    <div className="absolute inset-0" data-orbit-renderer="2d">
      <OrbitDiagram content={content} layout={wide} visibility="hidden sm:block" />
      <OrbitDiagram content={content} layout={narrow} visibility="sm:hidden" />
      {unavailable && <span className="absolute top-3 left-3 border border-brand-ink bg-white px-1.5 py-1 font-mono text-[10px] uppercase">{content.copy.webglFallbackBadge}</span>}
      {content.nodes.map((node, index) => (
        <span className={`${BADGE_ANCHOR} ${node.isHighlighted ? 'z-10' : ''}`} style={diagramPosition(wide.tags[index], narrow.tags[index])} key={node.id}>
          <TechBadge node={node} interactions={content.interactions} />
        </span>
      ))}
      {PILLAR_KEYS.map((pillar) => (
        <span className={`${BADGE_ANCHOR} z-20`} style={diagramPosition(wide.cores[pillar], narrow.cores[pillar])} key={pillar}>
          <CoreBadge pillar={pillar} content={content} synced={isPillarSynchronized(pillar, content.activePillar, content.syncOverride)} />
        </span>
      ))}
    </div>
  );
}
