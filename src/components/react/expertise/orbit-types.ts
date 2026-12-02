import type { ComputedTechNode, OrbitTopologyMode, PillarKey } from '../../../lib/expertise/constellation';

export const PILLAR_VISUALS = {
  architecture: {
    background: 'bg-white',
    color: '#ffffff',
    icon: 'M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4',
  },
  mobile: {
    background: 'bg-periwinkle',
    color: '#bcb3f2',
    icon: 'M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z',
  },
  quality: {
    background: 'bg-sand',
    color: '#dddbcd',
    icon: 'M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z',
  },
  bots: {
    background: 'bg-sage',
    color: '#cddcdd',
    icon: 'M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z',
  },
} satisfies Record<PillarKey, { background: string; color: string; icon: string }>;

export const PILLAR_KEYS: readonly PillarKey[] = ['architecture', 'mobile', 'quality', 'bots'];
export const TOPOLOGY_MODES: readonly OrbitTopologyMode[] = ['hybrid', 'fibonacci', 'cores'];
export const ORBIT_INK = '#130537';
export const ORBIT_LIME = '#c7ff01';

export type SyncOverride = 'auto' | 'synced' | 'dispersed';
export type PillarCopy = { title: string; description: string; shortTitle: string };
export type OrbitCopy = {
  telemetryIdle: string;
  stateDispersed: string;
  stateSynced: string;
  modeHybrid: string;
  modeFibonacci: string;
  modeCores: string;
  toggleSync: string;
  syncAuto: string;
  syncLocked: string;
  disperseLocked: string;
  hint: string;
  dragHint: string;
  pillarStateDispersed: string;
  pillarStateSynced: string;
  coreStandby: string;
  coreSynced: string;
  webglFallbackBadge: string;
  topologyLabel: string;
  stageLabel: string;
};

export type PillarInteractions = {
  pinnedPillar: PillarKey | null;
  preview: (pillar: PillarKey, source: string, node?: ComputedTechNode) => void;
  clearPreview: (source: string) => void;
  focus: (pillar: PillarKey, source: string) => void;
  blur: (source: string) => void;
  togglePin: (pillar: PillarKey) => void;
};

export type OrbitContent = {
  mode: OrbitTopologyMode;
  activePillar: PillarKey | null;
  hoveredNode: ComputedTechNode | undefined;
  syncOverride: SyncOverride;
  interactions: PillarInteractions;
  pillars: Record<PillarKey, PillarCopy>;
  copy: OrbitCopy;
  nodes: ComputedTechNode[];
};
