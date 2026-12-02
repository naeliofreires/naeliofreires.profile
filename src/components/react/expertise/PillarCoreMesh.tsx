import { useFrame } from '@react-three/fiber';
import type { ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import { useEffect, useMemo, useRef } from 'react';
import type { ReactElement, RefObject } from 'react';
import { DodecahedronGeometry, IcosahedronGeometry, MathUtils, OctahedronGeometry, TorusKnotGeometry } from 'three';
import type { BufferAttribute, BufferGeometry, Group, LineBasicMaterial, LineDashedMaterial, LineSegments, MeshBasicMaterial, MeshStandardMaterial, PointsMaterial } from 'three';
import { createCoreParticleTargets } from '../../../lib/expertise/constellation';
import type { PillarCoreGeometryData, PillarKey, Vec3 } from '../../../lib/expertise/constellation';
import { CoreBadge } from './OrbitBadges';
import { ORBIT_INK, ORBIT_LIME, PILLAR_VISUALS } from './orbit-types';
import type { OrbitContent } from './orbit-types';
import { isPillarSynchronized } from './pillar-interactions';

type CoreMeshesProps = {
  pillar: PillarKey;
  position: Vec3;
  content: OrbitContent;
  reducedMotion: boolean;
  wasDragged: () => boolean;
  badgePortal: RefObject<HTMLElement>;
};

type CoreAnimation = {
  particleBuffers: PillarCoreGeometryData;
  coordinates: RefObject<BufferAttribute | null>;
  sculpture: RefObject<Group | null>;
  shell: RefObject<MeshStandardMaterial | null>;
  brokenEdges: RefObject<LineDashedMaterial | null>;
  solidEdges: RefObject<LineBasicMaterial | null>;
  accentRing: RefObject<MeshBasicMaterial | null>;
  points: RefObject<PointsMaterial | null>;
};

function buildCoreGeometry(pillar: PillarKey): BufferGeometry {
  switch (pillar) {
    case 'architecture': return new IcosahedronGeometry(0.5, 0);
    case 'mobile': return new OctahedronGeometry(0.55, 0);
    case 'quality': return new DodecahedronGeometry(0.52, 0);
    case 'bots': return new TorusKnotGeometry(0.29, 0.106, 48, 8);
  }
}

function makeParticleBuffers(pillar: PillarKey): PillarCoreGeometryData {
  const { dispersed, cohesive } = createCoreParticleTargets(pillar);
  const dispersedPositions = new Float32Array(dispersed.flatMap(({ x, y, z }) => [x, y, z]));
  const cohesivePositions = new Float32Array(cohesive.flatMap(({ x, y, z }) => [x, y, z]));
  return { dispersedPositions, cohesivePositions, currentPositions: dispersedPositions.slice(), vertexCount: dispersed.length };
}

function updateParticleBuffers(buffers: PillarCoreGeometryData, syncFactor: number): void {
  const { currentPositions, dispersedPositions, cohesivePositions, vertexCount } = buffers;
  const mix = MathUtils.smoothstep(syncFactor, 0, 1);
  for (let coordinate = 0; coordinate < vertexCount * 3; coordinate++) {
    currentPositions[coordinate] = MathUtils.lerp(dispersedPositions[coordinate], cohesivePositions[coordinate], mix);
  }
}

function useCoreAnimation(pillar: PillarKey, targetSync: number, reducedMotion: boolean): CoreAnimation {
  const particleBuffers = useMemo(() => makeParticleBuffers(pillar), [pillar]);
  const progress = useRef(0);
  const coordinates = useRef<BufferAttribute>(null);
  const sculpture = useRef<Group>(null);
  const shell = useRef<MeshStandardMaterial>(null);
  const brokenEdges = useRef<LineDashedMaterial>(null);
  const solidEdges = useRef<LineBasicMaterial>(null);
  const accentRing = useRef<MeshBasicMaterial>(null);
  const points = useRef<PointsMaterial>(null);

  useFrame((_, delta): void => {
    if (sculpture.current && !reducedMotion) sculpture.current.rotation.y += Math.min(delta, 0.05) * 0.21;
    const next = reducedMotion ? targetSync : MathUtils.damp(progress.current, targetSync, 6, delta);
    const syncFactor = Math.abs(next - targetSync) < 0.001 ? targetSync : next;
    if (syncFactor === progress.current) return;

    progress.current = syncFactor;
    updateParticleBuffers(particleBuffers, syncFactor);
    if (coordinates.current) coordinates.current.needsUpdate = true;
    if (shell.current) shell.current.opacity = 0.16 + 0.84 * syncFactor;
    if (brokenEdges.current) brokenEdges.current.opacity = 0.65 * (1 - syncFactor);
    if (solidEdges.current) solidEdges.current.opacity = syncFactor;
    if (accentRing.current) accentRing.current.opacity = 0.92 * syncFactor;
    if (points.current) points.current.opacity = 0.52 - 0.22 * syncFactor;
  });

  return { particleBuffers, coordinates, sculpture, shell, brokenEdges, solidEdges, accentRing, points };
}

function CoreEdges({ geometry, animation }: { geometry: BufferGeometry; animation: CoreAnimation }): ReactElement {
  const segmentedEdges = useRef<LineSegments>(null);
  useEffect((): void => {
    segmentedEdges.current?.computeLineDistances();
  }, [geometry]);

  return (
    <>
      <lineSegments ref={segmentedEdges}>
        <edgesGeometry args={[geometry, 20]} />
        <lineDashedMaterial ref={animation.brokenEdges} color={ORBIT_INK} transparent opacity={0.65} dashSize={0.085} gapSize={0.055} depthWrite={false} />
      </lineSegments>
      <lineSegments>
        <edgesGeometry args={[geometry, 20]} />
        <lineBasicMaterial ref={animation.solidEdges} color={ORBIT_INK} transparent opacity={0} depthWrite={false} />
      </lineSegments>
    </>
  );
}

function CoreParticles({ animation }: { animation: CoreAnimation }): ReactElement {
  const { coordinates, particleBuffers, points } = animation;
  return (
    <points frustumCulled={false}>
      <bufferGeometry>
        <bufferAttribute ref={coordinates} attach="attributes-position" args={[particleBuffers.currentPositions, 3]} />
      </bufferGeometry>
      <pointsMaterial ref={points} color={ORBIT_INK} size={0.037} transparent opacity={0.52} depthWrite={false} />
    </points>
  );
}

function CoreSculpture(props: Pick<CoreMeshesProps, 'pillar' | 'content' | 'wasDragged'> & { animation: CoreAnimation }): ReactElement {
  const { pillar, content, wasDragged, animation } = props;
  const geometry = useMemo(() => buildCoreGeometry(pillar), [pillar]);
  useEffect(() => (): void => geometry.dispose(), [geometry]);
  const surfaceKey = `mesh-${pillar}`;
  const { interactions } = content;
  const hover = (event: ThreeEvent<PointerEvent>): void => {
    event.stopPropagation();
    if (event.pointerType === 'mouse') interactions.preview(pillar, surfaceKey);
  };
  const click = (event: ThreeEvent<MouseEvent>): void => {
    event.stopPropagation();
    if (!wasDragged()) interactions.togglePin(pillar);
  };
  return (
    <group ref={animation.sculpture} rotation={[0.22, 0.32, 0.18]}>
      <mesh geometry={geometry} onPointerOver={hover} onPointerOut={(): void => interactions.clearPreview(surfaceKey)} onClick={click}>
        <meshStandardMaterial ref={animation.shell} color={PILLAR_VISUALS[pillar].color} roughness={0.47} transparent opacity={0.16} depthWrite={false} />
      </mesh>
      <CoreEdges geometry={geometry} animation={animation} />
      <mesh rotation={[1.1, 0.25, 0.45]}>
        <torusGeometry args={[0.65, 0.013, 6, 48]} />
        <meshBasicMaterial ref={animation.accentRing} color={ORBIT_LIME} transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  );
}

/** Morph a pillar's particle scatter and sculpture in place. Example: `<PillarCoreMesh {...coreProps} />`. */
export function PillarCoreMesh(props: CoreMeshesProps): ReactElement {
  const { pillar, position, content, reducedMotion, badgePortal } = props;
  const synced = isPillarSynchronized(pillar, content.activePillar, content.syncOverride);
  const idleSync = content.syncOverride === 'dispersed' ? 0 : 0.15;
  const animation = useCoreAnimation(pillar, synced ? 1 : idleSync, reducedMotion);
  return (
    <group position={[position.x, position.y, position.z]}>
      <CoreParticles animation={animation} />
      <CoreSculpture pillar={pillar} content={content} wasDragged={props.wasDragged} animation={animation} />
      <Html center portal={badgePortal} distanceFactor={7} zIndexRange={[40, 30]} position={[0, -0.62, 0.22]}>
        <CoreBadge pillar={pillar} content={content} synced={synced} />
      </Html>
    </group>
  );
}
