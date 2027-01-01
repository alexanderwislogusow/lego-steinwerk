import { store } from './store.js';
let ctx;
export function wake() { if (store.sound) { ctx ??= new (window.AudioContext ?? window.webkitAudioContext)(); ctx.resume?.(); } }
function tone(f, at, len, vol, type = 'sine', to = f) {
  const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
  o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + len);
}
const ok = () => store.sound && ctx?.state === 'running';
export const click = () => ok() && tone(900, 0, 0.05, 0.08, 'triangle', 500);
export const snap = () => ok() && (tone(320, 0, 0.07, 0.16, 'square', 180), tone(1400, 0.03, 0.05, 0.05));
export const hooray = () => ok() && [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.09, 0.35, 0.12, 'triangle'));
