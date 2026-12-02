import type { ReactElement } from 'react';
import { Atom, Box, CircleCheck, Database, FlaskConical, Hexagon, Layers, Network, Plug, Waves, Workflow, Zap } from 'lucide-react';
import type { ComputedTechNode, PillarKey } from '../../../lib/expertise/constellation';
import { PILLAR_VISUALS } from './orbit-types';
import type { OrbitContent, PillarInteractions } from './orbit-types';
import { pillarButtonEvents } from './pillar-interactions';

const TECH_GLYPHS = {
  atom: Atom, box: Box, check: CircleCheck, database: Database, flask: FlaskConical,
  hexagon: Hexagon, layers: Layers, network: Network, plug: Plug, waves: Waves, workflow: Workflow, bolt: Zap,
};
const CUSTOM_GLYPHS: Record<string, string> = {
  typescript: 'M2 3h11M7.5 3v11M21 5c-3-4-9-1-6 3 1 1 5 1 6 3 1 4-5 5-7 2',
  next: 'M3 18V5l15 15M13 5v8M19 5v11',
  expo: 'M2 16l8-13h4l8 13-2 2-8-9-8 9-2-2Z',
};
const BUTTON_FOCUS = 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';

/** Draw the same pillar icon in the card and stage. Example: `<PillarGlyph pillar="mobile" className="size-6" />`. */
export function PillarGlyph({ pillar, className }: { pillar: PillarKey; className: string }): ReactElement {
  return (
    <svg aria-hidden="true" className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <path d={PILLAR_VISUALS[pillar].icon} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function TechGlyph({ icon }: { icon: string }): ReactElement {
  const Glyph = TECH_GLYPHS[icon as keyof typeof TECH_GLYPHS];
  if (Glyph) return <Glyph aria-hidden="true" className="size-3 shrink-0" />;

  return (
    <svg aria-hidden="true" className="size-3 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
      <path d={CUSTOM_GLYPHS[icon]} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Render the interactive technology label. Example: `<TechBadge node={node} interactions={interactions} />`. */
export function TechBadge({ node, interactions }: { node: ComputedTechNode; interactions: PillarInteractions }): ReactElement {
  const emphasis = node.isHighlighted ? 'scale-110 border-brand-ink bg-brand-lime shadow-[2px_2px_0px_#130537]' : 'border-brand-ink/50 bg-white';
  const visibility = node.isDimmed ? 'opacity-60 hover:opacity-100 focus-visible:opacity-100' : '';
  const events = pillarButtonEvents(interactions, node.pillar, `tech-${node.id}`, node);
  return (
    <button
      type="button" {...events} data-orbit-tech={node.id} data-highlighted={node.isHighlighted}
      aria-label={`${node.label} (${node.pillar})`}
      className={`flex cursor-pointer items-center gap-0.5 whitespace-nowrap border px-1.5 py-1 font-mono text-[9px] leading-none font-semibold tracking-tight text-brand-ink uppercase sm:gap-1 sm:text-[11px] motion-safe:transition ${BUTTON_FOCUS} ${emphasis} ${visibility}`}
    >
      <TechGlyph icon={node.icon} />{node.label}
    </button>
  );
}

type CoreBadgeProps = { pillar: PillarKey; content: OrbitContent; synced: boolean };

/** Render a clickable core label and its live state. Example: `<CoreBadge pillar="mobile" content={content} synced={true} />`. */
export function CoreBadge({ pillar, content, synced }: CoreBadgeProps): ReactElement {
  const { copy, pillars, interactions } = content;
  const stateColor = synced ? 'bg-brand-lime' : 'bg-base-soft';
  const events = pillarButtonEvents(interactions, pillar, `core-${pillar}`);
  return (
    <button
      type="button" {...events} data-orbit-core={pillar}
      className={`flex cursor-pointer items-stretch border border-brand-ink bg-white whitespace-nowrap font-mono text-[9px] leading-none font-medium uppercase shadow-[2px_2px_0px_#130537] sm:text-[10px] ${BUTTON_FOCUS}`}
    >
      <span className={`grid place-items-center border-r border-brand-ink px-1 sm:px-1.5 ${PILLAR_VISUALS[pillar].background}`}>
        <PillarGlyph pillar={pillar} className="size-3.5 sm:size-4" />
      </span>
      <span className="flex flex-col items-start gap-1 px-1.5 py-1.5 sm:px-2">
        {pillars[pillar].shortTitle}
        <span className={`border border-brand-ink/40 px-1 py-0.5 ${stateColor}`}>{synced ? copy.coreSynced : copy.coreStandby}</span>
      </span>
    </button>
  );
}
