# Cinque mazzi (10 dic 2026): oltre ai tre di prima, il 4° si apre al mondo 15 e il 5° al mondo 20. I mazzi già fatti restano com'erano. Si può rilanciare.
def patch(fn, reps):
    s = open(fn).read()
    for a, b, mark in reps:
        if mark in s: continue
        assert s.count(a) == 1, (fn, a[:90], s.count(a))
        s = s.replace(a, b)
    open(fn, 'w').write(s)

patch('game.html', [
 ("save.decks = (save.decks || [save.squad, [], []]).map(d => (d || []).filter(kk => DW.U[kk]).slice(0, DW.DECK)); save.deckI = save.deckI || 0;",
  "save.decks = (save.decks || [save.squad, [], []]).map(d => (d || []).filter(kk => DW.U[kk]).slice(0, DW.DECK)); while (save.decks.length < 5) save.decks.push([]); save.deckI = save.deckI || 0;   // cinque mazzi: i vecchi restano, i nuovi partono vuoti",
  'while (save.decks.length < 5) save.decks.push([]);'),
 ("const DECK_AT = [0, 2, 5], DECK_NAME = ['Mazzo 1', 'Mazzo 2', 'Mazzo 3'];",
  "const DECK_AT = [0, 2, 5, 14, 19], DECK_NAME = ['Mazzo 1', 'Mazzo 2', 'Mazzo 3', 'Mazzo 4', 'Mazzo 5'];   // il 4° al mondo 15, il 5° al mondo 20", "'Mazzo 4', 'Mazzo 5'"),
 (".sqDecks button{flex:1;font:400 15px var(--display);padding:6px 4px;", ".sqDecks button{flex:1;min-width:0;font:400 14px var(--display);padding:6px 2px;", 'min-width:0;font:400 14px var(--display)'),
 (".sqDecks button small{display:block;font:800 11px var(--body,inherit);opacity:.9}", ".sqDecks button small{display:block;font:800 10px var(--body,inherit);opacity:.9;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}", 'text-overflow:ellipsis}'),
 (".sqDecks button[data-d=\"2\"]{background:#2a9a4a}", ".sqDecks button[data-d=\"2\"]{background:#2a9a4a}.sqDecks button[data-d=\"3\"]{background:#8a3ac4}.sqDecks button[data-d=\"4\"]{background:#d9822b}", 'data-d="4"]{background'),
 ("const deckOpen = i => worldOpen(DECK_AT[i]);", "const deckOpen = i => DECK_AT[i] < DW.WORLDS.length && worldOpen(DECK_AT[i]);   // un mondo che non c'è ancora: mazzo chiuso", 'DECK_AT[i] < DW.WORLDS.length'),
])
print('mazzi ok')
