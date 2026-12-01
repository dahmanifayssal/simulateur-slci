/* Simulateur SLCI — écran de salle (hôte) et téléphones (joueurs).
 * L'écran de salle fait autorité : il tient l'état de la partie, reçoit les réponses
 * et diffuse l'état à tous les téléphones. Aucune donnée n'est stockée sur un serveur.
 */
(function () {
'use strict';

var CFG = window.SLCI_CONFIG || {};
var LIVE = !!(CFG.supabaseUrl && CFG.supabaseAnonKey);
var SCENARIOS = window.SLCI_SCENARIOS || [];
var ICONS = { fumee: '💨', feu: '🔥', alarme: '🔔', evac: '🚶', secours: '🚒', rassemblement: '📋', fin: '✅' };
var app = document.getElementById('app');
var SND = (window.SLCI_AUDIO || { sfx: function () {}, startMusic: function () {}, stopMusic: function () {}, setUrgency: function () {}, unlock: function () {}, isOn: function () { return false; }, setOn: function () {} });
document.addEventListener('pointerdown', function () { SND.unlock(); }, { once: false });
function isRetro() { return !H || (H.style || 'retro') === 'retro'; }

/* ---------- utilitaires ---------- */
function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(sel) { return app.querySelector(sel); }
function uid(n) { var a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = ''; for (var i = 0; i < (n || 4); i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function mmss(ms) { ms = Math.max(0, ms); var s = Math.floor(ms / 1000); return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0'); }
function sec1(ms) { return (ms / 1000).toFixed(1).replace('.', ',') + ' s'; }
function clamp(v) { return Math.max(0, Math.min(100, v)); }
function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
function params() { return new URLSearchParams(location.search); }
function baseUrl() { return location.origin + location.pathname; }
function gravInfo(g) {
  if (g < 25) return { lab: 'Maîtrisée', col: '#16A34A' };
  if (g < 50) return { lab: 'Sous contrôle', col: '#84CC16' };
  if (g < 75) return { lab: 'Préoccupante', col: '#F59E0B' };
  return { lab: 'Critique', col: '#DC2626' };
}
function okClass(ok) { return ok === 1 ? 'ok' : ok === 0.5 ? 'mid' : 'ko'; }
function okLabel(ok) { return ok === 1 ? 'Bonne réponse' : ok === 0.5 ? 'Réponse partielle' : 'Mauvaise réponse'; }

/* ---------- transport temps réel ---------- */
var supaPromise = null;
function loadSupabase() {
  if (supaPromise) return supaPromise;
  supaPromise = new Promise(function (res, rej) {
    var s = document.createElement('script'); s.src = 'libs/supabase.js';
    s.onload = function () { res(window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseAnonKey)); };
    s.onerror = rej; document.head.appendChild(s);
  });
  return supaPromise;
}
function connect(code, onMsg, onStatus) {
  var name = 'slci-' + code.toUpperCase();
  if (!LIVE) {
    var bc = new BroadcastChannel(name);
    bc.onmessage = function (e) { onMsg(e.data); };
    setTimeout(function () { onStatus && onStatus(true); }, 0);
    return { send: function (m) { bc.postMessage(m); } };
  }
  var queue = [], ch = null, ready = false;
  loadSupabase().then(function (client) {
    ch = client.channel(name, { config: { broadcast: { self: false, ack: false } } });
    ch.on('broadcast', { event: 'm' }, function (p) { onMsg(p.payload); });
    ch.subscribe(function (st) {
      ready = st === 'SUBSCRIBED';
      onStatus && onStatus(ready);
      if (ready) { queue.splice(0).forEach(function (m) { ch.send({ type: 'broadcast', event: 'm', payload: m }); }); }
    });
  }).catch(function () { onStatus && onStatus(false); });
  return { send: function (m) { if (ready) ch.send({ type: 'broadcast', event: 'm', payload: m }); else { queue.push(m); if (queue.length > 20) queue.shift(); } } };
}

/* =====================================================================
   ACCUEIL
   ===================================================================== */
function renderHome() {
  var p = params();
  app.innerHTML = (LIVE ? '' : '<div class="banner">Mode démo : ouvrez l\'écran de salle et les « téléphones » dans des onglets du même navigateur. Pour de vrais téléphones, renseignez le serveur dans config.js.</div>')
    + '<div class="home"><h1>🔥 Simulateur SLCI</h1>'
    + '<p class="sub">Exercice de crise en équipe : l\'écran de salle déroule le scénario, chaque membre du service de lutte contre l\'incendie répond depuis son téléphone selon son rôle.</p>'
    + '<div class="home-grid">'
    + '<div class="panel"><h2>Écran de salle</h2><p>À ouvrir sur l\'ordinateur relié au projecteur. Vous animez la partie et les participants rejoignent avec le QR code.</p>'
    + '<label class="field"><span>Scénario</span><select id="hScen">' + SCENARIOS.map(function (s, i) { return '<option value="' + i + '">' + esc(s.titre) + '</option>'; }).join('') + '</select></label>'
    + '<button class="btn big" id="hGo">Créer une partie</button></div>'
    + '<div class="panel"><h2>Rejoindre avec mon téléphone</h2><p>Entrez le code affiché sur l\'écran de salle.</p>'
    + '<label class="field"><span>Code de la partie</span><input id="jCode" class="code" maxlength="4" autocomplete="off" value="' + esc(p.get('join') || '') + '"></label>'
    + '<label class="field"><span>Votre prénom</span><input id="jName" maxlength="24" autocomplete="given-name" value="' + esc((lsGet('slci-me') || {}).name || '') + '"></label>'
    + '<button class="btn big blue" id="jGo">Rejoindre</button></div>'
    + '</div></div>';
  $('#hGo').onclick = function () { startHost(SCENARIOS[+$('#hScen').value], null); };
  $('#jGo').onclick = function () {
    var code = $('#jCode').value.trim().toUpperCase(), name = $('#jName').value.trim();
    if (code.length !== 4) return alertBox('Le code fait 4 caractères.');
    if (!name) return alertBox('Indiquez votre prénom.');
    startPlayer(code, name);
  };
  if (p.get('join')) $('#jName').focus();
}
function alertBox(msg) { window.alert(msg); }

/* =====================================================================
   ÉCRAN DE SALLE (HÔTE)
   ===================================================================== */
var H = null;       // état complet de la partie
var hostNet = null, hostTick = null, botTimers = [];

function startHost(scen, saved) {
  if (saved) H = saved;
  else H = { code: uid(4), scen: scen, phase: 'lobby', players: {}, order: [], gravite: scen.graviteInitiale, startedAt: 0, nodeId: null, nodeStartedAt: 0, endsAt: 0, answers: {}, history: [], nextId: null, fin: null, lastDelta: 0, botN: 0, style: 'retro' };
  history.replaceState(null, '', baseUrl() + '?host=' + H.code);
  hostNet = connect(H.code, onHostMsg);
  clearInterval(hostTick);
  hostTick = setInterval(hostLoop, 250);
  setInterval(broadcast, 2000);
  if (H.phase === 'question') scheduleBots();
  renderHost();
}

function save() { lsSet('slci-host-' + H.code, H); }
function roleById(id) { return H.scen.roles.filter(function (r) { return r.id === id; })[0]; }
function node() { return H.scen.noeuds[H.nodeId]; }
// titulaires (actifs) : leurs réponses font évoluer la situation ; observateurs : score seulement
function playersOf(roleId) { return H.order.filter(function (pid) { var p = H.players[pid]; return p && p.role === roleId && !p.obs; }); }
function obsOf(roleId) { return H.order.filter(function (pid) { var p = H.players[pid]; return p && p.role === roleId && p.obs; }); }
function allOf(roleId) { return H.order.filter(function (pid) { var p = H.players[pid]; return p && p.role === roleId; }); }
function maxPerRole() { return H.maxPerRole || 2; }
function emptyRoles() { return H.scen.roles.filter(function (r) { return !playersOf(r.id).length; }); }

var ROLE_FICHES = {
  chef: ["Décide de l'alarme générale et de l'évacuation", "Fait appeler les secours et coordonne l'équipe", "Centralise le comptage et les informations", "Est l'interlocuteur unique de l'officier des pompiers"],
  epi: ["Fait la reconnaissance, jamais seul", "Attaque un feu naissant avec le bon moyen, sans prendre de risque", "Se retire et ferme les portes si le feu dépasse ses moyens", "Rend compte au chef d'intervention"],
  sf: ["Fait évacuer sa zone par les chemins sûrs", "Vérifie chaque local et ferme les portes", "Prend en charge les personnes à mobilité réduite", "Rend compte au point de rassemblement"],
  acc: ["Appelle le 112 avec un message complet", "Ouvre les accès et accueille les pompiers", "Remet plans, clés et informations", "Tient la chronologie de l'événement"],
  tech: ["Coupe les énergies selon la procédure (gaz, électricité)", "Vérifie ascenseurs, portes coupe-feu et désenfumage", "Ne crée aucun danger supplémentaire", "Informe les pompiers sur les installations"],
  sec: ["Prend en charge les blessés et les personnes incommodées", "Reste au point de rassemblement, hors de danger", "Surveille et transmet aux secours", "Consigne les soins"]
};
function ficheOf(r) { return r.fiche || ROLE_FICHES[r.id] || []; }

function autoRole() {
  var roles = H.scen.roles, best = null;
  roles.forEach(function (r) { var n = playersOf(r.id).length; if (n < maxPerRole() && (best === null || n < playersOf(best).length)) best = r.id; });
  if (best) return { role: best, obs: false };
  var o = roles[0].id;
  roles.forEach(function (r) { if (obsOf(r.id).length < obsOf(o).length) o = r.id; });
  return { role: o, obs: true };
}
function addPlayer(pid, name, bot) {
  if (!H.players[pid]) { var a = autoRole(); H.players[pid] = { name: name, role: a.role, obs: a.obs, score: 0, bot: !!bot }; H.order.push(pid); }
  else H.players[pid].name = name;
}

function onHostMsg(m) {
  if (!m || !H) return;
  if (m.t === 'join' && m.pid && m.name) {
    if (!H.players[m.pid] && H.phase === 'end') return;
    var isNew = !H.players[m.pid];
    addPlayer(m.pid, String(m.name).slice(0, 24));
    if (isNew) { save(); renderHost(); }
    broadcast();
  } else if (m.t === 'answer') {
    recordAnswer(m.pid, m.node, m.opt);
  } else if (m.t === 'ready' && H.players[m.pid]) {
    H.ready = H.ready || {};
    if (!H.ready[m.pid]) { H.ready[m.pid] = true; save(); if (H.phase === 'intro' || H.phase === 'lobby') renderHost(); broadcast(); }
  } else if (m.t === 'hello') broadcast();
}

function recordAnswer(pid, nodeId, opt) {
  if (H.phase !== 'question' || nodeId !== H.nodeId || H.answers[pid]) return;
  var pl = H.players[pid]; if (!pl) return;
  var q = node().questions[pl.role]; if (!q || !q.options[opt]) return;
  var perm = (H.perm || {})[pl.role];
  H.answers[pid] = { opt: perm ? perm[opt] : opt, shown: opt, ms: Date.now() - H.nodeStartedAt };
  SND.sfx('reponse');
  save(); renderRoles(); broadcast();
  if (expectedPids().every(function (p) { return H.answers[p]; })) setTimeout(function () { if (H.phase === 'question') reveal(); }, 900);
}
function expectedPids() { var n = node(); return H.order.filter(function (pid) { return n.questions[H.players[pid].role]; }); }

function hostLoop() {
  if (!H) return;
  var now = Date.now();
  var ch = document.querySelector('[data-chrono]');
  if (ch) ch.textContent = H.startedAt ? mmss((H.phase === 'end' || H.phase === 'finale' ? H.endedAt : now) - H.startedAt) : '00:00';
  if (H.phase === 'question') {
    var left = H.endsAt - now, cd = document.querySelector('[data-cd]');
    if (cd) { cd.querySelector('.n').textContent = Math.ceil(Math.max(0, left) / 1000); cd.className = 'cd' + (left < 6000 ? ' urgent' : left < 15000 ? ' warn' : ''); }
    SND.setUrgency(left < 6000 ? 2 : left < 15000 ? 1 : 0);
    if (left <= 0) reveal();
  }
}

/* diffuse l'état public (sans les bonnes réponses tant qu'elles ne sont pas révélées) */
var bcTimer = null, lastBc = 0;
function broadcast() {
  // envois groupés : au plus un envoi toutes les 700 ms, pour ménager le serveur temps réel avec beaucoup de joueurs
  if (!H || !hostNet) return;
  var wait = 700 - (Date.now() - lastBc);
  if (wait <= 0 && !bcTimer) return doBroadcast();
  if (!bcTimer) bcTimer = setTimeout(function () { bcTimer = null; doBroadcast(); }, Math.max(0, wait));
}
function doBroadcast() {
  if (!H || !hostNet) return;
  lastBc = Date.now();
  var n = H.nodeId ? node() : null;
  var pub = {
    t: 'state', code: H.code, phase: H.phase, titre: H.scen.titre, gravite: H.gravite, style: H.style || 'retro', round: H.round || 0, finKind: H.fin || null,
    roles: H.scen.roles.map(function (r) { return { id: r.id, nom: r.nom, court: r.court, couleur: r.couleur, mission: r.mission, fiche: ficheOf(r) }; }),
    players: H.order.map(function (pid) { var p = H.players[pid]; return { pid: pid, name: p.name, role: p.role, obs: !!p.obs, score: p.score }; }),
    ready: Object.keys(H.ready || {}),
    node: null, answered: Object.keys(H.answers), remaining: H.phase === 'question' ? Math.max(0, H.endsAt - Date.now()) : 0,
    duree: n ? n.duree : 0, reveal: null, fin: H.fin ? H.scen.fins[H.fin] : null
  };
  if (n && (H.phase === 'question' || H.phase === 'reveal' || H.phase === 'video')) {
    var qs = {};
    Object.keys(n.questions).forEach(function (rid) { var pm = (H.perm || {})[rid] || n.questions[rid].options.map(function (o, i) { return i; });
      qs[rid] = { q: n.questions[rid].q, options: pm.map(function (i) { return n.questions[rid].options[i].t; }) }; });
    pub.node = { id: H.nodeId, titre: n.titre, heure: n.heure, recit: n.recit, questions: qs, info: n.info || {} };
  }
  if (H.phase === 'reveal') {
    var last = H.history[H.history.length - 1];
    pub.reveal = {};
    last.results.forEach(function (r) { pub.reveal[r.pid] = { opt: r.shown, ok: r.ok, fb: r.fb, points: r.points, good: r.goodText }; });
  }
  hostNet.send(pub);
}

function mergeScene(base, add) {
  var out = JSON.parse(JSON.stringify(base || {}));
  if (!add) return out;
  Object.keys(add).forEach(function (k) {
    if (k === 'avatars') { out.avatars = out.avatars || {}; Object.keys(add.avatars).forEach(function (r) { out.avatars[r] = add.avatars[r]; }); }
    else out[k] = add[k];
  });
  return out;
}
function startGame() {
  H.sceneState = mergeScene(H.scen.sceneDepart, null);
  if (window.SLCI_SCENE) SLCI_SCENE.reset();
  H.phase = 'intro'; H.startedAt = Date.now(); H.gravite = H.scen.graviteInitiale; H.history = []; H.fin = null; H.ready = {};
  H.order.forEach(function (pid) { if (H.players[pid].bot) H.ready[pid] = true; });
  H.order.forEach(function (pid) { H.players[pid].score = 0; });
  save(); renderHost(); broadcast();
}
function startNode(id) {
  H.nodeId = id; H.answers = {};
  var prevAl = (H.sceneState || {}).alarme;
  H.sceneState = mergeScene(H.sceneState, node().scene);
  SND.sfx('niveau');
  var al = H.sceneState.alarme;
  if (al && al !== prevAl) setTimeout(function () { SND.sfx(al === 'gen' ? 'sirene' : 'prealerte'); }, 650);
  H.perm = {};
  Object.keys(node().questions).forEach(function (rid) {
    var a = node().questions[rid].options.map(function (o, i) { return i; });
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    H.perm[rid] = a;
  });
  H.phase = 'pending';
  if (node().video) { SND.stopMusic(); H.phase = 'video'; save(); renderHost(); broadcast(); }
  else beginQuestion();
}
function beginQuestion() {
  if (H.phase === 'question') return;
  H.phase = 'question'; H.nodeStartedAt = Date.now(); H.endsAt = H.nodeStartedAt + node().duree * 1000;
  save(); scheduleBots(); renderHost(); broadcast();
  setTimeout(function () { if (H.phase === 'question') SND.startMusic(); }, 1800);
}
function scheduleBots() {
  botTimers.forEach(clearTimeout); botTimers = [];
  var n = node(), dur = H.endsAt - Date.now();
  H.order.forEach(function (pid) {
    var p = H.players[pid], q = n.questions[p.role];
    if (!p.bot || !q || H.answers[pid]) return;
    var good = q.options.map(function (o, i) { return o.ok === 1 ? i : -1; }).filter(function (i) { return i >= 0; });
    var opt = Math.random() < 0.7 && good.length ? good[0] : Math.floor(Math.random() * q.options.length);
    var shown = H.perm[p.role].indexOf(opt);
    botTimers.push(setTimeout(function () { recordAnswer(pid, n === node() ? H.nodeId : null, shown); }, 2000 + Math.random() * Math.max(1000, dur * 0.4)));
  });
}

function reveal() {
  if (H.phase !== 'question') return;
  botTimers.forEach(clearTimeout); botTimers = [];
  var n = node(), avant = H.gravite, results = [], delta = n.evolution || 0;
  Object.keys(n.questions).forEach(function (rid) {
    var pids = allOf(rid), act = playersOf(rid); if (!pids.length) return;
    var q = n.questions[rid], goodOpt = q.options.filter(function (o) { return o.ok === 1; })[0], sum = 0;
    pids.forEach(function (pid) {
      var isObs = !!H.players[pid].obs;
      var a = H.answers[pid], o = a ? q.options[a.opt] : null, pts = 0;
      if (o) {
        if (o.ok === 1) pts = 100 + Math.round(50 * Math.max(0, 1 - a.ms / (n.duree * 1000)));
        else if (o.ok === 0.5) pts = 40;
        if (!isObs) sum += o.g;
      } else if (!isObs) sum += H.scen.sansReponse;
      H.players[pid].score += pts;
      results.push({ pid: pid, obs: isObs, name: H.players[pid].name, role: rid, opt: a ? a.opt : null, shown: a ? a.shown : null, text: o ? o.t : null, ok: o ? o.ok : null, fb: o ? o.fb : "Pas de réponse dans le temps imparti : l'hésitation a un coût en situation réelle.", ms: a ? a.ms : null, points: pts, q: q.q, goodText: goodOpt ? goodOpt.t : '', goodFb: goodOpt ? goodOpt.fb : '' });
    });
    if (act.length) delta += sum / act.length;
  });
  H.gravite = clamp(Math.round(H.gravite + delta));
  H.lastDelta = H.gravite - avant;
  H.history.push({ nodeId: H.nodeId, titre: n.titre, heure: n.heure, avant: avant, apres: H.gravite, ms: Date.now() - H.nodeStartedAt, results: results });
  H.nextId = nextOf(n);
  var prevAl2 = (H.sceneState || {}).alarme;
  H.sceneState = mergeScene(H.sceneState, n.sceneApres);
  SND.stopMusic();
  SND.sfx(H.lastDelta < 0 ? 'mieux' : H.lastDelta > 0 ? 'pire' : 'bon');
  if (isRetro() && H.history[H.history.length - 1].results.some(function (x) { return x.ok === 0 || x.ok == null; })) setTimeout(function () { SND.sfx('chute'); }, 900);
  if (H.sceneState.alarme === 'gen' && prevAl2 !== 'gen') setTimeout(function () { SND.sfx('sirene'); }, 1400);
  H.phase = 'reveal';
  save(); renderHost(); broadcast();
}
function nextOf(n) {
  if (typeof n.suite === 'string') return n.suite;
  for (var i = 0; i < n.suite.length; i++) {
    var r = n.suite[i];
    if (r.siGraviteMax != null && H.gravite > r.siGraviteMax) continue;
    if (r.siGraviteMin != null && H.gravite < r.siGraviteMin) continue;
    return r.va;
  }
}
function goNext() {
  if (H.nextId.indexOf('fin:') === 0) {
    SND.stopMusic(); H.fin = H.nextId.slice(4); H.endedAt = Date.now();
    H.phase = 'finale';
    SND.sfx(H.fin === 'echec' ? 'gameover' : 'fin');
    save(); renderHost(); broadcast();
  }
  else startNode(H.nextId);
}

/* ---------- rendu de l'écran de salle ---------- */
function topbar() {
  return (LIVE ? '' : '<div class="banner noprint">Mode démo (sans serveur) : les téléphones doivent être des onglets de ce navigateur.</div>')
    + '<div class="topbar"><div class="t">🔥 ' + esc(H.scen.titre) + '</div>'
    + '<div class="blk"><div class="k">Code</div><div class="v">' + H.code + '</div></div>'
    + '<div class="blk"><div class="k">Chrono exercice</div><div class="v" data-chrono>00:00</div></div>'
    + (H.phase !== 'lobby' ? '<button class="btn ghost fs-btn" id="bRestart" title="Remettre la partie à zéro">↺ Recommencer</button>' : '')
    + '<button class="btn ghost fs-btn" id="bSnd" title="Musique et effets sonores">' + (SND.isOn() ? '🔊 Son' : '🔇 Muet') + '</button>'
    + '<button class="btn ghost fs-btn" id="bFs" title="Plein écran (touche F)">⛶ Plein écran</button></div>';
}
function renderHost() {
  document.body.classList.toggle('retro', isRetro());
  var h = '<div class="host">' + topbar() + '<div class="host-main">';
  if (H.phase === 'lobby') h += lobbyHtml();
  else if (H.phase === 'intro') h += introHtml();
  else if (H.phase === 'question' || H.phase === 'reveal' || H.phase === 'video' || H.phase === 'finale') h += stageHtml();
  else h += debriefHtml();
  app.innerHTML = h + '</div></div>';
  bindHost(); hostLoop(); updateScene();
}
function sceneView() {
  var last = H.phase === 'reveal' ? H.history[H.history.length - 1] : null;
  var fin = H.phase === 'finale', lose = fin && H.fin === 'echec';
  return {
    decor: H.scen.decor || 'bureaux', scene: H.sceneState || mergeScene(H.scen.sceneDepart, null), gravite: H.gravite,
    players: H.order.filter(function (pid) { return !H.players[pid].obs; }).map(function (pid) {
      var p = H.players[pid], mood = null;
      if (last) { var rs = last.results.filter(function (x) { return x.pid === pid; })[0]; if (rs) mood = rs.ok === 1 ? 'ok' : rs.ok === 0.5 ? 'mid' : 'ko'; }
      var pts = 0; if (last) { var rr = last.results.filter(function (x) { return x.pid === pid; })[0]; if (rr) pts = rr.points; }
      if (fin) { mood = lose ? 'ko' : 'ok'; pts = 0; }
      var fail = isRetro() && ((H.phase === 'reveal' && mood === 'ko') || lose);
      return { pid: pid, name: p.name, role: p.role, couleur: roleById(p.role).couleur, mood: mood, points: pts, fail: fail, win: fin && !lose };
    })
  };
}
function updateScene() {
  var slot = document.getElementById('sceneSlot');
  if (!slot || !window.SLCI_SCENE) return;
  SLCI_SCENE.mount(slot); SLCI_SCENE.update(sceneView());
}
function playerChips() {
  if (!H.order.length) return '<p class="mut">En attente des participants…</p>';
  return '<div class="players">' + H.order.map(function (pid) {
    var p = H.players[pid], r = roleById(p.role);
    return '<div class="pchip' + (p.obs ? ' obs' : '') + '" style="border-color:' + r.couleur + '">' + (window.SLCI_SCENE ? SLCI_SCENE.avatar({ seed: p.name, vest: r.couleur, role: p.role, size: 26 }) : '<span class="dot" style="background:' + r.couleur + '"></span>') + esc(p.name) + (p.bot ? ' 🤖' : '') + (p.obs ? ' 👁' : '')
      + '<select data-role="' + pid + '">' + H.scen.roles.map(function (x) { return '<option value="' + x.id + '"' + (x.id === p.role && !p.obs ? ' selected' : '') + '>' + esc(x.court) + '</option>'; }).join('')
      + '<option value="obs:' + p.role + '"' + (p.obs ? ' selected' : '') + '>Observateur</option></select>'
      + '<button class="x" title="Retirer" data-kick="' + pid + '">×</button></div>';
  }).join('') + '</div>';
}
function lobbyHtml() {
  var url = baseUrl() + '?join=' + H.code;
  var qr = '';
  try { var q = qrcode(0, 'M'); q.addData(url); q.make(); qr = q.createSvgTag({ cellSize: 6, margin: 2, scalable: true }); } catch (e) { qr = ''; }
  return '<div class="lobby"><div class="qr-box">' + qr + '<div class="code">' + H.code + '</div><div class="url">' + esc(url) + '</div></div>'
    + '<div><h2 style="margin:0 0 6px;font-size:30px">Scannez le QR code pour rejoindre</h2>'
    + '<p class="mut" style="margin:0 0 18px;font-size:17px">' + esc(H.scen.lieu) + '</p>'
    + '<h3 style="margin:0 0 10px">Participants (' + H.order.length + ')</h3>' + playerChips()
    + '<h3 style="margin:24px 0 10px">Composition de l\'équipe SLCI</h3><div class="role-grid">' + H.scen.roles.map(function (r) {
        var n = playersOf(r.id).map(function (pid) { return esc(H.players[pid].name); }).join(', '), o = obsOf(r.id).length;
        return '<div class="role' + (n ? '' : ' vacant') + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + (n || '<b class="vac">À POURVOIR</b>') + (o ? ' <span class="mut">+ ' + o + ' obs.</span>' : '') + '</div></div>';
      }).join('') + '</div>'
    + '<p class="mut" style="font-size:14px">Chaque rôle doit avoir au moins un titulaire. Titulaires par rôle : '
    + '<select id="selMax">' + [1, 2, 3].map(function (k) { return '<option value="' + k + '"' + (maxPerRole() === k ? ' selected' : '') + '>' + k + '</option>'; }).join('') + '</select>'
    + ' — au-delà, les participants deviennent observateurs : ils répondent pour le score, sans modifier la situation.</p>'
    + '<div class="controls" style="justify-content:flex-start;margin-top:18px">'
    + '<button class="btn big" id="bStart"' + (H.order.length ? '' : ' disabled') + '>Démarrer l\'exercice ▶</button>'
    + '<button class="btn ghost" id="bBot">+ Joueur virtuel</button>'
    + '<span class="seg"><span class="seg-l">Style</span><button class="' + (isRetro() ? 'on' : '') + '" id="bStyleR">Rétro</button><button class="' + (isRetro() ? '' : 'on') + '" id="bStyleC">Classique</button></span>'
    + '<button class="btn ghost" id="bExp">Télécharger le scénario (.json)</button>'
    + '<label class="btn ghost" style="display:inline-block">Importer un scénario<input type="file" id="bImp" accept=".json,application/json" hidden></label>'
    + '</div></div></div>';
}
function introHtml() {
  return '<div class="scene-wrap"><div class="scene-slot" id="sceneSlot"></div>'
    + '<div class="hud hud-l">' + gaugeHtml(false) + '</div>'
    + '<div class="hud hud-r"><div class="cd"><div class="n">' + esc((H.scen.noeuds[H.scen.debut] || {}).heure || '') + '</div><div class="l">Heure de départ</div></div></div></div>'
    + '<div class="caption"><div class="ic">🏢</div><div><div class="h">Situation de départ</div><p>' + esc(H.scen.intro) + '</p></div></div>'
    + '<div class="role-grid game-roles">' + H.scen.roles.map(function (r) {
        var t = playersOf(r.id), o = obsOf(r.id).length;
        var n = t.map(function (pid) { return ((H.ready || {})[pid] ? '✅ ' : '⏳ ') + esc(H.players[pid].name); }).join('<br>');
        return '<div class="role' + (t.length ? '' : ' vacant') + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + (n || '<b class="vac">RÔLE NON TENU</b>') + (o ? '<br><span class="mut">+ ' + o + ' obs.</span>' : '') + '</div>'
          + '<ul class="fiche">' + ficheOf(r).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul></div>';
      }).join('') + '</div>'
    + '<div class="controls"><span class="mut">Briefing : chacun lit sa fiche de rôle sur son téléphone et confirme. ' + H.order.filter(function (p) { return (H.ready || {})[p]; }).length + ' / ' + H.order.length + ' prêts</span><span style="flex:1"></span><button class="btn big" id="bFirst">Lancer la première étape ▶</button></div>';
}
function progressHtml() {
  var cur = H.phase === 'question' || H.phase === 'video', done = H.history.length + (cur ? 1 : 0);
  return '<div class="progress">Étape ' + done + ' ' + H.history.concat(cur ? [1] : []).map(function () { return '<i class="on"></i>'; }).join('') + '</div>';
}
function stageHtml() {
  var n = node(), g = gravInfo(H.gravite), fin = H.phase === 'finale', rev = H.phase === 'reveal' || fin;
  var delta = rev ? H.lastDelta : 0;
  var vid = H.phase === 'video';
  var clock = rev || vid ? '<div class="cd"><div class="n">' + n.heure + '</div><div class="l">Heure du scénario</div></div>'
           : '<div class="cd" data-cd><div class="n">' + n.duree + '</div><div class="l">secondes</div></div><div class="ans-count" id="ansCount">' + ansCountTxt() + '</div>';
  var h = vid
    ? '<div class="scene-wrap video"><video id="nodeVideo" src="' + esc(n.video) + '" autoplay playsinline preload="auto"></video><div class="hud hud-r">' + clock + '</div></div>'
    : '<div class="scene-wrap"><div class="scene-slot" id="sceneSlot"></div><div class="hud hud-l">' + gaugeHtml(rev) + '</div><div class="hud hud-r">' + clock + '</div>'
      + (isRetro() && H.phase === 'question' && Date.now() - H.nodeStartedAt < 2500 ? '<div class="lvl"><div class="lvl-n">NIVEAU ' + (H.history.length + 1) + '</div><div class="lvl-t">' + esc(n.titre) + '</div></div>' : '')
      + (fin ? '<div class="finale ' + (H.fin === 'echec' ? 'lose' : 'win') + '"><div class="fz-t">' + (H.fin === 'echec' ? 'GAME OVER' : 'MISSION ACCOMPLIE !') + '</div><div class="fz-s">' + esc((H.scen.fins[H.fin] || {}).titre || '') + '</div></div>' : '')
      + '</div>';
  h += '<div class="caption"><div class="ic">' + (ICONS[n.icone] || '⚠️') + '</div><div><div class="h">' + n.heure + ' · ' + esc(n.titre) + '</div><p>' + esc(n.recit) + '</p></div></div>';
  h += '<div class="role-grid game-roles" id="roles">' + rolesHtml() + '</div>';
  h += '<div class="controls">' + progressHtml() + '<span style="flex:1"></span>'
    + (fin ? '<button class="btn big" id="bDebrief">Voir le débriefing ▶</button>'
           : rev ? '<button class="btn big" id="bNext">' + (H.nextId.indexOf('fin:') === 0 ? 'Fin de la partie ▶' : 'Suite du scénario ▶') + '</button>'
           : vid ? '<button class="btn big" id="bSkip">Passer la vidéo ▶</button>'
           : '<button class="btn ghost" id="bClose">Clore les réponses</button>')
    + '</div>';
  return h;
}
function gaugeHtml(rev) {
  var g = gravInfo(H.gravite), delta = rev ? H.lastDelta : 0;
  return '<div class="gauge"><div class="l">Situation</div><div class="bar"><div class="fill" style="width:' + Math.max(4, H.gravite) + '%;background:' + g.col + '"></div></div>'
    + '<div class="lab" style="color:' + g.col + '">' + g.lab + '</div>'
    + (rev ? '<div class="delta" style="color:' + (delta > 0 ? '#F87171' : delta < 0 ? '#4ADE80' : '#94A3B8') + '">' + (delta > 0 ? '▲ aggravation' : delta < 0 ? '▼ amélioration' : '= stable') + '</div>' : '')
    + '</div>';
}
function rolesHtml() {
  var n = node(), rev = H.phase === 'reveal' || H.phase === 'finale', last = rev ? H.history[H.history.length - 1] : null;
  return H.scen.roles.map(function (r) {
    var pids = playersOf(r.id), q = n.questions[r.id];
    var cls = 'role', st = '', extra = '';
    if (!pids.length) { cls += ' empty'; st = 'Rôle non tenu'; }
    else if (!q) st = 'Observe la situation';
    else if (H.phase === 'video') st = 'Regarde la vidéo';
    else if (!rev) {
      var nb = pids.filter(function (p) { return H.answers[p]; }).length;
      st = nb === pids.length ? '✓ Répondu' : '… ' + nb + '/' + pids.length + ' réponse(s)';
      if (nb === pids.length) cls += ' answered';
    } else {
      var rs = last.results.filter(function (x) { return x.role === r.id && !x.obs; });
      var best = rs.reduce(function (m, x) { return Math.max(m, x.ok == null ? -1 : x.ok); }, -1);
      var worst = rs.reduce(function (m, x) { return Math.min(m, x.ok == null ? 0 : x.ok); }, 1);
      cls += ' r-' + okClass(worst === 1 ? 1 : best <= 0 ? 0 : 0.5);
      st = rs.map(function (x) { return (x.ok === 1 ? '✅ ' : x.ok === 0.5 ? '🟠 ' : '❌ ') + esc(x.name) + (x.ms != null ? ' · ' + sec1(x.ms) : ' · pas de réponse'); }).join('<br>');
      var first = rs[0];
      extra = '<div class="ans"><b>' + esc(q.q) + '</b></div>'
        + rs.filter(function (x, i, a) { return a.findIndex(function (y) { return y.opt === x.opt; }) === i; }).map(function (x) {
            return '<div class="ans">→ ' + esc(x.text || 'Pas de réponse') + '</div><div class="fb">' + esc(x.fb) + '</div>';
          }).join('')
        + (worst < 1 && first.goodText ? '<div class="fb" style="color:#86EFAC">Bonne réponse : ' + esc(first.goodText) + '</div>' : '');
    }
    var oc = obsOf(r.id).length;
    return '<div class="' + cls + '" style="--rc:' + r.couleur + '"><div class="rn">' + esc(r.nom) + '</div><div class="rp">' + pids.map(function (p) { return esc(H.players[p].name); }).join(', ') + (oc ? ' <span class="mut">+ ' + oc + ' obs.</span>' : '') + '</div><div class="st">' + st + '</div>' + extra + '</div>';
  }).join('');
}
function ansCountTxt() { var e = H.nodeId ? expectedPids() : []; return e.filter(function (p) { return H.answers[p]; }).length + ' / ' + e.length + ' réponses'; }
function renderRoles() {
  var el = document.getElementById('roles'); if (el && H.phase === 'question') el.innerHTML = rolesHtml();
  var ac = document.getElementById('ansCount'); if (ac) ac.textContent = ansCountTxt();
}

function debriefHtml() {
  var fin = H.scen.fins[H.fin] || { titre: 'Fin', texte: '' }, g = gravInfo(H.gravite), total = H.endedAt - H.startedAt;
  // courbe de gravité
  var pts = [H.scen.graviteInitiale].concat(H.history.map(function (x) { return x.apres; }));
  var W = 600, Hh = 180, step = W / Math.max(1, pts.length - 1);
  var path = pts.map(function (v, i) { return (i ? 'L' : 'M') + (i * step).toFixed(1) + ',' + (Hh - v / 100 * Hh).toFixed(1); }).join(' ');
  var svg = '<svg viewBox="-70 -10 ' + (W + 90) + ' ' + (Hh + 40) + '" width="100%" role="img" aria-label="Évolution de la situation">'
    + [25, 50, 75].map(function (v) { return '<line x1="0" x2="' + W + '" y1="' + (Hh - v / 100 * Hh) + '" y2="' + (Hh - v / 100 * Hh) + '" stroke="#24466E" stroke-dasharray="4 4"/>'; }).join('')
    + '<path d="' + path + '" fill="none" stroke="#14B8A6" stroke-width="3"/>'
    + pts.map(function (v, i) { return '<circle cx="' + i * step + '" cy="' + (Hh - v / 100 * Hh) + '" r="5" fill="' + gravInfo(v).col + '"/>'; }).join('')
    + pts.map(function (v, i) { return '<text x="' + i * step + '" y="' + (Hh + 22) + '" fill="#94A3B8" font-size="12" text-anchor="middle">' + (i ? H.history[i - 1].heure : 'Départ') + '</text>'; }).join('')
    + '<text x="-8" y="6" fill="#94A3B8" font-size="11" text-anchor="end">critique</text><text x="-8" y="' + Hh + '" fill="#94A3B8" font-size="11" text-anchor="end">maîtrisé</text>'
    + '</svg>';
  // classement
  var stats = H.order.map(function (pid) {
    var all = []; H.history.forEach(function (st) { st.results.forEach(function (r) { if (r.pid === pid) all.push(r); }); });
    var answered = all.filter(function (r) { return r.ms != null; });
    return { pid: pid, p: H.players[pid], n: all.length, good: all.filter(function (r) { return r.ok === 1; }).length, avg: answered.length ? answered.reduce(function (s, r) { return s + r.ms; }, 0) / answered.length : null };
  }).sort(function (a, b) { return b.p.score - a.p.score; });
  // points à retravailler
  var rework = [];
  H.history.forEach(function (st) { st.results.forEach(function (r) { if (r.ok !== 1) rework.push({ st: st, r: r }); }); });

  return '<div class="debrief">'
    + '<div class="card full"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:56px">' + (ICONS[fin.icone] || '✅') + '</div>'
    + '<div style="flex:1;min-width:260px"><h2 style="margin:0 0 6px;font-size:30px">' + esc(fin.titre) + '</h2><p style="margin:0;font-size:18px;color:#CBD5E1">' + esc(fin.texte) + '</p></div>'
    + '<div><div class="mut" style="font-size:12px;text-transform:uppercase">Situation finale</div><div style="font-size:28px;font-weight:900;color:' + g.col + '">' + g.lab + '</div><div class="mut">Durée de l\'exercice : ' + mmss(total) + '</div></div></div></div>'
    + '<div class="card"><h3>Évolution de la situation</h3>' + svg + '</div>'
    + '<div class="card"><h3>' + (isRetro() ? '★ HIGH SCORES ★' : 'Classement') + '</h3><table class="t"><tr><th>#</th><th>Participant</th><th>Rôle</th><th>Points</th><th>Bonnes</th><th>Temps moyen</th></tr>'
    + stats.map(function (s, i) { var r = roleById(s.p.role); return '<tr><td>' + (i + 1) + '</td><td>' + esc(s.p.name) + '</td><td><span style="color:' + r.couleur + '">' + esc(r.court) + (s.p.obs ? ' (obs.)' : '') + '</span></td><td><b>' + s.p.score + '</b></td><td>' + s.good + '/' + s.n + '</td><td>' + (s.avg != null ? sec1(s.avg) : '—') + '</td></tr>'; }).join('')
    + '</table></div>'
    + '<div class="card full"><h3>Bilan par rôle</h3><table class="t"><tr><th>Rôle</th><th>Titulaire(s)</th><th>Bonnes réponses</th><th>Temps moyen</th><th>Sans réponse</th><th>Appréciation</th></tr>'
    + H.scen.roles.map(function (r) {
        var rs = []; H.history.forEach(function (st) { st.results.forEach(function (x) { if (x.role === r.id && !x.obs) rs.push(x); }); });
        var names = playersOf(r.id).map(function (pid) { return esc(H.players[pid].name); }).join(', ');
        if (!names) return '<tr><td><span style="color:' + r.couleur + '">' + esc(r.nom) + '</span></td><td colspan="5"><span class="tag ko">Rôle non tenu</span> — ses missions n\'ont été assurées par personne.</td></tr>';
        var good = rs.filter(function (x) { return x.ok === 1; }).length, none = rs.filter(function (x) { return x.ok == null; }).length;
        var ans = rs.filter(function (x) { return x.ms != null; }), avg = ans.length ? ans.reduce(function (a, x) { return a + x.ms; }, 0) / ans.length : null;
        var pct = rs.length ? good / rs.length : 0;
        var tag = pct >= 0.8 ? '<span class="tag ok">Rôle maîtrisé</span>' : pct >= 0.5 ? '<span class="tag mid">À consolider</span>' : '<span class="tag ko">À retravailler</span>';
        return '<tr><td><span style="color:' + r.couleur + ';font-weight:700">' + esc(r.nom) + '</span></td><td>' + names + '</td><td>' + good + ' / ' + rs.length + '</td><td>' + (avg != null ? sec1(avg) : '—') + '</td><td>' + none + '</td><td>' + tag + '</td></tr>';
      }).join('') + '</table></div>'
    + '<div class="card full"><h3>Déroulé et temps de réaction</h3><table class="t"><tr><th>Heure</th><th>Étape</th><th>Durée</th><th>Réponses</th><th>Situation</th></tr>'
    + H.history.map(function (st) {
        var ok = st.results.filter(function (r) { return r.ok === 1; }).length;
        return '<tr><td>' + st.heure + '</td><td>' + esc(st.titre) + '</td><td>' + sec1(st.ms) + '</td><td>' + ok + '/' + st.results.length + ' bonnes</td><td>' + gravInfo(st.avant).lab + ' → <b style="color:' + gravInfo(st.apres).col + '">' + gravInfo(st.apres).lab + '</b></td></tr>';
      }).join('') + '</table></div>'
    + '<div class="card full"><h3>Points à retravailler (' + rework.length + ')</h3>'
    + (rework.length ? '<ul class="rework">' + rework.map(function (x) {
        var r = roleById(x.r.role);
        return '<li><span class="tag ' + (x.r.ok == null ? 'ko' : okClass(x.r.ok)) + '">' + (x.r.ok == null ? 'Sans réponse' : okLabel(x.r.ok)) + '</span> <b>' + esc(x.st.titre) + ' · ' + esc(r.court) + ' (' + esc(x.r.name) + ')</b><br>'
          + esc(x.r.q) + '<br><span class="mut">Réponse : ' + esc(x.r.text || '—') + '</span><br><span class="good">Attendu : ' + esc(x.r.goodText) + '</span> <span class="mut">— ' + esc(x.r.goodFb) + '</span></li>';
      }).join('') + '</ul>' : '<p>Aucune erreur : excellent travail d\'équipe.</p>')
    + '<p class="legal">Ce jeu complète, sans les remplacer, les exercices pratiques d\'évacuation, à organiser au moins une fois par an (Code du bien-être au travail, art. III.3-26 §2), et la formation des membres du SLCI.</p></div>'
    + '<div class="controls full" style="position:static"><button class="btn ghost" id="bPrint">Imprimer / PDF</button><button class="btn ghost" id="bAgain">Rejouer avec les mêmes participants</button><button class="btn blue" id="bNew">Nouvelle partie</button></div>'
    + '</div>';
}

function bindHost() {
  var on = function (id, fn) { var el = document.getElementById(id); if (el) el.onclick = fn; };
  on('bStart', function () {
    var vac = emptyRoles();
    if (vac.length && !window.confirm('Rôles non pourvus : ' + vac.map(function (r) { return r.nom; }).join(', ') + '.\n\nCes rôles ne seront pas joués. Démarrer quand même ?')) return;
    startGame();
  });
  var sm = document.getElementById('selMax');
  if (sm) sm.onchange = function () { H.maxPerRole = +sm.value; rebalance(); save(); renderHost(); broadcast(); };
  on('bFirst', function () { startNode(H.scen.debut); });
  on('bClose', reveal);
  on('bFs', toggleFs);
  on('bSnd', function () { SND.setOn(!SND.isOn()); var b = document.getElementById('bSnd'); if (b) b.textContent = SND.isOn() ? '🔊 Son' : '🔇 Muet'; if (SND.isOn() && H.phase === 'question') SND.startMusic(); });
  on('bStyleR', function () { H.style = 'retro'; save(); renderHost(); broadcast(); });
  on('bStyleC', function () { H.style = 'classique'; save(); renderHost(); broadcast(); });
  on('bSkip', beginQuestion);
  var v = document.getElementById('nodeVideo');
  if (v) { v.onended = beginQuestion; v.onerror = beginQuestion; var pr = v.play(); if (pr && pr.catch) pr.catch(function () { v.muted = true; v.play().catch(function () {}); }); }
  on('bNext', goNext);
  on('bDebrief', function () { H.phase = 'end'; save(); renderHost(); broadcast(); });
  on('bBot', function () { H.botN++; addPlayer('bot-' + H.botN, 'Virtuel ' + H.botN, true); save(); renderHost(); broadcast(); });
  on('bPrint', function () { window.print(); });
  on('bAgain', resetGame);
  on('bRestart', function () {
    if (window.confirm('Recommencer la partie depuis le début ?\n\nLes scores, le chrono et la situation sont remis à zéro. Les participants restent connectés.')) resetGame();
  });
  on('bNew', function () { localStorage.removeItem('slci-host-' + H.code); location.href = baseUrl(); });
  on('bExp', function () {
    var b = new Blob([JSON.stringify(H.scen, null, 2)], { type: 'application/json' }), a = document.createElement('a');
    a.href = URL.createObjectURL(b); a.download = 'scenario-' + H.scen.id + '.json'; a.click();
  });
  var imp = document.getElementById('bImp');
  if (imp) imp.onchange = function () {
    var f = imp.files[0]; if (!f) return;
    f.text().then(function (txt) {
      var s = JSON.parse(txt), err = validateScenario(s);
      if (err) return alertBox('Scénario invalide : ' + err);
      H.scen = s; H.gravite = s.graviteInitiale;
      H.order.forEach(function (pid) { if (!roleById(H.players[pid].role)) H.players[pid].role = s.roles[0].id; });
      save(); renderHost(); broadcast();
    }).catch(function () { alertBox('Fichier JSON illisible.'); });
  };
  app.querySelectorAll('[data-role]').forEach(function (sel) { sel.onchange = function () {
    var p = H.players[sel.dataset.role];
    if (sel.value.indexOf('obs:') === 0) p.obs = true; else { p.role = sel.value; p.obs = false; }
    save(); renderHost(); broadcast(); }; });
  app.querySelectorAll('[data-kick]').forEach(function (b) { b.onclick = function () { var pid = b.dataset.kick; delete H.players[pid]; H.order = H.order.filter(function (p) { return p !== pid; }); save(); renderHost(); broadcast(); }; });
}
function resetGame() {
  botTimers.forEach(clearTimeout); botTimers = [];
  SND.stopMusic();
  H.phase = 'lobby'; H.history = []; H.nodeId = null; H.fin = null; H.nextId = null; H.answers = {};
  H.gravite = H.scen.graviteInitiale; H.lastDelta = 0; H.startedAt = 0; H.endedAt = 0; H.sceneState = null;
  H.order.forEach(function (p) { H.players[p].score = 0; });
  H.round = (H.round || 0) + 1;
  if (window.SLCI_SCENE) SLCI_SCENE.reset();
  save(); renderHost(); broadcast();
}
function rebalance() {
  // applique le plafond de titulaires : les titulaires en trop deviennent observateurs, les observateurs comblent les places libres
  H.scen.roles.forEach(function (r) { var a = playersOf(r.id); a.slice(maxPerRole()).forEach(function (pid) { H.players[pid].obs = true; }); });
  H.order.forEach(function (pid) { var p = H.players[pid]; if (!p.obs) return; var a = autoRole(); if (!a.obs) { p.role = a.role; p.obs = false; } });
}
function toggleFs() {
  try {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.documentElement.requestFullscreen();
  } catch (e) {}
}
document.addEventListener('keydown', function (e) {
  if (H && (e.key === 'f' || e.key === 'F') && !/INPUT|TEXTAREA|SELECT/.test((e.target || {}).tagName || '')) toggleFs();
});
function validateScenario(s) {
  if (!s || !Array.isArray(s.roles) || !s.roles.length) return 'aucun rôle';
  if (!s.noeuds || !s.noeuds[s.debut]) return 'nœud de départ introuvable';
  if (!s.fins) return 'aucune fin';
  for (var id in s.noeuds) {
    var n = s.noeuds[id], targets = typeof n.suite === 'string' ? [n.suite] : (n.suite || []).map(function (r) { return r.va; });
    if (!targets.length) return 'le nœud « ' + id + ' » n\'a pas de suite';
    for (var i = 0; i < targets.length; i++) {
      var t = targets[i];
      if (t.indexOf('fin:') === 0 ? !s.fins[t.slice(4)] : !s.noeuds[t]) return 'suite « ' + t + ' » introuvable (nœud ' + id + ')';
    }
  }
  return null;
}

/* =====================================================================
   TÉLÉPHONE (JOUEUR)
   ===================================================================== */
var P = { code: null, pid: null, name: null, st: null, net: null, picked: {}, localEnds: 0, joined: false };

function startPlayer(code, name) {
  // identifiant propre à l'onglet (sessionStorage) : survit à un rechargement, et deux onglets = deux joueurs
  var pid = null; try { pid = sessionStorage.getItem('slci-pid'); } catch (e) {}
  if (!pid) { pid = 'p-' + uid(10); try { sessionStorage.setItem('slci-pid', pid); } catch (e) {} }
  lsSet('slci-me', { name: name });
  P.code = code; P.pid = pid; P.name = name;
  history.replaceState(null, '', baseUrl() + '?join=' + code + '&play=1');
  P.net = connect(code, onPlayerMsg);
  var hello = function () { if (!P.joined) P.net.send({ t: 'join', pid: P.pid, name: P.name }); };
  hello(); setInterval(hello, 3000);
  setInterval(playerTick, 250);
  renderPlayer();
}
function onPlayerMsg(m) {
  if (!m || m.t !== 'state' || m.code !== P.code) return;
  var prev = P.st; P.st = m;
  if ((m.round || 0) !== (P.round || 0)) { P.round = m.round || 0; P.picked = {}; P.sfxNode = null; prev = null; }
  var me = m.players.filter(function (p) { return p.pid === P.pid; })[0];
  P.joined = !!me;
  if (m.phase === 'question') P.localEnds = Date.now() + m.remaining;
  // re-rendre seulement si la vue change (évite de perdre le geste en cours)
  var key = function (s) { if (!s) return ''; var mm = s.players.filter(function (p) { return p.pid === P.pid; })[0]; return [s.phase, s.node && s.node.id, mm && mm.role, mm && mm.obs, mm && mm.score, s.answered.indexOf(P.pid) >= 0, !!mm, (s.ready || []).indexOf(P.pid) >= 0].join('|'); };
  if (key(prev) !== key(m)) renderPlayer();
  // renvoyer la réponse si l'écran de salle ne l'a pas reçue
  if (m.phase === 'question' && P.picked[m.node.id] != null && m.answered.indexOf(P.pid) < 0) P.net.send({ t: 'answer', pid: P.pid, node: m.node.id, opt: P.picked[m.node.id] });
}
function playerTick() {
  var bar = document.querySelector('[data-tb]'); if (!bar || !P.st || P.st.phase !== 'question') return;
  var left = Math.max(0, P.localEnds - Date.now()), pct = left / (P.st.duree * 1000) * 100;
  bar.firstChild.style.width = pct + '%';
  bar.className = 'timebar' + (left < 6000 ? ' urgent' : left < 15000 ? ' warn' : '');
  var t = document.querySelector('[data-tl]'); if (t) t.textContent = Math.ceil(left / 1000) + ' s';
}
function goHtml(role) {
  return '<div class="go-box"><div class="go-av">' + (window.SLCI_SCENE ? SLCI_SCENE.avatar({ seed: P.name, vest: role.couleur, role: role.id, mood: 'ko', size: 90 }) : '') + '</div>'
    + '<div class="go-t">GAME OVER</div><div class="go-s">… mais l\'équipe continue !</div></div>';
}
function renderPlayer() {
  var s = P.st, me = s ? s.players.filter(function (p) { return p.pid === P.pid; })[0] : null;
  var retroP = !s || (s.style || 'retro') === 'retro';
  var role = me && s.roles.filter(function (r) { return r.id === me.role; })[0];
  var mood = null;
  if (s && s.phase === 'reveal' && s.reveal && s.reveal[P.pid]) { var rr = s.reveal[P.pid]; mood = rr.opt == null ? 'ko' : rr.ok === 1 ? 'ok' : rr.ok === 0.5 ? 'mid' : 'ko'; }
  var av = role && window.SLCI_SCENE ? SLCI_SCENE.avatar({ seed: P.name, vest: role.couleur, role: role.id, mood: mood, size: 30 }) : '';
  var top = '<div class="ph-top" style="--rc:' + (role ? role.couleur : '#14B8A6') + '">' + av + '<span class="nm">' + esc(P.name) + '</span>' + (role ? '<span class="rl">' + (me.obs ? '👁 Obs. · ' + esc(role.court || role.nom) : esc(role.nom)) + '</span>' : '') + '<span class="sc">' + (me ? me.score : 0) + ' pts</span></div>';
  var b = '';
  if (!s || !me) {
    b = '<div class="big-ic">📡</div><h2 class="center">Connexion à la partie ' + esc(P.code) + '…</h2><p class="center mut">Vérifiez que le code correspond à celui de l\'écran de salle.</p>'
      + (s && s.phase === 'end' ? '<p class="center">Cette partie est terminée.</p>' : '')
      + '<button class="btn ghost" id="pBack">Changer de code</button>';
  } else if (s.phase === 'lobby' || s.phase === 'intro') {
    var isReady = (s.ready || []).indexOf(P.pid) >= 0;
    b = '<h2>' + (me.obs ? 'Vous êtes observateur' : 'Votre rôle') + '</h2><div class="center">' + (window.SLCI_SCENE ? SLCI_SCENE.avatar({ seed: P.name, vest: role.couleur, role: role.id, size: 96 }) : '') + '</div>'
      + '<div class="rolecard" style="--rc:' + role.couleur + '"><div class="n">' + esc(role.nom) + '</div><p>' + esc(role.mission) + '</p>'
      + '<ul class="fiche">' + (role.fiche || []).map(function (f) { return '<li>' + esc(f) + '</li>'; }).join('') + '</ul>'
      + (me.obs ? '<p class="obs-note">Vous suivez ce rôle et répondez à sa place : vos réponses comptent pour votre score, mais seules celles du titulaire font évoluer la situation.</p>' : '') + '</div>'
      + (isReady ? '<div class="res ok"><div class="h">Prêt ✔</div><div class="pts">' + (s.phase === 'lobby' ? 'Attendez le démarrage' : 'Attendez le lancement de la première étape') + '</div></div>'
                 : '<button class="btn big blue" id="pReady">J\'ai compris mon rôle ✔</button>')
      + '<p class="center mut">' + (s.phase === 'lobby' ? 'L\'animateur peut encore changer votre rôle.' : 'Regardez l\'écran de salle : la situation de départ est présentée.') + '</p>';
  } else if (s.phase === 'video') {
    b = '<div class="big-ic">📺</div><h2 class="center">' + esc(s.node.heure + ' · ' + s.node.titre) + '</h2><p class="center mut">Regardez la vidéo sur l\'écran de salle. Les questions arrivent juste après.</p>';
  } else if (s.phase === 'question') {
    var q = s.node.questions[me.role], picked = P.picked[s.node.id], sent = s.answered.indexOf(P.pid) >= 0;
    b = '<div class="timebar" data-tb><div style="width:100%"></div></div><div class="mut" style="display:flex;justify-content:space-between"><span>' + esc(s.node.heure) + ' · ' + esc(s.node.titre) + '</span><span data-tl></span></div>'
      + '<div class="situ">' + esc(s.node.recit) + '</div>';
    if (!q) b += '<div class="rolecard" style="--rc:' + role.couleur + '"><div class="n">À vous d\'observer</div><p>' + esc(s.node.info[me.role] || 'Pas de décision à prendre pour votre rôle à cette étape. Suivez la situation sur l\'écran de salle.') + '</p></div>';
    else if (sent || picked != null) b += '<div class="q">' + esc(q.q) + '</div><div class="opt sel">' + esc(q.options[picked != null ? picked : 0]) + '</div><p class="center mut">' + (sent ? 'Réponse enregistrée ✔ En attente des autres rôles…' : 'Envoi…') + '</p>';
    else b += '<div class="q">' + esc(q.q) + '</div>' + q.options.map(function (o, i) { return '<button class="opt" data-opt="' + i + '">' + esc(o) + '</button>'; }).join('');
  } else if (s.phase === 'reveal') {
    var r = s.reveal && s.reveal[P.pid], q2 = s.node.questions[me.role];
    if (!q2) b = '<div class="big-ic">👀</div><h2 class="center">Résultat sur l\'écran de salle</h2>';
    else if (!r || r.opt == null) b = (retroP ? goHtml(role) : '') + '<div class="res ko"><div class="h">⏱ Temps écoulé</div><div class="pts">0 point</div></div><div class="situ">' + esc(r ? r.fb : '') + '</div><div class="situ"><b>Attendu :</b> ' + esc(r ? r.good : '') + '</div>';
    else b = (retroP && r.ok === 0 ? goHtml(role) : '') + '<div class="res ' + okClass(r.ok) + '"><div class="h">' + (r.ok === 1 ? '✅ ' : r.ok === 0.5 ? '🟠 ' : '❌ ') + okLabel(r.ok) + '</div><div class="pts">+' + r.points + ' points</div></div>'
      + '<div class="opt ' + (r.ok === 1 ? 'good' : 'bad') + '">' + esc(q2.options[r.opt]) + '</div><div class="situ">' + esc(r.fb) + '</div>'
      + (r.ok !== 1 ? '<div class="situ"><b>Attendu :</b> ' + esc(r.good) + '</div>' : '');
    b += '<p class="center mut">La suite arrive sur l\'écran de salle…</p>';
  } else if (s.phase === 'finale') {
    b = (s.finKind === 'echec' ? goHtml(role) : '<div class="center">' + (window.SLCI_SCENE ? SLCI_SCENE.avatar({ seed: P.name, vest: role.couleur, role: role.id, mood: 'ok', size: 110 }) : '') + '</div><div class="win-t">MISSION ACCOMPLIE !</div>')
      + '<h2 class="center">' + esc(s.fin ? s.fin.titre : '') + '</h2><p class="center mut">Regardez l\'écran de salle.</p>';
  } else if (s.phase === 'end') {
    var rank = s.players.slice().sort(function (a, c) { return c.score - a.score; }).findIndex(function (p) { return p.pid === P.pid; }) + 1;
    b = '<div class="big-ic">🏁</div><h2 class="center">' + esc(s.fin ? s.fin.titre : 'Fin de l\'exercice') + '</h2>'
      + '<div class="res ok"><div class="h">' + me.score + ' points</div><div class="pts">' + rank + (rank === 1 ? 'er' : 'e') + ' sur ' + s.players.length + '</div></div>'
      + '<p class="center mut">Le débriefing est affiché sur l\'écran de salle.</p>';
  }
  document.body.classList.toggle('retro', !s || (s.style || 'retro') === 'retro');
  if (s && s.phase === 'reveal' && s.node && P.sfxNode !== s.node.id) {
    P.sfxNode = s.node.id; var mine = s.reveal && s.reveal[P.pid];
    if (mine) SND.sfx(mine.ok === 1 ? 'bon' : retroP && (mine.ok === 0 || mine.opt == null) ? 'chute' : 'mauvais');
  }
  app.innerHTML = (LIVE ? '' : '<div class="banner">Mode démo</div>') + '<div class="ph">' + top + '<div class="ph-body">' + b + '</div></div>';
  app.querySelectorAll('[data-opt]').forEach(function (btn) {
    btn.onclick = function () {
      var i = +btn.dataset.opt; P.picked[s.node.id] = i; SND.sfx('reponse');
      P.net.send({ t: 'answer', pid: P.pid, node: s.node.id, opt: i });
      renderPlayer();
    };
  });
  var back = document.getElementById('pBack'); if (back) back.onclick = function () { location.href = baseUrl(); };
  var rdy = document.getElementById('pReady'); if (rdy) rdy.onclick = function () { P.net.send({ t: 'ready', pid: P.pid }); rdy.disabled = true; rdy.textContent = 'Envoi…'; };
  playerTick();
}

/* ---------- démarrage ---------- */
(function boot() {
  var p = params();
  if (p.get('host')) {
    var saved = lsGet('slci-host-' + p.get('host').toUpperCase());
    if (saved) {
      // retrouver le scénario d'origine s'il fait partie des scénarios fournis
      return startHost(null, saved);
    }
    history.replaceState(null, '', baseUrl());
  }
  if (p.get('join') && p.get('play')) {
    var me = lsGet('slci-me');
    if (me && me.name) return startPlayer(p.get('join').toUpperCase(), me.name);
  }
  renderHome();
})();

})();
