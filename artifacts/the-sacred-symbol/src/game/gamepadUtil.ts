// Stateful gamepad polling utility.
// Call pollGamepad() once per animation frame to get current input.
// "justPressed" fields are true only on the frame the button was first pressed.

export interface GamepadPoll {
  connected: boolean;
  moveX: number;        // continuous: −1 | 0 | 1
  moveY: number;        // continuous: −1 | 0 | 1
  justAction: boolean;  // A / Cross — interact
  justBack: boolean;    // B / Circle — close/back
  justLayerNext: boolean; // RB / R1 — next layer
  justLayerPrev: boolean; // LB / L1 — prev layer
  justStart: boolean;     // Start / Options
}

const EMPTY: GamepadPoll = {
  connected: false,
  moveX: 0, moveY: 0,
  justAction: false, justBack: false,
  justLayerNext: false, justLayerPrev: false, justStart: false,
};

// Persistent state across calls
const prev: boolean[] = [];

export function pollGamepad(): GamepadPoll {
  const raw = navigator.getGamepads ? navigator.getGamepads() : [];
  let gp: Gamepad | null = null;
  for (let i = 0; i < raw.length; i++) {
    if (raw[i]) { gp = raw[i]; break; }
  }

  if (!gp) {
    prev.length = 0;
    return EMPTY;
  }

  const btns = Array.from(gp.buttons).map(b => b.pressed);
  const just = (i: number) => !!btns[i] && !prev[i];

  // Copy state for next frame
  prev.length = btns.length;
  for (let i = 0; i < btns.length; i++) prev[i] = btns[i];

  const axX = gp.axes[0] ?? 0;
  const axY = gp.axes[1] ?? 0;
  const DEAD = 0.4;

  const moveX =
    Math.abs(axX) > DEAD ? Math.sign(axX) :
    btns[15] ? 1 : btns[14] ? -1 : 0;

  const moveY =
    Math.abs(axY) > DEAD ? Math.sign(axY) :
    btns[13] ? 1 : btns[12] ? -1 : 0;

  return {
    connected: true,
    moveX, moveY,
    justAction:    just(0),
    justBack:      just(1),
    justLayerNext: just(5),
    justLayerPrev: just(4),
    justStart:     just(9),
  };
}

// Returns true if any gamepad is currently connected
export function isGamepadConnected(): boolean {
  const raw = navigator.getGamepads ? navigator.getGamepads() : [];
  return Array.from(raw).some(g => !!g);
}
