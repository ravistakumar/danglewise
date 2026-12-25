// Every sound is made here from plain waves. There are no audio files.
let ctx = null, out = null, end = null, noise = null, muted = false;
export const isMuted = () => muted;
export function mute(v) { muted = v; if (out) out.gain.value = v ? 0 : 1; }
export function wake() {
  if (!ctx) {
    ctx = new AudioContext(); out = ctx.createGain(); out.gain.value = muted ? 0 : 1; const stop = ctx.createDynamicsCompressor(); stop.threshold.value = -10; stop.knee.value = 0; stop.ratio.value = 20; stop.attack.value = 0; stop.release.value = 0.08; end = ctx.createGain(); end.gain.value = 0.85; out.connect(stop).connect(end).connect(ctx.destination);
    noise = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state === "suspended") ctx.resume();
}
export function tape() { // for the video. The hum is far too quiet to hear, but some recorders cut off a silent ending
  wake(); const d = ctx.createMediaStreamDestination(), hum = ctx.createOscillator(), g = ctx.createGain(); g.gain.value = 0.0001; hum.connect(g).connect(d); hum.start(); const soft = ctx.createGain(); soft.gain.value = 0.42; end.connect(soft).connect(d);
  return { stream: d.stream, stop: () => { hum.stop(); end.disconnect(soft); } };
}
function bell(f, loud, long, wait = 0) { // a music box: a clear note with a little metal on top
  const t = ctx.currentTime + wait; for (const [k, l, s] of [[1, 1, 1], [3.01, 0.22, 0.4], [6.1, 0.06, 0.15]]) { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f * k; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud * l, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + long * s); o.connect(g).connect(out); o.start(t); o.stop(t + long * s); }
}
function hiss(from, to, loud, long, q = 1) { const t = ctx.currentTime, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; b.type = "bandpass"; b.Q.value = q; b.frequency.setValueAtTime(from, t); b.frequency.exponentialRampToValueAtTime(to, t + long); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(loud, t + long * 0.35); g.gain.exponentialRampToValueAtTime(0.0001, t + long); s.connect(b).connect(g).connect(out); s.start(t); s.stop(t + long); }
const NOTES = [523, 587, 659, 784, 880, 1047, 1175, 1319]; let last = 0, turn = 0;
export function whoosh() { if (ctx) hiss(300, 900, 0.5, 1.3); }
export function snip() { if (!ctx) return; hiss(5000, 7000, 0.6, 0.06, 3); setTimeout(() => ctx && hiss(4000, 6000, 0.6, 0.06, 3), 80); }
export function thud() { if (!ctx) return; const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(50, t + 0.2); g.gain.setValueAtTime(0.6, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.25); o.connect(g).connect(out); o.start(t); o.stop(t + 0.25); }
export function chime() { if (!ctx || ctx.currentTime - last < 0.09) return; last = ctx.currentTime; turn = (turn + 3) % NOTES.length; bell(NOTES[turn], 0.16, 1.4); }
export function level() { if (ctx) [523, 659, 784, 1047].forEach((f, i) => bell(f, 0.24, 1.6, i * 0.09)); }
// A small lullaby in three, for the video. While the mobile is crooked, so is the tune.
const TUNE = [784, 0, 659, 587, 523, 0, 587, 659, 784, 880, 0, 0, 1047, 0, 880, 784, 659, 0, 587, 659, 587, 523, 0, 0], BASS = [262, 220, 175, 196]; let due = 0, beat = 0;
export function lullaby(on, crooked = false) { if (!ctx || !on) { due = 0; return; } const t = ctx.currentTime; if (!due || due < t - 0.5) { due = t + 0.03; beat = 0; } while (due < t + 0.15) { const bend = crooked ? 1 + Math.sin(beat * 2.3) * 0.045 : 1, f = TUNE[beat % 24] * bend; if (f) bell(f, 0.3, 1.5, due - t); if (beat % 3 === 0) bell(BASS[Math.floor(beat / 6) % 4], 0.24, 1.4, due - t); else bell(BASS[Math.floor(beat / 6) % 4] * 1.5, 0.09, 0.7, due - t); beat++; due += crooked ? 0.36 : 0.27; } }
