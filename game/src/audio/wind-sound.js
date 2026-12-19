// Wind over the airframe: band-passed noise that rises in pitch and level with airspeed, roughens
// in the stall buffet, and swells with the gear and flaps hanging in the airflow.
import { audioContext, createNoiseSource, masterOutput } from './audio-context.js';

export function createWindSound() {
  const ctx = audioContext();
  if (!ctx) return null;
  const noise = createNoiseSource();
  const band = ctx.createBiquadFilter();
  band.type = 'bandpass';
  band.Q.value = 0.7;
  const gain = ctx.createGain();
  gain.gain.value = 0;
  noise.connect(band).connect(gain).connect(masterOutput());
  noise.start();
  return { band, gain };
}

export function updateWindSound(sound, plane, active) {
  if (!sound) return;
  const t = audioContext().currentTime;
  const speed = active ? plane.airspeed : 0;
  const drag = 1 + plane.gearPosition * 0.3 + plane.flaps * 0.15;
  sound.band.frequency.setTargetAtTime(250 + speed * 18, t, 0.2);
  const buffet = plane.buffet * (0.5 + 0.5 * Math.sin(t * 31));
  sound.gain.gain.setTargetAtTime(Math.min(0.35, (speed / 90) ** 2 * 0.22 * drag + buffet * 0.12), t, 0.2);
}
