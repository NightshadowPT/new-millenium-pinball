import type { FrameInput, InputAction, KeyBindings } from '../types/game';

export class InputManager {
  private bindings: KeyBindings;
  private heldCodes = new Set<string>();
  private virtualHeld = new Set<InputAction>();
  private prevState = new Map<InputAction, boolean>();
  private keyPressListeners: Array<(code: string, e: KeyboardEvent) => void> = [];
  private flipperHoldDuration = 0;

  constructor(bindings: KeyBindings) {
    this.bindings = bindings;
    this.attach();
  }

  public setBindings(bindings: KeyBindings): void {
    this.bindings = bindings;
  }

  public onRawKeyDown(listener: (code: string, e: KeyboardEvent) => void): () => void {
    this.keyPressListeners.push(listener);
    return () => {
      this.keyPressListeners = this.keyPressListeners.filter((l) => l !== listener);
    };
  }

  public setVirtualAction(action: InputAction, down: boolean): void {
    if (down) this.virtualHeld.add(action);
    else this.virtualHeld.delete(action);
  }

  public isActionHeld(action: InputAction): boolean {
    if (this.virtualHeld.has(action)) return true;
    const codes = this.bindings[action];
    for (const c of codes) {
      if (this.heldCodes.has(c)) return true;
    }
    return false;
  }

  public pollFrame(dt: number): FrameInput {
    const left = this.isActionHeld('leftFlipper');
    const right = this.isActionHeld('rightFlipper');
    const plunger = this.isActionHeld('plunger');
    const nudgeUp = this.isActionHeld('nudgeUp');
    const nudgeLeft = this.isActionHeld('nudgeLeft');
    const nudgeRight = this.isActionHeld('nudgeRight');
    const bomb = this.isActionHeld('trollBomb');

    const prevLeft = this.prevState.get('leftFlipper') ?? false;
    const prevRight = this.prevState.get('rightFlipper') ?? false;
    const prevPlunger = this.prevState.get('plunger') ?? false;
    const prevNudgeUp = this.prevState.get('nudgeUp') ?? false;
    const prevNudgeLeft = this.prevState.get('nudgeLeft') ?? false;
    const prevNudgeRight = this.prevState.get('nudgeRight') ?? false;
    const prevBomb = this.prevState.get('trollBomb') ?? false;

    if (left || right) {
      this.flipperHoldDuration += dt;
    } else {
      this.flipperHoldDuration = 0;
    }

    this.prevState.set('leftFlipper', left);
    this.prevState.set('rightFlipper', right);
    this.prevState.set('plunger', plunger);
    this.prevState.set('nudgeUp', nudgeUp);
    this.prevState.set('nudgeLeft', nudgeLeft);
    this.prevState.set('nudgeRight', nudgeRight);
    this.prevState.set('trollBomb', bomb);

    return {
      leftFlipper: left,
      rightFlipper: right,
      leftFlipperJustPressed: left && !prevLeft,
      rightFlipperJustPressed: right && !prevRight,
      plungerHeld: plunger,
      plungerJustReleased: !plunger && prevPlunger,
      nudgeUpJustPressed: nudgeUp && !prevNudgeUp,
      nudgeLeftJustPressed: nudgeLeft && !prevNudgeLeft,
      nudgeRightJustPressed: nudgeRight && !prevNudgeRight,
      trollBombJustPressed: bomb && !prevBomb,
      flipperHoldDuration: this.flipperHoldDuration
    };
  }

  private attach(): void {
    if (typeof window === 'undefined') return;

    window.addEventListener('keydown', (e) => {
      if (
        ['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'F1', 'F2', 'F3', 'F4', 'F5', 'F6', 'F7', 'F10'].includes(
          e.code
        )
      ) {
        e.preventDefault();
      }
      if (!e.repeat) {
        for (const listener of this.keyPressListeners) {
          listener(e.code, e);
        }
      }
      this.heldCodes.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.heldCodes.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.heldCodes.clear();
      this.virtualHeld.clear();
    });
  }
}
