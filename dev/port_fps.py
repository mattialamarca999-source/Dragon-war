# Contatore dei fotogrammi (5 dic 2026): un interruttore nelle Impostazioni mostra in alto quanto è fluido il gioco su questo telefono,
# così uno screenshot dice dove scatta. Spento di base; si ricorda la scelta. Si può rilanciare.
import json

def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

patch('game.html', [
 ('        <div class="setRow"><span>📳 Vibrazione</span><button class="upBtn" id="setVib" aria-pressed="true">Sì</button></div>\n',
  '        <div class="setRow"><span>📳 Vibrazione</span><button class="upBtn" id="setVib" aria-pressed="true">Sì</button></div>\n'
  '        <div class="setRow"><span>📊 Contatore fotogrammi</span><button class="upBtn" id="setFps" aria-pressed="false">No</button></div>\n', 'id="setFps"'),
 ("  $('setVib').textContent = S.vib ? 'Sì' : 'No';",
  "  $('setFps').textContent = FPS_ON ? 'Sì' : 'No'; $('setFps').setAttribute('aria-pressed', String(FPS_ON));\n  $('setVib').textContent = S.vib ? 'Sì' : 'No';", "$('setFps').textContent"),
 ("  $('setVib').onclick = () => {",
  "  $('setFps').onclick = () => { fpsSet(!FPS_ON); showSettings(); };\n  $('setVib').onclick = () => {", "$('setFps').onclick"),
 ("function frame(now) {\n  FRAME_T0 = performance.now(); requestAnimationFrame(frame);",
  "let FPS_ON = false, FPS_EL = null, FPS_D = [], FPS_J = [], FPS_LAST = 0, FPS_SHOW = 0;\n"
  "try { FPS_ON = localStorage.getItem('dw_fps') === '1'; } catch (e) {}\n"
  "function fpsSet(v) { FPS_ON = v; try { localStorage.setItem('dw_fps', v ? '1' : '0'); } catch (e) {} if (FPS_EL) FPS_EL.hidden = !v; FPS_D = []; FPS_J = []; }\n"
  "function fpsTick(now) {                                                     // quanto dura ogni fotogramma e quanto lavora il gioco dentro\n"
  "  if (!FPS_EL) { FPS_EL = document.createElement('div'); FPS_EL.id = 'fpsBox'; FPS_EL.setAttribute('aria-hidden', 'true'); document.body.appendChild(FPS_EL); }\n"
  "  FPS_EL.hidden = false; const t0 = FRAME_T0;\n"
  "  if (FPS_LAST) FPS_D.push([now, now - FPS_LAST]); FPS_LAST = now; queueMicrotask(() => FPS_J.push([now, performance.now() - t0]));   // a fotogramma finito\n"
  "  while (FPS_D.length && now - FPS_D[0][0] > 10000) FPS_D.shift(); while (FPS_J.length && now - FPS_J[0][0] > 1000) FPS_J.shift();\n"
  "  if (now - FPS_SHOW < 500) return; FPS_SHOW = now;\n"
  "  const s1 = FPS_D.filter(d => now - d[0] <= 1000), fps = s1.length, worst = Math.max(0, ...FPS_D.filter(d => now - d[0] <= 2000).map(d => d[1])), jank = FPS_D.filter(d => d[1] > 34).length;\n"
  "  const js = FPS_J.map(d => d[1]).sort((a, b) => a - b), jm = js.length ? js[js.length >> 1] : 0, nu = !inMenu && s && s.units ? s.units.filter(u => !u.dead).length : 0;\n"
  "  FPS_EL.textContent = `${fps} fps · max ${Math.round(worst)} ms · JS ${jm.toFixed(1)} ms · ⚠️ ${jank}/10s` + (nu ? ` · 👾 ${nu}` : '') + ` · RES ${Math.round(RES * 100)}% · LQ ${LQ}`;\n"
  "}\n"
  "function frame(now) {\n  FRAME_T0 = performance.now(); requestAnimationFrame(frame); if (FPS_ON) fpsTick(now);", 'function fpsTick(now)'),
 ("#catFill{", "#fpsBox{position:fixed;top:calc(env(safe-area-inset-top,0px) + 2px);left:50%;transform:translateX(-50%);z-index:9999;pointer-events:none;font:600 10px/1.3 ui-monospace,Menlo,Consolas,monospace;color:#fff;background:rgba(0,0,0,.62);padding:2px 7px;border-radius:8px;white-space:nowrap}\n#catFill{", '#fpsBox{'),
])

for fn, tr in [('i18n/en.json', {'📊 Contatore fotogrammi': '📊 Frame counter'}), ('i18n/es.json', {'📊 Contatore fotogrammi': '📊 Contador de fotogramas'})]:
    d = json.load(open(fn, encoding='utf-8')); d.update(tr); json.dump(d, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('contatore ok')
