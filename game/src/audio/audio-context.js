// One shared Web Audio context, created on the first key press (browsers refuse sound before a
// gesture), with a master gain and a reusable white-noise buffer for wind and engine roughness.

let context = null;
let master = null;
let noiseBuffer = null;

export function startAudio() {
  if (context) {
    if (context.state === 'suspended') context.resume();
    return context;
  }
  const Ctor = window.AudioContext || window.webkitAudioContext;
  if (!Ctor) return null;
  context = new Ctor();
  master = context.createGain();
  master.gain.value = 0.55;
  master.connect(context.destination);
  noiseBuffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
  const samples = noiseBuffer.getChannelData(0);
  let seed = 12345;
  for (let i = 0; i < samples.length; i += 1) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    samples[i] = (seed / 0x7fffffff) * 2 - 1;
  }
  return context;
}

export function audioContext() {
  return context;
}

export function masterOutput() {
  return master;
}

export function createNoiseSource() {
  const source = context.createBufferSource();
  source.buffer = noiseBuffer;
  source.loop = true;
  return source;
}

export function setMuted(muted) {
  if (master) master.gain.setTargetAtTime(muted ? 0 : 0.55, context.currentTime, 0.05);
}
