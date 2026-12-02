import { FakeHeroFrameClock, RecordingHeroPainter } from './hero-test-doubles.ts';

class HeroMediaFixture extends EventTarget {
  matches = false;

  change(matches: boolean): void {
    this.matches = matches;
    this.dispatchEvent(new Event('change'));
  }
}

class HeroHostFixture extends EventTarget {
  isIntersecting = false;

  intersect(isIntersecting: boolean): void {
    this.isIntersecting = isIntersecting;
    this.dispatchEvent(new Event('test-intersection'));
  }
}

class HeroDocumentFixture extends EventTarget {
  readonly defaultView: HeroBrowserFixture;
  hidden = false;

  constructor(view: HeroBrowserFixture) {
    super();
    this.defaultView = view;
  }

  toggleHidden(hidden: boolean): void {
    this.hidden = hidden;
    this.dispatchEvent(new Event('visibilitychange'));
  }
}

class HeroCanvasFixture extends EventTarget {
  parentElement: HeroHostFixture;
  ownerDocument: HeroDocumentFixture;
  context: RecordingHeroPainter | null = new RecordingHeroPainter();
  width = 300;
  height = 150;
  top = 0;
  private cssWidth = 1440;
  private readonly cssHeight = 800;

  constructor(ownerDocument: HeroDocumentFixture, parentElement: HeroHostFixture) {
    super();
    this.ownerDocument = ownerDocument;
    this.parentElement = parentElement;
  }

  getContext(): RecordingHeroPainter | null {
    return this.context;
  }

  getBoundingClientRect(): Pick<DOMRect, 'left' | 'top' | 'width' | 'height'> {
    return { left: 0, top: this.top, width: this.cssWidth, height: this.cssHeight };
  }

  resize(width: number): void {
    this.cssWidth = width;
    this.dispatchEvent(new Event('test-resize'));
  }
}

class FakeHeroResizeObserver {
  private readonly callback: () => void;

  constructor(callback: () => void) {
    this.callback = callback;
  }

  observe(canvas: HeroCanvasFixture): void {
    canvas.addEventListener('test-resize', this.callback);
  }
}

class FakeHeroIntersectionObserver {
  private readonly callback: (entries: { isIntersecting: boolean }[]) => void;

  constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
    this.callback = callback;
  }

  observe(hero: HeroHostFixture): void {
    hero.addEventListener('test-intersection', (): void => {
      this.callback([{ isIntersecting: hero.isIntersecting }]);
    });
  }
}

class HeroComputedStyleFixture {
  color = '#130537';

  getPropertyValue(): string {
    return '#c7ff01';
  }
}

export class HeroBrowserFixture extends EventTarget {
  readonly clock = new FakeHeroFrameClock();
  readonly hero = new HeroHostFixture();
  readonly document = new HeroDocumentFixture(this);
  readonly canvas = new HeroCanvasFixture(this.document, this.hero);
  readonly motion = new HeroMediaFixture();
  readonly coarse = new HeroMediaFixture();
  readonly ResizeObserver = FakeHeroResizeObserver;
  readonly IntersectionObserver = FakeHeroIntersectionObserver;
  readonly requestAnimationFrame = this.clock.request;
  readonly cancelAnimationFrame = this.clock.cancel;
  devicePixelRatio = 3;
  private resolutionChange = new HeroMediaFixture();

  matchMedia(query: string): HeroMediaFixture {
    if (query.includes('prefers-reduced-motion')) return this.motion;
    if (query.includes('pointer: coarse')) return this.coarse;

    this.resolutionChange = new HeroMediaFixture();
    this.resolutionChange.matches = true;
    return this.resolutionChange;
  }

  /** Dispatch the display resolution event alone. @example browser.changePixelRatio(1.5) */
  changePixelRatio(ratio: number): void {
    this.devicePixelRatio = ratio;
    this.resolutionChange.change(false);
  }

  getComputedStyle(): HeroComputedStyleFixture {
    return new HeroComputedStyleFixture();
  }
}

export class HeroPointerFixture extends Event {
  readonly clientX: number;
  readonly clientY: number;
  readonly pointerType: string;

  constructor(x: number, y: number, pointerType: 'mouse' | 'touch') {
    super('pointermove');
    this.clientX = x;
    this.clientY = y;
    this.pointerType = pointerType;
  }
}
