// The engine: two detuned sawtooth oscillators for the cylinders' firing note, a square sub for
// the propeller's beat, and a little filtered noise for roughness, all pitched and opened by rpm.
// A damaged engine runs rough; a dead one falls silent but for the windmilling prop.
import { audioContext, createNoiseSource, masterOutput } from './audio-context.js';

export function createEngineSound() {
  const ctx = audioContext();
  if (!ctx) return null;
  const out = ctx.createGain();
  out.gain.value = 0;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 600;
  filter.Q.value = 2;
  filter.connect(out);
  out.connect(masterOutput());
  const a = ctx.createOscillator();
  a.type = 'sawtooth';
  const b = ctx.createOscillator();
  b.type = 'sawtooth';
  const sub = ctx.createOscillator();
  sub.type = 'square';
  const subGain = ctx.createGain();
  subGain.gain.value = 0.35;
  a.connect(filter);
  b.connect(filter);
  sub.connect(subGain).connect(filter);
  const noise = createNoiseSource();
  const noiseFilter = ctx.createBiquadFilter();
  noiseFilter.type = 'bandpass';
  noiseFilter.frequency.value = 300;
  const noiseGain = ctx.createGain();
  noiseGain.gain.value = 0.15;
  noise.connect(noiseFilter).connect(noiseGain).connect(out);
  a.start();
  b.start();
  sub.start();
  noise.start();
  return { out, filter, a, b, sub, noiseGain };
}

/** Follow the aircraft's rpm, throttle and engine damage. */
export function updateEngineSound(sound, plane, active) {
  if (!sound) return;
  const ctx = audioContext();
  const t = ctx.currentTime;
  const rpm = active ? plane.rpm : 0;
  const base = 38 + rpm * 92;
  const rough = plane.damage.engine / 100;
  const wobble = rough > 0.3 ? Math.sin(t * 13) * rough * 8 : 0;
  sound.a.frequency.setTargetAtTime(base + wobble, t, 0.08);
  sound.b.frequency.setTargetAtTime(base * 1.007 + 0.8, t, 0.08);
  sound.sub.frequency.setTargetAtTime(base / 2, t, 0.08);
  sound.filter.frequency.setTargetAtTime(280 + rpm * 1500, t, 0.1);
  sound.noiseGain.gain.setTargetAtTime(0.1 + rough * 0.5, t, 0.1);
  const level = active ? (plane.engineRunning ? 0.08 + rpm * 0.16 : 0.03) : 0;
  sound.out.gain.setTargetAtTime(level, t, 0.15);
}
