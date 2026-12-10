# Apertura pulita (7 dic 2026): copertina col drago finché il mondo del menu è pronto. Si può rilanciare.
def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

# 11) apertura pulita: una copertina col drago (come quella del telefono) resta finché il mondo del menu è pronto tutto (giorno, tramonto e notte)
#     e i primi disegni sono fatti; poi sparisce sfumando. Prima il menu si vedeva mentre lo sfondo arrivava a pezzi: grafiche che si sovrapponevano e scatti
patch('game.html', [
 ('<div id="app">', '<div id="bootCover" aria-hidden="true"><img src="icon-192.png" alt=""><i></i></div>\n<div id="app">', 'id="bootCover"'),
 ("#catFill{", "#bootCover{position:fixed;inset:0;z-index:10000;background:#16121f;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:22px;transition:opacity .3s}"
  "#bootCover img{width:120px;height:120px;border-radius:28px;box-shadow:0 8px 30px rgba(0,0,0,.5)}"
  "#bootCover i{display:block;width:56px;height:6px;border-radius:3px;background:linear-gradient(90deg,#ff6a2a,#ffd35a);animation:bootP .8s ease-in-out infinite alternate}"
  "@keyframes bootP{from{opacity:.35;transform:scaleX(.45)}to{opacity:1;transform:scaleX(1)}}#bootCover.out{opacity:0;pointer-events:none}\n#catFill{", '#bootCover{'),
 ("function frame(now) {\n  FRAME_T0 = performance.now(); requestAnimationFrame(frame); if (FPS_ON) fpsTick(now);",
  "let BOOT = 1, BOOT_N = 0; const BOOT_T0 = performance.now();\n"
  "function bootTick() {                                                       // true = questo fotogramma non si disegna (il telefono lavora solo a preparare il mondo)\n"
  "  const el = $('bootCover'), age = performance.now() - BOOT_T0; if (!el) { BOOT = 0; return false; }\n"
  "  if (BOOT === 1) { let done = age > 7000 || GALLERY;\n"
  "    if (!done) { try { NWON = nwOn(); done = !NWON || !NG.nw.finish || NG.nw.finish(40); } catch (e) { done = true; } }\n"
  "    if (!done) return true; BOOT = 2; }\n"
  "  if (++BOOT_N >= 30 || age > 9000) { BOOT = 0; el.classList.add('out'); setTimeout(() => el.remove(), 350); }   // ancora mezzo secondo di disegni veri sotto la copertina (erba, luci, drago), poi via\n"
  "  return false;\n"
  "}\n"
  "function frame(now) {\n  FRAME_T0 = performance.now(); requestAnimationFrame(frame); if (BOOT && bootTick()) { last = now; return; } if (FPS_ON) fpsTick(now);", 'function bootTick()'),
])
print('apertura ok')
