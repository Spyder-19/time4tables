/* Building the timetable: pick a teacher, pick a card, place it. Then check, publish, done */
function bstate(tt) { if (!ui.b || ui.b.id !== tt.id) ui.b = { id: tt.id, t: null, hand: null, mode: 'day', day: E.days(tt.school)[0], sugg: null, swap: null, last: null }; return ui.b; }
// Order from your research: rooms first, then the big subjects, then the rest
var ROUNDS = [
  ['Labs and shared rooms', 'Only one class can use them at a time, so they go first', function (s, l) { return !!E.subj(s, l.s).room; }],
  ['Main subjects', 'The ones with the most periods', function (s, l) { return !E.subj(s, l.s).room && l.n >= 6; }],
  ['Everything else', 'These fill the gaps', function (s, l) { return !E.subj(s, l.s).room && l.n < 6; }]
];
function changed(tt, b) { tt.grid = b.grid(); tt.updated = Date.now(); }

V.build = function (id) {
  var tt = getTT(id); if (!tt) return empty('This timetable is gone', 'It may have been deleted.', '<a class="btn main" href="#/home">Go home</a>');
  if (tt.status !== 'draft') return empty('This timetable is in use', 'Edit a copy, so nobody sees half-finished changes.', '<a class="btn main" href="#/schedule">Open it</a>');
  var s = tt.school, u = bstate(tt), b = E.board(s, tt), c = E.check(s, tt), T = u.t && by(s.teachers, u.t), hand = u.hand && by(tt.lessons, u.hand);
  if (hand && !b.left(hand)) hand = u.hand = null;
  var marks = {}; (u.sugg ? u.sugg.slots : []).forEach(function (g) { marks[g.d] = (marks[g.d] || 0) + 1; });
  var h = '<div class="head"><div><label class="sr" for="ttn">Timetable name</label><input id="ttn" data-ch="ttName" data-id="' + tt.id + '" value="' + esc(tt.name) + '" style="font-size:22px;font-weight:600;border-color:transparent;padding-left:0;margin:0;width:min(520px,80vw)"></div>' + btn('Undo', 'undo', { i: 'undo', off: !undoStack.length }) + '<a class="btn' + (c.left ? '' : ' main') + '" href="#/check/' + tt.id + '">' + ic('check') + 'Check and publish</a></div>' +
    '<div class="bar"><div style="flex:1 1 220px;max-width:420px"><div class="small" style="margin-bottom:4px"><b style="color:var(--ink)">' + c.placed + ' of ' + c.total + ' periods placed</b>' + (c.left ? '' : '. All done') + '</div><div class="meter"><i style="width:' + (c.total ? c.placed / c.total * 100 : 0) + '%"></i></div></div></div>' +
    '<div class="bar">' + (u.mode === 'day' ? dayTabs(s, u.day, 'bday', marks) : '<b>' + (T ? esc(T.name) + ', whole week' : 'Whole week') + '</b>') + '<div class="push">' + tabs([['day', 'Everyone, one day'], ['week', 'One teacher, whole week']], u.mode, 'bmode', true, 'Show') + '</div></div>';
  var staff = s.teachers.filter(function (t) { return t.status === 'active' && E.load(tt, t.id); }), sug = {};
  (u.sugg ? u.sugg.slots : []).forEach(function (g) { var l = by(tt.lessons, g.l); for (var i = 0; i < b.size[l.s]; i++) sug[g.d + '|' + (g.p + i)] = g; });
  if (tt.lessons.some(function (l) { return l.t === 'vacant'; })) staff.push({ id: 'vacant', name: 'No teacher yet', subs: [], off: [] });
  var rows;
  if (u.mode === 'week') rows = T || u.t === 'vacant' ? E.days(s).map(function (d) { return { cls: 'sel', th: '<b>' + T4T.DAYS[d] + '</b>', cells: rowCells(u.t, d) }; }) : [];
  else rows = staff.slice().sort(function (x, y) { return (y.id === u.t) - (x.id === u.t); }).map(function (t) {
    var left = tt.lessons.reduce(function (a, l) { return a + (l.t === t.id ? b.left(l) : 0); }, 0);
    return { cls: t.id === u.t ? 'sel' : '', th: '<button data-act="bt" data-id="' + t.id + '" data-fk="bt' + t.id + '"><b>' + esc(t.name) + '</b><span>' + (left ? left + ' left to place' : '✓ Done') + '</span></button>', cells: rowCells(t.id, u.day) };
  });
  function rowCells(tid, d) { var o = []; for (var p = 0; p < E.maxP(s); p++) o.push(p < s.bell.counts[d] ? bcell(tid, d, p) : ''); return o; }
  function bcell(tid, d, p) {
    var data = { t: tid, d: d, p: p }, fk = 'b' + tid + d + p, where = T4T.D3[d] + ' ' + T4T.ORD[p], g = tid === u.t && sug[d + '|' + p], x = null;
    if (tid === 'vacant') s.classes.forEach(function (k) { var v = b.c[k.id + '|' + d + '|' + p]; if (v && b.L[v.l].t === 'vacant' && (!x || (hand && k.id === hand.c))) x = { c: k.id, l: b.L[v.l] }; }); else x = slot(s, tt, b, 'teacher', tid, d, p);
    if (g) return cell('sugg', by(tt.lessons, g.l).c, 'Suggested', { act: 'bcell', d: data, fk: fk, aria: where + ', suggested. Press to remove' });
    if (tid === u.t && hand && !u.sugg) {
      var w = b.why(hand, d, p);
      if (!w) return cell('can', hand.c, 'Place here', { act: 'bcell', d: data, fk: fk, aria: 'Place ' + hand.c + ' ' + sName(s, hand.s) + ' on ' + where });
      if (!x) return cell('no', '', w.text, { act: 'bcell', d: data, fk: fk, aria: where + ': ' + w.text + (w.swap ? '. Press to see a swap' : '') });
    }
    if (x) { var last = u.last && u.last.l === x.l.id && u.last.d === d && u.last.p === p; return cell((x.l.t === 'vacant' ? 'open' : '') + (last ? ' landed' : ''), x.c, sName(s, x.l.s), { act: 'bcell', d: data, fk: fk, aria: where + ', class ' + x.c + ' ' + sName(s, x.l.s) + (tid === u.t ? '. Press to take out' : '') }); }
    var tt2 = by(s.teachers, tid);
    return cell('free', '', tt2 && tt2.off.indexOf(d) >= 0 ? 'Not in' : W.free, { act: 'bcell', d: data, fk: fk, aria: where + ', free' });
  }
  return h + '<div class="split">' + (rows.length ? grid(s, u.mode === 'week' ? 'Day' : 'Teacher', rows, { label: tt.name }) : '<div class="gridwrap">' + empty('Choose a teacher', 'Their whole week appears here.', '') + '</div>') + '<aside class="panel" data-keep="bpanel" aria-label="Periods to place">' + (u.t ? teacherPanel(s, tt, b, u, T, hand) : guidePanel(s, tt, b, staff, c)) + '</aside></div>';
};
function teacherSelect(staff, now) { return '<label>' + 'Teacher<select data-ch="bt" data-fk="bts"><option value="">Choose a teacher</option>' + opts(staff.map(function (t) { return [t.id, t.name]; }), now) + '</select></label>'; }
function guidePanel(s, tt, b, staff, c) {
  if (!c.left) return '<h2>Every period has a place</h2><p>Look through it once, then check and publish.</p><a class="btn main" href="#/check/' + tt.id + '">Check and publish</a>' + teacherSelect(staff, '');
  var first = true, h = '<h2>Where to start</h2><p class="small">You can follow this order or pick any teacher.</p>';
  ROUNDS.forEach(function (r, i) {
    var L = tt.lessons.filter(function (l) { return r[2](s, l); }), left = L.reduce(function (a, l) { return a + b.left(l); }, 0), n = L.reduce(function (a, l) { return a + l.n; }, 0); if (!n) return;
    h += '<div><h3>' + (i + 1) + '. ' + r[0] + ' ' + (left ? '<span class="tag">' + (n - left) + ' of ' + n + '</span>' : '<span class="tag done">Done</span>') + '</h3>';
    if (left && first) {
      first = false; h += '<p class="small" style="margin-bottom:8px">' + r[1] + '.</p><div class="stack">'; var seen = {};
      L.forEach(function (l) { if (b.left(l)) seen[l.t] = (seen[l.t] || 0) + b.left(l); });
      h += Object.keys(seen).map(function (t) { var l = L.filter(function (x) { return x.t === t && b.left(x); })[0]; return '<button class="opt row" data-act="bt" data-id="' + t + '" data-l="' + l.id + '"><div><b>' + esc(tName(s, t)) + '</b><span>' + esc(L.filter(function (x) { return x.t === t; }).map(function (x) { return sName(s, x.s); }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(', ')) + '</span></div><span class="tag">' + seen[t] + ' left</span></button>'; }).join('') + '</div>';
    }
    h += '</div>';
  });
  return h + teacherSelect(staff, '');
}
function teacherPanel(s, tt, b, u, T, hand) {
  var L = tt.lessons.filter(function (l) { return l.t === u.t; }), left = L.reduce(function (a, l) { return a + b.left(l); }, 0), tot = E.load(tt, u.t), h = '<div style="display:flex;align-items:center">' + btn('All teachers', 'bt', { c: 'text', i: 'left', d: { id: '' } }) + '</div><div><h2>' + esc(tName(s, u.t)) + '</h2><p class="small">' + (tot - left) + ' of ' + tot + ' periods placed' + (T ? '. Limit ' + T.max + ' a week' : '') + '</p></div>';
  if (u.swap) {
    var l = by(tt.lessons, u.swap.l);
    return h + '<div class="note"><b>To fit ' + esc(l.c + ' ' + sName(s, l.s)) + '</b>' + (u.swap.moves.length > 1 ? 'these periods move:' : 'nothing else needs to move:') + '</div><ul class="stack">' + u.swap.moves.map(function (m) { var x = by(tt.lessons, m.l), at = function (k) { var a = k.split('|'); return T4T.D3[+a[1]] + ' ' + T4T.ORD[+a[2]]; }; return '<li class="line"><div><b>' + esc(x.c + ' ' + sName(s, x.s)) + '</b><span>' + esc(tName(s, x.t)) + ': ' + (m.from ? at(m.from) + ' to ' : 'new, ') + at(m.to) + '</span></div></li>'; }).join('') + '</ul>' + btn('Make this swap', 'swapYes', { c: 'main wide' }) + btn('Cancel', 'swapNo', { c: 'wide' });
  }
  if (u.sugg) {
    var n = u.sugg.slots.length;
    return h + '<h3>' + plural(n, 'suggestion') + '</h3><p class="small">Nothing is placed yet. Remove any you don’t want.</p><div style="display:flex;gap:8px">' + (n ? btn('Place ' + (n === 1 ? 'this one' : 'these ' + n), 'suggYes', { c: 'main wide' }) : '') + btn('Cancel', 'suggNo') + '</div><div class="stack">' + u.sugg.slots.map(function (g, i) { var x = by(tt.lessons, g.l); return '<div class="line"><div><b>' + T4T.D3[g.d] + ' ' + T4T.ORD[g.p] + (b.size[x.s] > 1 ? ' and ' + T4T.ORD[g.p + 1] : '') + ': ' + esc(x.c) + '</b><span>' + esc(sName(s, x.s)) + '. ' + g.why + '</span></div>' + btn('', 'suggDel', { c: 'icon', i: 'bin', d: { i: i }, aria: 'Remove this suggestion' }) + '</div>'; }).join('') + '</div>' +
      (u.sugg.miss ? '<div class="note warn"><b>' + plural(u.sugg.miss, 'period') + ' did not fit</b>Place these first. Then we can look for a swap.</div>' : '');
  }
  if (!left) {
    var next = nextTeacher(s, tt, b, u.t);
    return h + '<div class="note done"><b>' + esc(tName(s, u.t)) + ' is done</b>Press a period in the grid to move it.</div>' + (next ? btn('Next: ' + esc(tName(s, next)), 'bt', { c: 'main wide', d: { id: next } }) : '<a class="btn main" href="#/check/' + tt.id + '">Check and publish</a>');
  }
  h += '<p class="small">' + (hand ? '<b style="color:var(--ink)">' + esc(hand.c + ' ' + sName(s, hand.s)) + ' is in your hand.</b> Press a slot to place it.' : 'Pick a card, then press a slot. You can also drag it.') + '</p><div class="cards">' + L.map(function (l) { var n = b.left(l); return '<button class="card' + (n ? '' : ' done') + '" draggable="' + !!n + '" data-act="hand" data-id="' + l.id + '" data-fk="h' + l.id + '" aria-pressed="' + (hand === l) + '"' + (n ? '' : ' disabled') + '><b>' + esc(l.c) + '</b>' + esc(sName(s, l.s)) + '<br>' + (n ? n + ' of ' + l.n + ' left' : '✓ Placed') + '</button>'; }).join('') + '</div>';
  if (hand) {
    h += u.last && u.last.l === hand.id && u.last.rep.length ? btn('Repeat in the ' + T4T.ORD[u.last.p] + ' period on ' + u.last.rep.map(function (d) { return T4T.D3[d]; }).join(', '), 'repeat', { c: 'wide' }) : '';
    h += b.best(hand) ? btn('Suggest slots for this card', 'sugg1', { c: 'wide' }) : '<div class="note warn"><b>No free slot fits</b>We can look for periods to move.</div>' + btn('Find a swap', 'swapFind', { c: 'main wide' });
  } else h += btn('Suggest slots for ' + esc(tName(s, u.t)), 'suggAll', { c: 'wide' });
  return h;
}
function nextTeacher(s, tt, b, now) { for (var r = 0; r < ROUNDS.length; r++) for (var i = 0; i < tt.lessons.length; i++) { var l = tt.lessons[i]; if (l.t !== now && b.left(l) && ROUNDS[r][2](s, l)) return l.t; } return null; }
function cur() { return getTT(ui.b.id); }
CH.ttName = function (el) { if (el.value.trim()) commit('Name saved', function () { getTT(el.dataset.id).name = el.value.trim(); }); };
A.bday = function (el) { ui.b.day = +el.dataset.v; render(); };
A.bmode = function (el) { ui.b.mode = el.dataset.v; render(); };
function pickT(id, l) { var u = ui.b; u.t = id || null; u.hand = l || null; u.sugg = u.swap = u.last = null; render(); var w = $('.gridwrap'); if (w) w.scrollTop = 0; }
A.bt = function (el) { pickT(el.dataset.id, el.dataset.l); };
CH.bt = function (el) { pickT(el.value); };
A.hand = function (el) { var u = ui.b; u.hand = u.hand === el.dataset.id ? null : el.dataset.id; u.last = null; render(); };

A.bcell = function (el) {
  var u = ui.b, tt = cur(), s = tt.school, b = E.board(s, tt), t = el.dataset.t, d = +el.dataset.d, p = +el.dataset.p, hand = u.hand && by(tt.lessons, u.hand);
  if (t !== u.t) return pickT(t);
  if (u.sugg) { var i = u.sugg.slots.findIndex(function (g) { var z = b.size[by(tt.lessons, g.l).s]; return g.d === d && p >= g.p && p < g.p + z; }); if (i >= 0) { u.sugg.slots.splice(i, 1); if (!u.sugg.slots.length) u.sugg = null; return render(); } return toast('Place or cancel the suggestions first'); }
  if (hand) { var w = b.why(hand, d, p); if (!w) return place(hand, d, p); if (!w.own) { if (w.swap) return trySwap(hand, { d: d, p: p }); return toast(w.text + '. Try another slot'); } }
  // take a placed period back into the hand
  var c = null; if (t === 'vacant') Object.keys(b.c).forEach(function (k) { var a = k.split('|'); if (+a[1] === d && +a[2] === p && b.L[b.c[k].l].t === 'vacant') c = c || a[0]; }); else c = b.t[t + '|' + d + '|' + p];
  if (!c) return toast('Pick a card first, then press a slot');
  var v = b.lift(c, d, p); u.hand = v.l; u.last = null; commit(c + ' ' + sName(s, b.L[v.l].s) + ' taken out. Place it somewhere else', function () { changed(cur(), b); }, 'period taken out');
};
function place(l, d, p) {
  var u = ui.b, tt = cur(), s = tt.school, b = E.board(s, tt), soft = b.rule(l, d, p, false); b.put(l, d, p, 'you');
  var rep = E.days(s).filter(function (x) { return x !== d && !b.why(l, x, p) && !(b.dayC[l.c + '|' + l.s + '|' + x] > 0); }).slice(0, Math.floor(b.left(l) / b.size[l.s]));
  u.last = { l: l.id, d: d, p: p, rep: rep }; if (!b.left(l)) { var more = tt.lessons.filter(function (x) { return x.t === l.t && b.left(x); })[0]; u.hand = more ? more.id : null; }
  commit(l.c + ' ' + sName(s, l.s) + ', ' + T4T.D3[d] + ' ' + T4T.ORD[p] + (soft ? '. Note: ' + soft : ''), function () { changed(cur(), b); }, 'period placed');
}
A.repeat = function () { var u = ui.b, tt = cur(), l = by(tt.lessons, u.last.l), b = E.board(tt.school, tt), n = u.last.rep.length, p = u.last.p; u.last.rep.forEach(function (d) { if (b.left(l) && !b.why(l, d, p)) b.put(l, d, p, 'you'); }); u.last = null; commit('Placed on ' + plural(n, 'more day'), function () { changed(cur(), b); }, 'repeated on other days'); };
A.sugg1 = function () { var u = ui.b, tt = cur(); u.sugg = E.suggest(tt.school, tt, [by(tt.lessons, u.hand)]); log('suggest: one card'); showWeek(); };
A.suggAll = function () { var u = ui.b, tt = cur(); u.sugg = E.suggest(tt.school, tt, tt.lessons.filter(function (l) { return l.t === u.t; })); log('suggest: one teacher'); if (!u.sugg.slots.length) { u.sugg = null; var b = E.board(tt.school, tt); u.hand = tt.lessons.filter(function (l) { return l.t === u.t && b.left(l); })[0].id; } showWeek(); };
function showWeek() { ui.b.mode = 'week'; render(); }
A.suggDel = function (el) { ui.b.sugg.slots.splice(+el.dataset.i, 1); if (!ui.b.sugg.slots.length) ui.b.sugg = null; render(); };
A.suggNo = function () { ui.b.sugg = null; render(); };
A.suggYes = function () { var u = ui.b, tt = cur(), b = E.board(tt.school, tt), n = 0; u.sugg.slots.forEach(function (g) { var l = by(tt.lessons, g.l); if (!b.why(l, g.d, g.p)) { b.put(l, g.d, g.p, 'help'); n++; } }); u.sugg = null; u.last = null; u.hand = null; var more = tt.lessons.filter(function (l) { return l.t === u.t && b.left(l); })[0]; if (more) u.hand = more.id; commit(plural(n, 'suggestion') + ' placed', function () { changed(cur(), b); }, 'suggestions placed'); };
function trySwap(l, at) { var tt = cur(), w = E.swap(tt.school, tt, l, at); if (!w) return toast(at ? 'Nothing can move out of this slot. Try another' : 'No swap found. Take out a few periods and try again'); ui.b.swap = { l: l.id, grid: w.grid, moves: w.moves }; log('swap shown'); render(); }
A.swapFind = function () { trySwap(by(cur().lessons, ui.b.hand)); };
A.swapNo = function () { ui.b.swap = null; render(); };
A.swapYes = function () { var u = ui.b, g = u.swap.grid; u.swap = null; u.last = null; commit('Swap made', function () { var t = cur(); t.grid = g; t.updated = Date.now(); }, 'swap made'); };

/* dragging is an extra: picking a card and pressing a slot always works */
document.addEventListener('dragstart', function (ev) { var c = ev.target.closest && ev.target.closest('.card'); if (!c || !ui.b) return; ui.b.hand = c.dataset.id; ui.b.last = null; ev.dataTransfer.setData('text/plain', c.dataset.id); ev.dataTransfer.effectAllowed = 'move'; setTimeout(function () { var x = document.createElement('div'); x.innerHTML = V.build(ui.b.id); var a = $('#view .gridwrap'), n = $('.gridwrap', x); if (a && n) { var y = a.scrollTop; a.replaceWith(n); n.scrollTop = y; } }, 0); });
document.addEventListener('dragover', function (ev) { if (ui.b && ui.b.hand && ev.target.closest && ev.target.closest('.cell.can')) ev.preventDefault(); });
document.addEventListener('drop', function (ev) { var c = ev.target.closest && ev.target.closest('.cell.can'); if (c && c.dataset.act === 'bcell') { ev.preventDefault(); A.bcell(c); } });
document.addEventListener('dragend', function () { if (route().name === 'build') render(); });

/* ---------- check and publish ---------- */
V.check = function (id) {
  var tt = getTT(id); if (!tt) return noTT(); var s = tt.school, c = E.check(s, tt), left = c.must.filter(function (m) { return m.kind === 'left'; }), bad = c.must.filter(function (m) { return m.kind !== 'left'; });
  var name = function (l) { l = by(tt.lessons, l); return esc(l.c + ' ' + sName(s, l.s)) + ', ' + esc(tName(s, l.t)); }, at = function (m) { return T4T.DAYS[m.d] + ', ' + T4T.ORD[m.p]; };
  var h = '<div class="page"><div class="bar"><a class="btn text" href="#/build/' + id + '">' + ic('left') + 'Back to the timetable</a></div><h1>Check “' + esc(tt.name) + '”</h1><p class="quiet" style="margin:4px 0 24px">' + c.placed + ' of ' + c.total + ' periods placed.</p>';
  h += '<div class="sect"><h2>Must be right</h2><div class="stack" style="margin-top:12px">' + (bad.length || left.length ? '' : '<div class="note done"><b>No clashes, nothing left over</b>No teacher, class or shared room is booked twice.</div>') +
    bad.slice(0, 20).map(function (m) { return '<div class="note clash"><b>' + (m.kind === 'clash' ? esc(tName(s, m.t)) + ' has two classes: ' + esc(m.c.join(' and ')) : m.kind === 'room' ? esc(by(s.rooms, m.r).name) + ' is booked twice: ' + esc(m.c.join(' and ')) : m.kind === 'off' ? esc(tName(s, m.t)) + ' is not in on this day' : name(m.l) + ' breaks a rule') + '</b>' + at(m) + '</div>'; }).join('') +
    left.map(function (m) { return '<div class="line"><div><b>' + name(m.l) + '</b><span>' + plural(m.n, 'period') + ' not placed</span></div>' + btn('Place now', 'placeNow', { d: { id: id, l: m.l } }) + '</div>'; }).join('') + '</div></div>';
  var P = c.prefer, group = {}; P.forEach(function (m) { var k = m.kind === 'rule' ? name(m.l) + ': ' + esc(m.text.toLowerCase()) : m.kind === 'full' ? esc(tName(s, m.t)) + ' has no free period' : esc(tName(s, m.t)) + ' has ' + m.n + ' periods, the limit is ' + m.max; (group[k] = group[k] || []).push(m.kind === 'load' ? '' : T4T.D3[m.d] + (m.p == null ? '' : ' ' + T4T.ORD[m.p])); });
  h += '<div class="sect"><h2>Worth a look</h2><p>You can publish with these.</p><div class="lines">' + (P.length ? Object.keys(group).map(function (k) { return '<div class="line"><div><b>' + k + '</b><span>' + group[k].filter(Boolean).join(', ') + '</span></div></div>'; }).join('') : '<p>Every preference is met.</p>') + '</div></div>';
  var hasV = tt.lessons.some(function (l) { return l.t === 'vacant'; }); if (hasV) h += '<div class="note warn"><b>Some classes have no teacher yet</b>Their periods will appear in Substitution every day until you add one.</div>';
  return h + '<div class="foot"><span class="quiet">' + (active() ? 'This replaces “' + esc(active().name) + '”. The old one is kept.' : 'This becomes the timetable in use.') + '</span>' + btn('Publish timetable', 'publish', { c: 'main push', d: { id: id }, off: tt.status !== 'draft' }) + '</div></div>';
};
A.placeNow = function (el) { var tt = getTT(el.dataset.id), u = bstate(tt), l = by(tt.lessons, el.dataset.l); u.t = l.t; u.hand = l.id; u.sugg = u.swap = null; u.mode = 'week'; go('build/' + tt.id); };
A.publish = function (el) { var tt = getTT(el.dataset.id), c = E.check(tt.school, tt), bad = c.must.filter(function (m) { return m.kind !== 'left'; }).length; if (bad) return toast('Fix the ' + plural(bad, 'clash', 'clashes') + ' first'); if (c.left) return ask('Publish with gaps?', plural(c.left, 'period') + ' ' + (c.left === 1 ? 'has' : 'have') + ' no place yet. Those classes will show “No teacher”.', 'Publish anyway', 'publishYes', { id: tt.id }); A.publishYes(el); };
A.publishYes = function (el) {
  if ($('#dlg').open) A.close(); var id = el.dataset.id;
  commit('', function () { st.tts.forEach(function (t) { if (t.status === 'active') t.status = 'old'; }); var t = getTT(id); t.status = 'active'; t.updated = Date.now(); delete t.from; Object.keys(st.days).forEach(function (d) { if (d >= today()) { var x = st.days[d]; x.away = x.away.filter(function (a) { var p = by(t.school.teachers, a.t); return p && p.status === 'active'; }); E.tidyCover(ctx(t), t, d); } }); }, 'published');
  ui.b = null; go('done/' + id);
};
V.done = function (id) {
  var tt = getTT(id); if (!tt) return noTT(); var s = tt.school, n = { you: 0, help: 0, swap: 0, kept: 0 }; Object.keys(tt.grid).forEach(function (k) { n[tt.grid[k].by] = (n[tt.grid[k].by] || 0) + 1; });
  var b = E.board(s, tt), rows = s.classes.length ? E.days(s).map(function (d) { var o = []; for (var p = 0; p < E.maxP(s); p++) o.push(schedCell(s, tt, b, 'class', s.classes[0].id, d, p)); return { th: '<b>' + T4T.DAYS[d] + '</b>', cells: o }; }) : [];
  var said = [n.you ? plural(n.you, 'period') + ' placed by you' : '', n.help ? n.help + ' from suggestions you accepted' : '', n.swap ? n.swap + ' moved in swaps you approved' : '', n.kept ? n.kept + ' kept from before' : ''].filter(Boolean).join(', ');
  return '<div class="page"><h1>' + esc(tt.name) + ' is in use</h1><p style="margin:8px 0 4px"><b>Made by ' + esc(tt.by || 'you') + '</b></p><p class="quiet">' + said + '.</p><div class="actions" style="margin-bottom:24px"><a class="btn main" href="#/schedule">Open the timetable</a><a class="btn" href="#/substitution">Go to ' + W.job.toLowerCase() + '</a>' + btn('Print', 'print', { i: 'print' }) + '</div>' + (rows.length ? '<h2 style="margin-bottom:12px">Class ' + esc(s.classes[0].id) + '</h2>' + grid(s, 'Day', rows, { label: 'Class ' + s.classes[0].id }) : '') + '</div>';
};
