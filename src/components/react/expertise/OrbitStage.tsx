import { Component, lazy, Suspense, useCallback, useEffect, useState } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { OrbitFallback } from './OrbitFallback';
import type { OrbitContent } from './orbit-types';

const OrbitScene = lazy(() => import('./OrbitScene'));

type SceneBoundaryProps = { children: ReactNode; fallback: ReactElement };
type SceneBoundaryState = { failed: boolean };

class OrbitSceneBoundary extends Component<SceneBoundaryProps, SceneBoundaryState> {
  state: SceneBoundaryState = { failed: false };

  static getDerivedStateFromError(): SceneBoundaryState {
    return { failed: true };
  }

  render(): ReactNode {
    const { fallback, children } = this.props;
    return this.state.failed ? fallback : children;
  }
}

function supportsOrbitRenderer(): boolean {
  try {
    const probe = document.createElement('canvas');
    // The Three.js WebGLRenderer requires WebGL 2, even when WebGL 1 is enabled.
    const gl = probe.getContext('webgl2');
    gl?.getExtension('WEBGL_lose_context')?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

function OrbitRenderer({ content }: { content: OrbitContent }): ReactElement {
  const [canRender, setCanRender] = useState<boolean | null>(null);
  useEffect((): void => setCanRender(supportsOrbitRenderer()), []);
  const handleContextLost = useCallback((): void => setCanRender(false), []);

  if (!canRender) return <OrbitFallback content={content} unavailable={canRender === false} />;

  return (
    <OrbitSceneBoundary fallback={<OrbitFallback content={content} unavailable={true} />}>
      <Suspense fallback={<OrbitFallback content={content} unavailable={false} />}>
        <OrbitScene content={content} onContextLost={handleContextLost} />
      </Suspense>
    </OrbitSceneBoundary>
  );
}

/** Render the shared stage and load the 3D renderer on supported browsers. Example: `<OrbitStage content={content} />`. */
export function OrbitStage({ content }: { content: OrbitContent }): ReactElement {
  return (
    <div
      role="group" aria-label={content.copy.stageLabel}
      className="relative isolate h-[460px] w-full overflow-hidden border border-brand-ink bg-base-soft bg-[linear-gradient(to_right,rgba(19,5,55,0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgba(19,5,55,0.08)_1px,transparent_1px)] bg-size-[26px_26px] md:h-[540px]"
    >
      <OrbitRenderer content={content} />
    </div>
  );
}
