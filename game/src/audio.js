// Sprout Valley — tiny synthetic sounds, no audio files: a blip for planting,
// a splash for watering, a pop for harvesting, a chime for selling.
// Nothing plays before the player interacts, and M silences it all.
let audioCtx = null;

function ctx() {
  if (audioCtx) return audioCtx;
  try {
    const AC = window.AudioContext ?? window.webkitAudioContext;
    if (!AC) return null;
    audioCtx = new AC();
  } catch {
    return null;
  }
  return audioCtx;
}

function blip(freq, dur, type = 'sine', gain = 0.08) {
  const ac = ctx();
  if (!ac || ac.state === 'suspended') return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playSound(kind, muted) {
  if (muted) return;
  if (kind === 'plant') blip(320, 0.12, 'triangle');
  else if (kind === 'water') { blip(520, 0.1, 'sine'); setTimeout(() => blip(420, 0.12, 'sine'), 90); }
  else if (kind === 'harvest') blip(660, 0.1, 'square', 0.05);
  else if (kind === 'sell') { blip(880, 0.1, 'sine'); setTimeout(() => blip(1174, 0.16, 'sine'), 100); }
  else if (kind === 'error') blip(160, 0.15, 'sawtooth', 0.05);
  else if (kind === 'day') blip(440, 0.2, 'sine', 0.05);
}

/** Unlock the audio context on the first user gesture. */
export function unlockAudio() {
  const ac = ctx();
  if (ac && ac.state === 'suspended') ac.resume().catch(() => {});
}
