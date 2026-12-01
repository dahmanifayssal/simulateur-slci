/* Sons 8 bits du simulateur, générés par le navigateur (Web Audio), sans fichier.
 * Musique originale en boucle pendant le compte à rebours ; elle accélère quand le temps presse.
 */
export type Sfx = 'niveau' | 'prealerte' | 'sirene' | 'reponse' | 'bon' | 'mauvais' | 'mieux' | 'pire' | 'fin' | 'tic' | 'chute' | 'gameover';
type Wave = OscillatorType;

let ctx: AudioContext | null = null, master: GainNode | null = null, on = true;
try { on = localStorage.getItem('slci-son') !== 'off'; } catch (e) {}

function ac(): AudioContext | null {
  if (!ctx) {
    const C = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext; if (!C) return null;
    ctx = new C(); master = ctx.createGain(); master.gain.value = 0.22; master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}
function hz(semi: number): number { return 440 * Math.pow(2, semi / 12); }   // 0 = la 440
function tone(type: Wave, f: number, t: number, d: number, vol: number, slideTo?: number): void {
  var c = ac(); if (!c || !on) return;
  var o = c.createOscillator(), g = c.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + d);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
  g.gain.setValueAtTime(vol, t + d * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  o.connect(g); g.connect(master!); o.start(t); o.stop(t + d + 0.02);
}
let noiseBuf: AudioBuffer | null = null;
function noise(t: number, d: number, vol: number): void {
  var c = ac(); if (!c || !on) return;
  if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate); var a = noiseBuf.getChannelData(0); for (var i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1; }
  var s = c.createBufferSource(), g = c.createGain(), hp = c.createBiquadFilter();
  hp.type = 'highpass'; hp.frequency.value = 6000;
  s.buffer = noiseBuf; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(hp); hp.connect(g); g.connect(master!); s.start(t); s.stop(t + d + 0.02);
}

/* ---------- musique (composition originale, la mineur) ---------- */
const LEAD: (number | null)[] = [0, null, 3, 7, 5, 3, 0, null, 0, null, 3, 7, 8, 7, 5, null, 3, null, 7, 10, 8, 7, 5, 3, 2, null, 5, 3, 2, 0, -2, null];
const LEAD2: (number | null)[] = [12, null, 10, 12, 15, 12, 10, 7, 8, null, 7, 8, 12, 10, 8, 7, 10, null, 8, 10, 15, 14, 12, 10, 7, 5, 3, 5, 7, null, 12, null];
var ROOTS = [0, -4, 3, -2];   // la, fa, do, sol
let timer: ReturnType<typeof setInterval> | null = null, step = 0, nextT = 0, urgency = 0, playing = false;
function tempo(): number { return urgency === 2 ? 210 : urgency === 1 ? 176 : 144; }
function schedule(): void {
  var c = ac(); if (!c) return;
  while (nextT < c.currentTime + 0.12) {
    var spb = 60 / tempo() / 2, s = step % 64, bar = Math.floor((step % 32) / 8), lead = s < 32 ? LEAD : LEAD2;
    var n = lead[s % 32];
    if (n != null) tone('square', hz(n), nextT, spb * 0.9, 0.09);
    var root = ROOTS[bar] - 24;
    if (step % 2 === 0) tone('triangle', hz(root + ((step / 2) % 2 ? 12 : 0)), nextT, spb * 1.6, 0.22);
    if (step % 2 === 1) noise(nextT, 0.03, urgency ? 0.12 : 0.07);
    if (urgency === 2 && step % 2 === 0) tone('square', hz(24), nextT, 0.03, 0.05);
    nextT += spb; step++;
  }
}
export function startMusic(): void {
  var c = ac(); if (!c || !on) return;
  stopMusic(); playing = true; step = 0; urgency = 0; nextT = c.currentTime + 0.05;
  timer = setInterval(schedule, 25); schedule();
}
export function stopMusic(): void { playing = false; if (timer) clearInterval(timer); timer = null; }
export function setUrgency(u: 0 | 1 | 2): void { urgency = u; }

/* ---------- effets ---------- */
function seq(type: Wave, notes: (number | null)[], dur: number, vol: number, gap?: number): void { var c = ac(); if (!c || !on) return; var t = c.currentTime + 0.02; notes.forEach(function (n, i) { if (n != null) tone(type, hz(n), t + i * (gap || dur), dur, vol); }); }
export function sfx(name: Sfx): void {
  var c = ac(); if (!c || !on) return; var t = c.currentTime + 0.02, i;
  switch (name) {
    case 'niveau': seq('square', [3, 7, 10, 15], 0.09, 0.12); seq('triangle', [-21, -21, -14, -9], 0.09, 0.2); break;
    case 'prealerte': for (i = 0; i < 3; i++) tone('square', 880, t + i * 0.35, 0.18, 0.08); break;
    case 'sirene': for (i = 0; i < 3; i++) { tone('square', 520, t + i * 0.5, 0.25, 0.07, 980); tone('square', 980, t + i * 0.5 + 0.25, 0.25, 0.07, 520); } break;
    case 'reponse': tone('square', 1320, t, 0.05, 0.06); tone('square', 1760, t + 0.05, 0.06, 0.06); break;
    case 'bon': seq('square', [15, 19, 22, 27], 0.07, 0.11); break;
    case 'mauvais': tone('sawtooth', 220, t, 0.35, 0.09, 70); break;
    case 'mieux': seq('square', [7, 12, 15, 19, null, 19, 24], 0.1, 0.11, 0.1); seq('triangle', [-17, null, -12, null, -9, null, -5], 0.1, 0.18, 0.1); break;
    case 'pire': seq('square', [7, 6, 5, 4], 0.18, 0.1, 0.2); tone('triangle', hz(-29), t + 0.8, 0.5, 0.2, 40); break;
    case 'fin': seq('square', [3, 7, 10, 15, 10, 15, 19, 22, null, 27], 0.11, 0.11, 0.12); seq('triangle', [-21, null, -14, null, -9, null, -2, null, null, -9], 0.12, 0.2, 0.12); break;
    case 'tic': tone('square', 1760, t, 0.025, 0.05); break;
    case 'chute': tone('triangle', 1200, t, 0.9, 0.16, 110); tone('square', 600, t, 0.9, 0.04, 55); noise(t + 0.92, 0.12, 0.25); tone('triangle', 70, t + 0.92, 0.25, 0.3, 40); break;
    case 'gameover':
      // composition originale : arpège descendant puis cadence grave
      seq('square', [3, null, 0, null, -4, null, -5, -7, null, null, -9], 0.16, 0.11, 0.17);
      seq('triangle', [-21, null, -24, null, -28, null, -29, -31, null, null, -33], 0.16, 0.22, 0.17);
      break;
  }
}
export function unlock(): void { ac(); }
export function isOn(): boolean { return on; }
export function setOn(v: boolean): void { on = !!v; try { localStorage.setItem('slci-son', on ? 'on' : 'off'); } catch (e) { /* stockage indisponible */ } if (!on) stopMusic(); }
export function isPlaying(): boolean { return playing; }
