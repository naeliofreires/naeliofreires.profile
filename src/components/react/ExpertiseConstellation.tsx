import { useId, useMemo, useState } from 'react';
import type { ReactElement } from 'react';
import { computeEcosystemNodes } from '../../lib/expertise/constellation';
import type { OrbitTopologyMode, PillarKey } from '../../lib/expertise/constellation';
import { PillarGlyph } from './expertise/OrbitBadges';
import { OrbitStage } from './expertise/OrbitStage';
import { PILLAR_KEYS, PILLAR_VISUALS, TOPOLOGY_MODES } from './expertise/orbit-types';
import type { OrbitContent, OrbitCopy, PillarCopy, SyncOverride } from './expertise/orbit-types';
import { isPillarSynchronized, pillarButtonEvents, usePillarInteractions } from './expertise/pillar-interactions';

type ConstellationProps = { copy: OrbitCopy; pillars: Record<PillarKey, PillarCopy> };
type OrbitControlsProps = {
  content: OrbitContent;
  changeMode: (mode: OrbitTopologyMode) => void;
  cycleSync: () => void;
};

const NEXT_SYNC_OVERRIDE: Record<SyncOverride, SyncOverride> = { auto: 'synced', synced: 'dispersed', dispersed: 'auto' };
const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-ink';

function OrbitTelemetry({ content, changeMode, cycleSync }: OrbitControlsProps): ReactElement {
  const { mode, activePillar, syncOverride, copy } = content;
  const isSynced = syncOverride === 'synced' || (syncOverride === 'auto' && activePillar !== null);
  const status = { auto: isSynced ? copy.stateSynced : copy.telemetryIdle, synced: copy.stateSynced, dispersed: copy.stateDispersed };
  const overrideLabels = { auto: copy.syncAuto, synced: copy.syncLocked, dispersed: copy.disperseLocked };
  const statusColor = isSynced ? 'bg-brand-lime shadow-[0_0_8px_#c7ff01]' : 'bg-brand-lime';
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border border-brand-ink bg-white px-4 py-2.5 font-mono text-xs">
      <p role="status" className="flex min-h-7 w-full items-center gap-2.5 text-[11px] leading-tight font-medium uppercase lg:w-[17rem]">
        <span aria-hidden="true" className={`size-2 shrink-0 rounded-full border border-brand-ink ${statusColor}`} />
        {status[syncOverride]}
      </p>
      <OrbitModeButtons copy={copy} mode={mode} changeMode={changeMode} />
      <button type="button" onClick={cycleSync} className={`min-w-48 cursor-pointer border border-brand-ink px-2.5 py-1.5 text-left font-medium hover:bg-brand-lime ${FOCUS_RING}`}>
        {copy.toggleSync} <span className="ml-1 border-l border-brand-ink/30 pl-1.5 text-brand-ink/75">{overrideLabels[syncOverride]}</span>
      </button>
    </div>
  );
}

type ModeButtonsProps = Pick<OrbitControlsProps, 'changeMode'> & { copy: OrbitCopy; mode: OrbitTopologyMode };

function OrbitModeButtons({ copy, mode, changeMode }: ModeButtonsProps): ReactElement {
  const labels = { hybrid: copy.modeHybrid, fibonacci: copy.modeFibonacci, cores: copy.modeCores };
  return (
    <div role="group" aria-label={copy.topologyLabel} className="flex flex-wrap gap-1">
      {TOPOLOGY_MODES.map((topology) => (
        <button
          type="button" key={topology} aria-pressed={topology === mode} onClick={(): void => changeMode(topology)}
          className={`cursor-pointer border border-brand-ink px-2 py-1.5 text-left font-medium hover:bg-brand-lime aria-pressed:bg-brand-lime ${FOCUS_RING}`}
        >
          {labels[topology]}
        </button>
      ))}
    </div>
  );
}

function PillarFooter({ content, pillar }: { content: OrbitContent; pillar: PillarKey }): ReactElement {
  const { copy, nodes, activePillar, syncOverride } = content;
  const synced = isPillarSynchronized(pillar, activePillar, syncOverride);
  const linkedNodes = nodes.filter((node) => node.pillar === pillar || node.secondaryPillars?.includes(pillar));
  const statusClass = synced ? 'border-brand-ink bg-brand-lime' : 'border-brand-ink/50 bg-base-soft';
  return (
    <footer className="mt-auto flex flex-col items-start gap-3 border-t border-dashed border-brand-ink/45 pt-3 font-mono text-[10px] font-medium uppercase">
      <ul className="flex flex-wrap gap-1">
        {linkedNodes.map(({ id, label }) => <li className="border border-brand-ink/50 bg-white px-1.5 py-0.5 leading-tight" key={id}>{label}</li>)}
      </ul>
      <span className={`border px-1.5 py-1 leading-tight ${statusClass}`}>
        {synced ? copy.pillarStateSynced : copy.pillarStateDispersed}
      </span>
    </footer>
  );
}

function PillarCard({ content, pillar }: { content: OrbitContent; pillar: PillarKey }): ReactElement {
  const { title, description } = content.pillars[pillar];
  const descriptionId = useId();
  const events = pillarButtonEvents(content.interactions, pillar, `card-${pillar}`);
  return (
    <article className={`relative flex flex-col gap-4 border border-brand-ink p-6 hover:bg-base-hover motion-safe:transition-colors ${PILLAR_VISUALS[pillar].background}`} data-orbit-card={pillar}>
      <div className="flex size-12 items-center justify-center border border-brand-ink bg-white">
        <PillarGlyph pillar={pillar} className="size-6" />
      </div>
      <div>
        <h3 className="mb-3 font-everett text-lg leading-[1.3] font-bold tracking-[-0.02em] uppercase">
          <button type="button" {...events} aria-describedby={descriptionId} className="cursor-pointer text-left outline-none after:absolute after:inset-0 focus-visible:after:outline-2 focus-visible:after:outline-offset-2 focus-visible:after:outline-brand-ink">
            {title}
          </button>
        </h3>
        <p id={descriptionId} className="font-neue text-sm leading-[1.5] font-light text-brand-ink/80">{description}</p>
      </div>
      <PillarFooter content={content} pillar={pillar} />
    </article>
  );
}

/** Mount the localized stack orbit and its pillar cards. Example: `<ExpertiseConstellation copy={orbit} pillars={pillars} />`. */
export default function ExpertiseConstellation({ copy, pillars }: ConstellationProps): ReactElement {
  const [mode, setMode] = useState<OrbitTopologyMode>('hybrid');
  const [syncOverride, setSyncOverride] = useState<SyncOverride>('auto');
  const { activePillar, hoveredNode, interactions } = usePillarInteractions();
  const nodes = useMemo(() => computeEcosystemNodes(activePillar, mode), [activePillar, mode]);
  const content = { mode, activePillar, hoveredNode, syncOverride, interactions, copy, pillars, nodes };
  const cycleSync = (): void => setSyncOverride((current) => NEXT_SYNC_OVERRIDE[current]);
  return (
    <div className="flex flex-col gap-4">
      <OrbitTelemetry content={content} changeMode={setMode} cycleSync={cycleSync} />
      <OrbitStage content={content} />
      <p className="font-mono text-xs text-brand-ink/75">{copy.hint}</p>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {PILLAR_KEYS.map((pillar) => <PillarCard content={content} pillar={pillar} key={pillar} />)}
      </div>
    </div>
  );
}
