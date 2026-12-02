import { createHeroGraph } from './graph.ts';
import type { HeroGraph, HeroGraphPoint } from './graph.ts';
import { updateHeroGraphMotion } from './motion.ts';
import { HeroFrameLoop } from './frame-loop.ts';
import { drawHeroGraph } from './draw.ts';
import type { HeroGraphPalette } from './draw.ts';

const HERO_GRAPH_SEED = 0x6a09e667;

interface HeroBackdropSurface {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  view: Window & typeof globalThis;
  hero: HTMLElement;
}

class HeroBackdropRuntime {
  private readonly surface: HeroBackdropSurface;
  private readonly palette: HeroGraphPalette;
  private readonly reducedMotion: MediaQueryList;
  private readonly coarsePointer: MediaQueryList;
  private readonly frameLoop: HeroFrameLoop;
  private graph: HeroGraph | null = null;
  private viewportPointer: HeroGraphPoint | null = null;
  private pointer: HeroGraphPoint | null = null;
  private intersects = false;
  private pixelRatio = 0;
  private resolutionQuery: MediaQueryList | null = null;

  constructor(surface: HeroBackdropSurface) {
    this.surface = surface;
    const { canvas, view } = surface;
    const styles = view.getComputedStyle(canvas);
    this.palette = { ink: styles.color, accent: styles.getPropertyValue('--hero-graph-accent').trim() };
    this.reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
    this.coarsePointer = view.matchMedia('(pointer: coarse)');
    const scheduler = {
      request: view.requestAnimationFrame.bind(view),
      cancel: view.cancelAnimationFrame.bind(view),
    };
    this.frameLoop = new HeroFrameLoop(scheduler, this.drawFrame);
  }

  connect(): void {
    const { canvas, hero, view } = this.surface;
    const resizeObserver = new view.ResizeObserver(this.resize);
    const intersectionObserver = new view.IntersectionObserver(this.setIntersection);
    resizeObserver.observe(canvas);
    intersectionObserver.observe(hero);
    view.addEventListener('resize', this.resize);
    view.addEventListener('scroll', this.projectPointer, { passive: true });
    view.document.addEventListener('visibilitychange', this.syncLoop);
    this.reducedMotion.addEventListener('change', this.syncLoop);
    hero.addEventListener('pointermove', this.trackPointer, { passive: true });
    hero.addEventListener('pointerleave', this.clearPointer);
    this.watchDisplayResolution();
  }

  private watchDisplayResolution = (): void => {
    const { view } = this.surface;
    this.resolutionQuery?.removeEventListener('change', this.watchDisplayResolution);
    // Rearm the query so the next display change is measured from the new resolution.
    this.resolutionQuery = view.matchMedia(`(resolution: ${view.devicePixelRatio || 1}dppx)`);
    this.resolutionQuery.addEventListener('change', this.watchDisplayResolution);
    this.resize();
  };

  private resize = (): void => {
    const { canvas, context, view } = this.surface;
    const { width, height } = canvas.getBoundingClientRect();
    const pixelRatio = Math.min(view.devicePixelRatio || 1, 2);
    this.projectPointer();
    if (width === this.graph?.width && height === this.graph.height && pixelRatio === this.pixelRatio) return;
    if (width <= 0 || height <= 0) return;

    this.pixelRatio = pixelRatio;
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.graph = createHeroGraph({ width, height }, HERO_GRAPH_SEED);
    drawHeroGraph(context, this.graph, this.palette, null);
    this.syncLoop();
  };

  private setIntersection = ([entry]: IntersectionObserverEntry[]): void => {
    this.intersects = entry?.isIntersecting ?? false;
    this.syncLoop();
  };

  private syncLoop = (): void => {
    const { context, view } = this.surface;
    if (this.graph && this.intersects && !view.document.hidden && !this.reducedMotion.matches) {
      this.frameLoop.start();
      return;
    }

    this.frameLoop.pause();
    this.clearPointer();
    if (this.graph && this.reducedMotion.matches) {
      updateHeroGraphMotion(this.graph, null, Number.POSITIVE_INFINITY);
      drawHeroGraph(context, this.graph, this.palette, null);
    }
  };

  private trackPointer = (event: PointerEvent): void => {
    if (event.pointerType !== 'mouse' || this.reducedMotion.matches) {
      this.clearPointer();
      return;
    }

    this.viewportPointer = { x: event.clientX, y: event.clientY };
    this.projectPointer();
  };

  private projectPointer = (): void => {
    if (!this.viewportPointer) return;

    const { left, top, width, height } = this.surface.canvas.getBoundingClientRect();
    const x = this.viewportPointer.x - left;
    const y = this.viewportPointer.y - top;
    const insideCanvas = x >= 0 && x <= width && y >= 0 && y <= height;
    this.pointer = insideCanvas ? { x, y } : null;
  };

  private clearPointer = (): void => {
    this.viewportPointer = null;
    this.pointer = null;
  };

  private drawFrame = (elapsedMs: number, deltaMs: number): void => {
    if (!this.graph) return;

    updateHeroGraphMotion(this.graph, this.pointer, deltaMs);
    const pulseTime = this.coarsePointer.matches ? elapsedMs * 0.62 : elapsedMs;
    drawHeroGraph(this.surface.context, this.graph, this.palette, pulseTime);
  };
}

/** Mount the decorative backdrop on its host. @example if (canvas) mountHeroBackdrop(canvas) */
export function mountHeroBackdrop(canvas: HTMLCanvasElement): void {
  const { defaultView: view } = canvas.ownerDocument;
  const hero = canvas.parentElement;
  const context = canvas.getContext('2d');
  if (!view || !hero || !context) return;

  const backdrop = new HeroBackdropRuntime({ canvas, context, view, hero });
  backdrop.connect();
}
