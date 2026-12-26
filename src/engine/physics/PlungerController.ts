import { clamp } from './GeometryMath';

export class PlungerController {
  public charge = 0; // 0..1
  public isPulling = false;
  public recoilOffset = 0;

  public reset(): void {
    this.charge = 0;
    this.isPulling = false;
    this.recoilOffset = 0;
  }

  public update(
    held: boolean,
    justReleased: boolean,
    dt: number,
    ballInLane: boolean
  ): { launchSpeed: number | null; startedPull: boolean } {
    let startedPull = false;
    let launchSpeed: number | null = null;

    if (this.recoilOffset > 0) {
      this.recoilOffset = Math.max(0, this.recoilOffset - dt * 10);
    }

    if (held && ballInLane) {
      if (!this.isPulling) {
        startedPull = true;
      }
      this.isPulling = true;
      // Full compression takes ~0.78 seconds for tactile skill-shot control
      this.charge = clamp(this.charge + dt * 1.28, 0, 1);
    } else if (this.isPulling || (justReleased && this.charge > 0.05)) {
      if (ballInLane && this.charge > 0.05) {
        const organicJitter = (Math.random() - 0.5) * 14;
        launchSpeed = 415 + this.charge * 355 + organicJitter;
        this.recoilOffset = 1;
      }
      this.charge = 0;
      this.isPulling = false;
    } else {
      this.charge = Math.max(0, this.charge - dt * 6);
      this.isPulling = false;
    }

    return { launchSpeed, startedPull };
  }
}
