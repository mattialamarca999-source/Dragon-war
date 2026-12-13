# Età e permesso del genitore (10 dic 2026). La prima volta che si apre una funzione online (Amici, Online, Clan) il gioco chiede mese e anno di nascita,
# in modo neutro, e salva SOLO se hai meno o più di 14 anni. Sotto i 14: amici solo col codice (il nome non si trova cercandolo), solo frasi pronte (già così),
# niente clan né chat del clan, niente classifica pubblica. Un genitore può dare il permesso (domanda per adulti + dichiarazione) e toglierlo dalle Impostazioni.
# Nelle Impostazioni anche i collegamenti a Privacy, Termini ed Elimina account. Si può rilanciare.
import json

def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

OV = '''    <div class="ov" id="ovAge" hidden>
      <div class="card">
        <h2>Prima di giocare online</h2>
        <p class="note">Quando sei nato o nata? Serve solo a sapere quali funzioni online puoi usare: la data non viene salvata.</p>
        <div class="ageSel"><select id="ageM" aria-label="Mese di nascita"></select><select id="ageY" aria-label="Anno di nascita"></select></div>
        <p class="note ageErr" id="ageErr" role="alert"></p>
        <div class="pair"><button class="big alt" id="ageNo">Annulla</button><button class="big" id="ageOk">Continua</button></div>
        <p class="note legalLinks"><a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="termini.html" target="_blank" rel="noopener">Termini</a></p>
      </div>
    </div>
    <div class="ov" id="ovKid" hidden>
      <div class="card">
        <h2>I clan si aprono a 14 anni</h2>
        <p class="note">Nei clan si scrive in una chat con giocatori che non conosci: sotto i 14 anni serve il permesso di un genitore. Intanto puoi giocare con gli amici usando il codice amico.</p>
        <button class="big" id="kidOk">Va bene</button>
        <button class="big alt" id="kidPar">Sono un genitore</button>
      </div>
    </div>
    <div class="ov" id="ovPar" hidden>
      <div class="card">
        <h2>Per il genitore o tutore</h2>
        <p class="note">Con il tuo permesso tuo figlio o tua figlia potrà essere trovato cercando il suo nome, entrare nei clan e scrivere nella loro chat, e comparire nella classifica. Puoi togliere il permesso quando vuoi dalle Impostazioni.</p>
        <label class="parRow"><span>In che anno sei nato o nata?</span><select id="parY" aria-label="Anno di nascita del genitore"></select></label>
        <label class="parRow parChk"><input type="checkbox" id="parChk"><span>Sono il genitore o chi ne fa le veci e do il permesso.</span></label>
        <p class="note ageErr" id="parErr" role="alert"></p>
        <div class="pair"><button class="big alt" id="parNo">Annulla</button><button class="big" id="parOk">Do il permesso</button></div>
      </div>
    </div>
'''

JS = r'''
/* ---------- età e permesso del genitore ---------- */
save.age = save.age === 'ok' || save.age === 'u14' ? save.age : undefined; save.agePar = !!save.agePar;   // solo «sopra o sotto i 14», mai la data
const KID = () => save.age === 'u14' && !save.agePar;                       // sotto i 14 e senza permesso: funzioni online ridotte
let AGE_NEXT = null;
const MESI = ['Gennaio', 'Febbraio', 'Marzo', 'Aprile', 'Maggio', 'Giugno', 'Luglio', 'Agosto', 'Settembre', 'Ottobre', 'Novembre', 'Dicembre'];
function ageYears(sel, ph) { const y = new Date().getFullYear(); sel.innerHTML = `<option value="">${tr(ph)}</option>`; for (let i = y; i >= y - 100; i--) sel.insertAdjacentHTML('beforeend', `<option value="${i}">${i}</option>`); }
function ageGate(next) {                                                     // la prima volta che si va online: mese e anno, niente di preselezionato
  if (save.age) return next();
  AGE_NEXT = next; $('ageM').innerHTML = `<option value="">${tr('Mese')}</option>` + MESI.map((m, i) => `<option value="${i + 1}">${tr(m)}</option>`).join(''); ageYears($('ageY'), 'Anno');
  $('ageErr').textContent = ''; $('ovAge').hidden = false;
}
function ageSync() {                                                         // online: il nome si trova cercandolo solo dai 14 anni (o col permesso); classifica idem
  try { if (typeof FBX !== 'undefined' && FBX.on && FBX.uid && FBX.hideSent !== KID()) { FBX.hideSent = KID(); fbRef('users/' + FBX.uid).update({hide: KID() ? 1 : null}).catch(() => { FBX.hideSent = undefined; }); } } catch (e) {}
  try { if (KID() && NET.db && NET.myId && !NET.boardGone) { NET.boardGone = true; NET.db.doc('board/' + NET.myId).delete().catch(() => {}); } if (!KID()) { NET.boardGone = false; NET.lastBoard = null; } } catch (e) {}
}
$('ageNo').onclick = () => { $('ovAge').hidden = true; AGE_NEXT = null; };
$('ageOk').onclick = () => {
  const m = +$('ageM').value, y = +$('ageY').value, now = new Date();
  if (!m || !y) { $('ageErr').textContent = tr('Scegli mese e anno.'); UIS.err(); return; }
  const age = now.getFullYear() - y - (now.getMonth() + 1 <= m ? 1 : 0);   // il mese di nascita conta come «non ancora compiuti»: in dubbio, più prudenti
  save.age = age >= 14 ? 'ok' : 'u14'; persist(); ageSync(); $('ovAge').hidden = true;
  const nx = AGE_NEXT; AGE_NEXT = null; if (nx) nx();
};
function kidBlock() { $('ovKid').hidden = false; }
$('kidOk').onclick = () => { $('ovKid').hidden = true; };
$('kidPar').onclick = () => { $('ovKid').hidden = true; parAsk(); };
function parAsk() { ageYears($('parY'), 'Anno'); $('parChk').checked = false; $('parErr').textContent = ''; $('ovPar').hidden = false; }
$('parNo').onclick = () => { $('ovPar').hidden = true; };
$('parOk').onclick = () => {
  const y = +$('parY').value, age = new Date().getFullYear() - y;
  if (!y || age < 19) { $('parErr').textContent = tr('Questa parte è per un adulto.'); UIS.err(); return; }
  if (!$('parChk').checked) { $('parErr').textContent = tr('Spunta la dichiarazione per dare il permesso.'); UIS.err(); return; }
  save.agePar = true; save.agePerAt = Date.now(); persist(); ageSync(); $('ovPar').hidden = true; toast(tr('Permesso dato. Si toglie dalle Impostazioni.'));
  if (!$('ovSet').hidden) showSettings();
};
$('setPar').onclick = () => {
  if (save.agePar) { save.agePar = false; delete save.agePerAt; persist(); ageSync(); toast(tr('Permesso tolto.')); showSettings(); }
  else parAsk();
};
'''

patch('game.html', [
 ('    <div class="ov" id="ovPick" hidden>', OV + '    <div class="ov" id="ovPick" hidden>', 'id="ovAge"'),
 ('        <div class="setRow"><span>📊 Contatore fotogrammi</span>',
  '        <div class="setRow" id="setParRow" hidden><span>👪 Permesso del genitore</span><button class="upBtn" id="setPar">No</button></div>\n        <div class="setRow"><span>📊 Contatore fotogrammi</span>', 'id="setParRow"'),
 ('          <button class="cloudDel" id="cloudDel">Elimina il mio account e i miei dati</button>\n        </div>',
  '          <button class="cloudDel" id="cloudDel">Elimina il mio account e i miei dati</button>\n        </div>\n'
  '        <p class="note legalLinks"><a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="termini.html" target="_blank" rel="noopener">Termini e condizioni</a> · <a href="elimina-account.html" target="_blank" rel="noopener">Elimina account</a></p>', 'class="note legalLinks"><a href="privacy.html" target="_blank" rel="noopener">Privacy</a> · <a href="termini.html" target="_blank" rel="noopener">Termini e condizioni'),
 ("  $('setFps').textContent = FPS_ON ? 'Sì' : 'No';",
  "  $('setParRow').hidden = save.age !== 'u14'; $('setPar').textContent = tr(save.agePar ? 'Sì · togli' : 'No · dai'); $('setPar').setAttribute('aria-pressed', String(save.agePar));\n  $('setFps').textContent = FPS_ON ? 'Sì' : 'No';", "$('setParRow').hidden"),
 # le porte: Amici, Online, Clan
 ("function showFriends() { toScene();", "function showFriends() { if (!save.age) return ageGate(showFriends); ageSync(); toScene();", 'return ageGate(showFriends)'),
 ("function showOnline(scroll) {\n", "function showOnline(scroll) {\n  if (!save.age) return ageGate(() => showOnline(scroll)); ageSync();\n", 'return ageGate(() => showOnline(scroll))'),
 ("$('menuClan').onclick = showClan;", "$('menuClan').onclick = () => ageGate(() => KID() ? kidBlock() : showClan());", 'KID() ? kidBlock() : showClan()'),
 ("        if (m.type === 'clan') { fbDrop(id); if (await clanJoin(m.cid, true)) showClan(); }",
  "        if (m.type === 'clan') { fbDrop(id); if (KID()) { kidBlock(); return; } if (await clanJoin(m.cid, true)) showClan(); }", "if (KID()) { kidBlock(); return; } if (await clanJoin"),
 # cercare amici: sotto i 14 solo col codice; e chi è sotto i 14 non si trova per nome
 ("      if (!uid && FB_NAME.test(q)) uid = (await fbRef('names/' + q.toLowerCase()).once('value')).val();",
  "      if (!uid && KID() && !/^DW[A-Z0-9]{5}$/.test(c)) { toast(tr('Sotto i 14 anni gli amici si aggiungono solo col codice amico')); return; }\n"
  "      if (!uid && FB_NAME.test(q)) { uid = (await fbRef('names/' + q.toLowerCase()).once('value')).val(); if (uid) { const hu = (await fbRef('users/' + uid + '/hide').once('value')).val(); if (hu) uid = null; } }   // chi ha meno di 14 anni non si trova per nome",
  "toast(tr('Sotto i 14 anni gli amici si aggiungono solo col codice amico'))"),
 ('<input id="frQ" maxlength="16" placeholder="Nome o codice" autocomplete="off">',
  '<input id="frQ" maxlength="16" placeholder="${KID() ? tr(\'Codice amico\') : tr(\'Nome o codice\')}" autocomplete="off">', "KID() ? tr('Codice amico')"),
 # classifica: chi ha meno di 14 anni senza permesso non ci va
 ("function syncBoard() {                                                     // il mio rigo in classifica, scritto solo quando cambia\n  if (!NET.db || !NET.myId) return;",
  "function syncBoard() {                                                     // il mio rigo in classifica, scritto solo quando cambia\n  if (!NET.db || !NET.myId || KID()) return;", 'if (!NET.db || !NET.myId || KID()) return;'),
 ("function showSettings() {", JS + "function showSettings() {", 'function ageGate(next)'),
 ("#catFill{", ".ageSel{display:flex;gap:8px}.ageSel select,.parRow select{flex:1;min-width:0;font:700 16px var(--body,inherit);padding:8px;border:2px solid var(--ink);border-radius:10px;background:#fff8e6;color:var(--ink)}"
  ".parRow{display:flex;align-items:center;gap:8px;font-weight:700}.parRow span{flex:1}.parChk input{width:22px;height:22px;flex:none}.ageErr{color:#a4161a;font-weight:800;min-height:1.2em;margin:0}"
  ".legalLinks{text-align:center;margin:0}.legalLinks a{color:#5b2b91;font-weight:800}\n#catFill{", '.ageSel{display:flex'),
])

T = {
 'Prima di giocare online': ('Before playing online', 'Antes de jugar online'),
 'Quando sei nato o nata? Serve solo a sapere quali funzioni online puoi usare: la data non viene salvata.': ('When were you born? It is only used to know which online features you can use: the date is not saved.', '¿Cuándo naciste? Solo sirve para saber qué funciones online puedes usar: la fecha no se guarda.'),
 'Annulla': ('Cancel', 'Cancelar'), 'Continua': ('Continue', 'Continuar'), 'Termini': ('Terms', 'Términos'), 'Termini e condizioni': ('Terms and Conditions', 'Términos y condiciones'), 'Elimina account': ('Delete account', 'Eliminar cuenta'),
 'I clan si aprono a 14 anni': ('Clans open at 14', 'Los clanes se abren a los 14'),
 'Nei clan si scrive in una chat con giocatori che non conosci: sotto i 14 anni serve il permesso di un genitore. Intanto puoi giocare con gli amici usando il codice amico.': ('In clans you write in a chat with players you do not know: under 14 you need a parent’s permission. Meanwhile you can play with friends using the friend code.', 'En los clanes se escribe en un chat con jugadores que no conoces: con menos de 14 años hace falta el permiso de tu padre, madre o tutor. Mientras tanto puedes jugar con amigos usando el código de amigo.'),
 'Va bene': ('OK', 'Vale'), 'Sono un genitore': ('I am a parent', 'Soy padre o madre'),
 'Per il genitore o tutore': ('For the parent or guardian', 'Para el padre, madre o tutor'),
 'Con il tuo permesso tuo figlio o tua figlia potrà essere trovato cercando il suo nome, entrare nei clan e scrivere nella loro chat, e comparire nella classifica. Puoi togliere il permesso quando vuoi dalle Impostazioni.': ('With your permission your child can be found by searching their name, join clans and write in their chat, and appear in the leaderboard. You can withdraw permission at any time in Settings.', 'Con tu permiso tu hijo o hija podrá ser encontrado buscando su nombre, entrar en clanes y escribir en su chat, y aparecer en la clasificación. Puedes quitar el permiso cuando quieras en Ajustes.'),
 'In che anno sei nato o nata?': ('What year were you born?', '¿En qué año naciste?'),
 'Sono il genitore o chi ne fa le veci e do il permesso.': ('I am the parent or legal guardian and I give permission.', 'Soy el padre, la madre o el tutor legal y doy el permiso.'),
 'Do il permesso': ('I give permission', 'Doy el permiso'), 'Mese': ('Month', 'Mes'), 'Anno': ('Year', 'Año'),
 'Gennaio': ('January', 'Enero'), 'Febbraio': ('February', 'Febrero'), 'Marzo': ('March', 'Marzo'), 'Aprile': ('April', 'Abril'), 'Maggio': ('May', 'Mayo'), 'Giugno': ('June', 'Junio'), 'Luglio': ('July', 'Julio'), 'Agosto': ('August', 'Agosto'), 'Settembre': ('September', 'Septiembre'), 'Ottobre': ('October', 'Octubre'), 'Novembre': ('November', 'Noviembre'), 'Dicembre': ('December', 'Diciembre'),
 'Scegli mese e anno.': ('Choose month and year.', 'Elige mes y año.'),
 'Questa parte è per un adulto.': ('This part is for an adult.', 'Esta parte es para un adulto.'),
 'Spunta la dichiarazione per dare il permesso.': ('Tick the declaration to give permission.', 'Marca la declaración para dar el permiso.'),
 'Permesso dato. Si toglie dalle Impostazioni.': ('Permission given. You can withdraw it in Settings.', 'Permiso dado. Se quita en Ajustes.'),
 'Permesso tolto.': ('Permission withdrawn.', 'Permiso quitado.'),
 '👪 Permesso del genitore': ('👪 Parent permission', '👪 Permiso de los padres'), 'Sì · togli': ('Yes · withdraw', 'Sí · quitar'), 'No · dai': ('No · give', 'No · dar'),
 'Sotto i 14 anni gli amici si aggiungono solo col codice amico': ('Under 14, friends can only be added with the friend code', 'Con menos de 14 años los amigos solo se añaden con el código de amigo'),
 'Codice amico': ('Friend code', 'Código de amigo'), 'Nome o codice': ('Name or code', 'Nombre o código'),
 'Mese di nascita': ('Birth month', 'Mes de nacimiento'), 'Anno di nascita': ('Birth year', 'Año de nacimiento'), 'Anno di nascita del genitore': ('Parent’s birth year', 'Año de nacimiento del padre o madre'),
}
for fn, ix in [('i18n/en.json', 0), ('i18n/es.json', 1)]:
    d = json.load(open(fn, encoding='utf-8'))
    for k, v in T.items():
        if k not in d: d[k] = v[ix]
    json.dump(d, open(fn, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print('età ok')
