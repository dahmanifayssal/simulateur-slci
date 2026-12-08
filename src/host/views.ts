/* Gabarits HTML de l'écran de salle. Fonctions sans effet de bord : elles lisent l'état et renvoient du HTML. */
import qrcode from 'qrcode-generator';
import type { GameState } from '../types';
import { esc, gravInfo, mmss, okClass, okLabel, sec1, ICONS } from '../ui/util';
import { ficheOf, maxPerRole, obsOf, playersOf, roleById } from '../engine/roles';
import { currentNode, expectedPids, LOOK, lookOf } from '../engine/game';
import { gravityCurve, ranking, roleStats, rework } from '../engine/stats';
import { avatar } from '../scene/scene';

export interface ViewCtx { live: boolean; retro: boolean; soundOn: boolean; joinUrl: string; now: number }

export function topbar(H: GameState, c: ViewCtx): string {
  return (c.live ? '' : '<div class="banner noprint">Mode démo (sans serveur) : les téléphones doivent être des onglets de ce navigateur.</div>')
    + '<div class="topbar"><div class="t">🔥 ' + esc(H.scen.titre) + '</div>'
    + '<div class="blk"><div class="k">Code</div><div class="v">' + H.code + '</div></div>'
    + '<div class="blk"><div class="k">Chrono exercice</div><div class="v" data-chrono>00:00</div></div>'
    + (H.phase !== 'lobby' ? '<button class="btn ghost fs-btn" id="bRestart" title="Remettre la partie à zéro">↺ Recommencer</button>' : '')
    + '<button class="btn ghost fs-btn" id="bSnd" title="Musique et effets sonores">' + soundLabel(c.soundOn) + '</button>'
    + '<button class="btn ghost fs-btn" id="bFs" title="Plein écran (touche F)">⛶ Plein écran</button></div>';
}
export function soundLabel(on: boolean): string { return on ? '🔊 Son' : '🔇 Muet'; }

export function hostPage(H: GameState, c: ViewCtx): string {
  let h = '<div class="host">' + topbar(H, c) + '<div class="host-main">';
  if (H.phase === 'lobby') h += lobbyHtml(H, c);
  else if (H.phase === 'intro') h += introHtml(H);
  else if (H.phase === 'question' || H.phase === 'suspense' || H.phase === 'reveal' || H.phase === 'video' || H.phase === 'finale') h += stageHtml(H, c);
  else h += debriefHtml(H, c);
  return h + '</div></div>';
}

function playerChips(H: GameState): string {
  if (!H.order.length) return '<p class="mut">En attente des participants…</p>';
  return '<div class="players">' + H.order.map((pid) => {
    const p = H.players[pid], r = roleById(H, p.role)!;
    return '<div class="pchip' + (p.obs ? ' obs' : '') + '" style="border-color:' + r.couleur + '">' + avatar({ seed: p.name, vest: r.couleur, role: p.role, size: 26 }) + esc(p.name) + (p.bot ? ' 🤖' : '') + (p.obs ? ' 👁' : '')
      + '<select data-role="' + pid + '">' + H.scen.roles.map((x) => '<option value="' + x.id + '"' + (x.id === p.role && !p.obs ? ' selected' : '') + '>' + esc(x.court) + '</option>').join('')
      + '<option value="obs:' + p.role + '"' + (p.obs ? ' selected' : '') + '>Observateur</option></select>'
      + '<button class="x" title="Retirer" data-kick="' + pid + '">×</button></div>';
  }).join('') + '</div>';
}

function qrSvg(url: string): string {
  try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { return ''; }
}

export function lobbyHtml(H: GameState, c: ViewCtx): string {
  const url = c.joinUrl;
  return '<div class="lobby"><div class="qr-box">' + qrSvg(url) + '<div class="code">' + H.code + '</div><div class="url">' + esc(url) + '</div></div>'
    + '<div><h2 style="margin:0 0 6px;font-size:30px">Scannez le QR code pour rejoindre</h2>'
    + '<p class="mut" style="margin:0 0 18px;font-size:17px">' + esc(H.scen.lieu) + '</p>'
    + '<h3 style="margin:0 0 10px">Participants (' + H.order.length + ')</h3>' + playerChips(H)
    + '<h3 style="margin:24px 0 10px">Composition de l\'équipe SLCI</h3><div class="role-grid">' + H.scen.roles.map((r) => {
        const n = playersOf(H, r.id).map((pid) => esc(H.players[pid].name)).join(', '), o = obsOf(H, r.id).length;
        return '<div class="role' + (n ? '' : ' vacant') + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + (n || '<b class="vac">À POURVOIR</b>') + (o ? ' <span class="mut">+ ' + o + ' obs.</span>' : '') + '</div></div>';
      }).join('') + '</div>'
    + '<p class="mut" style="font-size:14px">Chaque rôle doit avoir au moins un titulaire. Titulaires par rôle : '
    + '<select id="selMax">' + [1, 2, 3].map((k) => '<option value="' + k + '"' + (maxPerRole(H) === k ? ' selected' : '') + '>' + k + '</option>').join('') + '</select>'
    + ' — au-delà, les participants deviennent observateurs : ils répondent pour le score, sans modifier la situation.</p>'
    + '<p class="mut" style="font-size:14px">Temps pour regarder l\'écran après les réponses : '
    + '<select id="selLook">' + LOOK.map((l, i) => '<option value="' + i + '"' + (lookOf(H) === l ? ' selected' : '') + '>' + l.nom + (l.pause ? ' (' + l.pause + ' s + ' + l.hold + ' s)' : '') + '</option>').join('') + '</select>'
    + ' — compte à rebours « Regardez l\'écran » avant le résultat, puis le temps de suivre l\'évolution avant que chacun voie son résultat sur son téléphone.</p>'
    + '<div class="controls" style="justify-content:flex-start;margin-top:18px">'
    + '<button class="btn big" id="bStart"' + (H.order.length ? '' : ' disabled') + '>Démarrer l\'exercice ▶</button>'
    + '<button class="btn ghost" id="bBot">+ Joueur virtuel</button>'
    + '<span class="seg"><span class="seg-l">Style</span><button class="' + (c.retro ? 'on' : '') + '" id="bStyleR">Rétro</button><button class="' + (c.retro ? '' : 'on') + '" id="bStyleC">Classique</button></span>'
    + '<button class="btn ghost" id="bExp">Télécharger le scénario (.json)</button>'
    + '<label class="btn ghost" style="display:inline-block">Importer un scénario<input type="file" id="bImp" accept=".json,application/json" hidden></label>'
    + '</div></div></div>';
}

export function introHtml(H: GameState): string {
  return '<div class="scene-wrap"><div class="scene-slot" id="sceneSlot"></div>'
    + '<div class="hud hud-l">' + gaugeHtml(H, false) + '</div>'
    + '<div class="hud hud-r"><div class="cd"><div class="n">' + esc((H.scen.noeuds[H.scen.debut] || { heure: '' }).heure || '') + '</div><div class="l">Heure de départ</div></div></div></div>'
    + '<div class="caption"><div class="ic">🏢</div><div><div class="h">Situation de départ</div><p>' + esc(H.scen.intro) + '</p></div></div>'
    + '<div class="role-grid game-roles">' + H.scen.roles.map((r) => {
        const t = playersOf(H, r.id), o = obsOf(H, r.id).length;
        const n = t.map((pid) => (H.ready[pid] ? '✅ ' : '⏳ ') + esc(H.players[pid].name)).join('<br>');
        return '<div class="role' + (t.length ? '' : ' vacant') + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + (n || '<b class="vac">RÔLE NON TENU</b>') + (o ? '<br><span class="mut">+ ' + o + ' obs.</span>' : '') + '</div>'
          + '<ul class="fiche">' + ficheOf(r).map((f) => '<li>' + esc(f) + '</li>').join('') + '</ul></div>';
      }).join('') + '</div>'
    + '<div class="controls"><span class="mut">Briefing : chacun lit sa fiche de rôle sur son téléphone et confirme. ' + H.order.filter((p) => H.ready[p]).length + ' / ' + H.order.length + ' prêts</span><span style="flex:1"></span><button class="btn big" id="bFirst">Lancer la première étape ▶</button></div>';
}

function progressHtml(H: GameState): string {
  const cur = H.phase === 'question' || H.phase === 'suspense' || H.phase === 'video', done = H.history.length + (cur ? 1 : 0);
  return '<div class="progress">Étape ' + done + ' ' + Array.from({ length: done }, () => '<i class="on"></i>').join('') + '</div>';
}

export function stageHtml(H: GameState, c: ViewCtx): string {
  const n = currentNode(H), fin = H.phase === 'finale', rev = H.phase === 'reveal' || fin, vid = H.phase === 'video', sus = H.phase === 'suspense';
  const clock = rev || vid || sus ? '<div class="cd"><div class="n">' + n.heure + '</div><div class="l">Heure du scénario</div></div>'
    : '<div class="cd" data-cd><div class="n">' + n.duree + '</div><div class="l">secondes</div></div><div class="ans-count" id="ansCount">' + ansCountTxt(H) + '</div>';
  let h = vid
    ? '<div class="scene-wrap video"><video id="nodeVideo" src="' + esc(n.video) + '" autoplay playsinline preload="auto"></video><div class="hud hud-r">' + clock + '</div></div>'
    : '<div class="scene-wrap"><div class="scene-slot" id="sceneSlot"></div><div class="hud hud-l">' + gaugeHtml(H, rev) + '</div><div class="hud hud-r">' + clock + '</div>'
      + (c.retro && H.phase === 'question' && c.now - H.nodeStartedAt < 2500 ? '<div class="lvl"><div class="lvl-n">NIVEAU ' + (H.history.length + 1) + '</div><div class="lvl-t">' + esc(n.titre) + '</div></div>' : '')
      + (sus ? '<div class="look"><div class="look-t">Tous les regards vers l\'écran</div><div class="look-n" data-look>' + Math.max(1, Math.ceil((H.revealAt - c.now) / 1000)) + '</div><div class="look-s">Résultat dans…</div></div>' : '')
      + (fin ? '<div class="finale ' + (H.fin === 'echec' ? 'lose' : 'win') + '"><div class="fz-t">' + (H.fin === 'echec' ? 'GAME OVER' : 'MISSION ACCOMPLIE !') + '</div><div class="fz-s">' + esc((H.fin && H.scen.fins[H.fin] || { titre: '' }).titre || '') + '</div></div>' : '')
      + '</div>';
  h += '<div class="caption"><div class="ic">' + (ICONS[n.icone] || '⚠️') + '</div><div><div class="h">' + n.heure + ' · ' + esc(n.titre) + '</div><p>' + esc(n.recit) + '</p></div></div>';
  h += '<div class="role-grid game-roles" id="roles">' + rolesHtml(H) + '</div>';
  h += '<div class="controls">' + progressHtml(H) + '<span style="flex:1"></span>'
    + (fin ? '<button class="btn big" id="bDebrief">Voir le débriefing ▶</button>'
      : rev ? '<button class="btn big" id="bNext">' + ((H.nextId || '').indexOf('fin:') === 0 ? 'Fin de la partie ▶' : 'Suite du scénario ▶') + '</button>'
      : sus ? '<button class="btn ghost" id="bNow">Afficher le résultat maintenant</button>'
      : vid ? '<button class="btn big" id="bSkip">Passer la vidéo ▶</button>'
      : '<button class="btn ghost" id="bClose">Clore les réponses</button>')
    + '</div>';
  return h;
}

export function gaugeHtml(H: GameState, rev: boolean): string {
  const g = gravInfo(H.gravite), delta = rev ? H.lastDelta : 0;
  return '<div class="gauge"><div class="l">Situation</div><div class="bar"><div class="fill" style="width:' + Math.max(4, H.gravite) + '%;background:' + g.col + '"></div></div>'
    + '<div class="lab" style="color:' + g.col + '">' + g.lab + '</div>'
    + (rev ? '<div class="delta" style="color:' + (delta > 0 ? '#F87171' : delta < 0 ? '#4ADE80' : '#94A3B8') + '">' + (delta > 0 ? '▲ aggravation' : delta < 0 ? '▼ amélioration' : '= stable') + '</div>' : '')
    + '</div>';
}

export function rolesHtml(H: GameState): string {
  const n = currentNode(H), rev = H.phase === 'reveal' || H.phase === 'finale', last = rev ? H.history[H.history.length - 1] : null;
  return H.scen.roles.map((r) => {
    const pids = playersOf(H, r.id), q = n.questions[r.id];
    let cls = 'role', st = '', extra = '';
    if (!pids.length) { cls += ' empty'; st = 'Rôle non tenu'; }
    else if (!q) st = 'Observe la situation';
    else if (H.phase === 'video') st = 'Regarde la vidéo';
    else if (H.phase === 'suspense') { const nb = pids.filter((p) => H.answers[p]).length; st = nb ? '✓ Réponse verrouillée' : 'Pas de réponse'; if (nb) cls += ' answered'; }
    else if (!rev || !last) {
      const nb = pids.filter((p) => H.answers[p]).length;
      st = nb === pids.length ? '✓ Répondu' : '… ' + nb + '/' + pids.length + ' réponse(s)';
      if (nb === pids.length) cls += ' answered';
    } else {
      const rs = last.results.filter((x) => x.role === r.id && !x.obs);
      const best = rs.reduce((m, x) => Math.max(m, x.ok == null ? -1 : x.ok), -1);
      const worst = rs.reduce((m, x) => Math.min(m, x.ok == null ? 0 : x.ok), 1);
      cls += ' r-' + okClass(worst === 1 ? 1 : best <= 0 ? 0 : 0.5);
      st = rs.map((x) => (x.ok === 1 ? '✅ ' : x.ok === 0.5 ? '🟠 ' : '❌ ') + esc(x.name) + (x.ms != null ? ' · ' + sec1(x.ms) : ' · pas de réponse')).join('<br>');
      const first = rs[0];
      extra = '<div class="ans"><b>' + esc(q.q) + '</b></div>'
        + rs.filter((x, i, a) => a.findIndex((y) => y.opt === x.opt) === i).map((x) =>
            '<div class="ans">→ ' + esc(x.text || 'Pas de réponse') + '</div><div class="fb">' + esc(x.fb) + '</div>').join('')
        + (worst < 1 && first && first.goodText ? '<div class="fb" style="color:#86EFAC">Bonne réponse : ' + esc(first.goodText) + '</div>' : '');
    }
    const oc = obsOf(H, r.id).length;
    return '<div class="' + cls + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + pids.map((p) => esc(H.players[p].name)).join(', ') + (oc ? ' <span class="mut">+ ' + oc + ' obs.</span>' : '') + '</div><div class="st">' + st + '</div>' + extra + '</div>';
  }).join('');
}

export function ansCountTxt(H: GameState): string {
  const e = expectedPids(H);
  return e.filter((p) => H.answers[p]).length + ' / ' + e.length + ' réponses';
}

function curveSvg(H: GameState): string {
  const pts = gravityCurve(H), W = 600, Hh = 180, step = W / Math.max(1, pts.length - 1);
  const y = (v: number): number => Hh - v / 100 * Hh;
  const path = pts.map((v, i) => (i ? 'L' : 'M') + (i * step).toFixed(1) + ',' + y(v).toFixed(1)).join(' ');
  return '<svg viewBox="-70 -10 ' + (W + 90) + ' ' + (Hh + 40) + '" width="100%" role="img" aria-label="Évolution de la situation">'
    + [25, 50, 75].map((v) => '<line x1="0" x2="' + W + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="#24466E" stroke-dasharray="4 4"/>').join('')
    + '<path d="' + path + '" fill="none" stroke="#14B8A6" stroke-width="3"/>'
    + pts.map((v, i) => '<circle cx="' + i * step + '" cy="' + y(v) + '" r="5" fill="' + gravInfo(v).col + '"/>').join('')
    + pts.map((v, i) => '<text x="' + i * step + '" y="' + (Hh + 22) + '" fill="#94A3B8" font-size="12" text-anchor="middle">' + (i ? H.history[i - 1].heure : 'Départ') + '</text>').join('')
    + '<text x="-8" y="6" fill="#94A3B8" font-size="11" text-anchor="end">critique</text><text x="-8" y="' + Hh + '" fill="#94A3B8" font-size="11" text-anchor="end">maîtrisé</text>'
    + '</svg>';
}

const NIVEAU_TAG = { ok: '<span class="tag ok">Rôle maîtrisé</span>', mid: '<span class="tag mid">À consolider</span>', ko: '<span class="tag ko">À retravailler</span>' };

export function debriefHtml(H: GameState, c: ViewCtx): string {
  const fin = (H.fin && H.scen.fins[H.fin]) || { titre: 'Fin', texte: '', icone: 'fin' as const }, g = gravInfo(H.gravite), total = H.endedAt - H.startedAt;
  const stats = ranking(H), todo = rework(H);
  return '<div class="debrief">'
    + '<div class="card full"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:56px">' + (ICONS[fin.icone] || '✅') + '</div>'
    + '<div style="flex:1;min-width:260px"><h2 style="margin:0 0 6px;font-size:30px">' + esc(fin.titre) + '</h2><p style="margin:0;font-size:18px;color:#CBD5E1">' + esc(fin.texte) + '</p></div>'
    + '<div><div class="mut" style="font-size:12px;text-transform:uppercase">Situation finale</div><div style="font-size:28px;font-weight:900;color:' + g.col + '">' + g.lab + '</div><div class="mut">Durée de l\'exercice : ' + mmss(total) + '</div></div></div></div>'
    + '<div class="card"><h3>Évolution de la situation</h3>' + curveSvg(H) + '</div>'
    + '<div class="card"><h3>' + (c.retro ? '★ HIGH SCORES ★' : 'Classement') + '</h3><table class="t"><tr><th>#</th><th>Participant</th><th>Rôle</th><th>Points</th><th>Bonnes</th><th>Temps moyen</th></tr>'
    + stats.map((s, i) => { const r = roleById(H, s.p.role)!; return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.p.name) + '</td><td><span style="color:' + r.couleur + '">' + esc(r.court) + (s.p.obs ? ' (obs.)' : '') + '</span></td><td><b>' + s.p.score + '</b></td><td>' + s.good + '/' + s.n + '</td><td>' + (s.avg != null ? sec1(s.avg) : '—') + '</td></tr>'; }).join('')
    + '</table></div>'
    + '<div class="card full"><h3>Bilan par rôle</h3><table class="t"><tr><th>Rôle</th><th>Titulaire(s)</th><th>Bonnes réponses</th><th>Temps moyen</th><th>Sans réponse</th><th>Appréciation</th></tr>'
    + roleStats(H).map((s) => {
        const r = s.role, names = s.titulaires.map((pid) => esc(H.players[pid].name)).join(', ');
        if (!names) return '<tr><td><span style="color:' + r.couleur + '">' + esc(r.nom) + '</span></td><td colspan="5"><span class="tag ko">Rôle non tenu</span> — ses missions n\'ont été assurées par personne.</td></tr>';
        return '<tr><td><span style="color:' + r.couleur + ';font-weight:700">' + esc(r.nom) + '</span></td><td>' + names + '</td><td>' + s.good + ' / ' + s.n + '</td><td>' + (s.avg != null ? sec1(s.avg) : '—') + '</td><td>' + s.none + '</td><td>' + NIVEAU_TAG[s.niveau] + '</td></tr>';
      }).join('') + '</table></div>'
    + '<div class="card full"><h3>Déroulé et temps de réaction</h3><table class="t"><tr><th>Heure</th><th>Étape</th><th>Durée</th><th>Réponses</th><th>Situation</th></tr>'
    + H.history.map((st) => {
        const ok = st.results.filter((r) => r.ok === 1).length;
        return '<tr><td>' + st.heure + '</td><td>' + esc(st.titre) + '</td><td>' + sec1(st.ms) + '</td><td>' + ok + '/' + st.results.length + ' bonnes</td><td>' + gravInfo(st.avant).lab + ' → <b style="color:' + gravInfo(st.apres).col + '">' + gravInfo(st.apres).lab + '</b></td></tr>';
      }).join('') + '</table></div>'
    + '<div class="card full"><h3>Points à retravailler (' + todo.length + ')</h3>'
    + (todo.length ? '<ul class="rework">' + todo.map((x) => {
        const r = roleById(H, x.r.role)!;
        return '<li><span class="tag ' + (x.r.ok == null ? 'ko' : okClass(x.r.ok)) + '">' + (x.r.ok == null ? 'Sans réponse' : okLabel(x.r.ok)) + '</span> <b>' + esc(x.st.titre) + ' · ' + esc(r.court) + ' (' + esc(x.r.name) + ')</b><br>'
          + esc(x.r.q) + '<br><span class="mut">Réponse : ' + esc(x.r.text || '—') + '</span><br><span class="good">Attendu : ' + esc(x.r.goodText) + '</span> <span class="mut">— ' + esc(x.r.goodFb) + '</span></li>';
      }).join('') + '</ul>' : '<p>Aucune erreur : excellent travail d\'équipe.</p>')
    + '<p class="legal">Ce jeu complète, sans les remplacer, les exercices pratiques d\'évacuation, à organiser au moins une fois par an (Code du bien-être au travail, art. III.3-26 §2), et la formation des membres du SLCI.</p></div>'
    + '<div class="controls full" style="position:static"><button class="btn ghost" id="bPrint">Imprimer / PDF</button><button class="btn ghost" id="bAgain">Rejouer avec les mêmes participants</button><button class="btn blue" id="bNew">Nouvelle partie</button></div>'
    + '</div>';
}
