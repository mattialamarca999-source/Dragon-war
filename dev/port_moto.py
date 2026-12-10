# Movimento morbido (10 dic 2026): la battaglia va a passi fissi di 1/60 di secondo, ma lo schermo no (a volte 0 passi in un fotogramma, a volte 2;
# sui telefoni a 90/120 Hz un fotogramma sì e uno no senza passo): i personaggi avanzavano a scatti. Ora si disegnano nel punto giusto TRA un passo e l'altro.
# La partita (regole, posizioni vere) non cambia: si sposta solo il disegno. Si può rilanciare.
def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

patch('game.html', [
 ("      else { acc += dt * speed; while (acc >= 1 / 60) { DW.step(s, 1 / 60); acc -= 1 / 60; } }",
  "      else { acc += dt * speed; while (acc >= 1 / 60) { motoPrev(); DW.step(s, 1 / 60); acc -= 1 / 60; } }", 'motoPrev(); DW.step(s, 1 / 60);'),
 ("  if (!(inMenu && !$('ovEgg').hidden)) render(live ? dt : 0);",
  "  const mo = motoIn(); try { if (!(inMenu && !$('ovEgg').hidden)) render(live ? dt : 0); } finally { if (mo) motoOut(); }   // si disegna tra un passo e l'altro, poi le posizioni tornano quelle vere", 'motoIn(); try {'),
 ("function render(dt) {",
  "function motoPrev() {                                                       // prima di ogni passo: dove sono adesso (per disegnarli a metà strada)\n"
  "  for (const u of s.units) u._px = u.x;\n"
  "  if (s.shots) for (const p of s.shots) { p._px = p.x; p._pt = p.t; }\n"
  "}\n"
  "function motoIn() {                                                         // posizioni da disegnare: tra il passo prima e quello dopo, secondo il tempo avanzato\n"
  "  if (inMenu || !running || !s || !s.units || (typeof GUEST === 'function' && GUEST())) return false;\n"
  "  const a = Math.max(0, Math.min(1, acc * 60));\n"
  "  for (const u of s.units) if (u._px !== undefined) { u._cx = u.x; u.x = u._px + (u.x - u._px) * a; }\n"
  "  if (s.shots) for (const p of s.shots) if (p._pt !== undefined) { p._cx = p.x; p._ct = p.t; p.x = p._px + (p.x - p._px) * a; p.t = p._pt + (p.t - p._pt) * a; }\n"
  "  return true;\n"
  "}\n"
  "function motoOut() {                                                        // le posizioni vere tornano al loro posto (la partita non si accorge di niente)\n"
  "  for (const u of s.units) if (u._cx !== undefined) { u.x = u._cx; u._cx = undefined; }\n"
  "  if (s.shots) for (const p of s.shots) if (p._ct !== undefined) { p.x = p._cx; p.t = p._ct; p._ct = undefined; }\n"
  "}\n"
  "function render(dt) {", 'function motoPrev()'),
])
print('movimento ok')
