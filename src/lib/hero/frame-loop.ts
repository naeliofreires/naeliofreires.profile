export interface HeroFrameScheduler {
  request: (onFrame: (timestamp: number) => void) => number;
  cancel: (frame: number) => void;
}

export type HeroFrameDraw = (timestamp: number) => boolean;

/** Schedule frames while drawing requests them. @example new HeroFrameLoop(scheduler, draw).start() */
export class HeroFrameLoop {
  private readonly scheduler: HeroFrameScheduler;
  private readonly draw: HeroFrameDraw;
  private pendingFrame: number | null = null;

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

  /** Drop the pending frame. @example frameLoop.pause() */
  pause(): void {
    if (this.pendingFrame !== null) {
      this.scheduler.cancel(this.pendingFrame);
    }
    this.pendingFrame = null;
  }

  private advance = (timestamp: number): void => {
    this.pendingFrame = null;
    if (this.draw(timestamp)) this.start();
  };
}
