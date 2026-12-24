import { GameEvent } from './types';

export interface GamepadBindings {
  jump: number[];
  respawn: number[];
  pause: number[];
  leftBtn: number[];
  rightBtn: number[];
}

export const DEFAULT_GAMEPAD_BINDINGS: GamepadBindings = {
  jump: [0, 2, 3, 12],
  respawn: [1, 4, 5, 8],
  pause: [9],
  leftBtn: [14],
  rightBtn: [15],
};

export interface GamepadInputSnapshot {
  connected: boolean;
  padCount: number;
  policyBlocked: boolean;
  secureContext: boolean;
  activeIndex: number;
  name: string;
  mapping: string;
  hasVibration: boolean;
  left: boolean;
  right: boolean;
  jumpHeld: boolean;
  jumpJustPressed: boolean;
  respawnJustPressed: boolean;
  pauseJustPressed: boolean;
  startJustPressed: boolean;
  activeButtons: number[];
  axisX: number;
  axisY: number;
}

export interface RawGamepadState {
  axes: readonly number[];
  buttons: readonly { pressed: boolean; value?: number }[];
  id?: string;
  mapping?: string;
  index?: number;
  vibrationActuator?: {
    playEffect?: (
      type: 'dual-rumble',
      params?: {
        startDelay?: number;
        duration?: number;
        weakMagnitude?: number;
        strongMagnitude?: number;
      }
    ) => Promise<unknown>;
  } | null;
}

export interface GamepadPrevButtons {
  jump: boolean;
  respawn: boolean;
  pause: boolean;
  start: boolean;
}

export const STICK_DEADZONE = 0.22;

export function createEmptyGamepadPrev(): GamepadPrevButtons {
  return {
    jump: false,
    respawn: false,
    pause: false,
    start: false,
  };
}

function isBtn(pad: RawGamepadState, idx: number): boolean {
  const b = pad.buttons[idx];
  return Boolean(b && (b.pressed || (typeof b.value === 'number' && b.value > 0.45)));
}

function anyBtn(pad: RawGamepadState, indices: readonly number[]): boolean {
  for (let i = 0; i < indices.length; i++) {
    if (isBtn(pad, indices[i])) return true;
  }
  return false;
}

/**
 * Pure mapper from a native Gamepad API state to discrete game inputs
 * with 0.22 deadzone on left stick (axes[0]), D-Pad (buttons[14]/[15]),
 * and strict edge detection (pressed && !prev).
 */
export function mapGamepadState(
  pad: RawGamepadState | null,
  prev: GamepadPrevButtons,
  bindings: GamepadBindings = DEFAULT_GAMEPAD_BINDINGS,
  meta?: { policyBlocked?: boolean; secureContext?: boolean; padCount?: number }
): { snapshot: GamepadInputSnapshot; nextPrev: GamepadPrevButtons } {
  const policyBlocked = meta?.policyBlocked ?? false;
  const secureContext = meta?.secureContext ?? true;
  const padCount = meta?.padCount ?? (pad ? 1 : 0);

  if (!pad) {
    return {
      snapshot: {
        connected: false,
        padCount,
        policyBlocked,
        secureContext,
        activeIndex: -1,
        name: '',
        mapping: '',
        hasVibration: false,
        left: false,
        right: false,
        jumpHeld: false,
        jumpJustPressed: false,
        respawnJustPressed: false,
        pauseJustPressed: false,
        startJustPressed: false,
        activeButtons: [],
        axisX: 0,
        axisY: 0,
      },
      nextPrev: createEmptyGamepadPrev(),
    };
  }

  const axisX = pad.axes[0] ?? 0;
  const axisY = pad.axes[1] ?? 0;

  // Standard D-Pad (buttons[14] Left, buttons[15] Right) + Left Stick (deadzone 0.22)
  const dpadLeft = anyBtn(pad, bindings.leftBtn);
  const dpadRight = anyBtn(pad, bindings.rightBtn);
  const left = dpadLeft || axisX < -STICK_DEADZONE;
  const right = dpadRight || axisX > STICK_DEADZONE;

  const jump = anyBtn(pad, bindings.jump);
  const respawn = anyBtn(pad, bindings.respawn);
  const pause = anyBtn(pad, bindings.pause);
  const start = jump || pause;

  const activeButtons: number[] = [];
  for (let i = 0; i < pad.buttons.length; i++) {
    if (isBtn(pad, i)) activeButtons.push(i);
  }

  const snapshot: GamepadInputSnapshot = {
    connected: true,
    padCount,
    policyBlocked: false,
    secureContext,
    activeIndex: pad.index ?? 0,
    name: pad.id ?? 'Manette',
    mapping: pad.mapping ?? 'standard',
    hasVibration: Boolean(pad.vibrationActuator && typeof pad.vibrationActuator.playEffect === 'function'),
    left,
    right,
    jumpHeld: jump,
    jumpJustPressed: jump && !prev.jump,
    respawnJustPressed: respawn && !prev.respawn,
    pauseJustPressed: pause && !prev.pause,
    startJustPressed: start && !prev.start,
    activeButtons,
    axisX,
    axisY,
  };

  return {
    snapshot,
    nextPrev: { jump, respawn, pause, start },
  };
}

/**
 * Picks the active gamepad when multiple HID devices are connected.
 * Prefers the pad with live button/axis activity, otherwise keeps the
 * preferred index (e.g. most recently connected via `gamepadconnected`).
 */
export function selectActiveGamepad(
  pads: readonly (RawGamepadState | null)[],
  preferredIndex: number
): RawGamepadState | null {
  let firstConnected: RawGamepadState | null = null;
  let preferredPad: RawGamepadState | null = null;

  for (let i = 0; i < pads.length; i++) {
    const p = pads[i];
    if (!p) continue;
    if (!firstConnected) firstConnected = p;
    if ((p.index ?? i) === preferredIndex) preferredPad = p;

    // Immediately switch to any pad receiving real input (avoids dead ghost HID slots!)
    const hasBtnPress = p.buttons.some((b) => Boolean(b && (b.pressed || (b.value ?? 0) > 0.45)));
    const hasStickMove = Math.abs(p.axes[0] ?? 0) > STICK_DEADZONE;
    if (hasBtnPress || hasStickMove) {
      return p;
    }
  }

  return preferredPad ?? firstConnected;
}

export class GamepadPoller {
  private prev: GamepadPrevButtons = createEmptyGamepadPrev();
  private bindings: GamepadBindings = DEFAULT_GAMEPAD_BINDINGS;
  private preferredIndex = -1;
  private activePadIndex = -1;

  public setBindings(next: GamepadBindings): void {
    this.bindings = next;
  }

  public setPreferredIndex(idx: number): void {
    this.preferredIndex = idx;
  }

  public reset(): void {
    this.prev = createEmptyGamepadPrev();
    this.preferredIndex = -1;
    this.activePadIndex = -1;
  }

  private getConnectedPads(): { pads: Gamepad[]; policyBlocked: boolean } {
    if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
      return { pads: [], policyBlocked: true };
    }
    try {
      const raw = navigator.getGamepads();
      const connected: Gamepad[] = [];
      for (let i = 0; i < raw.length; i++) {
        const p = raw[i];
        if (p && p.connected) connected.push(p);
      }
      return { pads: connected, policyBlocked: false };
    } catch {
      return { pads: [], policyBlocked: true };
    }
  }

  public poll(): GamepadInputSnapshot {
    const secureContext = typeof window === 'undefined' ? true : window.isSecureContext;
    const { pads, policyBlocked } = this.getConnectedPads();

    if (policyBlocked || pads.length === 0) {
      this.activePadIndex = -1;
      const { snapshot, nextPrev } = mapGamepadState(null, this.prev, this.bindings, {
        policyBlocked,
        secureContext,
        padCount: 0,
      });
      this.prev = nextPrev;
      return snapshot;
    }

    const active = selectActiveGamepad(pads, this.preferredIndex) as Gamepad | null;
    if (active) {
      this.activePadIndex = active.index;
      this.preferredIndex = active.index;
    }

    const { snapshot, nextPrev } = mapGamepadState(active, this.prev, this.bindings, {
      policyBlocked: false,
      secureContext,
      padCount: pads.length,
    });
    this.prev = nextPrev;
    return snapshot;
  }

  public rumble(duration: number, weakMagnitude: number, strongMagnitude: number): void {
    const { pads, policyBlocked } = this.getConnectedPads();
    if (policyBlocked || pads.length === 0) return;

    const target =
      pads.find((p) => p.index === this.activePadIndex) ??
      pads.find((p) => p.index === this.preferredIndex) ??
      pads[0];

    const actuator = target?.vibrationActuator;
    if (!actuator || typeof actuator.playEffect !== 'function') return;

    try {
      actuator
        .playEffect('dual-rumble', {
          startDelay: 0,
          duration,
          weakMagnitude: Math.max(0, Math.min(1, weakMagnitude)),
          strongMagnitude: Math.max(0, Math.min(1, strongMagnitude)),
        })
        .catch(() => {});
    } catch {
      // Ignore browsers that reject rumble without gesture or unsupported actuator
    }
  }

  public playEventRumble(events: GameEvent[]): void {
    if (events.length === 0 || this.activePadIndex < 0) return;
    for (const ev of events) {
      switch (ev.type) {
        case 'doubleJump':
          this.rumble(55, 0.25, 0.12);
          break;
        case 'bonk':
        case 'invisibleReveal':
          this.rumble(90, 0.45, 0.35);
          break;
        case 'crumbleStart':
        case 'spikePop':
        case 'blockLand':
          this.rumble(120, 0.5, 0.6);
          break;
        case 'death':
          this.rumble(260, 0.8, 0.95);
          break;
        case 'victory':
          this.rumble(220, 0.6, 0.5);
          break;
      }
    }
  }
}
