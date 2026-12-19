// Keyboard and mouse. Keys ease the stick in and out (so a tap is a nudge and a hold is a full
// deflection), the mouse wheel and Shift/Ctrl move the throttle, holding the left button turns the
// mouse into a yoke, and holding the right button looks around the cockpit.
import { clamp } from '../core/math3d.js';

export const BINDINGS = {
  pitchUp: ['KeyS', 'ArrowDown'],
  pitchDown: ['KeyW', 'ArrowUp'],
  rollLeft: ['KeyA', 'ArrowLeft'],
  rollRight: ['KeyD', 'ArrowRight'],
  yawLeft: ['KeyQ'],
  yawRight: ['KeyE'],
  throttleUp: ['ShiftLeft', 'ShiftRight', 'KeyX'],
  throttleDown: ['ControlLeft', 'ControlRight', 'KeyZ'],
  brakes: ['KeyB'],
};

export const KEY_HELP = [
  ['W S', 'PITCH'], ['A D', 'ROLL'], ['Q E', 'RUDDER'], ['SHIFT CTRL', 'THROTTLE'],
  ['F V', 'FLAPS'], ['G', 'GEAR'], ['B', 'BRAKES'], ['SPACE', 'DROP'], ['C', 'VIEW'], ['P', 'PAUSE'],
];

export function createInput(target) {
  const held = new Set();
  const pressedQueue = [];
  const axes = { pitch: 0, roll: 0, yaw: 0 };
  const mouse = { flying: false, looking: false, startX: 0, startY: 0, x: 0, y: 0, lookYaw: 0, lookPitch: 0, wheel: 0 };

  target.addEventListener('keydown', (event) => {
    if (!event.repeat) pressedQueue.push(event.code);
    held.add(event.code);
    if (event.code.startsWith('Arrow') || event.code === 'Space') event.preventDefault();
  });
  target.addEventListener('keyup', (event) => held.delete(event.code));
  target.addEventListener('blur', () => held.clear());
  target.addEventListener('mousedown', (event) => {
    if (event.button === 0) {
      mouse.flying = true;
      mouse.startX = mouse.x = event.clientX;
      mouse.startY = mouse.y = event.clientY;
    }
    if (event.button === 2) mouse.looking = true;
  });
  target.addEventListener('mouseup', (event) => {
    if (event.button === 0) mouse.flying = false;
    if (event.button === 2) mouse.looking = false;
  });
  target.addEventListener('mousemove', (event) => {
    if (mouse.looking) {
      mouse.lookYaw = clamp(mouse.lookYaw + event.movementX * 0.004, -1.6, 1.6);
      mouse.lookPitch = clamp(mouse.lookPitch - event.movementY * 0.004, -0.6, 0.6);
    }
    mouse.x = event.clientX;
    mouse.y = event.clientY;
  });
  target.addEventListener('wheel', (event) => { mouse.wheel += Math.sign(event.deltaY); }, { passive: true });
  target.addEventListener('contextmenu', (event) => event.preventDefault());

  const any = (codes) => codes.some((code) => held.has(code));

  function ease(current, wanted, dt) {
    const rate = wanted === 0 ? 6 : Math.sign(wanted) !== Math.sign(current) && current !== 0 ? 9 : 3.2;
    const step = rate * dt;
    return Math.abs(wanted - current) <= step ? wanted : current + Math.sign(wanted - current) * step;
  }

  return {
    /** Ease the stick axes toward the keys held; returns { pitch, roll, yaw, throttleDelta }. */
    update(dt) {
      const wantPitch = (any(BINDINGS.pitchUp) ? 1 : 0) - (any(BINDINGS.pitchDown) ? 1 : 0);
      const wantRoll = (any(BINDINGS.rollRight) ? 1 : 0) - (any(BINDINGS.rollLeft) ? 1 : 0);
      const wantYaw = (any(BINDINGS.yawRight) ? 1 : 0) - (any(BINDINGS.yawLeft) ? 1 : 0);
      axes.pitch = ease(axes.pitch, wantPitch, dt);
      axes.roll = ease(axes.roll, wantRoll, dt);
      axes.yaw = ease(axes.yaw, wantYaw, dt);
      let pitch = axes.pitch, roll = axes.roll;
      if (mouse.flying) {
        const scale = Math.min(window.innerWidth, window.innerHeight) * 0.25;
        roll = clamp(roll + (mouse.x - mouse.startX) / scale, -1, 1);
        pitch = clamp(pitch + (mouse.y - mouse.startY) / scale, -1, 1);
      }
      let throttleDelta = ((any(BINDINGS.throttleUp) ? 1 : 0) - (any(BINDINGS.throttleDown) ? 1 : 0)) * 0.45 * dt;
      throttleDelta -= mouse.wheel * 0.05;
      mouse.wheel = 0;
      if (!mouse.looking) {
        mouse.lookYaw *= Math.exp(-dt * 3);
        mouse.lookPitch *= Math.exp(-dt * 3);
      }
      return { pitch, roll, yaw: axes.yaw, throttleDelta, brakes: any(BINDINGS.brakes), look: { yaw: mouse.lookYaw, pitch: mouse.lookPitch } };
    },
    /** Key codes pressed since the last call (edge-triggered: gear, flaps, view, pause...). */
    takePressed() {
      return pressedQueue.splice(0, pressedQueue.length);
    },
    reset() {
      axes.pitch = axes.roll = axes.yaw = 0;
      held.clear();
      pressedQueue.length = 0;
    },
  };
}
