import type { HeroFrameScheduler } from '../../src/lib/hero/frame-loop.ts';

type FrameCallback = Parameters<HeroFrameScheduler['request']>[0];

export class FakeHeroFrameClock implements HeroFrameScheduler {
  readonly pending = new Map<number, FrameCallback>();
  private sequence = 0;

  request = (runFrame: FrameCallback): number => {
    this.sequence += 1;
    this.pending.set(this.sequence, runFrame);
    return this.sequence;
  };

  cancel = (frame: number): void => {
    this.pending.delete(frame);
  };

  flush(timestamp: number): void {
    const scheduled = [...this.pending.values()];
    this.pending.clear();

    for (const frame of scheduled) {
      frame(timestamp);
    }
  }
}

interface RecordedDot {
  x: number;
  y: number;
  radius: number;
  color: string;
  alpha: number;
}

export class RecordingHeroPainter {
  globalAlpha = 1;
  fillStyle = '';
  strokeStyle = '';
  lineWidth = 1;
  dots: RecordedDot[] = [];
  clears = 0;
  lines = 0;
  ratio = 1;

  clearRect(): void {
    this.clears += 1;
    this.dots = [];
    this.lines = 0;
  }

  arc(x: number, y: number, radius: number): void {
    this.dots.push({ x, y, radius, color: this.fillStyle, alpha: this.globalAlpha });
  }

  setTransform(ratio: number): void {
    this.ratio = ratio;
  }

  lineTo(): void {
    this.lines += 1;
  }

  beginPath(): void {}
  moveTo(): void {}
  fill(): void {}
  stroke(): void {}
}
