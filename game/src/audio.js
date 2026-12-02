// Tiny sounds, synthesised with WebAudio — no audio files, no network.
// A soft pluck for planting, a splashy noise for watering, a chime for
// harvesting, and a low thunk when the day ends.

let audioContext = null;

function context() {
  if (!audioContext) {
    const AudioContext = window.AudioContext ?? window.webkitAudioContext;
    if (!AudioContext) return null;
    audioContext = new AudioContext();
  }
  if (audioContext.state === 'suspended') void audioContext.resume();
  return audioContext;
}

function tone(freq, duration, type, gainValue, when = 0) {
  const ctx = context();
  if (!ctx) return;
  const start = ctx.currentTime + when;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(freq, start);
  gain.gain.setValueAtTime(0, start);
  gain.gain.linearRampToValueAtTime(gainValue, start + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
  oscillator.connect(gain);
  gain.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.05);
}

export function playPlant() {
  tone(520, 0.12, 'triangle', 0.12);
  tone(780, 0.14, 'triangle', 0.08, 0.05);
}

export function playWater() {
  tone(900, 0.1, 'sine', 0.06);
  tone(700, 0.12, 'sine', 0.06, 0.07);
  tone(520, 0.14, 'sine', 0.05, 0.14);
}

export function playHarvest() {
  tone(660, 0.12, 'triangle', 0.12);
  tone(880, 0.12, 'triangle', 0.12, 0.08);
  tone(1320, 0.2, 'triangle', 0.1, 0.16);
}

export function playDay() {
  tone(330, 0.18, 'sine', 0.1);
  tone(262, 0.22, 'sine', 0.08, 0.1);
}

export function playDenied() {
  tone(180, 0.15, 'square', 0.05);
}
