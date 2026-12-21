/* Dragon Arena — schermate, disegni, comandi e suoni. Il motore della partita è in sim.js, i disegni dei cattivi in ng.js (gli stessi di Dragon War). */
(() => {
'use strict';
const A = window.ARENA, HE = A.HEROES, $ = id => document.getElementById(id), TAU = Math.PI * 2;
const QS = new URLSearchParams(location.search), DEMO = QS.has('demo'), FAST = QS.has('fast');

// ================= salvataggio (solo su questo telefono, con chiavi sue: Dragon War non viene toccato) =================
const SKEY = 'dwa_save', SET0 = { mus: .7, sfx: 1, vib: true, fps: false, diff: 'normale', q: 'auto', qAuto: 1 };   // si parte un filo sotto la risoluzione piena: se il telefono va bene, sale da sola
function loadSave() { try { const o = JSON.parse(localStorage.getItem(SKEY) || 'null'); return o && typeof o === 'object' ? o : {}; } catch (e) { return {}; } }
const save = Object.assign({ v: 1, trophies: 0, pick: 'lupo', abil: 'cura', games: 0, wins: 0, tut: 0 }, loadSave());
save.set = Object.assign({}, SET0, save.set || {});
if (!HE[save.pick]) save.pick = 'lupo'; if (!A.ABILITIES[save.abil]) save.abil = 'cura'; if (!A.DIFF[save.set.diff]) save.set.diff = 'normale';
const persist = () => { try { localStorage.setItem(SKEY, JSON.stringify(save)); } catch (e) {} };

// ================= suoni (gli stessi file CC0 di Dragon War) =================
const SND = { ctx: null, g: null, buf: {}, vbuf: {}, last: {}, mus: null, want: null, unlocked: false };
const SFX = ['hit1', 'hit2', 'hit3', 'hitbig', 'wall1', 'wall2', 'die', 'magic1', 'magic2', 'fire', 'coins1', 'gem', 'vroar2', 'vbeast2', 'fall'];
const MUS = { menu: '../audio/mus_menu.mp3', battle: '../audio/mus_w8.mp3' };
function sndUnlock() {
  if (SND.ctx) { if (SND.ctx.state === 'suspended') SND.ctx.resume().catch(() => {}); musicPlay(); return; }
  try { SND.ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
  SND.g = SND.ctx.createGain(); SND.g.gain.value = 1.4 * save.set.sfx; SND.g.connect(SND.ctx.destination);
  const load = (url, put) => fetch(url).then(r => r.ok ? r.arrayBuffer() : Promise.reject()).then(a => SND.ctx.decodeAudioData(a)).then(put).catch(() => {});
  const Q = SFX.map(n => ['../audio/' + n + '.mp3', b => { SND.buf[n] = b; }]).concat([...new Set(A.HERO_IDS.map(k => HE[k].voice || k))].map(k => ['../audio/v_' + k + '.mp3', b => { SND.vbuf[k] = b; }]));
  const go = () => { const j = Q.shift(); if (j) load(j[0], j[1]).finally(() => setTimeout(go, 30)); };
  go(); go(); musicPlay();
}
for (const ev of ['pointerdown', 'keydown', 'touchend']) addEventListener(ev, sndUnlock, { capture: true, passive: true });
function sfx(n, o = {}) {
  const buf = o.voice ? SND.vbuf[n] : SND.buf[n]; if (!SND.ctx || !buf || document.hidden || !save.set.sfx) return;
  const now = SND.ctx.currentTime, key = o.key || n; if (o.gap && SND.last[key] != null && now - SND.last[key] < o.gap) return; SND.last[key] = now;
  const src = SND.ctx.createBufferSource(), g = SND.ctx.createGain(); src.buffer = buf; src.playbackRate.value = (o.rate || 1) * (1 + (Math.random() - .5) * (o.vary ?? .12)); g.gain.value = o.vol ?? 1;
  src.connect(g); g.connect(SND.g); src.start();
}
function tone(seq, type = 'triangle', vol = .1) {
  if (!SND.ctx || document.hidden || !save.set.sfx) return; const t0 = SND.ctx.currentTime + .01;
  for (const [f, d, at = 0] of seq) { const o = SND.ctx.createOscillator(), g = SND.ctx.createGain(); o.type = type; o.frequency.value = f;
    g.gain.setValueAtTime(0, t0 + at); g.gain.linearRampToValueAtTime(vol, t0 + at + .012); g.gain.exponentialRampToValueAtTime(.0008, t0 + at + d); o.connect(g); g.connect(SND.g); o.start(t0 + at); o.stop(t0 + at + d + .05); }
}
const UIS = { click: () => tone([[880, .05]], 'triangle', .14), back: () => tone([[660, .05], [440, .09, .05]], 'triangle', .15), go: () => tone([[523, .05], [784, .1, .045]], 'triangle', .15),
  win: () => tone([[523, .14], [523, .1, .15], [523, .1, .26], [659, .3, .37], [587, .14, .7], [659, .14, .85], [784, .7, 1]], 'square', .06),
  lose: () => tone([[392, .32], [370, .32, .32], [349, .32, .64], [330, .9, .96]], 'triangle', .11), beep: () => tone([[660, .09]], 'square', .06), gobeep: () => tone([[990, .25]], 'square', .07),
  horn: () => tone([[196, .35], [262, .6, .3]], 'sawtooth', .045), swish: () => tone([[300, .05], [180, .07, .03]], 'triangle', .07), pop: () => tone([[170, .04], [110, .06, .02]], 'square', .06), egg: () => tone([[1047, .06], [1568, .12, .05]], 'triangle', .07) };
function musicPlay() {
  const want = SND.want; if (!want || !save.set.mus || document.hidden) { if (SND.mus) SND.mus.pause(); return; }
  if (!SND.mus || SND.mus._k !== want) { if (SND.mus) SND.mus.pause(); SND.mus = new Audio(MUS[want]); SND.mus._k = want; SND.mus.loop = true; }
  SND.mus.volume = Math.min(1, .32 * save.set.mus); const p = SND.mus.play(); if (p && p.catch) p.catch(() => {});
}
function music(k) { SND.want = k; musicPlay(); }
document.addEventListener('visibilitychange', () => { musicPlay(); if (document.hidden && match && !match.paused && !match.S.over) pauseMatch(); });
const vib = ms => { if (save.set.vib && navigator.vibrate && (!navigator.userActivation || navigator.userActivation.hasBeenActive) && !DEMO) try { navigator.vibrate(ms); } catch (e) {} };

// ================= tela e misure =================
const cv = $('cv'), g = cv.getContext('2d', { alpha: false });
let VW = 0, VH = 0, DPR = 1, RES = 1, TS = 40, SAFE = { t: 0, r: 0, b: 0, l: 0 };
const QLV = [1, .82, .68, .55];
const qNow = () => save.set.q === 'auto' ? QLV[Math.min(QLV.length - 1, save.set.qAuto | 0)] : save.set.q === 'alta' ? 1 : save.set.q === 'media' ? .75 : .55;
const probe = document.createElement('div'); probe.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;padding:env(safe-area-inset-top,0px) env(safe-area-inset-right,0px) env(safe-area-inset-bottom,0px) env(safe-area-inset-left,0px)'; document.body.appendChild(probe);
function resize() {
  VW = innerWidth; VH = innerHeight; DPR = Math.min(window.devicePixelRatio || 1, 2); RES = DPR * qNow();
  const w = Math.max(1, Math.round(VW * RES)), h = Math.max(1, Math.round(VH * RES)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  const cs = getComputedStyle(probe); SAFE = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
  TS = Math.max(18, Math.min((VW - SAFE.l - SAFE.r) / 20.5, VH / 9.6));   // tutta la larghezza dell'arena e circa 10 righe in altezza
  layoutHud(); if (match) match.bgKey = '';
}
addEventListener('resize', resize); addEventListener('orientationchange', () => setTimeout(resize, 120));

// ================= disegni dei cattivi (motore NG di Dragon War) =================
const NGH = k => (typeof NG_H !== 'undefined' && NG_H[k]) || 110;
function drawHero(c, k, x, y, hPx, o, flip) {          // i piedi in x,y; alto hPx pixel
  const s = hPx / NGH(k); c.save(); c.translate(x, y); c.scale(flip ? -s : s, s); try { NG.draw(k, c, o); } catch (e) {} c.restore();
}
function armOf(t) { return t < .1 ? 1.3 : t < .28 ? 1.3 * (1 - (t - .1) / .18) : 0; }   // il colpo: subito il braccio avanti, poi torna giù
const PREP = [];                                         // disegni da preparare prima che servano (durante il 3-2-1)
function prepHero(k, hPx) {
  for (let f = 0; f < 10; f++) PREP.push([k, hPx, { walking: true, ph: f / 10 * TAU + .01, t: 0, id: 1 }]);
  for (let f = 0; f < 12; f++) PREP.push([k, hPx, { walking: false, t: f * .2 + .01, id: 1 }]);
  for (let t = 0; t < .3; t += .02) PREP.push([k, hPx, { walking: false, arm: armOf(t), t: 0, id: 1 }]);
}
const prepCv = document.createElement('canvas'); prepCv.width = prepCv.height = 4; const prepG = prepCv.getContext('2d');
function prepRun(ms) {                                   // ne prepara finché c'è tempo, poi lascia il resto al prossimo fotogramma
  const t0 = performance.now(); let n = 0;
  while (PREP.length && performance.now() - t0 < ms) { const [k, hPx, o] = PREP.shift(); NG.sprFree(); prepG.setTransform(1, 0, 0, 1, 0, 0); drawHero(prepG, k, 2, 2, hPx * RES, o, false); n++; }
  return n;
}

// ================= schermate =================
const SCR = ['sHome', 'sPick', 'sHelp', 'sSet', 'sPause', 'sEnd'];
let scrBack = 'sHome';
function show(id) { for (const s of SCR) $(s).hidden = s !== id; if (id && (!navigator.userActivation || navigator.userActivation.hasBeenActive)) { const f = $(id).querySelector('button'); if (f && !matchMedia('(pointer:coarse)').matches) f.focus({ preventScroll: true }); } }   // il fuoco sul primo tasto (tastiera) solo dopo che l'utente ha toccato qualcosa
function homeFill() {
  $('trofN').textContent = save.trophies; $('heroNm').textContent = HE[save.pick].name; $('heroRl').textContent = HE[save.pick].role + ' · ' + A.RARITY[HE[save.pick].rar].name + ' · ' + A.ABILITIES[save.abil].name;
  $('recTxt').textContent = save.games ? `Partite ${save.games} · vinte ${save.wins}` : 'Battaglie 3 contro 3 tra i cattivi delle fiabe';
}
function goHome() { show('sHome'); homeFill(); music('menu'); document.body.classList.remove('match'); }
$('bPlay').onclick = () => { UIS.go(); startMatch(); };
$('bPick').onclick = () => { UIS.click(); pickOpen(); };
$('bHelp').onclick = () => { UIS.click(); show('sHelp'); };
$('bSet').onclick = () => { UIS.click(); scrBack = 'sHome'; setOpen(); };
$('helpBack').onclick = $('pickBack').onclick = () => { UIS.back(); goHome(); };
$('setBack').onclick = () => { UIS.back(); if (scrBack === 'sPause') show('sPause'); else goHome(); };

// anteprima animata del cattivo scelto nel menu
const heroCv = $('heroCv'), heroG = heroCv.getContext('2d');
let heroT = 0;
function heroTick(now) {
  if ($('sHome').hidden) return;
  if (now - heroT < 33) return; heroT = now;          // 30 al secondo bastano per un cattivo che respira
  heroG.setTransform(1, 0, 0, 1, 0, 0); heroG.clearRect(0, 0, heroCv.width, heroCv.height);
  heroG.save(); heroG.translate(230, 360); heroG.scale(1, .32); const gr = heroG.createRadialGradient(0, 0, 10, 0, 0, 200); gr.addColorStop(0, 'rgba(255,211,90,.45)'); gr.addColorStop(1, 'rgba(255,211,90,0)'); heroG.fillStyle = gr; heroG.beginPath(); heroG.arc(0, 0, 200, 0, TAU); heroG.fill(); heroG.restore();   // una pozza di luce sotto i piedi
  heroG.fillStyle = 'rgba(0,0,0,.35)'; heroG.beginPath(); heroG.ellipse(230, 362, 95, 22, 0, 0, TAU); heroG.fill();
  NG.frame(); drawHero(heroG, save.pick, 230, 360, 290 * HE[save.pick].h / 1.75, { t: now / 1000, walking: false, id: 1 }, false);
}
// scelta del cattivo
let pickK = save.pick, pickA = save.abil;
function pickOpen() {
  pickK = save.pick; pickA = save.abil; const box = $('cards');
  const RO = ['comune', 'raro', 'epico', 'leggendario'];
  if (!box.children.length) for (const k of A.HERO_IDS.slice().sort((a, b) => RO.indexOf(HE[a].rar) - RO.indexOf(HE[b].rar))) {
    const b = document.createElement('button'); b.className = 'card'; b.dataset.k = k; b.setAttribute('aria-label', HE[k].name + ', ' + HE[k].role + ', ' + A.RARITY[HE[k].rar].name); b.style.setProperty('--rar', A.RARITY[HE[k].rar].col);
    const c = document.createElement('canvas'); c.width = 230; c.height = 200; c.setAttribute('aria-hidden', 'true'); b.append(c);
    const nm = document.createElement('b'); nm.textContent = HE[k].name; const rl = document.createElement('small'); rl.textContent = A.RARITY[HE[k].rar].name; b.append(nm, rl);
    b.onclick = () => { UIS.click(); pickK = k; pickFill(); }; box.append(b);
    const x = c.getContext('2d'); x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(115, 188, 56, 11, 0, 0, TAU); x.fill(); NG.sprFree(); drawHero(x, k, 115, 186, 178 * (.62 + .38 * HE[k].h / 1.75), { t: .4, id: 1 }, false);
  }
  const ab = $('abils'); if (!ab.children.length) for (const a of Object.keys(A.ABILITIES)) { const b = document.createElement('button'); b.textContent = A.ABILITIES[a].name; b.dataset.a = a; b.onclick = () => { UIS.click(); pickA = a; pickFill(); }; ab.append(b); }
  pickFill(); show('sPick');
}
function pickFill() {
  const H = HE[pickK];
  for (const b of $('cards').children) b.setAttribute('aria-pressed', b.dataset.k === pickK ? 'true' : 'false');
  for (const b of $('abils').children) b.setAttribute('aria-pressed', b.dataset.a === pickA ? 'true' : 'false');
  $('pName').textContent = H.name; $('pRole').textContent = H.role + ' · ' + A.RARITY[H.rar].name; $('pRole').style.color = A.RARITY[H.rar].col; $('pAtk').textContent = H.txt[0]; $('pSup').textContent = H.txt[1]; $('abTxt').textContent = 'Abilità, 3 volte per partita: ' + A.ABILITIES[pickA].txt.charAt(0).toLowerCase() + A.ABILITIES[pickA].txt.slice(1);
  $('pHp').style.width = Math.round(H.hp / 8000 * 100) + '%'; $('pSpd').style.width = Math.round((H.spd - 1.6) / 1.3 * 100) + '%'; $('pRng').style.width = Math.round(Math.min(1, H.atk.range / 10.5) * 100) + '%';
}
$('pickOk').onclick = () => { UIS.go(); save.pick = pickK; save.abil = pickA; persist(); goHome(); };
// impostazioni
function segFill(box, list, cur, on) {
  if (!box.children.length) for (const [v, txt] of list) { const b = document.createElement('button'); b.textContent = txt; b.dataset.v = v; b.onclick = () => { UIS.click(); on(v); segFill(box, list, v, on); }; box.append(b); }
  for (const b of box.children) b.setAttribute('aria-pressed', b.dataset.v === cur ? 'true' : 'false');
}
function setOpen() {
  $('sMus').value = save.set.mus; $('sSfx').value = save.set.sfx; $('sVib').checked = !!save.set.vib; $('sFps').checked = !!save.set.fps; $('wipeBox').hidden = true;
  segFill($('sDiff'), [['facile', 'Facile'], ['normale', 'Normale'], ['difficile', 'Difficile']], save.set.diff, v => { save.set.diff = v; persist(); });
  segFill($('sQ'), [['auto', 'Auto'], ['alta', 'Alta'], ['media', 'Media'], ['bassa', 'Bassa']], save.set.q, v => { save.set.q = v; persist(); resize(); });
  show('sSet');
}
$('sMus').oninput = e => { save.set.mus = +e.target.value; persist(); musicPlay(); };
$('sSfx').oninput = e => { save.set.sfx = +e.target.value; persist(); if (SND.g) SND.g.gain.value = 1.4 * save.set.sfx; };
$('sSfx').onchange = () => UIS.click();
$('sVib').onchange = e => { save.set.vib = e.target.checked; persist(); vib(20); };
$('sFps').onchange = e => { save.set.fps = e.target.checked; persist(); };
$('bWipe').onclick = () => { $('wipeBox').hidden = false; $('wipeNo').focus(); };
$('wipeNo').onclick = () => { $('wipeBox').hidden = true; };
$('wipeYes').onclick = () => { try { localStorage.removeItem(SKEY); } catch (e) {} Object.assign(save, { trophies: 0, pick: 'lupo', abil: 'cura', games: 0, wins: 0, tut: 0, set: Object.assign({}, SET0) }); persist(); resize(); setOpen(); };

// ================= la partita =================
let match = null;
function pickTeams() {
  const others = A.HERO_IDS.filter(k => k !== save.pick), sh = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const al = sh(others).slice(0, 2), en = sh(A.HERO_IDS).slice(0, 3);
  return [[save.pick, al[0], al[1]], en];
}
function startMatch(opt = {}) {
  const teams = opt.teams || pickTeams(), seed = opt.seed || (Date.now() % 1e9);
  const S = A.createArena({ seed, teams, human: !DEMO && opt.human !== false, abil: save.abil, diff: opt.diff || save.set.diff, allyDiff: 'normale' });
  const me = S.units[0];
  match = { S, me, seed, cam: { x: S.m.W / 2, y: me.y - 1 }, acc: 0, last: 0, count: FAST ? 0 : 3.2, paused: false, bgKey: '', bg: null, fx: [], nums: [], toasts: [], over: 0, endT: 0, shake: 0,
    perf: { ft: [], work: [], n: 0, t0: 0 }, tut: save.tut ? 0 : 1, tutMove: 0, tutAim: 0, labels: new Map(), deadT: 0, holdLast: -1 };
  for (const k of new Set(teams.flat())) prepHero(k, HE[k].h * TS);
  show(null); document.body.classList.add('match'); music('battle'); resize();
  try { if (!DEMO && matchMedia('(pointer:coarse)').matches && !document.fullscreenElement && document.documentElement.requestFullscreen) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape').catch(() => {}); } catch (e) {} }).catch(() => {}); } catch (e) {}
  inp.reset();
  return match;
}
function pauseMatch() { if (!match || match.S.over) return; match.paused = true; scrBack = 'sPause'; show('sPause'); inp.reset(); }
$('bResume').onclick = () => { UIS.go(); show(null); match.paused = false; match.last = 0; };
$('bPSet').onclick = () => { UIS.click(); scrBack = 'sPause'; setOpen(); };
$('bQuit').onclick = () => { UIS.back(); match = null; goHome(); };
$('bAgain').onclick = () => { UIS.go(); startMatch(); };
$('bMenu').onclick = () => { UIS.back(); match = null; goHome(); };

function endMatch() {
  const S = match.S, r = S.result, me = match.me, win = r.win === 0, draw = r.win < 0;
  const d = draw ? 0 : win ? 8 : -4, before = save.trophies;
  if (!DEMO) { save.trophies = Math.max(0, save.trophies + d); save.games++; if (win) save.wins++; save.tut = 1; autoQuality(); persist(); }   // la partita guardata (prova) non conta
  const h = $('endT'); h.textContent = draw ? 'Pareggio' : win ? 'Vittoria!' : 'Sconfitta'; h.className = draw ? 'draw' : win ? 'win' : 'lose';
  $('endWhy').textContent = r.why === 'tempo' ? `Tempo scaduto · uova ${r.eggs[0]} a ${r.eggs[1]}` : (win ? 'La tua squadra ha tenuto le uova fino alla fine' : 'Gli altri hanno tenuto le uova fino alla fine');
  const dd = save.trophies - before; $('endTrof').textContent = save.trophies; const dl = $('endDl'); dl.textContent = (dd > 0 ? '+' : dd < 0 ? '−' : '±') + Math.abs(dd); dl.className = 'dl' + (dd > 0 ? ' up' : dd < 0 ? ' dn' : '');
  const tb = $('endTab'); tb.textContent = '';
  for (const u of S.units) { const tr = document.createElement('tr'); if (u === me) tr.className = 'me'; tr.style.color = u.team ? '#ffb0a8' : '';
    for (const v of [(u === me ? 'Tu · ' : '') + u.H.name + (u.team ? ' (avv.)' : ''), u.stats.eggs, u.stats.kills, u.stats.dmg, Math.round(u.stats.heal)]) { const td = document.createElement('td'); td.textContent = v; tr.append(td); } tb.append(tr); }
  (win ? UIS.win : draw ? UIS.beep : UIS.lose)(); music(null);
  show('sEnd');
}

// ---------- qualità automatica: si decide tra una partita e l'altra, mai mentre si gioca ----------
function autoQuality() {
  if (save.set.q !== 'auto' || !match) return; const P = match.perf; if (P.ft.length < 300) return;
  const ft = P.ft.slice().sort((a, b) => a - b), med = ft[ft.length >> 1], p90 = ft[Math.floor(ft.length * .9)];
  const w = P.work.slice().sort((a, b) => a - b), wmed = w[w.length >> 1];
  if ((med > 21 || p90 > 30) && save.set.qAuto < QLV.length - 1) save.set.qAuto++;
  else if (med < 17.5 && p90 < 20 && wmed < 6 && save.set.qAuto > 0) save.set.qAuto--;
}

// ================= comandi =================
const inp = {
  ptr: new Map(), keys: new Set(), mouse: { x: 0, y: 0, on: false }, fire: null, sup: null, abil: null,
  reset() { this.ptr.clear(); this.keys.clear(); this.fire = this.sup = this.abil = null; },
  move() {
    let mx = 0, my = 0;
    for (const p of this.ptr.values()) if (p.role === 'move') { const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR; if (L > R * .12) { const k = Math.min(1, L / R) / L; mx = dx * k; my = dy * k; } }
    const K = this.keys; if (K.has('a') || K.has('arrowleft')) mx -= 1; if (K.has('d') || K.has('arrowright')) mx += 1; if (K.has('w') || K.has('arrowup')) my -= 1; if (K.has('s') || K.has('arrowdown')) my += 1;
    return [mx, my];
  }
};
const HUD = { joyR: 60, atk: { x: 0, y: 0, r: 60 }, sup: { x: 0, y: 0, r: 44 }, abl: { x: 0, y: 0, r: 32 }, pause: { x: 0, y: 0, r: 24 }, joyHome: { x: 0, y: 0 } };
function layoutHud() {
  const R = Math.max(40, Math.min(64, VH * .13)); HUD.joyR = R * 1.05;
  HUD.atk = { x: VW - SAFE.r - R * 1.6, y: VH - SAFE.b - R * 1.45, r: R };
  HUD.sup = { x: HUD.atk.x - R * 2.05, y: HUD.atk.y + R * .15, r: R * .74 };
  HUD.abl = { x: HUD.atk.x - R * .35, y: HUD.atk.y - R * 1.85, r: R * .52 };
  HUD.pause = { x: SAFE.l + 34, y: SAFE.t + 32, r: 23 };
  HUD.joyHome = { x: SAFE.l + R * 1.9, y: VH - SAFE.b - R * 1.7 };
}
const near = (p, b, k = 1) => Math.hypot(p.x - b.x, p.y - b.y) <= b.r * k;
function screenToWorld(x, y) { const c = match.cam; return { x: (x - VW / 2) / TS + c.x, y: (y - VH / 2) / TS + c.y }; }
cv.addEventListener('contextmenu', e => e.preventDefault());
cv.addEventListener('pointerdown', e => {
  if (!match || match.paused || match.S.over) return; const x = e.clientX, y = e.clientY, p = { x, y };
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
  if (near(p, HUD.pause, 1.5)) { UIS.click(); pauseMatch(); return; }
  if (e.pointerType === 'mouse') { inp.mouse.x = x; inp.mouse.y = y; if (match.count > 0) return; if (e.button === 2) aimRelease({ role: 'sup', mouse: 1, x, y }); else inp.ptr.set(e.pointerId, { role: 'aim', mouse: 1, x0: x, y0: y, x, y, t0: performance.now() }); return; }
  if (near(p, HUD.abl, 1.25)) { inp.abil = { t: performance.now() }; return; }
  let role;
  if (near(p, HUD.sup, 1.3)) { if (match.me.sup < 1 || match.me.dead) return; role = 'sup'; }   // super scarico: il tasto non fa niente
  else if (x < VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'move')) role = 'move';
  else if (x >= VW * .45 && ![...inp.ptr.values()].some(q => q.role === 'aim')) role = 'aim';
  else return;
  const anchor = role === 'sup' ? HUD.sup : role === 'aim' && near(p, HUD.atk, 2.2) ? HUD.atk : null;
  inp.ptr.set(e.pointerId, { role, x0: anchor ? anchor.x : x, y0: anchor ? anchor.y : y, x, y, sx: x, sy: y, t0: performance.now() });
  if (role === 'move') match.tutMove = 1;
}, { passive: true });
cv.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') { inp.mouse.x = e.clientX; inp.mouse.y = e.clientY; }
  const p = inp.ptr.get(e.pointerId); if (!p) return;
  const ev = e.getCoalescedEvents ? e.getCoalescedEvents() : null, last = ev && ev.length ? ev[ev.length - 1] : e; p.x = last.clientX; p.y = last.clientY;
}, { passive: true });
function ptrEnd(e) { const p = inp.ptr.get(e.pointerId); if (!p) return; inp.ptr.delete(e.pointerId); if (e.type === 'pointerup' && (p.role === 'aim' || p.role === 'sup')) aimRelease(p); }
cv.addEventListener('pointerup', ptrEnd, { passive: true }); cv.addEventListener('pointercancel', ptrEnd, { passive: true });
function aimVec(p) {                                       // dal dito (o dal mouse) alla direzione e alla distanza del colpo
  if (!match) return null; const me = match.me;
  if (p.mouse) { const w = screenToWorld(p.x, p.y), dx = w.x - me.x, dy = w.y - me.y, L = Math.hypot(dx, dy), rng = p.role === 'sup' ? (me.H.sup.range || 3) : me.H.atk.range; return L > .05 ? { x: dx, y: dy, mag: Math.min(1, L / rng) } : null; }
  const dx = p.x - p.x0, dy = p.y - p.y0, L = Math.hypot(dx, dy), R = HUD.joyR, dead = 14;
  if (L < dead) return null; return { x: dx, y: dy, mag: Math.min(1, (L - dead) / (R * 1.1 - dead)) };
}
function aimRelease(p) {
  if (!match || match.S.over) return; const quick = !p.mouse && performance.now() - p.t0 < 260 && Math.hypot(p.x - (p.sx ?? p.x0), p.y - (p.sy ?? p.y0)) < 16;
  const v = quick ? null : aimVec(p);
  const shot = quick ? { auto: true } : v ? { x: v.x, y: v.y, mag: v.mag } : null;   // trascinato e riportato al centro: annullato
  if (!shot) return;
  if (p.role === 'sup') inp.sup = { v: shot, t: performance.now() }; else inp.fire = { v: shot, t: performance.now() };
  match.tutAim = 1;
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (!match || $('sPause').hidden === false || !$('sSet').hidden || !$('sEnd').hidden) { return; }
  if (k === 'escape' || k === 'p') { pauseMatch(); e.preventDefault(); return; }
  if (match.S.over || match.count > 0) return;
  if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) { inp.keys.add(k); match.tutMove = 1; e.preventDefault(); }
  if (k === 'e' && !e.repeat) aimRelease({ role: 'sup', mouse: 1, x: inp.mouse.x, y: inp.mouse.y });
  if ((k === 'q' || k === ' ' || k === 'shift') && !e.repeat) { inp.abil = { t: performance.now() }; e.preventDefault(); }
});
addEventListener('keyup', e => inp.keys.delete(e.key.toLowerCase()));
addEventListener('blur', () => inp.keys.clear());

// ================= lo sfondo: disegnato una volta, poi si copia un pezzo per fotogramma =================
const BORDER = 2, WH = .55, BUSHUP = .38;
function rngOf(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function buildBg() {
  const m = match.S.m, W = m.W + BORDER * 2, H = m.H + BORDER * 2;
  let s = TS * RES; const maxPx = 4.4e6; if (W * H * s * s > maxPx) s = Math.sqrt(maxPx / (W * H));
  const c = match.bg || document.createElement('canvas'); c.width = Math.ceil(W * s); c.height = Math.ceil(H * s); const b = c.getContext('2d', { alpha: false });
  match.bg = c; match.bgS = s; const R = rngOf(77);
  b.setTransform(s, 0, 0, s, 0, 0);
  b.fillStyle = '#1d3a1c'; b.fillRect(0, 0, W, H);
  b.translate(BORDER, BORDER);
  const T = (cc, rr) => A.tileAt(m, cc, rr);
  // prato a quadretti (come una scacchiera, in due verdi vicini)
  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { b.fillStyle = (r + cc) & 1 ? '#6fae48' : '#77b64f'; b.fillRect(cc, r, 1.01, 1.01); }
  // la terra battuta al centro, attorno al nido
  const gr = b.createRadialGradient(m.mine.x, m.mine.y, .2, m.mine.x, m.mine.y, 3.3); gr.addColorStop(0, 'rgba(150,110,60,.85)'); gr.addColorStop(.6, 'rgba(150,110,60,.45)'); gr.addColorStop(1, 'rgba(150,110,60,0)'); b.fillStyle = gr; b.fillRect(m.mine.x - 4, m.mine.y - 4, 8, 8);
  // basi: un cerchio colorato per squadra
  for (const [t, col] of [[0, 'rgba(74,168,255,.22)'], [1, 'rgba(255,90,74,.22)']]) { const h = m.spawns[t][1]; b.fillStyle = col; b.beginPath(); b.ellipse(h[0], h[1] - (t ? -.1 : .1), 3.3, 1.5, 0, 0, TAU); b.fill(); b.strokeStyle = col.replace('.22', '.6'); b.lineWidth = .06; b.stroke(); }
  // ciuffi d'erba e fiorellini
  for (let i = 0; i < m.W * m.H * .9; i++) { const x = R() * m.W, y = R() * m.H, v = T(Math.floor(x), Math.floor(y)); if (v !== A.FLOOR) continue; if (Math.hypot(x - m.mine.x, y - m.mine.y) < 2.4) continue;
    if (R() < .16) { b.fillStyle = ['#fff3d0', '#ffd35a', '#ff9ac8', '#b8a0ff'][Math.floor(R() * 4)]; b.beginPath(); b.arc(x, y, .045, 0, TAU); b.fill(); }
    else { b.strokeStyle = R() < .5 ? 'rgba(40,90,30,.45)' : 'rgba(170,220,110,.35)'; b.lineWidth = .035; b.beginPath(); b.moveTo(x - .06, y); b.lineTo(x - .03, y - .12); b.moveTo(x, y); b.lineTo(x + .02, y - .15); b.moveTo(x + .06, y); b.lineTo(x + .07, y - .1); b.stroke(); } }
  // acqua
  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { if (T(cc, r) !== A.WATER) continue;
    b.fillStyle = '#3f8fd0'; b.fillRect(cc, r, 1.01, 1.01);
    b.fillStyle = 'rgba(255,255,255,.18)'; for (let k = 0; k < 2; k++) { const y = r + .3 + k * .4 + R() * .1; b.fillRect(cc + .15 + R() * .2, y, .35, .045); }
    b.strokeStyle = '#d8c890'; b.lineWidth = .1;
    if (T(cc, r - 1) !== A.WATER) { b.beginPath(); b.moveTo(cc, r + .05); b.lineTo(cc + 1, r + .05); b.stroke(); }
    if (T(cc, r + 1) !== A.WATER) { b.fillStyle = '#2a6aa8'; b.fillRect(cc, r + .82, 1.01, .18); }
    if (T(cc - 1, r) !== A.WATER) { b.beginPath(); b.moveTo(cc + .05, r); b.lineTo(cc + .05, r + 1); b.stroke(); }
    if (T(cc + 1, r) !== A.WATER) { b.beginPath(); b.moveTo(cc + .95, r); b.lineTo(cc + .95, r + 1); b.stroke(); } }
  // ombre dei muri e dei cespugli sul prato
  b.fillStyle = 'rgba(10,30,10,.28)';
  for (let r = 0; r < m.H; r++) for (let cc = 0; cc < m.W; cc++) { const v = T(cc, r); if (v === A.WALL) b.fillRect(cc + .16, r + .14, 1, 1); else if (v === A.BUSH) { b.beginPath(); b.ellipse(cc + .6, r + .85, .55, .25, 0, 0, TAU); b.fill(); } }
  // il nido delle uova
  const nx = m.mine.x, ny = m.mine.y; b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(nx + .1, ny + .15, 1.05, .55, 0, 0, TAU); b.fill();
  b.fillStyle = '#7a5530'; b.beginPath(); b.ellipse(nx, ny, 1, .55, 0, 0, TAU); b.fill(); b.fillStyle = '#4a3018'; b.beginPath(); b.ellipse(nx, ny - .03, .66, .33, 0, 0, TAU); b.fill();
  b.strokeStyle = '#a07840'; b.lineWidth = .05; for (let i = 0; i < 26; i++) { const a = R() * TAU, r0 = .62 + R() * .35; b.beginPath(); b.moveTo(nx + Math.cos(a) * r0, ny + Math.sin(a) * r0 * .55); b.lineTo(nx + Math.cos(a + .5) * r0, ny + Math.sin(a + .5) * r0 * .55); b.stroke(); }
  // il bosco attorno: chiome d'albero fitte
  b.translate(-BORDER, -BORDER);
  const tree = (x, y, r) => { b.fillStyle = 'rgba(0,0,0,.3)'; b.beginPath(); b.arc(x + .15, y + .2, r, 0, TAU); b.fill(); b.fillStyle = '#2c5a26'; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); b.fillStyle = '#3f7a32'; b.beginPath(); b.arc(x - r * .25, y - r * .25, r * .62, 0, TAU); b.fill(); b.fillStyle = 'rgba(140,200,90,.35)'; b.beginPath(); b.arc(x - r * .38, y - r * .4, r * .25, 0, TAU); b.fill(); };
  for (let i = 0; i < 260; i++) { const side = Math.floor(R() * 4); let x, y;
    if (side === 0) { x = R() * W; y = R() * BORDER; } else if (side === 1) { x = R() * W; y = H - R() * BORDER; } else if (side === 2) { x = R() * BORDER; y = R() * H; } else { x = W - R() * BORDER; y = R() * H; }
    tree(x, y, .55 + R() * .5); }
  b.strokeStyle = 'rgba(0,0,0,.35)'; b.lineWidth = .08; b.strokeRect(BORDER, BORDER, m.W, m.H);
  match.bgKey = TS + '|' + RES;
}
// muri e cespugli: pochi disegni pronti, riusati per tutti i quadretti
const TILE = new Map();
function tileSprite(kind, v) {
  const key = kind + v + '|' + TS + '|' + RES; let c = TILE.get(key); if (c) return c;
  const s = TS * RES, up = kind === 'w' ? WH : BUSHUP; c = document.createElement('canvas'); c.width = Math.ceil(s * 1.2); c.height = Math.ceil(s * (1 + up + .1)); const b = c.getContext('2d'); b.setTransform(s, 0, 0, s, s * .1, 0);
  if (kind === 'w') {                                    // muro di pietra con muschio: faccia di sopra e faccia davanti
    const front = v & 1, R = rngOf(31 + (v >> 1) * 7), ink = '#2a2118';
    if (front) { b.fillStyle = '#7d6a52'; b.fillRect(0, 1, 1, WH); b.strokeStyle = '#5f4f3c'; b.lineWidth = .04; b.beginPath(); b.moveTo(0, 1 + WH / 2); b.lineTo(1, 1 + WH / 2); b.moveTo(.33, 1); b.lineTo(.33, 1 + WH / 2); b.moveTo(.7, 1 + WH / 2); b.lineTo(.7, 1 + WH); b.stroke(); b.fillStyle = 'rgba(0,0,0,.18)'; b.fillRect(0, 1 + WH * .7, 1, WH * .3); }
    b.fillStyle = '#b9a98a'; b.fillRect(0, 0, 1, front ? 1 : 1 + WH); b.fillStyle = '#cdbf9f'; b.fillRect(.08, .08, .84, (front ? 1 : 1 + WH) - .16);
    b.fillStyle = '#6f9a3a'; b.beginPath(); b.ellipse(.25 + R() * .5, .2 + R() * .5, .18 + R() * .1, .1 + R() * .06, R() * 3, 0, TAU); b.fill();
    b.fillStyle = 'rgba(255,255,255,.18)'; b.fillRect(.08, .08, .84, .06);
    b.strokeStyle = ink; b.lineWidth = .045; b.strokeRect(0, 0, 1, 1 + WH);
  } else {                                               // cespuglio: ciuffi di foglie tondi
    const R = rngOf(57 + v * 13);
    b.translate(0, BUSHUP);
    const blob = (x, y, r, col) => { b.fillStyle = col; b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); };
    for (let i = 0; i < 5; i++) blob(.15 + i * .18, .8 - R() * .1, .25, '#235e26');
    for (let i = 0; i < 4; i++) blob(.18 + i * .22 + R() * .05, .45 - R() * .15, .27, '#2f7a32');
    for (let i = 0; i < 3; i++) blob(.25 + i * .25 + R() * .05, .12 - R() * .2, .22, '#3f9a3c');
    for (let i = 0; i < 6; i++) blob(.1 + R() * .8, -.15 + R() * .5, .06, 'rgba(160,230,110,.55)');
  }
  TILE.set(key, c); if (TILE.size > 80) { const k0 = TILE.keys().next().value; TILE.delete(k0); }
  return c;
}
let wallVar = null;
function tileVars() {                                     // per ogni quadretto: che muro o cespuglio disegnare
  const m = match.S.m; wallVar = new Int16Array(m.W * m.H).fill(-1);
  for (let r = 0; r < m.H; r++) for (let c = 0; c < m.W; c++) { const v = A.tileAt(m, c, r), h = (c * 7 + r * 13) % 3;
    if (v === A.WALL) wallVar[r * m.W + c] = (A.tileAt(m, c, r + 1) === A.WALL ? 0 : 1) | (h << 1); else if (v === A.BUSH) wallVar[r * m.W + c] = h; }
}

// ================= disegni piccoli pronti (uova, colpi) =================
const SPRITE = new Map();
function spr(key, w, h, fn) { const k = key + '|' + Math.round(TS * RES); let c = SPRITE.get(k); if (c) return c; const s = TS * RES; c = document.createElement('canvas'); c.width = Math.ceil(w * s); c.height = Math.ceil(h * s); const b = c.getContext('2d'); b.setTransform(s, 0, 0, s, 0, 0); fn(b); SPRITE.set(k, c); return c; }
const eggSpr = () => spr('egg', .5, .6, b => {
  b.fillStyle = 'rgba(0,0,0,.25)'; b.beginPath(); b.ellipse(.25, .54, .17, .05, 0, 0, TAU); b.fill();
  const gr = b.createLinearGradient(.08, .08, .42, .5); gr.addColorStop(0, '#f0d0ff'); gr.addColorStop(.45, '#a35ad8'); gr.addColorStop(1, '#4a1a7a'); b.fillStyle = gr;
  b.beginPath(); b.ellipse(.25, .32, .16, .21, 0, 0, TAU); b.fill(); b.strokeStyle = '#1c1a24'; b.lineWidth = .025; b.stroke();
  b.fillStyle = '#ffd35a'; for (const [x, y, r] of [[.2, .22, .035], [.31, .3, .03], [.22, .4, .028], [.3, .44, .02]]) { b.beginPath(); b.arc(x, y, r, 0, TAU); b.fill(); }
  b.fillStyle = 'rgba(255,255,255,.7)'; b.beginPath(); b.ellipse(.19, .2, .03, .06, -.4, 0, TAU); b.fill(); });

// ================= il ciclo =================
let lastNow = 0;
const fpsBox = { t: 0, n: 0, v: 0 };
function frame(now) {
  requestAnimationFrame(frame);
  const dt = lastNow ? Math.min(.1, (now - lastNow) / 1000) : 1 / 60; lastNow = now;
  heroTick(now);
  if (!match) return;
  const w0 = performance.now(), M = match, S = M.S;
  if ((M.paused || M.over) && M.still === cv.width + 'x' + cv.height) return;   // pausa o risultati: l'immagine è ferma, non si ridisegna (batteria)
  const frozen = VH > VW && VW <= 820;   // telefono in verticale: la partita aspetta che lo giri
  NG.frame();
  if (!M.paused && !frozen) {
    if (M.count > 0) { const c0 = Math.ceil(M.count); M.count -= dt; prepRun(9); if (Math.ceil(M.count) !== c0 && M.count > 0) UIS.beep(); if (M.count <= 0) { UIS.gobeep(); prepRun(30); } }
    else if (!S.over) {
      M.acc += dt; let n = 0;
      while (M.acc >= A.DT && n < 6) {
        const [mx, my] = inp.move(), I = { mx, my, fire: inp.fire && inp.fire.v, sup: inp.sup && inp.sup.v, abil: !!inp.abil };
        S.step(I); n++; M.acc -= A.DT; events(S);
        const ok = M.me.act || {}, tn = performance.now();   // quello che non è partito (in volo, colpi finiti) si riprova per un quarto di secondo
        for (const k of ['fire', 'sup', 'abil']) if (inp[k] && (ok[k] === true || tn - inp[k].t > (k === 'abil' ? 500 : 250) || M.me.dead)) inp[k] = null;
        if (S.over) break;
      }
      if (n === 6) M.acc = 0;
      if (PREP.length) prepRun(2);
    } else { M.endT += dt; S.step(null); events(S); M.acc = 0; if (M.endT > 1.8 && !M.over) { M.over = 1; endMatch(); } }
  }
  const alpha = M.count > 0 || M.paused || frozen || S.over ? 1 : M.acc / A.DT;
  render(M, dt, alpha, now); M.still = M.paused || M.over ? cv.width + 'x' + cv.height : '';
  const work = performance.now() - w0;
  if (!M.paused && M.count <= 0 && !S.over) { const P = M.perf; P.n++; if (P.n > 90) { P.ft.push(dt * 1000); P.work.push(work); if (P.ft.length > 7200) { P.ft.shift(); P.work.shift(); } }
    if (!M.qChecked && P.ft.length >= 150) { M.qChecked = 1; const f = P.ft.slice().sort((a, b) => a - b);   // primi secondi pesanti: si abbassa subito la risoluzione, una volta sola
      if (f[75] > 24 && save.set.q === 'auto' && save.set.qAuto < QLV.length - 1) { save.set.qAuto++; persist(); resize(); P.ft.length = P.work.length = 0; for (const k of new Set(S.units.map(u => u.k))) prepHero(k, HE[k].h * TS); } } }
  fpsBox.n++; if (now - fpsBox.t > 500) { fpsBox.v = Math.round(fpsBox.n * 1000 / (now - fpsBox.t)); fpsBox.n = 0; fpsBox.t = now; }
}

// gli eventi della partita diventano suoni, numeri e scossoni
function events(S) {
  const M = match, me = M.me;
  for (const e of S.ev) {
    const far = e.x != null ? Math.hypot(e.x - M.cam.x, e.y - M.cam.y) : 0, vol = Math.max(0, 1 - far / 13);
    switch (e.type) {
      case 'hit': { const u = S.units.find(q => q.id === e.tgt); M.nums.push({ x: e.x + (Math.random() - .5) * .3, y: e.y - (u ? u.H.h : 1.2) - .2, t: 0, v: e.amt, c: e.tgt === me.id ? '#ff6a5a' : e.src === me.id ? '#fff' : u && u.team === 0 ? '#ffb0a8' : '#ffe9a8' });
        if (M.nums.length > 24) M.nums.shift();
        if (vol > 0) { if (e.amt >= 1300) sfx('hitbig', { vol: .5 * vol, gap: .08, key: 'hit' }); else sfx('hit' + (1 + Math.floor(Math.random() * 3)), { vol: .32 * vol, gap: .06, key: 'hit' }); }
        if (e.tgt === me.id) { vib(18); M.shake = Math.min(.25, M.shake + .08); } break; }
      case 'heal': M.nums.push({ x: e.x, y: e.y - 1.5, t: 0, v: '+' + e.amt, c: '#7dff8a' }); break;
      case 'shoot': if (vol > 0) { const w = HE[e.k].atk.what;   // un suono per ogni tipo di colpo
        if (w === 'bolt' || w === 'gaze' || w === 'wisp') sfx('magic1', { vol: .26 * vol, gap: .05, rate: w === 'gaze' ? .8 : w === 'wisp' ? 1.3 : 1 });
        else if (w === 'potion' || w === 'apple' || w === 'ice') sfx('magic2', { vol: .22 * vol, gap: .05, rate: w === 'ice' ? 1.3 : 1 });
        else if (w === 'flame') sfx('fire', { vol: .3 * vol, gap: .08 });
        else if (w === 'shot') UIS.pop(); else if (e.id === me.id || vol > .6) UIS.swish(); } break;
      case 'super': if (vol > 0) { sfx(HE[e.k].voice || e.k, { voice: 1, vol: .9 * vol }); if (e.k === 'gigante') { sfx('vroar2', { vol: .6 * vol }); M.shake = .4; } } break;
      case 'land': M.shake = Math.max(M.shake, .25); sfx('hitbig', { vol: .5 * vol }); break;
      case 'splash': if (vol > 0) sfx(e.what === 'potion' ? 'magic2' : e.what === 'cauldron' ? 'magic2' : 'fire', { vol: (e.what === 'trap' ? .7 : .35) * vol, gap: .04, key: 'sp' }); break;
      case 'wallhit': if (vol > .4) sfx('wall' + (1 + (Math.random() * 2 | 0)), { vol: .15 * vol, gap: .1, key: 'wall' }); break;
      case 'die': { const u = S.units.find(q => q.id === e.id); M.fx.push({ type: 'poof', x: e.x, y: e.y, t: 0, T: .6 }); if (vol > 0) { sfx('die', { vol: .45 * vol }); if (u) sfx(u.H.voice || u.k, { voice: 1, vol: .6 * vol, rate: .85 }); }
        if (e.id === me.id) { vib([30, 40, 60]); toast('Ti hanno sconfitto!', '#ff8a7a'); }
        else if (e.killer === me.id) toast('Hai sconfitto ' + (u ? u.H.name : ''), '#ffd35a');
        if (e.eggs >= 3) toast((e.team ? 'Un nemico ha perso ' : e.id === me.id ? 'Hai perso ' : 'Un alleato ha perso ') + e.eggs + ' uova', e.team ? '#9fe0ff' : '#ffb0a8'); break; }
      case 'egg': if (e.id === me.id) { UIS.egg(); vib(8); } else if (vol > .3) sfx('gem', { vol: .25 * vol, gap: .1 }); M.fx.push({ type: 'eggpop', x: e.x, y: e.y, t: 0, T: .35 }); break;
      case 'eggspawn': if (vol > .2) sfx('coins1', { vol: .18 * vol, gap: .5 }); break;
      case 'hold': UIS.horn(); toast(e.team === 0 ? 'La tua squadra ha le uova: resisti!' : 'Gli avversari hanno le uova: riprendetele!', e.team === 0 ? '#9fe0ff' : '#ffb0a8'); break;
      case 'abil': if (e.id === me.id || vol > .5) tone(e.a === 'cura' ? [[660, .08], [880, .14, .07]] : e.a === 'scudo' ? [[330, .1], [440, .16, .08]] : [[520, .05], [780, .06, .03]], 'triangle', .08); break;
      case 'spawn': if (e.id === me.id) toast('Di nuovo in campo!', '#9fe0ff'); break;
    }
  }
  S.ev.length = 0;
}
function toast(txt, col) { const M = match; M.toasts.push({ txt, col, t: 0 }); if (M.toasts.length > 3) M.toasts.shift(); }

// ================= disegno di un fotogramma =================
function render(M, dt, al, now) {
  const S = M.S, m = S.m, me = M.me, t = now / 1000;
  if (M.bgKey !== TS + '|' + RES) { buildBg(); tileVars(); }
  // la telecamera segue il tuo cattivo (guarda un po' avanti verso gli avversari)
  const fx = me.dead ? m.spawns[0][me.slot][0] : me.px + (me.x - me.px) * al, fy = me.dead ? m.spawns[0][me.slot][1] : me.py + (me.y - me.py) * al;
  const halfW = VW / 2 / TS, halfH = VH / 2 / TS;
  const tx = m.W + 1 <= VW / TS ? m.W / 2 : Math.max(halfW - 1, Math.min(m.W - halfW + 1, fx)), ty = Math.max(halfH - 1.4, Math.min(m.H - halfH + 1.4, fy - 1.1));
  const k = M.count > 0 ? 1 : 1 - Math.exp(-dt * 7); M.cam.x += (tx - M.cam.x) * k; M.cam.y += (ty - M.cam.y) * k;
  M.shake = Math.max(0, M.shake - dt); const sh = M.shake > 0 ? M.shake * .35 : 0;
  const cx = M.cam.x + (sh ? (Math.random() - .5) * sh : 0), cy = M.cam.y + (sh ? (Math.random() - .5) * sh : 0);
  const X = x => (x - cx) * TS + VW / 2, Y = y => (y - cy) * TS + VH / 2;
  g.setTransform(1, 0, 0, 1, 0, 0); g.imageSmoothingEnabled = true;
  // 1) sfondo: un pezzo dell'immagine pronta
  const bs = M.bgS, sx0 = (cx - halfW + BORDER) * bs, sy0 = (cy - halfH + BORDER) * bs, sw = VW / TS * bs, shh = VH / TS * bs;
  g.fillStyle = '#1d3a1c'; g.fillRect(0, 0, cv.width, cv.height);
  drawClip(M.bg, sx0, sy0, sw, shh, 0, 0, cv.width, cv.height);
  g.setTransform(RES, 0, 0, RES, 0, 0);
  const r0 = Math.max(0, Math.floor(cy - halfH - 1)), r1 = Math.min(m.H - 1, Math.ceil(cy + halfH + 2));
  // 2) a terra: nido che brilla, aree, trappole, ombre, mira
  const nx = X(m.mine.x), ny = Y(m.mine.y), pul = .5 + .5 * Math.sin(t * 3);
  g.fillStyle = `rgba(200,140,255,${(.12 + .1 * pul).toFixed(3)})`; g.beginPath(); g.ellipse(nx, ny, TS * 1.25, TS * .7, 0, 0, TAU); g.fill();
  if (!S.over) { g.strokeStyle = 'rgba(255,211,90,.85)'; g.lineWidth = Math.max(2, TS * .07); g.beginPath(); g.ellipse(nx, ny, TS * 1.1, TS * .6, 0, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - Math.max(0, S.eggT) / A.RULES.eggEvery)); g.stroke(); }
  for (const a of S.areas) { const ax = X(a.x), ay = Y(a.y), rr = a.r * TS, fade = Math.min(1, (a.T - a.t) * 2);
    const ice = a.type === 'blizzard'; g.fillStyle = ice ? `rgba(190,230,255,${(.32 * fade).toFixed(3)})` : `rgba(110,220,90,${(.28 * fade).toFixed(3)})`; g.beginPath(); g.ellipse(ax, ay, rr, rr * .72, 0, 0, TAU); g.fill();
    g.strokeStyle = a.team ? `rgba(255,90,74,${(.8 * fade).toFixed(3)})` : `rgba(74,168,255,${(.8 * fade).toFixed(3)})`; g.lineWidth = 3; g.stroke();
    g.fillStyle = ice ? `rgba(255,255,255,${(.85 * fade).toFixed(3)})` : `rgba(200,255,150,${(.7 * fade).toFixed(3)})`; for (let i = 0; i < (ice ? 12 : 7); i++) { const aa = i * 2.4 + t * 1.3, d = ((t * .6 + i * .37) % 1); g.beginPath(); g.arc(ax + Math.cos(aa) * rr * .6 * d, ay + Math.sin(aa) * rr * .4 * d - d * TS * .4, TS * .07 * (1 - d) + 1, 0, TAU); g.fill(); } }
  for (const tr of S.traps) { if (tr.team !== 0) continue; const ax = X(tr.x), ay = Y(tr.y), arm = tr.t >= tr.arm; g.globalAlpha = arm ? .85 : .5; g.fillStyle = '#5a3a1a'; g.beginPath(); g.ellipse(ax, ay, TS * .34, TS * .2, 0, 0, TAU); g.fill(); g.strokeStyle = '#d8c8a0'; g.lineWidth = 2;
    g.beginPath(); for (let i = 0; i < 8; i++) { const aa = i / 8 * TAU; g.moveTo(ax + Math.cos(aa) * TS * .14, ay + Math.sin(aa) * TS * .08); g.lineTo(ax + Math.cos(aa) * TS * .34, ay + Math.sin(aa) * TS * .2 - TS * .1); } g.stroke(); g.globalAlpha = 1; }
  for (const s of S.shots) if (s.kind === 'lob' && !(s.what === 'trap' && s.team !== 0)) { g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(X(s.x), Y(s.y), TS * .2, TS * .1, 0, 0, TAU); g.fill();   // l'ombra del lancio e dove cadrà
    if (s.team === 0 || s.what !== 'trap') { g.strokeStyle = s.team ? 'rgba(255,90,74,.5)' : 'rgba(255,255,255,.45)'; g.lineWidth = 2; g.beginPath(); g.ellipse(X(s.tx), Y(s.ty), (s.what === 'trap' ? .4 : s.r) * TS, (s.what === 'trap' ? .4 : s.r) * TS * .72, 0, 0, TAU); g.stroke(); } }
  // ombre e anelli sotto i piedi
  for (const u of S.units) { if (u.dead) continue; const vis = S.visibleTo(0, u); if (!vis) continue; const ux = X(u.px + (u.x - u.px) * al), uy = Y(u.py + (u.y - u.py) * al);
    g.fillStyle = 'rgba(0,0,0,.28)'; g.beginPath(); g.ellipse(ux, uy, TS * .36, TS * .15, 0, 0, TAU); g.fill();
    g.strokeStyle = u === me ? '#ffd35a' : u.team ? '#ff5a4a' : '#4aa8ff'; g.lineWidth = u === me ? 3 : 2.2; g.beginPath(); g.ellipse(ux, uy, TS * .42, TS * .19, 0, 0, TAU); g.stroke(); }
  aimDraw(M, X, Y, al);
  // 3) riga per riga dall'alto: uova, cattivi, poi muri e cespugli di quella riga (così chi sta dietro un muro resta dietro)
  const rows = M.rows || (M.rows = []); for (let r = 0; r < m.H; r++) (rows[r] || (rows[r] = [])).length = 0;
  for (const u of S.units) { if (u.dead) continue; const y = u.py + (u.y - u.py) * al, r = Math.max(0, Math.min(m.H - 1, Math.floor(y))); rows[r].push(u); }
  const egg = eggSpr(), eW = egg.width / RES, eH = egg.height / RES;
  const meX = me.px + (me.x - me.px) * al, meY = me.py + (me.y - me.py) * al;
  for (let r = r0; r <= r1; r++) {
    for (const e of S.eggs) { if (Math.floor(e.y) !== r) continue; let ex = e.x, ey = e.y, z = 0; if (e.popT < .35) { const q = e.popT / .35; ex = e.fx + (e.x - e.fx) * q; ey = e.fy + (e.y - e.fy) * q; z = Math.sin(Math.PI * q) * .8; } else z = .05 * Math.sin(t * 4 + e.id);
      g.drawImage(egg, X(ex) - eW / 2, Y(ey) - eH * .9 - z * TS, eW, eH); }
    const list = rows[r]; if (list.length > 1) list.sort((a, b) => a.y - b.y);
    for (const u of list) unitDraw(M, u, X, Y, al, t);
    for (let c = 0; c < m.W; c++) { const v = wallVar[r * m.W + c]; if (v < 0) continue; const tt = A.tileAt(m, c, r);
      if (tt === A.WALL) { const sp = tileSprite('w', v); g.drawImage(sp, X(c) - TS * .1, Y(r) - WH * TS, sp.width / RES, sp.height / RES); }
      else { const sp = tileSprite('b', v), d = Math.hypot(c + .5 - meX, r + .5 - meY); g.globalAlpha = !me.dead && d < 1.9 ? .45 : 1; g.drawImage(sp, X(c) - TS * .1, Y(r) - BUSHUP * TS, sp.width / RES, sp.height / RES); g.globalAlpha = 1; } }
  }
  // 4) colpi in volo ed effetti
  for (const s of S.shots) shotDraw(s, X, Y, t, S);
  for (const f of S.fx) fxDraw(f, X, Y);
  for (let i = M.fx.length - 1; i >= 0; i--) { const f = M.fx[i]; f.t += dt; if (f.t >= f.T) { M.fx.splice(i, 1); continue; } fxDraw(f, X, Y); }
  // 5) sopra le teste: vita, nome, uova
  for (const u of S.units) if (!u.dead && S.visibleTo(0, u)) headDraw(M, u, X, Y, al);
  // numeri dei danni
  g.textAlign = 'center'; g.font = `${Math.round(Math.max(13, TS * .38))}px "Lilita One", sans-serif`; g.lineWidth = 3; g.strokeStyle = '#1c1a24';
  for (let i = M.nums.length - 1; i >= 0; i--) { const n = M.nums[i]; n.t += dt; if (n.t > .8) { M.nums.splice(i, 1); continue; } const yy = Y(n.y) - n.t * TS * .9; g.globalAlpha = Math.min(1, (.8 - n.t) * 4); g.strokeText(n.v, X(n.x), yy); g.fillStyle = n.c; g.fillText(n.v, X(n.x), yy); }
  g.globalAlpha = 1;
  hudDraw(M, dt, t);
}
function drawClip(img, sx, sy, sw, sh, dx, dy, dw, dh) {     // copia solo la parte che sta dentro l'immagine (fuori resta il colore del bosco)
  const W = img.width, H = img.height; let x0 = sx, y0 = sy, x1 = sx + sw, y1 = sy + sh; if (x0 < 0) x0 = 0; if (y0 < 0) y0 = 0; if (x1 > W) x1 = W; if (y1 > H) y1 = H; if (x1 <= x0 || y1 <= y0) return;
  const kx = dw / sw, ky = dh / sh; g.drawImage(img, x0, y0, x1 - x0, y1 - y0, dx + (x0 - sx) * kx, dy + (y0 - sy) * ky, (x1 - x0) * kx, (y1 - y0) * ky);
}
function unitDraw(M, u, X, Y, al, t) {
  const S = M.S, me = M.me, vis = S.visibleTo(0, u); if (!vis) return;
  let x = u.px + (u.x - u.px) * al, y = u.py + (u.y - u.py) * al, z = 0;
  if (u.air) { const q = Math.min(1, u.air.t / u.air.T); z = Math.sin(Math.PI * q) * 1.3; }
  const ux = X(x), uy = Y(y) - z * TS, hPx = u.H.h * TS;
  const ally = u.team === 0, hidden = u.inBush && u.team === 0 && u !== me, blink = u.invT > 0 && (t * 10 | 0) % 2 === 0, gone = u.vanishT > 0;
  if (u.rageT > 0) { g.fillStyle = `rgba(255,60,40,${(.22 + .1 * Math.sin(t * 12)).toFixed(3)})`; g.beginPath(); g.ellipse(ux, uy - hPx * .45, TS * .6, hPx * .6, 0, 0, TAU); g.fill(); }
  if (hidden || blink || gone) g.globalAlpha = gone ? .35 : hidden ? .6 : .5;
  const o = { t: t + u.id * .37, ph: u.ph * 1.5, walking: u.moving, arm: Math.max(armOf(u.atkT), armOf(u.supT)), id: u.id };
  drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0);
  if (u.stoneT > 0) { const MODE0 = MODE; MODE = 'flash'; FLASH = .7; FLASHC = '150,150,150'; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); MODE = MODE0; FLASH = 0; }   // pietrificato da Medusa
  if (u.hitT > 0) { const MODE0 = MODE; MODE = 'flash'; FLASH = Math.min(.75, u.hitT / .12 * .75); FLASHC = '255,255,255'; drawHero(g, u.k, ux, uy, hPx, o, u.dirX < 0); MODE = MODE0; FLASH = 0; }
  g.globalAlpha = 1;
  if (u.shieldT > 0) { g.strokeStyle = 'rgba(140,210,255,.85)'; g.fillStyle = 'rgba(140,210,255,.18)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(ux, uy - hPx * .45, TS * .62, hPx * .62, 0, 0, TAU); g.fill(); g.stroke(); }
  if (u.stunT > 0 || u.rootT > 0) { g.fillStyle = u.rootT > 0 ? '#9ad06a' : '#ffd35a'; for (let i = 0; i < 3; i++) { const a = t * 5 + i * TAU / 3; g.beginPath(); g.arc(ux + Math.cos(a) * TS * .32, uy - hPx - TS * .12 + Math.sin(a) * TS * .1, Math.max(2, TS * .06), 0, TAU); g.fill(); } }
  if (u.poison) { g.fillStyle = 'rgba(120,230,80,.85)'; for (let i = 0; i < 3; i++) { const d = (t * .8 + i / 3) % 1; g.beginPath(); g.arc(ux + (i - 1) * TS * .18, uy - hPx - d * TS * .4, Math.max(2, TS * .05) * (1 - d * .5), 0, TAU); g.fill(); } }
  if (u.slowT > 0) { g.strokeStyle = 'rgba(150,240,110,.7)'; g.lineWidth = 2; g.beginPath(); g.ellipse(ux, uy, TS * .5, TS * .24, 0, 0, TAU); g.stroke(); }
}
function headDraw(M, u, X, Y, al) {
  const me = M.me, x = X(u.px + (u.x - u.px) * al), z = u.air ? Math.sin(Math.PI * Math.min(1, u.air.t / u.air.T)) * 1.3 : 0, y = Y(u.py + (u.y - u.py) * al) - (u.H.h + .22 + z) * TS;
  const w = Math.max(40, TS * 1.05), h = Math.max(6, TS * .15), f = Math.max(0, u.hp / u.maxHp);
  g.fillStyle = '#1c1a24'; g.fillRect(x - w / 2 - 2, y - 2, w + 4, h + 4);
  g.fillStyle = u === me ? '#5ad46a' : u.team ? '#ff5a4a' : '#4aa8ff'; g.fillRect(x - w / 2, y, w * f, h);
  if (u === me) { const n = u.H.ammo, sw = (w - (n - 1) * 3) / n; for (let i = 0; i < n; i++) { const fill = Math.max(0, Math.min(1, u.ammo - i)); g.fillStyle = '#3a2a1a'; g.fillRect(x - w / 2 + i * (sw + 3), y + h + 4, sw, 5); g.fillStyle = fill >= 1 ? '#ff9a2a' : '#a8682a'; g.fillRect(x - w / 2 + i * (sw + 3), y + h + 4, sw * fill, 5); } }
  // il nome (pronto in un'immagine) e le uova
  let lab = M.labels.get(u.id); if (!lab || lab.k !== TS + '|' + RES) { lab = labelOf(u === me ? 'Tu' : u.H.name, u === me ? '#ffd35a' : u.team ? '#ffb0a8' : '#bfe0ff'); lab.k = TS + '|' + RES; M.labels.set(u.id, lab); }
  g.drawImage(lab, x - lab.width / RES / 2, y - lab.height / RES - 1, lab.width / RES, lab.height / RES);
  if (u.eggs > 0) { const e = eggSpr(), ew = e.width / RES * .8, eh = e.height / RES * .8, yy = y - lab.height / RES - eh - 2; g.drawImage(e, x - ew - 2, yy, ew, eh); g.font = `${Math.round(Math.max(14, TS * .36))}px "Lilita One", sans-serif`; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = '#1c1a24'; g.strokeText(u.eggs, x, yy + eh * .8); g.fillStyle = '#f0d0ff'; g.fillText(u.eggs, x, yy + eh * .8); }
}
function labelOf(txt, col) {
  const fs = Math.round(Math.max(11, TS * .3)), c = document.createElement('canvas'), b = c.getContext('2d'); b.font = `${fs * RES}px "Lilita One", sans-serif`;
  const w = Math.ceil(b.measureText(txt).width + 8 * RES); c.width = w; c.height = Math.ceil(fs * 1.35 * RES); b.font = `${fs * RES}px "Lilita One", sans-serif`; b.textAlign = 'center'; b.textBaseline = 'middle';
  b.lineWidth = 3 * RES; b.strokeStyle = '#1c1a24'; b.strokeText(txt, w / 2, c.height / 2); b.fillStyle = col; b.fillText(txt, w / 2, c.height / 2); return c;
}
function shotDraw(s, X, Y, t, S) {
  const ball = (x, y, r, fill, line) => { g.fillStyle = fill; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); if (line) { g.strokeStyle = line; g.lineWidth = 2; g.stroke(); } };
  if (s.kind === 'lob') {
    if (s.what === 'trap' && s.team !== 0) return;
    const x = X(s.x), y = Y(s.y) - s.z * TS, w = s.what;
    if (w === 'bomb') { ball(x, y, TS * .16, '#26222e'); ball(x + TS * .1, y - TS * .14, TS * .05 + Math.random() * 2, '#ffb34a'); }
    else if (w === 'potion') { g.save(); g.translate(x, y); g.rotate(t * 9); ball(0, TS * .05, TS * .15, '#7ee05a', '#1c1a24'); g.fillStyle = '#c8b8f0'; g.fillRect(-TS * .05, -TS * .2, TS * .1, TS * .14); g.restore(); }
    else if (w === 'cauldron') { g.fillStyle = '#2a2430'; g.beginPath(); g.ellipse(x, y, TS * .3, TS * .24, 0, 0, TAU); g.fill(); g.fillStyle = '#7ee05a'; g.beginPath(); g.ellipse(x, y - TS * .12, TS * .22, TS * .08, 0, 0, TAU); g.fill(); }
    else if (w === 'blizzard') { ball(x, y, TS * .28, 'rgba(200,235,255,.9)', '#6aa8e0'); }
    else if (w === 'fireball') { ball(x, y, TS * .4, 'rgba(255,120,40,.55)'); ball(x, y, TS * .26, '#ffb34a'); ball(x, y, TS * .13, '#fff0b0'); }
    else if (w === 'pot') { g.save(); g.translate(x, y); g.rotate(t * 7); g.fillStyle = '#3a3440'; g.beginPath(); g.ellipse(0, 0, TS * .22, TS * .17, 0, 0, TAU); g.fill(); g.fillStyle = '#9ad06a'; g.fillRect(-TS * .16, -TS * .16, TS * .32, TS * .06); g.restore(); }
    else if (w === 'apple') { ball(x, y, TS * .14, '#e0302a', '#1c1a24'); g.fillStyle = '#5ab83a'; g.fillRect(x - 1, y - TS * .22, 3, TS * .09); }
    else if (w === 'rock') { g.save(); g.translate(x, y); g.rotate(t * 5); g.fillStyle = '#8a8a90'; g.beginPath(); g.moveTo(-TS * .24, 0); g.lineTo(-TS * .1, -TS * .2); g.lineTo(TS * .18, -TS * .16); g.lineTo(TS * .25, TS * .05); g.lineTo(TS * .05, TS * .2); g.lineTo(-TS * .18, TS * .14); g.closePath(); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 2; g.stroke(); g.restore(); }
    else ball(x, y, TS * .16, '#8a6a3a');
    return;
  }
  const x = X(s.x), y = Y(s.y) - TS * .55, L = Math.hypot(s.vx, s.vy) || 1, dx = s.vx / L, dy = s.vy / L, w = s.what;
  if (w === 'anchor') { const o = S.units.find(q => q.id === s.own); if (o && !o.dead) { g.strokeStyle = '#d8c8a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(X(o.x), Y(o.y) - TS * .55); g.lineTo(x, y); g.stroke(); } ball(x, y, TS * .2, '#9aa0b0', '#1c1a24'); return; }
  if (w === 'cannon') { ball(x - dx * TS * .3, y - dy * TS * .3, TS * .3, 'rgba(60,50,70,.35)'); ball(x, y, TS * .32, '#26222e', '#000'); ball(x - TS * .1, y - TS * .1, TS * .07, 'rgba(255,255,255,.4)'); return; }
  if (w === 'spindle') { g.save(); g.translate(x, y); g.rotate(t * 18); g.fillStyle = '#ffd35a'; g.fillRect(-TS * .3, -TS * .05, TS * .6, TS * .1); g.fillStyle = '#c88a2a'; g.beginPath(); g.ellipse(0, 0, TS * .12, TS * .08, 0, 0, TAU); g.fill(); g.restore(); return; }
  if (w === 'bat') { g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx)); const f = Math.sin(t * 30) * .5 + .5; g.fillStyle = '#3a2048'; g.beginPath(); g.moveTo(0, 0); g.lineTo(-TS * .12, -TS * (.12 + .12 * f)); g.lineTo(-TS * .05, 0); g.lineTo(-TS * .12, TS * (.12 + .12 * f)); g.closePath(); g.fill(); ball(TS * .04, 0, TS * .07, '#5a3070'); g.restore(); return; }
  const C = { bolt: ['190,120,255', '#f0d8ff', .9, .2, .13], ice: ['170,225,255', '#ffffff', .8, .16, .11], gaze: ['140,255,140', '#eaffe0', 1.3, .14, .1], wisp: ['230,230,255', '#ffffff', .9, .22, .14], shot: ['255,210,120', '#2a2430', .5, .12, .09] }[w] || ['255,210,120', '#2a2430', .5, .12, .09];
  const tail = TS * C[2], gr = g.createLinearGradient(x - dx * tail, y - dy * tail, x, y); gr.addColorStop(0, `rgba(${C[0]},0)`); gr.addColorStop(1, `rgba(${C[0]},.9)`);
  g.strokeStyle = gr; g.lineWidth = TS * C[3]; g.lineCap = 'round'; g.beginPath(); g.moveTo(x - dx * tail, y - dy * tail); g.lineTo(x, y); g.stroke(); g.lineCap = 'butt';
  ball(x, y, TS * C[4], C[1]);
}
function fxDraw(f, X, Y) {
  const q = f.t / f.T, x = X(f.x), y = Y(f.y), a = 1 - q, tc = f.team ? '255,110,90' : '120,190,255';
  switch (f.type) {
    case 'swipe': { const sc = { flame: '255,140,40', bite: '220,40,60', whip: '200,150,90', club: '230,220,200' }[f.what] || '255,255,255'; g.fillStyle = `rgba(${sc},${((f.what === 'flame' ? .6 : .45) * a).toFixed(3)})`; g.beginPath(); g.moveTo(x, y - TS * .5); g.arc(x, y - TS * .5, f.r * TS * (.6 + .4 * q), f.a - f.arc, f.a + f.arc); g.closePath(); g.fill(); break; }
    case 'boom': { const r = f.r * TS * (.5 + .5 * q); g.fillStyle = f.what === 'potion' || f.what === 'apple' ? `rgba(130,230,90,${(.5 * a).toFixed(3)})` : f.what === 'rock' || f.what === 'pot' ? `rgba(170,150,120,${(.55 * a).toFixed(3)})` : `rgba(255,150,60,${(.55 * a).toFixed(3)})`; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.fill(); g.strokeStyle = `rgba(${tc},${a.toFixed(3)})`; g.lineWidth = 3; g.stroke(); break; }
    case 'quake': { const r = f.r * TS * q; g.strokeStyle = `rgba(160,110,60,${a.toFixed(3)})`; g.lineWidth = 6 * a + 1; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); g.strokeStyle = `rgba(${tc},${(a * .8).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * .8, r * .58, 0, 0, TAU); g.stroke(); break; }
    case 'aura': { const r = f.r * TS * (.4 + .6 * q); g.strokeStyle = `rgba(140,210,255,${a.toFixed(3)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); g.strokeStyle = `rgba(255,211,90,${(a * .7).toFixed(3)})`; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y, r * .85, r * .6, 0, 0, TAU); g.stroke(); break; }
    case 'yank': { const r = f.r * TS * (1 - q * .8); g.strokeStyle = `rgba(230,200,160,${a.toFixed(3)})`; g.lineWidth = 2; for (let i = 0; i < 10; i++) { const aa = i / 10 * TAU; g.beginPath(); g.moveTo(x, y - TS * .6); g.lineTo(x + Math.cos(aa) * r, y + Math.sin(aa) * r * .72); g.stroke(); } break; }
    case 'stare': { g.fillStyle = `rgba(140,255,140,${(.35 * a).toFixed(3)})`; g.beginPath(); g.moveTo(x, y - TS * .6); g.arc(x, y - TS * .6, f.r * TS, f.a - f.arc, f.a + f.arc); g.closePath(); g.fill(); break; }
    case 'healring': { const r = f.r * TS * (.4 + .6 * q); g.strokeStyle = `rgba(110,255,140,${a.toFixed(3)})`; g.lineWidth = 4; g.beginPath(); g.ellipse(x, y, r, r * .72, 0, 0, TAU); g.stroke(); break; }
    case 'spark': { g.fillStyle = `rgba(255,240,180,${a.toFixed(3)})`; const r = TS * (f.big ? .35 : .2) * (.5 + q); g.beginPath(); g.arc(x, y - TS * .55, r, 0, TAU); g.fill(); break; }
    case 'puff': { g.fillStyle = `rgba(255,255,255,${(.4 * a).toFixed(3)})`; g.beginPath(); g.arc(x, y - TS * .55, TS * .15 * (1 + q), 0, TAU); g.fill(); break; }
    case 'poof': { g.fillStyle = `rgba(200,190,220,${(.6 * a).toFixed(3)})`; for (let i = 0; i < 6; i++) { const aa = i / 6 * TAU; g.beginPath(); g.arc(x + Math.cos(aa) * TS * .5 * q, y - TS * .5 + Math.sin(aa) * TS * .3 * q, TS * .22 * (1 - q * .5), 0, TAU); g.fill(); } break; }
    case 'eggpop': { g.strokeStyle = `rgba(240,200,255,${a.toFixed(3)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y - TS * .3, TS * (.2 + .4 * q), 0, TAU); g.stroke(); break; }
  }
}
// la mira: dove andrà il colpo mentre trascini
function aimDraw(M, X, Y, al) {
  const me = M.me; if (me.dead || M.S.over) return; let p = null;
  for (const q of inp.ptr.values()) if (q.role === 'aim' || q.role === 'sup') { p = q; break; }
  if (!p) return; const v = aimVec(p); if (!v) return;
  const sup = p.role === 'sup'; if (sup && me.sup < 1) return; const A0 = sup ? me.H.sup : me.H.atk, L = Math.hypot(v.x, v.y), dx = v.x / L, dy = v.y / L;
  const x0 = X(me.px + (me.x - me.px) * al), y0 = Y(me.py + (me.y - me.py) * al), col = sup ? 'rgba(255,211,90,' : 'rgba(255,255,255,';
  g.fillStyle = col + '.28)'; g.strokeStyle = col + '.75)'; g.lineWidth = 2;
  const type = A0.type;
  if (type === 'lob' || type === 'cauldron' || type === 'trap' || type === 'leap' || type === 'fireball') {
    const d = Math.max(type === 'lob' ? 1.2 : 1, v.mag * A0.range), tx = x0 + dx * d * TS, ty = y0 + dy * d * TS, r = (type === 'trap' ? A0.r * .6 : A0.r) * TS;
    g.setLineDash([6, 6]); g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + tx) / 2, (y0 + ty) / 2 - d * TS * .3, tx, ty); g.stroke(); g.setLineDash([]);
    g.beginPath(); g.ellipse(tx, ty, r, r * .72, 0, 0, TAU); g.fill(); g.stroke();
  } else if (type === 'melee' || type === 'stare' || A.SELF_SUP.has(type)) {
    const r = (type === 'ring' ? A0.range * .6 : type === 'rage' || type === 'vanish' ? 1.2 : A0.range || A0.r) * TS; g.beginPath(); if (type === 'melee' || type === 'stare') { const a = Math.atan2(dy, dx); g.moveTo(x0, y0); g.arc(x0, y0, r, a - A0.arc, a + A0.arc); g.closePath(); } else g.ellipse(x0, y0, r, r * .72, 0, 0, TAU); g.fill(); g.stroke();
  } else {
    let d = A0.range; if (!A0.ghost) for (let s = .2; s <= A0.range; s += .2) { const v2 = A.tileAt(M.S.m, Math.floor(me.x + dx * s), Math.floor(me.y + dy * s)); if (v2 === A.WALL || (type === 'charge' && v2 === A.WATER)) { d = s; break; } }
    const w = (type === 'fan' ? .9 : type === 'cannon' || type === 'charge' ? .9 : .4) * TS, nx = -dy, ny = dx, ex = x0 + dx * d * TS, ey = y0 + dy * d * TS, ww = type === 'fan' ? w * (1 + d / 4) : w;
    g.beginPath(); g.moveTo(x0 + nx * w / 2, y0 + ny * w / 2); g.lineTo(ex + nx * ww / 2, ey + ny * ww / 2); g.lineTo(ex - nx * ww / 2, ey - ny * ww / 2); g.lineTo(x0 - nx * w / 2, y0 - ny * w / 2); g.closePath(); g.fill(); g.stroke();
  }
}
// ================= comandi e punteggio disegnati sullo schermo =================
function hudDraw(M, dt, t) {
  const S = M.S, me = M.me; g.setTransform(RES, 0, 0, RES, 0, 0);
  // punteggio: uova blu · tempo · uova rosse
  const cx = VW / 2, top = SAFE.t + 8, egg = eggSpr(), ew = egg.width / RES * 1.15, eh = egg.height / RES * 1.15;
  g.fillStyle = 'rgba(20,14,36,.78)'; roundRect(cx - 150, top, 300, 46, 14); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke();
  g.font = '28px "Lilita One", sans-serif'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#1c1a24';
  const te = S.teamEggs, tl = Math.ceil(S.timeLeft), mm = Math.floor(tl / 60), ss = tl % 60;
  g.drawImage(egg, cx - 140, top + 23 - eh / 2, ew, eh); g.textAlign = 'left'; g.strokeText(te[0], cx - 140 + ew + 2, top + 24); g.fillStyle = '#7cc4ff'; g.fillText(te[0], cx - 140 + ew + 2, top + 24);
  g.drawImage(egg, cx + 140 - ew, top + 23 - eh / 2, ew, eh); g.textAlign = 'right'; g.strokeText(te[1], cx + 140 - ew - 2, top + 24); g.fillStyle = '#ff8a7a'; g.fillText(te[1], cx + 140 - ew - 2, top + 24);
  g.textAlign = 'center'; g.font = '22px "Lilita One", sans-serif'; const tt = mm + ':' + String(ss).padStart(2, '0'); g.strokeText(tt, cx, top + 24); g.fillStyle = tl <= 30 ? '#ffd35a' : '#f6e7c4'; g.fillText(tt, cx, top + 24);
  // il conto alla rovescia di chi tiene le uova
  if (S.hold.team >= 0 && !S.over) { const n = Math.ceil(S.hold.t), ours = S.hold.team === 0; g.font = `${Math.round(Math.min(64, VH * .12))}px "Lilita One", sans-serif`; g.lineWidth = 6; g.strokeText(n, cx, top + 92); g.fillStyle = ours ? '#7cc4ff' : '#ff8a7a'; g.fillText(n, cx, top + 92);
    g.font = '16px "Nunito", sans-serif'; g.lineWidth = 3; const msg = ours ? 'Resisti con le uova!' : 'Riprendetevi le uova!'; g.strokeText(msg, cx, top + 128); g.fillStyle = '#fff'; g.fillText(msg, cx, top + 128); }
  // messaggi
  let ty = VH * .3; g.font = '20px "Lilita One", sans-serif';
  for (let i = M.toasts.length - 1; i >= 0; i--) { const o = M.toasts[i]; o.t += dt; if (o.t > 2.2) { M.toasts.splice(i, 1); continue; } g.globalAlpha = Math.min(1, (2.2 - o.t) * 3, o.t * 8); g.lineWidth = 4; g.strokeText(o.txt, cx, ty); g.fillStyle = o.col; g.fillText(o.txt, cx, ty); ty += 28; }
  g.globalAlpha = 1;
  // pausa
  const P = HUD.pause; g.fillStyle = 'rgba(20,14,36,.75)'; g.beginPath(); g.arc(P.x, P.y, P.r, 0, TAU); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#f6e7c4'; g.fillRect(P.x - 7, P.y - 8, 5, 16); g.fillRect(P.x + 2, P.y - 8, 5, 16);
  if (save.set.fps) { g.font = '14px "Nunito", sans-serif'; g.textAlign = 'right'; g.fillStyle = 'rgba(0,0,0,.6)'; g.fillRect(VW - SAFE.r - 92, SAFE.t + 8, 84, 22); g.fillStyle = fpsBox.v >= 55 ? '#7dff8a' : fpsBox.v >= 40 ? '#ffd35a' : '#ff8a7a'; g.fillText(fpsBox.v + ' fps', VW - SAFE.r - 14, SAFE.t + 20); }
  if (DEMO) return;
  // joystick per muoversi
  let mv = null, am = null; for (const p of inp.ptr.values()) { if (p.role === 'move') mv = p; else if (!p.mouse) am = p; }
  const jx = mv ? mv.x0 : HUD.joyHome.x, jy = mv ? mv.y0 : HUD.joyHome.y, R = HUD.joyR;
  g.fillStyle = mv ? 'rgba(255,255,255,.14)' : 'rgba(255,255,255,.07)'; g.strokeStyle = mv ? 'rgba(255,255,255,.5)' : 'rgba(255,255,255,.2)'; g.lineWidth = 2.5; g.beginPath(); g.arc(jx, jy, R, 0, TAU); g.fill(); g.stroke();
  let kx = jx, ky = jy; if (mv) { const dx = mv.x - mv.x0, dy = mv.y - mv.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; kx += dx * k; ky += dy * k; }
  g.fillStyle = mv ? 'rgba(255,255,255,.75)' : 'rgba(255,255,255,.28)'; g.beginPath(); g.arc(kx, ky, R * .42, 0, TAU); g.fill();
  // tasto d'attacco: i colpi in canna come spicchi attorno
  const B = HUD.atk, aDrag = am && am.role === 'aim' ? am : null;
  const bx = aDrag ? aDrag.x0 : B.x, by = aDrag ? aDrag.y0 : B.y;
  g.fillStyle = 'rgba(255,106,42,.85)'; g.beginPath(); g.arc(bx, by, B.r * .78, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  const n = me.H.ammo, gap = .14; for (let i = 0; i < n; i++) { const a0 = -Math.PI / 2 + i * TAU / n + gap / 2, a1 = a0 + TAU / n - gap, fill = Math.max(0, Math.min(1, me.ammo - i));
    g.strokeStyle = 'rgba(0,0,0,.45)'; g.lineWidth = 7; g.beginPath(); g.arc(bx, by, B.r * .93, a0, a1); g.stroke(); if (fill > 0) { g.strokeStyle = fill >= 1 ? '#ffb34a' : '#c07a30'; g.lineWidth = 6; g.beginPath(); g.arc(bx, by, B.r * .93, a0, a0 + (a1 - a0) * fill); g.stroke(); } }
  if (aDrag) { const dx = aDrag.x - aDrag.x0, dy = aDrag.y - aDrag.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; g.fillStyle = 'rgba(255,255,255,.8)'; g.beginPath(); g.arc(bx + dx * k, by + dy * k, B.r * .38, 0, TAU); g.fill(); }
  else { g.fillStyle = '#1c1a24'; g.font = `${Math.round(B.r * .55)}px "Lilita One", sans-serif`; g.fillText('✦', bx, by + 2); }
  // super: si riempie colpendo
  const U = HUD.sup, ready = me.sup >= 1, sDrag = am && am.role === 'sup' ? am : null;
  g.fillStyle = ready ? `rgba(255,211,90,${(.85 + .15 * Math.sin(t * 6)).toFixed(3)})` : 'rgba(60,50,80,.75)'; g.beginPath(); g.arc(U.x, U.y, U.r, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  if (!ready) { g.strokeStyle = '#ffd35a'; g.lineWidth = 5; g.beginPath(); g.arc(U.x, U.y, U.r - 4, -Math.PI / 2, -Math.PI / 2 + TAU * me.sup); g.stroke(); }
  if (sDrag) { const dx = sDrag.x - sDrag.x0, dy = sDrag.y - sDrag.y0, L = Math.hypot(dx, dy), k = L > R ? R / L : 1; g.fillStyle = 'rgba(255,255,255,.85)'; g.beginPath(); g.arc(U.x + dx * k, U.y + dy * k, U.r * .45, 0, TAU); g.fill(); }
  else { g.fillStyle = ready ? '#1c1a24' : 'rgba(246,231,196,.6)'; g.font = `${Math.round(U.r * .5)}px "Lilita One", sans-serif`; g.fillText('SUPER', U.x, U.y + 1); }
  // abilità
  const Q = HUD.abl, can = me.abilUses > 0 && me.abilCd <= 0;
  g.fillStyle = can ? 'rgba(90,212,106,.9)' : 'rgba(60,50,80,.75)'; g.beginPath(); g.arc(Q.x, Q.y, Q.r, 0, TAU); g.fill(); g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.stroke();
  if (me.abilCd > 0 && me.abilUses > 0) { g.fillStyle = 'rgba(0,0,0,.45)'; g.beginPath(); g.moveTo(Q.x, Q.y); g.arc(Q.x, Q.y, Q.r - 2, -Math.PI / 2, -Math.PI / 2 + TAU * me.abilCd / 5); g.closePath(); g.fill(); }
  g.font = `${Math.round(Q.r * .48)}px "Lilita One", sans-serif`; g.fillStyle = can ? '#1c1a24' : 'rgba(246,231,196,.6)'; g.fillText(A.ABILITIES[me.abil].name, Q.x, Q.y - 1);
  g.font = `${Math.round(Q.r * .42)}px "Lilita One", sans-serif`; g.fillStyle = '#fff'; g.strokeStyle = '#1c1a24'; g.lineWidth = 3; g.strokeText('×' + me.abilUses, Q.x + Q.r * .75, Q.y - Q.r * .8); g.fillText('×' + me.abilUses, Q.x + Q.r * .75, Q.y - Q.r * .8);
  // sconfitto: si torna tra poco
  if (me.dead && !S.over) { g.fillStyle = 'rgba(13,10,24,.35)'; g.fillRect(0, 0, VW, VH); g.font = `${Math.round(Math.min(44, VH * .09))}px "Lilita One", sans-serif`; g.lineWidth = 5; const s = 'Torni tra ' + Math.ceil(me.respawnT); g.strokeText(s, cx, VH * .45); g.fillStyle = '#f6e7c4'; g.fillText(s, cx, VH * .45); }
  // 3, 2, 1
  if (M.count > 0) { const n2 = Math.ceil(M.count); g.font = `${Math.round(Math.min(110, VH * .22))}px "Lilita One", sans-serif`; g.lineWidth = 8; g.strokeText(n2, cx, VH * .45); g.fillStyle = '#ffd35a'; g.fillText(n2, cx, VH * .45);
    g.font = '20px "Lilita One", sans-serif'; g.lineWidth = 4; const s = 'Prendi le uova al centro e tienile!'; g.strokeText(s, cx, VH * .45 + Math.min(70, VH * .14)); g.fillStyle = '#fff'; g.fillText(s, cx, VH * .45 + Math.min(70, VH * .14)); }
  // prima partita: due suggerimenti finché non li usi
  if (M.tut && M.count <= 0 && !S.over) { g.font = '17px "Nunito", sans-serif'; g.lineWidth = 4;
    if (!M.tutMove) { const s = matchMedia('(pointer:coarse)').matches ? 'Trascina qui per muoverti' : 'W A S D per muoverti'; g.strokeText(s, HUD.joyHome.x + 40, HUD.joyHome.y - HUD.joyR - 18); g.fillStyle = '#fff'; g.fillText(s, HUD.joyHome.x + 40, HUD.joyHome.y - HUD.joyR - 18); }
    if (!M.tutAim) { const s = matchMedia('(pointer:coarse)').matches ? 'Trascina per mirare, tocca per colpire' : 'Clic per colpire, E per il super'; g.textAlign = 'right'; g.strokeText(s, B.x + B.r, B.y - B.r * 2.9); g.fillStyle = '#fff'; g.fillText(s, B.x + B.r, B.y - B.r * 2.9); g.textAlign = 'center'; } }
  g.textBaseline = 'alphabetic';
}
function roundRect(x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }

// ================= partenza =================
if ('serviceWorker' in navigator && location.protocol === 'https:') addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));   // per giocare anche senza connessione
window.__DWA = { start: o => startMatch(o || {}), get match() { return match; }, save, fps: () => fpsBox.v, inp, HUD };
resize();
const ready = Promise.all([document.fonts ? document.fonts.load('20px "Lilita One"').catch(() => {}) : 0, document.fonts ? document.fonts.load('700 16px "Nunito"').catch(() => {}) : 0]);
Promise.race([ready, new Promise(r => setTimeout(r, 2500))]).then(() => {
  requestAnimationFrame(frame);
  if (DEMO) { $('cover').remove(); startMatch({ seed: +QS.get('seed') || 7, teams: QS.get('teams') ? JSON.parse(QS.get('teams')) : undefined }); return; }
  goHome(); const c = $('cover'); c.style.opacity = '0'; setTimeout(() => c.remove(), 400);
});
})();
