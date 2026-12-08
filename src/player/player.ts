/* Téléphone d'un participant : il affiche son rôle et ses questions, envoie ses réponses,
 * et ne fait que refléter l'état diffusé par l'écran de salle.
 */
import type { NetMsg, PublicRole, PublicState } from '../types';
import { connect, isLive, type Transport } from '../net/transport';
import * as SND from '../audio/audio';
import { avatar } from '../scene/scene';
import { baseUrl, esc, lsSet, okClass, okLabel, uid } from '../ui/util';

interface PlayerCtx {
  code: string; pid: string; name: string; st: PublicState | null; net: Transport | null;
  picked: Record<string, number>; localEnds: number; joined: boolean; round: number; sfxNode: string | null;
  /** fin locale du compte à rebours « Regardez l'écran », et heure locale du retour personnel par étape */
  localReveal: number; fbAt: Record<string, number>; vibNode: string | null; held: boolean;
}
const P: PlayerCtx = {
  code: '', pid: '', name: '', st: null, net: null, picked: {}, localEnds: 0, joined: false, round: 0, sfxNode: null,
  localReveal: 0, fbAt: {}, vibNode: null, held: false
};
let app: HTMLElement;

export function startPlayer(root: HTMLElement, code: string, name: string): void {
  app = root;
  // identifiant propre à l'onglet (sessionStorage) : survit à un rechargement, et deux onglets = deux joueurs
  let pid: string | null = null;
  try { pid = sessionStorage.getItem('slci-pid'); } catch (e) { /* stockage indisponible */ }
  if (!pid) { pid = 'p-' + uid(10); try { sessionStorage.setItem('slci-pid', pid); } catch (e) { /* stockage indisponible */ } }
  lsSet('slci-me', { name });
  P.code = code; P.pid = pid; P.name = name;
  history.replaceState(null, '', baseUrl() + '?join=' + code + '&play=1');
  const net = connect(code, onMsg);
  P.net = net;
  const hello = (): void => { if (!P.joined) net.send({ t: 'join', pid: P.pid, name: P.name }); };
  hello(); setInterval(hello, 3000);
  setInterval(tick, 250);
  render();
}

/** Le téléphone garde « Regardez l'écran » pendant que l'écran de salle montre l'évolution. */
function holding(s: PublicState | null): boolean {
  return !!(s && s.phase === 'reveal' && s.node && Date.now() < (P.fbAt[s.node.id] || 0));
}
function buzz(): void {
  try { if (navigator.vibrate) navigator.vibrate([180, 90, 180]); } catch (e) { /* vibration indisponible (iPhone) */ }
}

function me(s: PublicState | null) { return s ? s.players.find((p) => p.pid === P.pid) : undefined; }

/** Clé de la vue : on ne redessine que si elle change, pour ne pas perdre le geste en cours. */
function viewKey(s: PublicState | null): string {
  if (!s) return '';
  const mm = me(s);
  return [s.phase, s.node && s.node.id, mm && mm.role, mm && mm.obs, mm && mm.score, s.answered.indexOf(P.pid) >= 0, !!mm, (s.ready || []).indexOf(P.pid) >= 0, holding(s)].join('|');
}

function onMsg(m: NetMsg): void {
  if (!m || m.t !== 'state' || m.code !== P.code) return;
  let prev = P.st; P.st = m;
  if ((m.round || 0) !== (P.round || 0)) { P.round = m.round || 0; P.picked = {}; P.sfxNode = null; P.fbAt = {}; P.vibNode = null; prev = null; }
  P.joined = !!me(m);
  if (m.phase === 'question') P.localEnds = Date.now() + m.remaining;
  if (m.phase === 'suspense' && m.node) {
    P.localReveal = Date.now() + (m.countdown || 0);
    if (P.vibNode !== m.node.id) { P.vibNode = m.node.id; buzz(); }
  }
  // l'heure du retour personnel est fixée à la première réception du résultat (les rappels suivants ne la repoussent pas)
  if (m.phase === 'reveal' && m.node && P.fbAt[m.node.id] == null) P.fbAt[m.node.id] = Date.now() + (m.holdMs || 0);
  if (viewKey(prev) !== viewKey(m)) render();
  // renvoyer la réponse si l'écran de salle ne l'a pas reçue
  if (m.phase === 'question' && m.node && P.picked[m.node.id] != null && m.answered.indexOf(P.pid) < 0) {
    P.net!.send({ t: 'answer', pid: P.pid, node: m.node.id, opt: P.picked[m.node.id] });
  }
}

function tick(): void {
  const s = P.st;
  if (!s) return;
  if (s.phase === 'reveal' && holding(s) !== P.held) return render();
  const ln = document.querySelector('[data-ln]');
  if (ln) {
    const end = s.phase === 'suspense' ? P.localReveal : s.node ? P.fbAt[s.node.id] || 0 : 0;
    ln.textContent = String(Math.max(1, Math.ceil((end - Date.now()) / 1000)));
  }
  const bar = document.querySelector<HTMLElement>('[data-tb]');
  if (!bar || s.phase !== 'question') return;
  const left = Math.max(0, P.localEnds - Date.now()), pct = left / (s.duree * 1000) * 100;
  (bar.firstChild as HTMLElement).style.width = pct + '%';
  bar.className = 'timebar' + (left < 6000 ? ' urgent' : left < 15000 ? ' warn' : '');
  const t = document.querySelector('[data-tl]'); if (t) t.textContent = Math.ceil(left / 1000) + ' s';
}

function goHtml(role: PublicRole): string {
  return '<div class="go-box"><div class="go-av">' + avatar({ seed: P.name, vest: role.couleur, role: role.id, mood: 'ko', size: 90 }) + '</div>'
    + '<div class="go-t">GAME OVER</div><div class="go-s">… mais l\'équipe continue !</div></div>';
}

function bodyHtml(s: PublicState | null, retro: boolean): string {
  const mm = me(s);
  if (!s || !mm) {
    return '<div class="big-ic">📡</div><h2 class="center">Connexion à la partie ' + esc(P.code) + '…</h2><p class="center mut">Vérifiez que le code correspond à celui de l\'écran de salle.</p>'
      + (s && s.phase === 'end' ? '<p class="center">Cette partie est terminée.</p>' : '')
      + '<button class="btn ghost" id="pBack">Changer de code</button>';
  }
  const role = s.roles.find((r) => r.id === mm.role) as PublicRole;
  if (s.phase === 'lobby' || s.phase === 'intro') {
    const isReady = (s.ready || []).indexOf(P.pid) >= 0;
    return '<h2>' + (mm.obs ? 'Vous êtes observateur' : 'Votre rôle') + '</h2><div class="center">' + avatar({ seed: P.name, vest: role.couleur, role: role.id, size: 96 }) + '</div>'
      + '<div class="rolecard" style="--rc:' + role.couleur + '"><div class="n">' + esc(role.nom) + '</div><p>' + esc(role.mission) + '</p>'
      + '<ul class="fiche">' + (role.fiche || []).map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul>'
      + (mm.obs ? '<p class="obs-note">Vous suivez ce rôle et répondez à sa place : vos réponses comptent pour votre score, mais seules celles du titulaire font évoluer la situation.</p>' : '') + '</div>'
      + (isReady ? '<div class="res ok"><div class="h">Prêt ✔</div><div class="pts">' + (s.phase === 'lobby' ? 'Attendez le démarrage' : 'Attendez le lancement de la première étape') + '</div></div>'
        : '<button class="btn big blue" id="pReady">J\'ai compris mon rôle ✔</button>')
      + '<p class="center mut">' + (s.phase === 'lobby' ? 'L\'animateur peut encore changer votre rôle.' : 'Regardez l\'écran de salle : la situation de départ est présentée.') + '</p>';
  }
  const node = s.node;
  if (s.phase === 'video' && node) {
    return '<div class="big-ic">📺</div><h2 class="center">' + esc(node.heure + ' · ' + node.titre) + '</h2><p class="center mut">Regardez la vidéo sur l\'écran de salle. Les questions arrivent juste après.</p>';
  }
  if (s.phase === 'question' && node) {
    const q = node.questions[mm.role], picked = P.picked[node.id], sent = s.answered.indexOf(P.pid) >= 0;
    let b = '<div class="timebar" data-tb><div style="width:100%"></div></div><div class="mut" style="display:flex;justify-content:space-between"><span>' + esc(node.heure) + ' · ' + esc(node.titre) + '</span><span data-tl></span></div>'
      + '<div class="situ">' + esc(node.recit) + '</div>';
    if (!q) b += '<div class="rolecard" style="--rc:' + role.couleur + '"><div class="n">À vous d\'observer</div><p>' + esc(node.info[mm.role] || 'Pas de décision à prendre pour votre rôle à cette étape. Suivez la situation sur l\'écran de salle.') + '</p></div>';
    else if (sent || picked != null) b += '<div class="q">' + esc(q.q) + '</div><div class="opt sel">' + esc(q.options[picked != null ? picked : 0]) + '</div><p class="center mut">' + (sent ? 'Réponse enregistrée ✔ En attente des autres rôles…' : 'Envoi…') + '</p>';
    else b += '<div class="q">' + esc(q.q) + '</div>' + q.options.map((o, i) => '<button class="opt" data-opt="' + i + '">' + esc(o) + '</button>').join('');
    return b;
  }
  if (s.phase === 'suspense' && node) {
    return '<div class="lookup"><div class="arrow"></div><div class="lt">LEVEZ LA TÊTE !</div><div class="ls">Regardez l\'écran de salle : le résultat de cette étape va s\'afficher.</div>'
      + '<div class="ln" data-ln>' + Math.max(1, Math.ceil((P.localReveal - Date.now()) / 1000)) + '</div><div class="lm">Réponses verrouillées</div></div>';
  }
  if (s.phase === 'reveal' && node && holding(s)) {
    return '<div class="lookup"><div class="arrow"></div><div class="lt">REGARDEZ L\'ÉCRAN</div><div class="ls">La situation évolue selon les décisions de l\'équipe.</div>'
      + '<div class="lm">Votre résultat personnel dans <b data-ln>' + Math.max(1, Math.ceil(((P.fbAt[node.id] || 0) - Date.now()) / 1000)) + '</b> s</div></div>';
  }
  if (s.phase === 'reveal' && node) {
    const r = s.reveal && s.reveal[P.pid], q2 = node.questions[mm.role];
    let b: string;
    if (!q2) b = '<div class="big-ic">👀</div><h2 class="center">Résultat sur l\'écran de salle</h2>';
    else if (!r || r.opt == null) b = (retro ? goHtml(role) : '') + '<div class="res ko"><div class="h">⏱ Temps écoulé</div><div class="pts">0 point</div></div><div class="situ">' + esc(r ? r.fb : '') + '</div><div class="situ"><b>Attendu :</b> ' + esc(r ? r.good : '') + '</div>';
    else b = (retro && r.ok === 0 ? goHtml(role) : '') + '<div class="res ' + okClass(r.ok) + '"><div class="h">' + (r.ok === 1 ? '✅ ' : r.ok === 0.5 ? '🟠 ' : '❌ ') + okLabel(r.ok) + '</div><div class="pts">+' + r.points + ' points</div></div>'
      + '<div class="opt ' + (r.ok === 1 ? 'good' : 'bad') + '">' + esc(q2.options[r.opt]) + '</div><div class="situ">' + esc(r.fb) + '</div>'
      + (r.ok !== 1 ? '<div class="situ"><b>Attendu :</b> ' + esc(r.good) + '</div>' : '');
    return b + '<p class="center mut">La suite arrive sur l\'écran de salle…</p>';
  }
  if (s.phase === 'finale') {
    return (s.finKind === 'echec' ? goHtml(role) : '<div class="center">' + avatar({ seed: P.name, vest: role.couleur, role: role.id, mood: 'ok', size: 110 }) + '</div><div class="win-t">MISSION ACCOMPLIE !</div>')
      + '<h2 class="center">' + esc(s.fin ? s.fin.titre : '') + '</h2><p class="center mut">Regardez l\'écran de salle.</p>';
  }
  if (s.phase === 'end') {
    const rank = s.players.slice().sort((a, c) => c.score - a.score).findIndex((p) => p.pid === P.pid) + 1;
    return '<div class="big-ic">🏁</div><h2 class="center">' + esc(s.fin ? s.fin.titre : 'Fin de l\'exercice') + '</h2>'
      + '<div class="res ok"><div class="h">' + mm.score + ' points</div><div class="pts">' + rank + (rank === 1 ? 'er' : 'e') + ' sur ' + s.players.length + '</div></div>'
      + '<p class="center mut">Le débriefing est affiché sur l\'écran de salle.</p>';
  }
  return '';
}

function render(): void {
  const s = P.st, mm = me(s), retro = !s || (s.style || 'retro') === 'retro';
  const role = mm && s ? s.roles.find((r) => r.id === mm.role) : undefined;
  let mood: 'ok' | 'mid' | 'ko' | null = null;
  P.held = holding(s);
  if (s && s.phase === 'reveal' && !P.held && s.reveal && s.reveal[P.pid]) { const rr = s.reveal[P.pid]; mood = rr.opt == null ? 'ko' : rr.ok === 1 ? 'ok' : rr.ok === 0.5 ? 'mid' : 'ko'; }
  // pendant l'attente, le score ne trahit pas encore le résultat
  const gained = P.held && s && s.reveal && s.reveal[P.pid] ? s.reveal[P.pid].points : 0;
  const shownScore = (mm ? mm.score : 0) - gained;
  const av = role ? avatar({ seed: P.name, vest: role.couleur, role: role.id, mood, size: 30 }) : '';
  const top = '<div class="ph-top" style="--rc:' + (role ? role.couleur : '#14B8A6') + '">' + av + '<span class="nm">' + esc(P.name) + '</span>' + (role && mm ? '<span class="rl">' + (mm.obs ? '👁 Obs. · ' + esc(role.court || role.nom) : esc(role.nom)) + '</span>' : '') + '<span class="sc">' + shownScore + ' pts</span></div>';
  const b = bodyHtml(s, retro);
  document.body.classList.toggle('retro', retro);
  if (s && s.phase === 'reveal' && !P.held && s.node && P.sfxNode !== s.node.id) {
    P.sfxNode = s.node.id; const mine = s.reveal && s.reveal[P.pid];
    if (mine) SND.sfx(mine.ok === 1 ? 'bon' : retro && (mine.ok === 0 || mine.opt == null) ? 'chute' : 'mauvais');
  }
  app.innerHTML = (isLive() ? '' : '<div class="banner">Mode démo</div>') + '<div class="ph">' + top + '<div class="ph-body">' + b + '</div></div>';
  app.querySelectorAll<HTMLElement>('[data-opt]').forEach((btn) => {
    btn.onclick = () => {
      if (!s || !s.node) return;
      const i = +(btn.dataset.opt as string); P.picked[s.node.id] = i; SND.sfx('reponse');
      P.net!.send({ t: 'answer', pid: P.pid, node: s.node.id, opt: i });
      render();
    };
  });
  const back = document.getElementById('pBack'); if (back) back.onclick = () => { location.href = baseUrl(); };
  const rdy = document.getElementById('pReady') as HTMLButtonElement | null;
  if (rdy) rdy.onclick = () => { P.net!.send({ t: 'ready', pid: P.pid }); rdy.disabled = true; rdy.textContent = 'Envoi…'; };
  tick();
}
