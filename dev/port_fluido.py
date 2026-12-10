# Fluidità (27 nov 2026): niente salti di luce o di nitidezza mentre si gioca, immagini dei personaggi preparate senza scatti, cielo nascosto non più disegnato. Si può rilanciare.
def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

patch('game.html', [
 # 1) qualità luci e risoluzione: si misurano sempre, ma si cambiano solo quando non si sta combattendo (menu, conto alla rovescia, pausa, fine):
 #    prima cambiavano a metà battaglia, appena c'era uno scatto (per esempio a un tocco) → luci, lucciole e nitidezza saltavano
 ("const LQ_FT = [];",
  "const LQ_FT = []; let LQ_NEXT = null;\n"
  "const LIVE = () => typeof running !== 'undefined' && running && !paused && !ended && !inMenu && countT <= 0;   // si sta combattendo: niente cambi visibili",
  'let LQ_NEXT = null;'),
 ("  if (med > 1 / 42 && LQ > 1) LQ--; else if (med < 1 / 57 && LQ < 3) LQ++;\n}",
  "  const cur = LQ_NEXT ?? LQ; if (med > 1 / 42 && cur > 1) LQ_NEXT = cur - 1; else if (med < 1 / 57 && cur < 3) LQ_NEXT = cur + 1;\n"
  "}\n"
  "function lqLater() { if (LQ_NEXT != null && !LIVE()) { if (LQ_SET === 'auto') LQ = LQ_NEXT; LQ_NEXT = null; } }   // il cambio deciso si fa al momento giusto",
  'function lqLater()'),
 ("function lqSet(v) { LQ_SET = v; LQ = v === 'auto' ? 2 : +v;", "function lqSet(v) { LQ_SET = v; LQ_NEXT = null; LQ = v === 'auto' ? 2 : +v;", 'LQ_SET = v; LQ_NEXT = null;'),
 ("  if (p80 > 1 / 45 && RES > .6) { RES = Math.round((RES - .1) * 10) / 10; RES_GOOD = 0; resApply(); }\n"
  "  else if (med < 1 / 57 && p80 < 1 / 50 && RES < 1) { if (++RES_GOOD >= 4) { RES = Math.round((RES + .1) * 10) / 10; RES_GOOD = 0; resApply(); } }\n"
  "  else RES_GOOD = 0;\n}",
  "  const cur = RES_NEXT ?? RES;\n"
  "  if (p80 > 1 / 45 && cur > .6) { if (++RES_BAD >= 2) { RES_NEXT = Math.round((cur - .1) * 10) / 10; RES_BAD = 0; } RES_GOOD = 0; }   // due misure lente di fila, non uno scatto solo\n"
  "  else if (med < 1 / 57 && p80 < 1 / 50 && cur < 1) { RES_BAD = 0; if (++RES_GOOD >= 4) { RES_NEXT = Math.round((cur + .1) * 10) / 10; RES_GOOD = 0; } }\n"
  "  else { RES_GOOD = 0; RES_BAD = 0; }\n"
  "}\n"
  "let RES_NEXT = null, RES_BAD = 0;\n"
  "function resLater() { if (RES_NEXT != null && !LIVE()) { if (RES_NEXT !== RES) { RES = RES_NEXT; resApply(); } RES_NEXT = null; } }   // la nitidezza cambia solo fuori dal combattimento",
  'function resLater()'),
 ("time += rdt; lqTick(rdt); resTick(rdt);", "time += rdt; lqTick(rdt); resTick(rdt); lqLater(); resLater();", 'lqLater(); resLater();'),
 # 2) il cielo dello schermo resta sotto lo sfondo nuovo (che è pieno): non serve disegnarlo, né le stelle
 ("function drawSkyScreen() {\n", "function drawSkyScreen() {\n  if (NWON && NG.nw && NG.nw.ready && NG.nw.ready()) return;                 // lo sfondo dei mondi copre già tutto lo schermo\n", 'lo sfondo dei mondi copre già tutto lo schermo'),
 # 3) immagini pronte dei personaggi: al massimo ~2,5 ms al fotogramma per disegnarne di nuove; intanto si usa quella più vicina che c'è già
 ("const SPR_MAX = 1.8e7, SPR_BUDGET = 8;",
  "const SPR_MAX = 1.8e7, SPR_BUDGET = 8, SPR_MSMAX = 2.5; let SPR_MS = 0;\n"
  "const SPR_ALT = new Map(), SPR_UL = new Map();                               // per ogni posa: le grandezze già pronte; per ogni personaggio: l'ultima immagine usata\n"
  "function sprAlt(base, qi, ul) {                                              // un'immagine già pronta da usare al posto di quella che manca (per uno o due fotogrammi)\n"
  "  const m = SPR_ALT.get(base); let best = null, bd = 1e9;\n"
  "  if (m) for (const [q, key] of m) { const e = SPR.get(key); if (!e) { m.delete(q); continue; } const d = Math.abs(q - qi) + (q < qi ? .5 : 0); if (d < bd) { bd = d; best = e; } }\n"
  "  if (best) return best; const k2 = SPR_UL.get(ul); return (k2 && SPR.get(k2)) || null;\n"
  "}",
  'function sprAlt(base, qi, ul)'),
 ("  const [p, pk] = sprPose(k, o), key = k + '|' + pk + '|' + qi;              // la luce del momento NON entra nel nome: l'immagine resta buona dal giorno alla notte\n"
  "  let e = SPR.get(key);\n"
  "  if (e) { SPR.delete(key); SPR.set(key, e); }\n"
  "  else {\n"
  "    if (m !== 'normal' || SPR_NEW >= SPR_BUDGET) return false;                // niente immagine pronta: si disegna come prima\n"
  "    SPR_NEW++; const b = sprBox(k, o, fn), cv = document.createElement('canvas');",
  "  const [p, pk] = sprPose(k, o), base = k + '|' + pk, key = base + '|' + qi, ul = k + '|' + (o.look || '') + '|' + (SUB[k] ? (o.id || 0) % 6 : '');   // la luce del momento NON entra nel nome: l'immagine resta buona dal giorno alla notte\n"
  "  let e = SPR.get(key);\n"
  "  if (e) { SPR.delete(key); SPR.set(key, e); }\n"
  "  else if (m !== 'normal' || SPR_MS >= SPR_MSMAX || SPR_NEW >= SPR_BUDGET) { e = sprAlt(base, qi, ul); if (!e) return false; }   // tempo finito: si usa quella più vicina, la nuova arriva nei prossimi fotogrammi\n"
  "  else {\n"
  "    const t0 = performance.now(); SPR_NEW++; const b = sprBox(k, o, fn), cv = document.createElement('canvas');",
  'const t0 = performance.now(); SPR_NEW++;'),
 ("    e = { cv, b, sil: {} }; SPR.set(key, e); SPR_PX += cv.width * cv.height;",
  "    e = { cv, b, sil: {}, key }; SPR.set(key, e); SPR_PX += cv.width * cv.height; SPR_MS += performance.now() - t0;\n"
  "    let am = SPR_ALT.get(base); if (!am) SPR_ALT.set(base, am = new Map()); am.set(qi, key);",
  'SPR_MS += performance.now() - t0;'),
 ("  const b = e.b; c.save(); c.rotate((o.lean || 0) * .5);", "  if (e.key) SPR_UL.set(ul, e.key);\n  const b = e.b; c.save(); c.rotate((o.lean || 0) * .5);", 'if (e.key) SPR_UL.set(ul, e.key);'),
 ("frame: () => { SPR_NEW = 0; }", "frame: () => { SPR_NEW = 0; SPR_MS = 0; }", 'SPR_NEW = 0; SPR_MS = 0;'),
])
print('fluido ok')

# 4) i numeri e le barre sopra la battaglia si riscrivono solo quando cambiano (prima a ogni fotogramma: il telefono rifaceva stile e impaginazione 60 volte al secondo);
#    la barra della cattiveria si allunga con una trasformazione, che non rifà l'impaginazione
patch('game.html', [
 ("#catFill{position:absolute;inset:0 auto 0 0;width:0;", "#catFill{position:absolute;inset:0 auto 0 0;width:100%;transform-origin:0 50%;transform:scaleX(0);will-change:transform;", 'transform-origin:0 50%;transform:scaleX(0)'),
 ("function updateHud() {\n  const me = ME(), w = me.wallet, max = DW.walletCap(s, MYPI());\n  $('catFill').style.width = (100 * w.cur / max) + '%';\n  $('catNum').textContent = `${Math.floor(w.cur)} / ${max}`;",
  "const HUD = (el, k, v, f) => { if (el['_h' + k] !== v) { el['_h' + k] = v; f(el, v); } };   // scrive solo se il valore è cambiato\n"
  "function updateHud() {\n  const me = ME(), w = me.wallet, max = DW.walletCap(s, MYPI());\n"
  "  HUD($('catFill'), 'w', Math.round(1000 * Math.min(1, w.cur / max)) / 1000, (el, v) => { el.style.transform = 'scaleX(' + v + ')'; });\n"
  "  HUD($('catNum'), 't', `${Math.floor(w.cur)} / ${max}`, (el, v) => { el.textContent = v; });", 'const HUD = (el, k, v, f)'),
 ("  $('walletInfo').textContent = isFinite(c) ? `Liv ${w.lv} → ${w.lv + 1} · ${c}` : `Liv ${w.lv} · al massimo`;",
  "  HUD($('walletInfo'), 't', isFinite(c) ? `Liv ${w.lv} → ${w.lv + 1} · ${c}` : `Liv ${w.lv} · al massimo`, (el, v) => { el.textContent = v; });", "HUD($('walletInfo')"),
 ("  fb.style.setProperty('--p', p + '%'); fb.classList.toggle('ready', p >= 100);\n  $('fireTxt').innerHTML = noF ? tr(NET.g || s.mp || s.guest ? 'Niente fiammata' : 'In sciopero').replace(' ', '<br>') : p >= 100 ? 'Fiammata!' : `Fiammata<br>${p}%`;\n  $('goldTxt').textContent = save.gold.toLocaleString(LOC());",
  "  HUD(fb, 'p', p, (el, v) => { el.style.setProperty('--p', v + '%'); el.classList.toggle('ready', v >= 100); });\n"
  "  HUD($('fireTxt'), 'h', noF ? tr(NET.g || s.mp || s.guest ? 'Niente fiammata' : 'In sciopero').replace(' ', '<br>') : p >= 100 ? 'Fiammata!' : `Fiammata<br>${p}%`, (el, v) => { el.innerHTML = v; });\n"
  "  HUD($('goldTxt'), 'g', save.gold + LANG, el => { el.textContent = save.gold.toLocaleString(LOC()); });", "HUD($('goldTxt')"),
])
print('hud ok')

# 5) in battaglia, se la scena cambia di pochi pixel (la barra delle carte o un tasto che a un tocco diventa un filo più alto), non si rifà niente:
#    prima ogni volta si svuotava la tela e si ridisegnava tutto lo sfondo (scatto + giorno/notte che "saltava" mentre lo sfondo si rifaceva)
patch('game.html', [
 ("function resize() {\n  const r = $('stage').getBoundingClientRect();\n",
  "function resize(ro) {\n  const r = $('stage').getBoundingClientRect();\n"
  "  if (Array.isArray(ro) && running && !inMenu && W > 0 && Math.abs(r.width - W) < 2 && Math.abs(r.height - H) < Math.max(24, H * .06)) return;   // pochi pixel: la tela si allarga da sola, senza rifare la scena\n",
  'Array.isArray(ro) && running && !inMenu'),
])
print('resize ok')

# 6) schermata della squadra più pronta ai tocchi: la scena dietro (quasi coperta) si disegna un fotogramma su tre; la griglia si costruisce a pezzi
#    più piccoli senza rifare ogni volta i posti della squadra; i posti e i filtri si toccano solo dove cambia qualcosa
patch('game.html', [
 ("function frame(now) {\n  requestAnimationFrame(frame);                                            // il prossimo fotogramma è prenotato anche se questo dovesse fallire\n"
  "  const rdt = Math.min(.1, (now - last) / 1000); last = now; time += rdt; lqTick(rdt); resTick(rdt); lqLater(); resLater();",
  "let FSKIP = 0, SQ_EL = null;\n"
  "const SQ_THR = () => inMenu && !running && (SQ_EL || (SQ_EL = ['squad', 'forge', 'wanted', 'album', 'shop', 'clan', 'friends', 'board', 'online', 'miss', 'capr'].map($).filter(Boolean))).some(e => !e.hidden);   // schermate con le liste: la scena dietro è scurita e quasi coperta\n"
  "function frame(now) {\n  requestAnimationFrame(frame);                                            // il prossimo fotogramma è prenotato anche se questo dovesse fallire\n"
  "  const thr = SQ_THR(); if (thr && (FSKIP = (FSKIP + 1) % 5)) return;     // un fotogramma su cinque: il telefono resta libero per i tocchi\n"
  "  const rdt = Math.min(.1, (now - last) / 1000); last = now; time += rdt; if (!thr) { lqTick(rdt); resTick(rdt); } lqLater(); resLater();",
  'const SQ_THR = ()'),
 ("  for (const [kk, c] of Object.entries(sqCards)) if (!before.has(kk)) sqPaint(kk, c);\n  sqFilter(); renderSquad(); if (!done) setTimeout(sqBuildMore, 30);",
  "  for (const [kk, c] of Object.entries(sqCards)) if (!before.has(kk)) { sqPaint(kk, c); const at = sqSel.indexOf(kk), bd = c.querySelector('.badge'); c.classList.toggle('sel', at >= 0); bd.hidden = at < 0; if (at >= 0) setTx(bd, at + 1); }\n"
  "  sqFilter(); if (done) renderSquad(); else setTimeout(sqBuildMore, 60);   // i posti della squadra si rifanno una volta sola, alla fine",
  'if (done) renderSquad(); else setTimeout(sqBuildMore, 60);'),
 ("const before = new Set(Object.keys(sqCards)), done = sqBuild(10, forgeFiltered(sqF).concat(DW.ROSTER));",
  "const before = new Set(Object.keys(sqCards)), done = sqBuild(6, forgeFiltered(sqF).concat(DW.ROSTER), 6);", 'sqBuild(6, forgeFiltered(sqF).concat(DW.ROSTER), 6)'),
 ("  for (const [kk, c] of Object.entries(sqCards)) { c.hidden = !pos.has(kk); c.style.order = pos.has(kk) ? pos.get(kk) : 999; }",
  "  for (const [kk, c] of Object.entries(sqCards)) { const h = !pos.has(kk), o = String(h ? 999 : pos.get(kk)); if (c.hidden !== h) c.hidden = h; if (c.style.order !== o) c.style.order = o; }   // si scrive solo se cambia",
  'if (c.hidden !== h) c.hidden = h;'),
 ("  const slots = $('sqSlots'); slots.innerHTML = '';\n  for (let i = 0; i < sqMax; i++) {\n    const kk = sqSel[i], sl = document.createElement('button'); sl.className = 'slot' + (kk ? ' full' : '');",
  "  const slots = $('sqSlots'); while (slots.children.length > sqMax) slots.lastChild.remove();\n  for (let i = 0; i < sqMax; i++) {\n"
  "    const kk = sqSel[i], id = (kk || '') + '|' + LANG + '|' + (kk && save.look ? save.look[kk] || '' : ''), old = slots.children[i]; if (old && old._k === id) continue;   // posto uguale a prima: non si rifà\n"
  "    const sl = document.createElement('button'); sl._k = id; sl.className = 'slot' + (kk ? ' full' : '');",
  'old && old._k === id'),
 ("    else sl.setAttribute('aria-label', 'Posto libero');\n    slots.appendChild(sl);",
  "    else sl.setAttribute('aria-label', 'Posto libero');\n    old ? slots.replaceChild(sl, old) : slots.appendChild(sl);", 'old ? slots.replaceChild(sl, old)'),
])
print('squadra ok')

# 7) i lavori di sottofondo (sfondo della battaglia, griglia della squadra, icone) si fermano un attimo quando tocchi lo schermo: prima rispondono i tocchi
patch('game.html', [
 ("const NG = (() => {", "let TOUCH_T = -1e9; addEventListener('pointerdown', () => { TOUCH_T = performance.now(); }, { capture: true, passive: true });\n"
  "function inputBusy() { return performance.now() - TOUCH_T < 350 || !!(navigator.scheduling && navigator.scheduling.isInputPending && navigator.scheduling.isInputPending()); }   // un tocco appena fatto o in arrivo\n"
  "const NG = (() => {", 'function inputBusy()'),
 ("function sqBuildMore() {                                                    // squadra aperta prima che la griglia fosse pronta: 10 carte alla volta, senza bloccare\n  if ($('squad').hidden) return sqBuildIdle();",
  "function sqBuildMore() {                                                    // squadra aperta prima che la griglia fosse pronta: 10 carte alla volta, senza bloccare\n  if ($('squad').hidden) return sqBuildIdle();\n  if (inputBusy()) return setTimeout(sqBuildMore, 100);                      // hai appena toccato: prima rispondo a te", 'if (inputBusy()) return setTimeout(sqBuildMore, 100);'),
 ("  const step = dl => { if (running && !paused) return setTimeout(() => idleDo(step), 1500);   // in battaglia si aspetta: tutto il telefono per la battaglia",
  "  const step = dl => { if (running && !paused) return setTimeout(() => idleDo(step), 1500);   // in battaglia si aspetta: tutto il telefono per la battaglia\n    if (inputBusy()) return setTimeout(() => idleDo(step), 200);", 'if (inputBusy()) return setTimeout(() => idleDo(step), 200);'),
])
print('tocchi ok')

# 8) le figure delle carte nella griglia della squadra si disegnano solo quando si vedono (prima tutte e 80 appena aperta la schermata)
patch('game.html', [
 ("function sqBuild(n, list = DW.ROSTER, ms = 8) {",
  "const SQ_TODO = new Set(); let SQ_IO = null, SQ_RAF = 0;\n"
  "function sqLazy(c, kk) {                                                    // la figura della carta arriva quando la carta entra nello schermo\n"
  "  if (!window.IntersectionObserver) return drawCard(c.querySelector('canvas'), kk);\n"
  "  c._kk = kk; if (!SQ_IO) SQ_IO = new IntersectionObserver(es => { for (const e of es) if (e.isIntersecting) { SQ_IO.unobserve(e.target); SQ_TODO.add(e.target); } sqLazyRun(); }, { rootMargin: '160px 0px' });\n"
  "  SQ_IO.observe(c);\n"
  "}\n"
  "function sqLazyRun() {                                                      // poche figure per fotogramma, mai più di ~6 ms\n"
  "  if (SQ_RAF || !SQ_TODO.size) return; SQ_RAF = requestAnimationFrame(() => { SQ_RAF = 0; const t0 = performance.now();\n"
  "    for (const c of SQ_TODO) { if (performance.now() - t0 > 6) break; SQ_TODO.delete(c); c._seen = 1; drawCard(c.querySelector('canvas'), c._kk); }\n"
  "    sqLazyRun(); });\n"
  "}\n"
  "function sqBuild(n, list = DW.ROSTER, ms = 8) {", 'function sqLazy(c, kk)'),
 ("    drawCard(c.querySelector('canvas'), kk);\n    c.onclick = () => pickSquad(kk); longPress(c, () => openUnit(kk, 'squad'));",
  "    sqLazy(c, kk);\n    c.onclick = () => pickSquad(kk); longPress(c, () => openUnit(kk, 'squad'));", 'sqLazy(c, kk);\n    c.onclick'),
 ("  setTx(c.querySelector('.nm'), dispName(kk)); drawCard(c.querySelector('canvas'), kk); c.dataset.r",
  "  setTx(c.querySelector('.nm'), dispName(kk)); if (c._seen || !c._kk) drawCard(c.querySelector('canvas'), kk); c.dataset.r", 'if (c._seen || !c._kk) drawCard'),
])
print('carte ok')

# 9) disegni pronti prima: durante il 3-2-1 (e poi nei ritagli di tempo) si preparano le pose dei cattivi della squadra, come appariranno sul campo:
#    al primo tocco di ogni carta il personaggio è già pronto (prima: scatto mentre si disegnava la prima volta)
patch('game.html', [
 ("frame: () => { SPR_NEW = 0; SPR_MS = 0; }", "frame: () => { SPR_NEW = 0; SPR_MS = 0; }, sprFree: () => { SPR_NEW = 0; SPR_MS = 0; }", 'sprFree: () =>'),
 ("drawUnits(dt); drawHooks(dt);", "drawUnits(dt); pwTick(); drawHooks(dt);", 'drawUnits(dt); pwTick();'),
 ("function drawUnits(dt) {",
  "let PW = [], PW_S = null, PW_X = null, PW_TS = null, PW_I = 0, FRAME_T0 = 0;\n"
  "function pwPlan() {                                                         // una battaglia finta, solo in memoria: dove passeranno i cattivi della squadra e i buoni di questo castello\n"
  "  const ks = [...new Set((s.hand || []).concat(s.queue || []))].filter(k => DW.U[k]);\n"
  "  try { PW_TS = structuredClone(s); } catch (e) { PW_TS = null; return; }\n"
  "  const ts = PW_TS; ts.units = []; ts.ev = []; ts.wallet.cur = 1e9; ts.hand = ks.slice(); ts.queue = []; PW_I = 0;\n"
  "  for (const k of ks) { try { DW.spawn(ts, k); } catch (e) {} }\n"
  "}\n"
  "function pwSim() {                                                          // mezzo secondo di battaglia finta: si annotano posti e pose\n"
  "  const ts = PW_TS; if (!ts) return; try { for (let j = 0; j < 30 && !ts.over; j++) DW.step(ts, 1 / 60); ts.ev = []; } catch (e) { PW_TS = null; return; }\n"
  "  for (const u of ts.units) { if (u.dead || !DRAW[vis(u.k)]) continue; const c = Object.assign({}, u);\n"
  "    if (u.st === 'walk') for (let f = 0; f < 10; f++) PW.push([c, 'w', f]); else for (let i = -4; i <= 4; i++) if (i) PW.push([c, 'a', i / 4]); }\n"
  "  if (++PW_I >= 16 || ts.over || PW.length > 900) PW_TS = null;\n"
  "}\n"
  "function pwTick() {                                                         // un po' alla volta: nel 3-2-1 fino a 9 ms per fotogramma, poi solo se il fotogramma è leggero\n"
  "  if (inMenu || !running || GALLERY || (typeof GUEST === 'function' && GUEST())) return;\n"
  "  if (PW_S !== s) { PW_S = s; PW = []; PW_TS = null; if (countT > 0) pwPlan(); }\n"
  "  if (!PW.length && !PW_TS) return;\n"
  "  const now = performance.now(), bud = countT > 0 ? 9 : (now - FRAME_T0 < 7 ? 2.5 : 0); if (!bud) return;\n"
  "  if (!PW_X) { const c = document.createElement('canvas'); c.width = c.height = 1; PW_X = c.getContext('2d'); }   // si disegna su un foglio da un pixel: conta solo l'immagine pronta che resta in memoria\n"
  "  const real = ctx, T = ctx.getTransform(), oldM = MODE; ctx = PW_X; ctx.setTransform(T);\n"
  "  try { while ((PW.length || PW_TS) && performance.now() - now < bud) { if (!PW.length) { pwSim(); continue; } const [u, kind, v] = PW.shift();\n"
  "      const sc = SC[vis(u.k)] * eScale(u.k) * CS * pz(u.x, u.y), dy = dyAt(u.x, u.y), o = unitParams(u);\n"
  "      if (kind === 'w') { o.walking = true; o.arm = 0; o.ph = v / 10 * Math.PI * 2 + .01; } else { o.walking = false; o.arm = v > 0 ? -1.5 * v : 1.3 * -v; }\n"
  "      if (NG.sprFree) NG.sprFree(); MODE = 'normal'; ctx.save(); ctx.translate(u.x, dy); ctx.scale(sc * (u.side ? -1 : 1), sc); CHAR = true; RIM = u.side ? -1 : 1; DRAW[vis(u.k)](o); ctx.restore(); } }\n"
  "  catch (e) { PW = []; PW_TS = null; } finally { ctx = real; MODE = oldM; if (NG.sprFree) NG.sprFree(); }\n"
  "}\n"
  "function drawUnits(dt) {", 'function pwTick()'),
 ("function frame(now) {\n  requestAnimationFrame(frame);", "function frame(now) {\n  FRAME_T0 = performance.now(); requestAnimationFrame(frame);", 'FRAME_T0 = performance.now(); requestAnimationFrame'),
])
# 10) luci più leggere con la folla: con più di 30 personaggi i due fogli delle luci si rifanno un fotogramma sì e uno no (si incollano sempre);
#     fiammelle, sole basso e lucciole nitide restano a ogni fotogramma
patch('game.html', [
 ("  const m = LXMC; lxBuf(LXM, m, lw, lh); const hy = Math.max(0, Math.min(lh, groundY * sc));\n  if (d > .02) {",
  "  const m = LXMC, hy = Math.max(0, Math.min(lh, groundY * sc)), skip = LX_HALF(lw, lh);\n  if (!skip) { lxBuf(LXM, m, lw, lh);\n  if (d > .02) {", 'skip = LX_HALF(lw, lh)'),
 ("  m.globalAlpha = lerp(.22, .58, d) + .1 * S; m.drawImage(lxVig(), 0, 0, lw, lh); m.globalAlpha = 1;\n",
  "  m.globalAlpha = lerp(.22, .58, d) + .1 * S; m.drawImage(lxVig(), 0, 0, lw, lh); m.globalAlpha = 1;\n  }\n", 'm.globalAlpha = 1;\n  }\n'),
 ("  const a = LXAC; lxBuf(LXA, a, lw, lh); a.globalCompositeOperation = 'lighter';",
  "  const a = LXAC, nl = .12 + .88 * d; let sunS = null; if (!skip) { lxBuf(LXA, a, lw, lh); a.globalCompositeOperation = 'lighter';", 'let sunS = null; if (!skip)'),
 ("  world(a); const nl = .12 + .88 * d;\n", "  world(a);\n", 'nl = .12 + .88 * d; let sunS'),
 ("  let sunS = null;\n  if (sp && !sp.noSun && d < .9) {", "  if (sp && !sp.noSun && d < .9) {", 'LX_SUNS = sunS; }'),
 ("  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.drawImage(LXA, 0, 0, lw, lh, 0, 0, W, H);",
  "  LX_SUNS = sunS; } else sunS = LX_SUNS;\n  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.drawImage(LXA, 0, 0, lw, lh, 0, 0, W, H);", 'LX_SUNS = sunS; }'),
 ("function nwLights() {",
  "let LX_ODD = 0, LX_SUNS = null;\n"
  "function LX_HALF(lw, lh) {                                                   // tanti personaggi: i fogli luce si rifanno un fotogramma sì e uno no\n"
  "  if (inMenu || !LXM || LXM.width !== lw || LXM.height !== lh) return false; let n = 0; for (const u of s.units) if (!u.dead && ++n > 30) break;\n"
  "  return n > 30 && !!(LX_ODD ^= 1);\n"
  "}\n"
  "function nwLights() {", 'function LX_HALF('),
])
print('pronti e luci ok')

