// Sunny Acres — tiny sounds, synthesized live with WebAudio.
// No audio files: every blip is an oscillator, so the game stays
// a handful of static files with no network request.
let ctx = null;

function audio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch {
      return null;
    }
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function blip(freq, dur, type, vol, when = 0) {
  const ac = audio();
  if (!ac) return;
  const t = ac.currentTime + when;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain);
  gain.connect(ac.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

export const sfx = {
  plant() { blip(320, 0.12, 'triangle', 0.12); blip(420, 0.1, 'triangle', 0.08, 0.07); },
  water() { blip(900, 0.08, 'sine', 0.06); blip(700, 0.08, 'sine', 0.06, 0.08); blip(500, 0.1, 'sine', 0.05, 0.16); },
  harvest() { blip(523, 0.1, 'triangle', 0.12); blip(659, 0.1, 'triangle', 0.12, 0.08); blip(784, 0.16, 'triangle', 0.12, 0.16); },
  coin() { blip(988, 0.09, 'square', 0.05); blip(1319, 0.18, 'square', 0.05, 0.08); },
  day() { blip(392, 0.14, 'sine', 0.08); blip(523, 0.2, 'sine', 0.08, 0.12); },
  error() { blip(180, 0.16, 'sawtooth', 0.05); },
  win() {
    [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.22, 'triangle', 0.12, i * 0.12));
  },
};
