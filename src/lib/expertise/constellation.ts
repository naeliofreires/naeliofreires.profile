import { STACK } from '../../data/stack.ts';

export type PillarKey = 'architecture' | 'mobile' | 'quality' | 'bots';
export type OrbitTopologyMode = 'hybrid' | 'fibonacci' | 'cores';
export type Vec3 = { x: number; y: number; z: number };

export type TechNodeSpec = {
  id: string;
  label: string;
  pillar: PillarKey;
  secondaryPillars?: PillarKey[];
  years: number;
  confidence: number;
  icon: string;
};

export type ComputedTechNode = TechNodeSpec & {
  position: Vec3;
  coreAnchor: Vec3;
  isHighlighted: boolean;
  isDimmed: boolean;
};

export type PillarCoreGeometryData = {
  dispersedPositions: Float32Array;
  cohesivePositions: Float32Array;
  currentPositions: Float32Array;
  vertexCount: number;
};

type TechIdentity = Omit<TechNodeSpec, 'years' | 'confidence'>;
type ParticleTargets = { dispersed: Vec3[]; cohesive: Vec3[] };

const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const PILLAR_SEEDS: Record<PillarKey, number> = {
  architecture: 13,
  mobile: 29,
  quality: 47,
  bots: 61,
};

const TECH_IDENTITIES: readonly TechIdentity[] = [
  { id: 'react', label: 'React', pillar: 'architecture', icon: 'atom' },
  { id: 'graphql', label: 'GraphQL', pillar: 'quality', icon: 'network', secondaryPillars: ['architecture'] },
  { id: 'react-native', label: 'React Native', pillar: 'mobile', icon: 'atom' },
  { id: 'node', label: 'Node.js', pillar: 'bots', icon: 'hexagon', secondaryPillars: ['architecture'] },
  { id: 'jest', label: 'Jest', pillar: 'quality', icon: 'flask' },
  { id: 'typescript', label: 'TypeScript', pillar: 'architecture', icon: 'typescript', secondaryPillars: ['mobile'] },
  { id: 'realm', label: 'Realm DB', pillar: 'mobile', icon: 'database' },
  { id: 'nestjs', label: 'NestJS', pillar: 'bots', icon: 'layers' },
  { id: 'redux', label: 'Redux', pillar: 'quality', icon: 'workflow', secondaryPillars: ['architecture'] },
  { id: 'next', label: 'Next.js', pillar: 'architecture', icon: 'next' },
  { id: 'expo', label: 'Expo', pillar: 'mobile', icon: 'expo' },
  { id: 'cypress', label: 'Cypress', pillar: 'quality', icon: 'check' },
  { id: 'fastapi', label: 'FastAPI', pillar: 'bots', icon: 'bolt' },
  { id: 'tailwind', label: 'Tailwind CSS', pillar: 'architecture', icon: 'waves' },
  { id: 'zustand', label: 'Zustand', pillar: 'quality', icon: 'box' },
  { id: 'rest', label: 'REST', pillar: 'quality', icon: 'plug', secondaryPillars: ['bots'] },
];

function getTechnologySpec(identity: TechIdentity): TechNodeSpec {
  const experience = STACK.find(({ label }) => label === identity.label);
  const years = experience?.years ?? 0;
  const confidence = experience?.confidence ?? 0;
  return { ...identity, years, confidence };
}

const TECH_SPECS = TECH_IDENTITIES.map(getTechnologySpec);

/** Distribute points evenly by latitude and golden angle. Example: `computeFibonacciSpherePoints(16, 2.9)`. */
export function computeFibonacciSpherePoints(count: number, radius: number): Vec3[] {
  return Array.from({ length: count }, (_, index) => {
    const latitude = 1 - (2 * (index + 0.5)) / count;
    const ringRadius = Math.sqrt(1 - latitude * latitude) * radius;
    const angle = index * GOLDEN_ANGLE;
    return { x: Math.cos(angle) * ringRadius, y: latitude * radius, z: Math.sin(angle) * ringRadius };
  });
}

/** Anchor the four modular cores in mirrored quadrants. Example: `computePillarCorePositions().mobile`. */
export function computePillarCorePositions(radius = 2.35): Record<PillarKey, Vec3> {
  const horizontalOffset = radius * 0.82;
  const verticalOffset = radius * 0.48;
  return {
    architecture: { x: -horizontalOffset, y: verticalOffset, z: 0.35 },
    mobile: { x: horizontalOffset, y: verticalOffset, z: 0.35 },
    quality: { x: -horizontalOffset, y: -verticalOffset, z: -0.25 },
    bots: { x: horizontalOffset, y: -verticalOffset, z: -0.25 },
  };
}

function seededParticleRandomness(seed: number): () => number {
  let next = seed >>> 0;
  return (): number => {
    next = (Math.imul(next, 1664525) + 1013904223) >>> 0;
    return next / 2 ** 32;
  };
}

function scalePoint(point: Vec3, radius: number): Vec3 {
  return { x: point.x * radius, y: point.y * radius, z: point.z * radius };
}

/** Pair a seeded particle scatter with a faceted shell. Example: `createCoreParticleTargets('mobile', 64)`. */
export function createCoreParticleTargets(pillar: PillarKey, particleCount = 64, seed = 42): ParticleTargets {
  const random = seededParticleRandomness(seed + PILLAR_SEEDS[pillar]);
  const directions = computeFibonacciSpherePoints(particleCount, 1);
  const dispersed = directions.map((direction): Vec3 => scalePoint(direction, 0.75 + random() * 0.7));
  const cohesive = directions.map((direction): Vec3 => {
    const octahedralDistance = Math.abs(direction.x) + Math.abs(direction.y) + Math.abs(direction.z);
    return scalePoint(direction, 0.42 + 0.1 * (Math.sqrt(3) - octahedralDistance) / (Math.sqrt(3) - 1));
  });
  return { dispersed, cohesive };
}

/** Ease matching particles between their two states. Example: `interpolateParticleCloud(scatter, shell, 0.5)`. */
export function interpolateParticleCloud(dispersed: readonly Vec3[], cohesive: readonly Vec3[], syncFactor: number): Vec3[] {
  if (dispersed.length !== cohesive.length) {
    throw new RangeError(`Received ${cohesive.length} cohesive points. Expected ${dispersed.length} to match the dispersed cloud.`);
  }
  const t = Math.max(0, Math.min(1, syncFactor));
  if (t === 0 || t === 1) {
    const endpoint = t === 0 ? dispersed : cohesive;
    return endpoint.map((point): Vec3 => ({ ...point }));
  }

  const eased = t * t * (3 - 2 * t);
  return dispersed.map((startingPoint, index): Vec3 => {
    const endPoint = cohesive[index];
    return {
      x: startingPoint.x + (endPoint.x - startingPoint.x) * eased,
      y: startingPoint.y + (endPoint.y - startingPoint.y) * eased,
      z: startingPoint.z + (endPoint.z - startingPoint.z) * eased,
    };
  });
}

function clusterTechAroundCores(): Vec3[] {
  const cores = computePillarCorePositions();
  return TECH_SPECS.map((technology): Vec3 => {
    const peers = TECH_SPECS.filter(({ pillar }) => pillar === technology.pillar);
    const anchor = cores[technology.pillar];
    const angle = (2 * Math.PI * peers.indexOf(technology)) / peers.length + Math.PI / 6;
    return {
      x: anchor.x + Math.cos(angle) * 1.04,
      y: anchor.y + Math.sin(angle) * 0.78,
      z: anchor.z + Math.sin(2 * angle) * 0.34,
    };
  });
}

/** Lay out technologies and mark direct and shared expertise. Example: `computeEcosystemNodes('mobile', 'hybrid')`. */
export function computeEcosystemNodes(activePillar: PillarKey | null, mode: OrbitTopologyMode = 'hybrid', sphereRadius = 2.9): ComputedTechNode[] {
  const anchors = computePillarCorePositions();
  const isClustered = mode === 'cores' || activePillar !== null;
  const positions = isClustered ? clusterTechAroundCores() : computeFibonacciSpherePoints(TECH_SPECS.length, sphereRadius);

  return TECH_SPECS.map((technology, index): ComputedTechNode => {
    const isHighlighted = activePillar !== null &&
      (technology.pillar === activePillar || technology.secondaryPillars?.includes(activePillar) === true);
    return {
      ...technology,
      secondaryPillars: technology.secondaryPillars?.slice(),
      position: positions[index],
      coreAnchor: anchors[technology.pillar],
      isHighlighted,
      isDimmed: activePillar !== null && !isHighlighted,
    };
  });
}
