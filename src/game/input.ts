import type { CardinalDir } from './types';

export interface ThumbpadVisual {
  active: boolean;
  originX: number;
  originY: number;
  knobX: number;
  knobY: number;
}

export interface InputSnapshot {
  moveX: number; // -1..1
  jetpack: boolean;
  digDir: CardinalDir | null;
}

const DEADZONE = 14;
const MAX_RADIUS = 54;

export class InputController {
  private keys = new Set<string>();
  private activePointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private knobX = 0;
  private knobY = 0;
  private touchDx = 0;
  private touchDy = 0;
  private hasMovedCallback: (() => void) | null = null;
  private shortcutCallback: ((action: 'bomb' | 'warp' | 'repair') => void) | null = null;

  constructor(
    private canvas: HTMLCanvasElement,
    private onFirstInteract?: () => void
  ) {
    this.attachListeners();
  }

  public onMove(cb: () => void): void {
    this.hasMovedCallback = cb;
  }

  public onShortcut(cb: (action: 'bomb' | 'warp' | 'repair') => void): void {
    this.shortcutCallback = cb;
  }

  private attachListeners(): void {
    this.canvas.addEventListener('pointerdown', this.handlePointerDown, { passive: false });
    window.addEventListener('pointermove', this.handlePointerMove, { passive: false });
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public destroy(): void {
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.activePointerId !== null) return;
    this.onFirstInteract?.();
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    this.activePointerId = e.pointerId;
    this.originX = x;
    this.originY = y;
    this.knobX = x;
    this.knobY = y;
    this.touchDx = 0;
    this.touchDy = 0;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    const rect = this.canvas.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const rawDx = x - this.originX;
    const rawDy = y - this.originY;
    const dist = Math.hypot(rawDx, rawDy);

    if (dist > MAX_RADIUS) {
      const scale = MAX_RADIUS / dist;
      this.knobX = this.originX + rawDx * scale;
      this.knobY = this.originY + rawDy * scale;
    } else {
      this.knobX = x;
      this.knobY = y;
    }

    if (dist < DEADZONE) {
      this.touchDx = 0;
      this.touchDy = 0;
    } else {
      const clamped = Math.min(dist, MAX_RADIUS);
      const mag = (clamped - DEADZONE) / (MAX_RADIUS - DEADZONE);
      this.touchDx = (rawDx / dist) * mag;
      this.touchDy = (rawDy / dist) * mag;
      this.hasMovedCallback?.();
    }
  };

  private handlePointerUp = (e: PointerEvent): void => {
    if (e.pointerId !== this.activePointerId) return;
    this.activePointerId = null;
    this.touchDx = 0;
    this.touchDy = 0;
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    this.onFirstInteract?.();
    const code = e.code;
    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'Space'
    ) {
      e.preventDefault();
    }
    this.keys.add(code);

    if (
      code === 'ArrowLeft' ||
      code === 'ArrowRight' ||
      code === 'ArrowUp' ||
      code === 'ArrowDown' ||
      code === 'KeyA' ||
      code === 'KeyD' ||
      code === 'KeyW' ||
      code === 'KeyS'
    ) {
      this.hasMovedCallback?.();
    }

    if (!e.repeat) {
      if (code === 'KeyB') this.shortcutCallback?.('bomb');
      if (code === 'KeyT') this.shortcutCallback?.('warp');
      if (code === 'KeyR') this.shortcutCallback?.('repair');
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.code);
  };

  public getSnapshot(): InputSnapshot {
    let keyX = 0;
    if (this.keys.has('ArrowLeft') || this.keys.has('KeyA')) keyX -= 1;
    if (this.keys.has('ArrowRight') || this.keys.has('KeyD')) keyX += 1;

    const keyUp =
      this.keys.has('ArrowUp') || this.keys.has('KeyW') || this.keys.has('Space');
    const keyDown = this.keys.has('ArrowDown') || this.keys.has('KeyS');

    // Combine touch + keyboard cleanly
    let moveX = keyX !== 0 ? keyX : 0;
    if (moveX === 0 && Math.abs(this.touchDx) > 0.16) {
      moveX = Math.max(-1, Math.min(1, this.touchDx * 1.25));
    }

    const jetpack = keyUp || this.touchDy < -0.3;

    let digDir: CardinalDir | null = null;
    if (keyDown) {
      digDir = 'down';
    } else if (keyX < 0) {
      digDir = 'left';
    } else if (keyX > 0) {
      digDir = 'right';
    } else if (this.activePointerId !== null && (this.touchDx !== 0 || this.touchDy !== 0)) {
      if (this.touchDy > 0.38 && Math.abs(this.touchDy) >= Math.abs(this.touchDx) * 0.85) {
        digDir = 'down';
      } else if (this.touchDx < -0.32 && this.touchDy > -0.45) {
        digDir = 'left';
      } else if (this.touchDx > 0.32 && this.touchDy > -0.45) {
        digDir = 'right';
      }
    }

    return { moveX, jetpack, digDir };
  }

  public getThumbpadVisual(): ThumbpadVisual {
    return {
      active: this.activePointerId !== null,
      originX: this.originX,
      originY: this.originY,
      knobX: this.knobX,
      knobY: this.knobY
    };
  }
}
