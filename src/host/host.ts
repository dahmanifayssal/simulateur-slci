/* Écran de salle (hôte) : il fait autorité. Il tient l'état de la partie, reçoit les actions des téléphones
 * par le transport, applique les règles (src/engine), joue les sons et diffuse l'état public.
 * Aucune donnée n'est envoyée à un serveur autre que le canal temps réel ; l'état est gardé dans le navigateur.
 */
import type { ClientMsg, GameState, NetMsg, Scenario } from '../types';
import * as E from '../engine/game';
import { addPlayer, emptyRoles, rebalance, removePlayer, roleById, setPlayerRole } from '../engine/roles';
import { validateScenario } from '../engine/validate';
import { connect, isLive, type Transport } from '../net/transport';
import * as SND from '../audio/audio';
import { mount as mountScene, resetScene, update as updateScene } from '../scene/scene';
import type { SceneView } from '../scene/types';
import { baseUrl, lsDel, lsSet, mmss, uid } from '../ui/util';
import { ansCountTxt, hostPage, rolesHtml, soundLabel, type ViewCtx } from './views';

let H: GameState | null = null;
let net: Transport | null = null;
let tick: ReturnType<typeof setInterval> | null = null;
let heartbeat: ReturnType<typeof setInterval> | null = null;
let botTimers: ReturnType<typeof setTimeout>[] = [];
let app: HTMLElement;
const rng = Math.random;

export function hostState(): GameState | null { return H; }
function G(): GameState { return H as GameState; }
function isRetro(): boolean { return !H || (H.style || 'retro') === 'retro'; }
function save(): void { lsSet('slci-host-' + G().code, H); }
function ctx(): ViewCtx { return { live: isLive(), retro: isRetro(), soundOn: SND.isOn(), joinUrl: baseUrl() + '?join=' + G().code, now: Date.now() }; }

export function startHost(root: HTMLElement, scen: Scenario | null, saved: GameState | null): void {
  app = root;
  H = saved ? E.normalize(saved) : E.newGame(scen as Scenario, uid(4));
  history.replaceState(null, '', baseUrl() + '?host=' + H.code);
  net = connect(H.code, onMsg);
  if (tick) clearInterval(tick);
  tick = setInterval(loop, 250);
  if (heartbeat) clearInterval(heartbeat);
  heartbeat = setInterval(broadcast, 2000);
  if (H.phase === 'question') scheduleBots();
  render();
}

/* ---------- messages des téléphones ---------- */
function onMsg(raw: NetMsg): void {
  if (!raw || !H || raw.t === 'state') return;
  const m = raw as ClientMsg;
  if (m.t === 'join' && m.pid && m.name) {
    if (!H.players[m.pid] && H.phase === 'end') return;
    const isNew = !H.players[m.pid];
    addPlayer(H, m.pid, String(m.name).slice(0, 24));
    if (isNew) { save(); render(); }
    broadcast();
  } else if (m.t === 'answer') {
    answer(m.pid, m.node, m.opt);
  } else if (m.t === 'ready') {
    if (E.markReady(H, m.pid)) { save(); if (H.phase === 'intro' || H.phase === 'lobby') render(); broadcast(); }
  } else if (m.t === 'hello') broadcast();
}

function answer(pid: string, nodeId: string | null, shown: number): void {
  const h = G();
  if (!E.recordAnswer(h, pid, nodeId, shown, Date.now())) return;
  SND.sfx('reponse');
  save(); renderRoles(); broadcast();
  if (E.allAnswered(h)) setTimeout(() => { if (h.phase === 'question') closeQuestion(); }, 900);
}

/* ---------- boucle : chrono, compte à rebours, fin du temps ---------- */
function loop(): void {
  if (!H) return;
  const now = Date.now();
  const ch = document.querySelector('[data-chrono]');
  if (ch) ch.textContent = H.startedAt ? mmss((H.phase === 'end' || H.phase === 'finale' ? H.endedAt : now) - H.startedAt) : '00:00';
  if (H.phase === 'question') {
    const left = H.endsAt - now, cd = document.querySelector('[data-cd]');
    if (cd) { (cd.querySelector('.n') as HTMLElement).textContent = String(Math.ceil(Math.max(0, left) / 1000)); cd.className = 'cd' + (left < 6000 ? ' urgent' : left < 15000 ? ' warn' : ''); }
    SND.setUrgency(left < 6000 ? 2 : left < 15000 ? 1 : 0);
    if (left <= 0) closeQuestion();
  } else if (H.phase === 'suspense') {
    const left = H.revealAt - now, n = Math.max(1, Math.ceil(left / 1000));
    const el = document.querySelector('[data-look]');
    if (el && el.textContent !== String(n)) { el.textContent = String(n); if (left > 0) SND.sfx('tic'); }
    if (left <= 0) reveal();
  }
}

/* ---------- diffusion : au plus un envoi toutes les 700 ms, pour ménager le serveur temps réel ---------- */
let bcTimer: ReturnType<typeof setTimeout> | null = null, lastBc = 0;
function broadcast(): void {
  if (!H || !net) return;
  const wait = 700 - (Date.now() - lastBc);
  if (wait <= 0 && !bcTimer) return doBroadcast();
  if (!bcTimer) bcTimer = setTimeout(() => { bcTimer = null; doBroadcast(); }, Math.max(0, wait));
}
function doBroadcast(): void {
  if (!H || !net) return;
  lastBc = Date.now();
  net.send(E.publicState(H, lastBc));
}

/* ---------- déroulé ---------- */
function startGame(): void {
  E.startGame(G(), Date.now());
  resetScene();
  save(); render(); broadcast();
}
function startNode(id: string): void {
  const r = E.startNode(G(), id, rng);
  afterNodeStart(r);
}
function afterNodeStart(r: { alarm: 'pre' | 'gen' | null; video: boolean }): void {
  SND.sfx('niveau');
  if (r.alarm) { const al = r.alarm; setTimeout(() => SND.sfx(al === 'gen' ? 'sirene' : 'prealerte'), 650); }
  if (r.video) { SND.stopMusic(); save(); render(); broadcast(); }
  else beginQuestion();
}
function beginQuestion(): void {
  const h = G();
  if (!E.beginQuestion(h, Date.now())) return;
  save(); scheduleBots(); render(); broadcast();
  setTimeout(() => { if (h.phase === 'question') SND.startMusic(); }, 1800);
}
function scheduleBots(): void {
  botTimers.forEach(clearTimeout); botTimers = [];
  const h = G(), nodeId = h.nodeId, dur = h.endsAt - Date.now();
  h.order.forEach((pid) => {
    const shown = E.botChoice(h, pid, rng);
    if (shown == null) return;
    botTimers.push(setTimeout(() => answer(pid, nodeId === h.nodeId ? h.nodeId : null, shown), 2000 + rng() * Math.max(1000, dur * 0.4)));
  });
}
/** Fin des réponses : pause « Regardez l'écran » si elle est réglée, sinon résultat immédiat. */
function closeQuestion(): void {
  botTimers.forEach(clearTimeout); botTimers = [];
  const r = E.closeAnswers(G(), Date.now());
  if (r === 'reveal') return reveal();
  if (r !== 'suspense') return;
  SND.stopMusic(); SND.setUrgency(0);
  SND.sfx('prealerte');
  save(); render(); broadcast();
}
function reveal(): void {
  botTimers.forEach(clearTimeout); botTimers = [];
  const r = E.reveal(G(), Date.now());
  if (!r) return;
  const h = G();
  SND.stopMusic();
  SND.sfx(h.lastDelta < 0 ? 'mieux' : h.lastDelta > 0 ? 'pire' : 'bon');
  if (isRetro() && r.someFail) setTimeout(() => SND.sfx('chute'), 900);
  if (r.alarmGen) setTimeout(() => SND.sfx('sirene'), 1400);
  save(); render(); broadcast();
}
function goNext(): void {
  const h = G(), r = E.goNext(h, Date.now(), rng);
  if (r.kind === 'fin') {
    SND.stopMusic();
    SND.sfx(h.fin === 'echec' ? 'gameover' : 'fin');
    save(); render(); broadcast();
  } else afterNodeStart(r);
}
function resetGame(): void {
  botTimers.forEach(clearTimeout); botTimers = [];
  SND.stopMusic();
  E.resetGame(G());
  resetScene();
  save(); render(); broadcast();
}
function changed(): void { save(); render(); broadcast(); }

/* ---------- affichage ---------- */
function render(): void {
  document.body.classList.toggle('retro', isRetro());
  app.innerHTML = hostPage(G(), ctx());
  bind(); loop(); refreshScene();
}
function renderRoles(): void {
  const h = G();
  const el = document.getElementById('roles'); if (el && h.phase === 'question') el.innerHTML = rolesHtml(h);
  const ac = document.getElementById('ansCount'); if (ac) ac.textContent = ansCountTxt(h);
}
function sceneView(): SceneView {
  const h = G(), last = h.phase === 'reveal' ? h.history[h.history.length - 1] : null;
  const fin = h.phase === 'finale', lose = fin && h.fin === 'echec';
  return {
    decor: h.scen.decor || 'bureaux', scene: h.sceneState || E.mergeScene(h.scen.sceneDepart, null), gravite: h.gravite,
    players: h.order.filter((pid) => !h.players[pid].obs).map((pid) => {
      const p = h.players[pid], rs = last ? last.results.find((x) => x.pid === pid) : undefined;
      let mood: 'ok' | 'mid' | 'ko' | null = rs ? (rs.ok === 1 ? 'ok' : rs.ok === 0.5 ? 'mid' : 'ko') : null;
      let pts = rs ? rs.points : 0;
      if (fin) { mood = lose ? 'ko' : 'ok'; pts = 0; }
      const fail = isRetro() && ((h.phase === 'reveal' && mood === 'ko') || lose);
      return { pid, name: p.name, role: p.role, couleur: roleById(h, p.role)!.couleur, mood, points: pts, fail, win: fin && !lose };
    })
  };
}
function refreshScene(): void {
  const slot = document.getElementById('sceneSlot');
  if (!slot) return;
  mountScene(slot); updateScene(sceneView());
}

/* ---------- boutons ---------- */
function bind(): void {
  const h = G();
  const on = (id: string, fn: () => void): void => { const el = document.getElementById(id); if (el) el.onclick = fn; };
  on('bStart', () => {
    const vac = emptyRoles(h);
    if (vac.length && !window.confirm('Rôles non pourvus : ' + vac.map((r) => r.nom).join(', ') + '.\n\nCes rôles ne seront pas joués. Démarrer quand même ?')) return;
    startGame();
  });
  const sm = document.getElementById('selMax') as HTMLSelectElement | null;
  if (sm) sm.onchange = () => { h.maxPerRole = +sm.value; rebalance(h); changed(); };
  on('bFirst', () => startNode(h.scen.debut));
  on('bClose', closeQuestion);
  on('bNow', reveal);
  const sl = document.getElementById('selLook') as HTMLSelectElement | null;
  if (sl) sl.onchange = () => { h.look = +sl.value; changed(); };
  on('bFs', toggleFullscreen);
  on('bSnd', () => {
    SND.setOn(!SND.isOn());
    const b = document.getElementById('bSnd'); if (b) b.textContent = soundLabel(SND.isOn());
    if (SND.isOn() && h.phase === 'question') SND.startMusic();
  });
  on('bStyleR', () => { h.style = 'retro'; changed(); });
  on('bStyleC', () => { h.style = 'classique'; changed(); });
  on('bSkip', beginQuestion);
  const v = document.getElementById('nodeVideo') as HTMLVideoElement | null;
  if (v) {
    v.onended = beginQuestion; v.onerror = beginQuestion;
    const pr = v.play(); if (pr && pr.catch) pr.catch(() => { v.muted = true; v.play().catch(() => { /* lecture refusée */ }); });
  }
  on('bNext', goNext);
  on('bDebrief', () => { E.endGame(h); changed(); });
  on('bBot', () => { h.botN++; addPlayer(h, 'bot-' + h.botN, 'Virtuel ' + h.botN, true); changed(); });
  on('bPrint', () => window.print());
  on('bAgain', resetGame);
  on('bRestart', () => {
    if (window.confirm('Recommencer la partie depuis le début ?\n\nLes scores, le chrono et la situation sont remis à zéro. Les participants restent connectés.')) resetGame();
  });
  on('bNew', () => { lsDel('slci-host-' + h.code); location.href = baseUrl(); });
  on('bExp', () => {
    const b = new Blob([JSON.stringify(h.scen, null, 2)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'scenario-' + h.scen.id + '.json'; a.click();
  });
  const imp = document.getElementById('bImp') as HTMLInputElement | null;
  if (imp) imp.onchange = () => {
    const f = imp.files && imp.files[0]; if (!f) return;
    f.text().then((txt) => {
      const s = JSON.parse(txt), err = validateScenario(s);
      if (err) return window.alert('Scénario invalide : ' + err);
      E.replaceScenario(h, s as Scenario);
      changed();
    }).catch(() => window.alert('Fichier JSON illisible.'));
  };
  app.querySelectorAll<HTMLSelectElement>('[data-role]').forEach((sel) => {
    sel.onchange = () => { setPlayerRole(h, sel.dataset.role as string, sel.value); changed(); };
  });
  app.querySelectorAll<HTMLElement>('[data-kick]').forEach((b) => {
    b.onclick = () => { removePlayer(h, b.dataset.kick as string); changed(); };
  });
}

export function toggleFullscreen(): void {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } catch (e) { /* plein écran indisponible */ }
}
document.addEventListener('keydown', (e) => {
  const tag = (e.target as HTMLElement | null)?.tagName || '';
  if (H && (e.key === 'f' || e.key === 'F') && !/INPUT|TEXTAREA|SELECT/.test(tag)) toggleFullscreen();
});
