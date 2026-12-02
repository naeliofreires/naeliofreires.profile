import { Canvas, events, useFrame, useThree } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactElement, RefObject } from 'react';
import { MathUtils } from 'three';
import type { Group } from 'three';
import { computePillarCorePositions } from '../../../lib/expertise/constellation';
import type { ComputedTechNode, OrbitTopologyMode, Vec3 } from '../../../lib/expertise/constellation';
import { TechBadge } from './OrbitBadges';
import { PillarCoreMesh } from './PillarCoreMesh';
import { useOrbitDrag, useOrbitReducedMotion } from './orbit-gesture';
import type { OrbitGesture } from './orbit-gesture';
import { ORBIT_INK, ORBIT_LIME, PILLAR_KEYS } from './orbit-types';
import type { OrbitContent } from './orbit-types';

type SceneProps = { content: OrbitContent; onContextLost: () => void };
type OrbitWorldProps = SceneProps & { gesture: RefObject<OrbitGesture>; reducedMotion: boolean; badgePortal: RefObject<HTMLElement> };
type PointTuple = [x: number, y: number, z: number];

const CORE_ANCHORS = computePillarCorePositions();
const HOME_ORBIT_POSE = { yaw: 0.15, pitch: 0.28 };

function asPointTuple({ x, y, z }: Vec3): PointTuple {
  const coordinates: PointTuple = [x, y, z];
  return coordinates;
}

function makeOrbitGuide(tilt: number, radius: number): PointTuple[] {
  return Array.from({ length: 65 }, (_, index): PointTuple => {
    const angle = index * Math.PI / 32;
    const edge = Math.sin(angle) * radius;
    return [Math.cos(angle) * radius, Math.sin(tilt) * edge, Math.cos(tilt) * edge];
  });
}

const HYBRID_GUIDE = makeOrbitGuide(0.47, 3.1);
const FIBONACCI_GUIDES = [makeOrbitGuide(0, 2.9), makeOrbitGuide(1.15, 2.9), makeOrbitGuide(-1.15, 2.9)];
const CORE_LINKS = [CORE_ANCHORS.architecture, CORE_ANCHORS.mobile, CORE_ANCHORS.bots, CORE_ANCHORS.quality, CORE_ANCHORS.architecture].map(asPointTuple);

function OrbitGuides({ mode }: { mode: OrbitTopologyMode }): ReactElement | null {
  if (mode === 'cores') return null;
  const paths = mode === 'hybrid' ? [HYBRID_GUIDE, CORE_LINKS] : FIBONACCI_GUIDES;
  return (
    <>
      {paths.map((path, index) => (
        <Line key={index} points={path} lineWidth={1} color={ORBIT_INK} transparent opacity={0.22} dashed dashSize={0.07} gapSize={0.075} />
      ))}
    </>
  );
}

type OrbitTechNodeProps = { node: ComputedTechNode; content: OrbitContent; badgePortal: RefObject<HTMLElement> };

function OrbitTechNode({ node, content, badgePortal }: OrbitTechNodeProps): ReactElement {
  // Keep the hovered label under the pointer while its linked neighbors regroup.
  const position = content.hoveredNode?.id === node.id ? content.hoveredNode.position : node.position;
  const techPosition = asPointTuple(position);
  const activeAnchor = content.activePillar && node.isHighlighted ? CORE_ANCHORS[content.activePillar] : node.coreAnchor;
  const linePoints = [asPointTuple(activeAnchor), techPosition];
  const opacity = node.isDimmed ? 0.12 : 0.36;
  return (
    <>
      <Line points={linePoints} color={ORBIT_INK} lineWidth={node.isHighlighted ? 2.6 : 1} transparent opacity={opacity} depthWrite={false} />
      {node.isHighlighted && <Line points={linePoints} color={ORBIT_LIME} lineWidth={1.6} depthWrite={false} />}
      <Html center portal={badgePortal} distanceFactor={7.5} zIndexRange={[20, 0]} position={techPosition}>
        <TechBadge node={{ ...node, position }} interactions={content.interactions} />
      </Html>
    </>
  );
}

function useOrbitWorldMotion(gesture: RefObject<OrbitGesture>, focused: boolean, reducedMotion: boolean): RefObject<Group | null> {
  const world = useRef<Group>(null);
  const autoYaw = useRef(HOME_ORBIT_POSE.yaw);
  const parallax = useRef({ x: 0, y: 0 });
  useFrame((_, delta): void => {
    if (!world.current) return;
    const { pointer, yaw, pitch, parallaxX, parallaxY } = gesture.current;
    const tick = Math.min(delta, 0.05);
    if (!reducedMotion && !focused && !pointer) {
      autoYaw.current += tick * 0.085;
      parallax.current.x = MathUtils.damp(parallax.current.x, parallaxX * 0.16, 4, tick);
      parallax.current.y = MathUtils.damp(parallax.current.y, parallaxY * 0.12, 4, tick);
    }
    world.current.rotation.y = yaw + (reducedMotion ? HOME_ORBIT_POSE.yaw : autoYaw.current + parallax.current.x);
    world.current.rotation.x = pitch + HOME_ORBIT_POSE.pitch + (reducedMotion ? 0 : parallax.current.y);
  }, -1);
  return world;
}

function WatchOrbitContext({ onContextLost }: Pick<SceneProps, 'onContextLost'>): null {
  const canvas = useThree((state) => state.gl.domElement);
  useEffect(() => {
    canvas.addEventListener('webglcontextlost', onContextLost);
    return (): void => canvas.removeEventListener('webglcontextlost', onContextLost);
  }, [canvas, onContextLost]);
  return null;
}

function OrbitWorld({ content, gesture, reducedMotion, onContextLost, badgePortal }: OrbitWorldProps): ReactElement {
  const aspect = useThree((state) => state.viewport.aspect);
  const world = useOrbitWorldMotion(gesture, content.activePillar !== null, reducedMotion);
  const wasDragged = (): boolean => gesture.current.dragged;
  // Reserve room for the HTML labels at the edge of the projected sphere.
  const scale = Math.min(0.92, aspect * 0.75);
  return (
    <group ref={world} scale={scale}>
      <WatchOrbitContext onContextLost={onContextLost} />
      <ambientLight intensity={2} />
      <directionalLight position={[3, 4, 6]} intensity={1.7} />
      <OrbitGuides mode={content.mode} />
      {PILLAR_KEYS.map((pillar) => (
        <PillarCoreMesh key={pillar} pillar={pillar} position={CORE_ANCHORS[pillar]} content={content} reducedMotion={reducedMotion} wasDragged={wasDragged} badgePortal={badgePortal} />
      ))}
      {content.nodes.map((node) => <OrbitTechNode key={node.id} node={node} content={content} badgePortal={badgePortal} />)}
    </group>
  );
}

function makeOrbitEvents(store: Parameters<typeof events>[0]): ReturnType<typeof events> {
  const sceneEvents = events(store);
  let overBadge = false;
  return {
    ...sceneEvents,
    // The HTML labels share the event surface with the canvas and can be the event target.
    compute: (event, root): void => {
      overBadge = event.target instanceof Element && event.target.closest('button') !== null;
      const bounds = root.gl.domElement.getBoundingClientRect();
      root.pointer.set((event.clientX - bounds.left) / bounds.width * 2 - 1, 1 - (event.clientY - bounds.top) / bounds.height * 2);
      root.raycaster.setFromCamera(root.pointer, root.camera);
    },
    filter: (intersections) => overBadge ? [] : intersections,
  };
}

/** Render the WebGL constellation and orbit gestures. Example: `<OrbitScene content={content} onContextLost={showFallback} />`. */
export default function OrbitScene({ content, onContextLost }: SceneProps): ReactElement {
  const { gesture, bind } = useOrbitDrag();
  const reducedMotion = useOrbitReducedMotion();
  const [stageElement, setStageElement] = useState<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(true);
  const badgePortal = useMemo(() => (stageElement ? { current: stageElement } : null), [stageElement]);

  useEffect(() => {
    if (!stageElement || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) setInView(entry.isIntersecting);
      },
      { rootMargin: '120px 0px' },
    );
    observer.observe(stageElement);
    return (): void => observer.disconnect();
  }, [stageElement]);

  return (
    <div {...bind} ref={setStageElement} className="absolute inset-0 cursor-grab touch-pan-y select-none active:cursor-grabbing" data-orbit-renderer="3d">
      {stageElement && badgePortal && (
        <Canvas
          frameloop={inView ? 'always' : 'never'}
          dpr={[1, 2]}
          camera={{ position: [0, 0, 7.6], fov: 44, far: 24 }}
          events={makeOrbitEvents}
          eventSource={stageElement}
        >
          <OrbitWorld content={content} gesture={gesture} reducedMotion={reducedMotion} onContextLost={onContextLost} badgePortal={badgePortal} />
        </Canvas>
      )}
      <span className="pointer-events-none absolute top-3 right-3 z-50 border border-brand-ink/50 bg-base-soft px-1.5 py-1 font-mono text-[10px] uppercase">{content.copy.dragHint}</span>
    </div>
  );
}
