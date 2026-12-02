interface HeroDotFieldSize {
  width: number;
  height: number;
}

interface HeroRipple {
  x: number;
  y: number;
  startedAt: number;
  radius: number;
  innerRadiusSquared: number;
  outerRadiusSquared: number;
  strength: number;
}

const DOT_GAP = 20;
const DOT_RADIUS = 1.2;
const RIPPLE_LIFETIME_MS = 800;
const RIPPLE_SPEED = 0.36; // CSS pixels per millisecond
const RIPPLE_BAND_WIDTH = 64;
const MAX_DISPLACEMENT = 4;

export class HeroDotField {
  readonly size: HeroDotFieldSize;
  private readonly ripples: HeroRipple[] = [];

  constructor(size: HeroDotFieldSize) {
    this.size = size;
  }

  emit(x: number, y: number, startedAt: number): void {
    this.ripples.push({ x, y, startedAt, radius: 0, innerRadiusSquared: 0, outerRadiusSquared: 0, strength: 0 });
  }

  clearRipples(): boolean {
    if (this.ripples.length === 0) return false;
    this.ripples.length = 0;
    return true;
  }

  private advanceRipples(timestamp: number): void {
    let active = 0;
    for (const ripple of this.ripples) {
      const age = Math.max(0, timestamp - ripple.startedAt);
      if (age >= RIPPLE_LIFETIME_MS) continue;

      ripple.radius = age * RIPPLE_SPEED;
      ripple.innerRadiusSquared = Math.max(0, ripple.radius - RIPPLE_BAND_WIDTH) ** 2;
      ripple.outerRadiusSquared = ripple.radius ** 2;
      ripple.strength = MAX_DISPLACEMENT * (1 - age / RIPPLE_LIFETIME_MS);
      this.ripples[active++] = ripple;
    }
    this.ripples.length = active;
  }

  /** Paint the field and report whether any ripple still needs another frame. */
  paint(context: CanvasRenderingContext2D, ink: string, timestamp = 0): boolean {
    this.advanceRipples(timestamp);
    const { width, height } = this.size;
    const ripples = this.ripples;
    const startX = (width % DOT_GAP + DOT_GAP) / 2;
    const startY = (height % DOT_GAP + DOT_GAP) / 2;
    context.clearRect(0, 0, width, height);
    context.fillStyle = ink;
    context.globalAlpha = 0.42;
    context.beginPath();

    for (let y = startY; y < height; y += DOT_GAP) {
      for (let x = startX; x < width; x += DOT_GAP) {
        let offsetX = 0;
        let offsetY = 0;
        for (let i = 0; i < ripples.length; i++) {
          const ripple = ripples[i];
          const dx = x - ripple.x;
          const dy = y - ripple.y;
          const distanceSquared = dx * dx + dy * dy;
          if (distanceSquared <= ripple.innerRadiusSquared || distanceSquared >= ripple.outerRadiusSquared) continue;

          const distance = Math.sqrt(distanceSquared);
          const phase = Math.PI * (ripple.radius - distance) / RIPPLE_BAND_WIDTH;
          // A crest and a trough within the moving band, with no jump at either edge.
          const displacement = ripple.strength * Math.sin(2 * phase) * Math.sin(phase) / distance;
          offsetX += dx * displacement;
          offsetY += dy * displacement;
        }

        const offsetSquared = offsetX * offsetX + offsetY * offsetY;
        if (offsetSquared > MAX_DISPLACEMENT ** 2) {
          const scale = MAX_DISPLACEMENT / Math.sqrt(offsetSquared);
          offsetX *= scale;
          offsetY *= scale;
        }
        const dotX = x + offsetX;
        const dotY = y + offsetY;
        context.moveTo(dotX + DOT_RADIUS, dotY);
        context.arc(dotX, dotY, DOT_RADIUS, 0, 2 * Math.PI);
      }
    }

    context.fill();
    context.globalAlpha = 1;
    return ripples.length > 0;
  }
}
