// audio.js — synthesized Web Audio: a soft lagoon score (pentatonic plucks
// over a warm pad, marimba-ish) and every fishing sound made from
// oscillators and filtered noise. No files, no network. Starts only after
// a user gesture, as browsers require.

let ctx = null, master = null, musicGain = null, muted = false, musicTimer = null, step = 0;

export function ensureAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  master = ctx.createGain(); master.gain.value = muted ? 0 : 0.85;
  master.connect(ctx.destination);
  musicGain = ctx.createGain(); musicGain.gain.value = 0.34; musicGain.connect(master);
  startMusic();
  return true;
}
export function setMuted(m) {
  muted = m;
  if (master) master.gain.linearRampToValueAtTime(m ? 0 : 0.85, ctx.currentTime + 0.12);
}
export const isMuted = () => muted;

function tone({ freq = 440, end = null, type = 'sine', dur = 0.2, vol = 0.2, at = 0, dest = null }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(freq, t0);
  if (end) osc.frequency.exponentialRampToValueAtTime(Math.max(20, end), t0 + dur);
  gain.gain.setValueAtTime(0, t0);
  gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(gain); gain.connect(dest || master);
  osc.start(t0); osc.stop(t0 + dur + 0.05);
}

function noise({ dur = 0.3, vol = 0.2, freq = 900, q = 0.8, at = 0, type = 'bandpass' }) {
  if (!ctx) return;
  const t0 = ctx.currentTime + at;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = type;
  filter.frequency.value = freq; filter.Q.value = q;
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(vol, t0);
  gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter); filter.connect(gain); gain.connect(master);
  src.start(t0);
}

// D major pentatonic over a slow I–vi–IV–V pad: dawn on the water.
const SCALE = [293.66, 329.63, 369.99, 440, 493.88, 587.33, 659.25, 739.99];
const PAD = [[146.83, 220, 293.66], [123.47, 185, 246.94], [98, 196, 293.66], [110, 220, 329.63]];
function startMusic() {
  if (musicTimer) return;
  const tick = () => {
    if (!ctx || muted) return;
    const bar = Math.floor(step / 8) % 4;
    if (step % 8 === 0) for (const f of PAD[bar])
      tone({ freq: f, type: 'triangle', dur: 3.6, vol: 0.05, dest: musicGain });
    if (step % 2 === 0 && Math.random() < 0.82) {
      const note = SCALE[(step * 3 + bar * 2 + Math.floor(Math.random() * 3)) % SCALE.length];
      tone({ freq: note, type: 'sine', dur: 0.9, vol: 0.075, dest: musicGain });
      tone({ freq: note * 2, type: 'sine', dur: 0.35, vol: 0.02, dest: musicGain });
    }
    if (step % 16 === 12) noise({ dur: 1.4, vol: 0.016, freq: 500, type: 'lowpass' }); // shore wash
    step++;
  };
  tick();
  musicTimer = setInterval(tick, 460);
}

export const sfx = {
  cast() { noise({ dur: 0.35, vol: 0.1, freq: 1600, q: 2 }); tone({ freq: 620, end: 240, dur: 0.3, vol: 0.05 }); },
  splash(big = false) { noise({ dur: big ? 0.55 : 0.32, vol: big ? 0.3 : 0.18, freq: 750 }); tone({ freq: 210, end: 90, dur: 0.25, vol: 0.1 }); },
  nibble() { tone({ freq: 880, dur: 0.09, vol: 0.07 }); tone({ freq: 880, dur: 0.09, vol: 0.05, at: 0.14 }); },
  bite() { tone({ freq: 1180, dur: 0.12, vol: 0.16 }); tone({ freq: 1560, dur: 0.18, vol: 0.16, at: 0.09 }); noise({ dur: 0.25, vol: 0.2, freq: 900 }); },
  hook(perfect) {
    tone({ freq: perfect ? 784 : 587, type: 'triangle', dur: 0.22, vol: 0.18 });
    tone({ freq: perfect ? 1175 : 880, type: 'triangle', dur: 0.3, vol: 0.16, at: 0.08 });
    if (perfect) tone({ freq: 1568, dur: 0.4, vol: 0.14, at: 0.16 });
  },
  reelTick() { tone({ freq: 1900 + Math.random() * 500, type: 'square', dur: 0.03, vol: 0.018 }); },
  surge() { noise({ dur: 0.6, vol: 0.26, freq: 620 }); tone({ freq: 160, end: 70, dur: 0.5, vol: 0.14 }); },
  snap() { noise({ dur: 0.12, vol: 0.34, freq: 2600, q: 3 }); tone({ freq: 1400, end: 300, dur: 0.3, vol: 0.12 }); },
  catchFish(rare = false) {
    [523, 659, 784, 1047].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.34, vol: 0.15, at: i * 0.09 }));
    if (rare) [1319, 1568, 2093].forEach((f, i) => tone({ freq: f, dur: 0.5, vol: 0.12, at: 0.36 + i * 0.1 }));
    noise({ dur: 0.5, vol: 0.14, freq: 800 });
  },
  coin() { tone({ freq: 1568, dur: 0.12, vol: 0.1 }); tone({ freq: 2093, dur: 0.22, vol: 0.1, at: 0.07 }); },
  buy() { sfx.coin(); tone({ freq: 784, type: 'triangle', dur: 0.25, vol: 0.12, at: 0.14 }); },
  quest() { [659, 880, 1109].forEach((f, i) => tone({ freq: f, type: 'triangle', dur: 0.3, vol: 0.13, at: i * 0.08 })); },
  ui() { tone({ freq: 740, dur: 0.07, vol: 0.06 }); },
  denied() { tone({ freq: 220, end: 170, type: 'square', dur: 0.16, vol: 0.06 }); },
};
