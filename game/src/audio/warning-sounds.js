// Cockpit alerts: the stall horn (a steady reed tone while the wing nears the break), a two-tone
// chime for gates and drops, a low triple beep for LOW FUEL, a gear-warning buzz, and the crunch.
import { audioContext, createNoiseSource, masterOutput } from './audio-context.js';

export function createWarningSounds() {
  const ctx = audioContext();
  if (!ctx) return null;
  const horn = ctx.createOscillator();
  horn.type = 'square';
  horn.frequency.value = 520;
  const hornGain = ctx.createGain();
  hornGain.gain.value = 0;
  const hornFilter = ctx.createBiquadFilter();
  hornFilter.type = 'lowpass';
  hornFilter.frequency.value = 1400;
  horn.connect(hornFilter).connect(hornGain).connect(masterOutput());
  horn.start();
  return { hornGain };
}

export function updateStallHorn(sounds, plane, active) {
  if (!sounds) return;
  const t = audioContext().currentTime;
  const on = active && !plane.onGround && plane.stall > 0.2;
  sounds.hornGain.gain.setTargetAtTime(on ? 0.05 + plane.stall * 0.05 : 0, t, 0.03);
}

function tone(frequency, start, duration, level, type) {
  const ctx = audioContext();
  const osc = ctx.createOscillator();
  osc.type = type || 'sine';
  osc.frequency.value = frequency;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(level, start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(masterOutput());
  osc.start(start);
  osc.stop(start + duration + 0.05);
}

/** One-shot cue by name: 'gate', 'drop', 'low-fuel', 'gear', 'crash', 'success', 'miss'. */
export function playCue(name) {
  const ctx = audioContext();
  if (!ctx) return;
  const t = ctx.currentTime;
  if (name === 'gate') { tone(880, t, 0.18, 0.18); tone(1320, t + 0.09, 0.25, 0.15); }
  if (name === 'drop') { tone(660, t, 0.12, 0.15, 'triangle'); tone(440, t + 0.1, 0.2, 0.12, 'triangle'); }
  if (name === 'miss') { tone(300, t, 0.25, 0.15, 'triangle'); }
  if (name === 'low-fuel') for (let i = 0; i < 3; i += 1) tone(440, t + i * 0.22, 0.15, 0.14, 'square');
  if (name === 'gear') { tone(180, t, 0.4, 0.08, 'sawtooth'); }
  if (name === 'success') { tone(660, t, 0.2, 0.15); tone(880, t + 0.15, 0.2, 0.15); tone(1100, t + 0.3, 0.4, 0.15); }
  if (name === 'crash') {
    const noise = createNoiseSource();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1800, t);
    filter.frequency.exponentialRampToValueAtTime(120, t + 1.2);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.4);
    noise.connect(filter).connect(gain).connect(masterOutput());
    noise.start(t);
    noise.stop(t + 1.5);
  }
}
