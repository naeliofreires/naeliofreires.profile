export interface HeroFrameScheduler {
  request: (onFrame: (timestamp: number) => void) => number;
  cancel: (frame: number) => void;
}

export type HeroFrameDraw = (elapsedMs: number, deltaMs: number) => void;

/** Advance only during visible animation. @example new HeroFrameLoop(scheduler, draw).start() */
export class HeroFrameLoop {
  private readonly scheduler: HeroFrameScheduler;
  private readonly draw: HeroFrameDraw;
  private pendingFrame: number | null = null;
  private previousTimestamp: number | null = null;
  private elapsedMs = 0;

  constructor(scheduler: HeroFrameScheduler, draw: HeroFrameDraw) {
    this.scheduler = scheduler;
    this.draw = draw;
  }

  /** Schedule a frame only once. @example frameLoop.start() */
  start(): void {
    if (this.pendingFrame === null) {
      this.pendingFrame = this.scheduler.request(this.advance);
    }
  }

  /** Drop the pending frame and exclude paused time from later animation. @example frameLoop.pause() */
  pause(): void {
    if (this.pendingFrame !== null) {
      this.scheduler.cancel(this.pendingFrame);
    }
    this.pendingFrame = null;
    this.previousTimestamp = null;
  }

  private advance = (timestamp: number): void => {
    const previous = this.previousTimestamp ?? timestamp;
    const deltaMs = Math.min(50, timestamp - previous);
    this.previousTimestamp = timestamp;
    this.elapsedMs += deltaMs;
    this.pendingFrame = this.scheduler.request(this.advance);
    this.draw(this.elapsedMs, deltaMs);
  };
}
