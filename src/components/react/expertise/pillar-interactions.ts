import { useState } from 'react';
import type { ButtonHTMLAttributes, FocusEvent, PointerEvent } from 'react';
import type { ComputedTechNode, PillarKey } from '../../../lib/expertise/constellation';
import type { PillarInteractions, SyncOverride } from './orbit-types';

type PillarSelection = { pillar: PillarKey; source: string; node?: ComputedTechNode };
type PillarPreview = { activePillar: PillarKey | null; hoveredNode?: ComputedTechNode; interactions: PillarInteractions };

/** Resolve the core state under the global override. Example: `isPillarSynchronized('mobile', 'mobile', 'auto')`. */
export function isPillarSynchronized(pillar: PillarKey, activePillar: PillarKey | null, override: SyncOverride): boolean {
  const isFocusedInAuto = override === 'auto' && pillar === activePillar;
  return override === 'synced' || isFocusedInAuto;
}

/** Share hover, keyboard preview, and click pinning across cards and visualizations. Example: `usePillarInteractions()`. */
export function usePillarInteractions(): PillarPreview {
  const [hovered, setHovered] = useState<PillarSelection | null>(null);
  const [focused, setFocused] = useState<PillarSelection | null>(null);
  const [pinnedPillar, setPinned] = useState<PillarKey | null>(null);

  const interactions: PillarInteractions = {
    pinnedPillar,
    preview: (pillar, source, node): void => setHovered({ pillar, source, node }),
    clearPreview: (source): void => setHovered((current) => current?.source === source ? null : current),
    focus: (pillar, source): void => setFocused({ pillar, source }),
    blur: (source): void => setFocused((current) => current?.source === source ? null : current),
    togglePin: (pillar): void => setPinned((current) => current === pillar ? null : pillar),
  };

  return { activePillar: hovered?.pillar ?? focused?.pillar ?? pinnedPillar, hoveredNode: hovered?.node, interactions };
}

/** Bind a native button to pillar selection. Example: `pillarButtonEvents(orbit, 'mobile', 'mobile-card')`. */
export function pillarButtonEvents(interactions: PillarInteractions, pillar: PillarKey, source: string, node?: ComputedTechNode): ButtonHTMLAttributes<HTMLButtonElement> {
  return {
    'aria-pressed': interactions.pinnedPillar === pillar,
    onPointerEnter: (event: PointerEvent<HTMLButtonElement>): void => {
      if (event.pointerType === 'mouse') interactions.preview(pillar, source, node);
    },
    onPointerLeave: (): void => interactions.clearPreview(source),
    onFocus: (event: FocusEvent<HTMLButtonElement>): void => {
      if (event.currentTarget.matches(':focus-visible')) interactions.focus(pillar, source);
    },
    onBlur: (): void => interactions.blur(source),
    onClick: (): void => interactions.togglePin(pillar),
  };
}
