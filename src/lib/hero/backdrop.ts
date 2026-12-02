import { HeroDotField } from './dot-field.ts';
import { HeroFrameLoop } from './frame-loop.ts';

const RIPPLE_INTERVAL_MS = 90;

interface HeroBackdropSurface {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  view: Window & typeof globalThis;
  hero: HTMLElement;
}

class HeroBackdropRuntime {
  private readonly surface: HeroBackdropSurface;
  private readonly ink: string;
  private readonly reducedMotion: MediaQueryList;
  private readonly frameLoop: HeroFrameLoop;
  private field: HeroDotField | null = null;
  private lastMouse: { x: number; y: number } | null = null;
  private lastRippleAt = -Infinity;
  private intersects = false;
  private pixelRatio = 0;
  private resolutionQuery: MediaQueryList | null = null;

  constructor(surface: HeroBackdropSurface) {
    this.surface = surface;
    const { canvas, view } = surface;
    this.ink = view.getComputedStyle(canvas).color;
    this.reducedMotion = view.matchMedia('(prefers-reduced-motion: reduce)');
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
    view.document.addEventListener('visibilitychange', this.syncAnimation);
    this.reducedMotion.addEventListener('change', this.syncAnimation);
    hero.addEventListener('pointermove', this.trackPointer, { passive: true });
    hero.addEventListener('pointerleave', this.clearMouse);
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
    if (width === this.field?.size.width && height === this.field.size.height && pixelRatio === this.pixelRatio) return;
    if (width <= 0 || height <= 0) return;

    this.frameLoop.pause();
    this.clearMouse();

    this.pixelRatio = pixelRatio;
    canvas.width = Math.ceil(width * pixelRatio);
    canvas.height = Math.ceil(height * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    this.field = new HeroDotField({ width, height });
    this.field.paint(context, this.ink);
  };

  private setIntersection = ([entry]: IntersectionObserverEntry[]): void => {
    this.intersects = entry?.isIntersecting ?? false;
    this.syncAnimation();
  };

  private syncAnimation = (): boolean => {
    if (this.intersects && !this.surface.view.document.hidden && !this.reducedMotion.matches) return true;

    this.frameLoop.pause();
    this.clearMouse();
    if (this.field?.clearRipples()) this.field.paint(this.surface.context, this.ink);
    return false;
  };

  private trackPointer = (event: PointerEvent): void => {
    const field = this.field;
    if (!field || event.pointerType !== 'mouse' || !this.syncAnimation()) return;

    const { clientX, clientY, timeStamp } = event;
    if (timeStamp - this.lastRippleAt < RIPPLE_INTERVAL_MS) return;
    if (clientX === this.lastMouse?.x && clientY === this.lastMouse.y) return;

    const { left, top, width, height } = this.surface.canvas.getBoundingClientRect();
    const x = clientX - left;
    const y = clientY - top;
    if (x < 0 || x >= width || y < 0 || y >= height) return;

    this.lastMouse = { x: clientX, y: clientY };
    this.lastRippleAt = timeStamp;
    field.emit(x, y, timeStamp);
    this.frameLoop.start();
  };

  private clearMouse = (): void => {
    this.lastMouse = null;
  };

  private drawFrame = (timestamp: number): boolean => {
    return this.field?.paint(this.surface.context, this.ink, timestamp) ?? false;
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
