/* Schedule: teacher, class and room views, all drawn from the same timetable */
function firstDay(s) { var w = E.wd(today()); return s.bell.counts[w] ? w : E.days(s)[0]; }
function dayTabs(s, now, act, marks) { return tabs(E.days(s).map(function (d) { return [d, (d === now ? T4T.DAYS[d] : T4T.D3[d]) + (marks && marks[d] ? '<span class="dot">' + marks[d] + '</span>' : '')]; }), now, act || 'day', false, 'Day'); }
A.day = function (el) { ui.day = +el.dataset.v; render(); };
A.view = function (el) { ui.view = el.dataset.v; ui.one = null; ui.q = ''; render(); };
A.one = function (el) { ui.one = el.dataset.id; render(); };
A.allRows = function () { ui.one = null; render(); };
A.print = function () { log('print'); window.print(); };
// what one teacher, class or room is doing in one period
function slot(s, tt, b, kind, id, d, p) {
  var c = kind === 'class' ? id : kind === 'teacher' ? b.t[id + '|' + d + '|' + p] : null;
  if (kind === 'room') { c = b.r[id + '|' + d + '|' + p]; if (!c) s.classes.forEach(function (x) { if (x.room === id) { var v = b.c[x.id + '|' + d + '|' + p]; if (v && !b.roomOf[b.L[v.l].s]) c = x.id; } }); }
  var v = c && b.c[c + '|' + d + '|' + p]; return v ? { c: c, l: b.L[v.l] } : null;
}
function schedCell(s, tt, b, kind, id, d, p) {
  if (p >= s.bell.counts[d]) return '';
  var x = slot(s, tt, b, kind, id, d, p), t = kind === 'teacher' && by(s.teachers, id);
  if (!x) return kind === 'class' ? cell('open', '', 'No teacher') : cell('free', '', t && t.off.indexOf(d) >= 0 ? 'Not in' : W.free);
  var vac = x.l.t === 'vacant', o = { act: 'info', d: { k: x.c + '|' + d + '|' + p }, fk: id + d + p, aria: T4T.D3[d] + ' ' + T4T.ORD[p] + ', class ' + x.c + ', ' + sName(s, x.l.s) + ', ' + tName(s, x.l.t) };
  if (kind === 'class') return cell(vac ? 'open' : '', '', '', o).replace('></button>', '><b style="font-size:15px">' + esc(sName(s, x.l.s)) + '</b><span>' + esc(vac ? 'No teacher' : tName(s, x.l.t).replace(/^(\S+) \S+ /, '$1 ')) + '</span></button>');
  return cell(vac ? 'open' : '', x.c, sName(s, x.l.s), o);
}
A.info = function (el) {
  var tt = active(), s = tt.school, a = el.dataset.k.split('|'), l = by(tt.lessons, tt.grid[el.dataset.k].l), T = E.times(s)[+a[2]];
  dialog('<h2>Class ' + esc(a[0]) + ', ' + esc(sName(s, l.s)) + '</h2><p><b>' + T4T.DAYS[+a[1]] + ', ' + T4T.ORD[+a[2]] + ' period</b><br>' + E.hm(T.from) + ' to ' + E.hm(T.to) + '</p><p style="margin-top:12px">' + esc(tName(s, l.t)) + '<br>' + esc(roomName(s, l)) + '</p><div class="actions">' + btn('Close', 'close', { c: 'main' }) + '</div>');
};
V.schedule = function () {
  var tt = active(); if (!tt) return '<h1>' + W.schedule + '</h1>' + noTT();
  var s = tt.school, b = E.board(s, tt), k = ui.view, list, title = { teacher: 'Teacher-wise view', class: 'Class-wise view', room: 'Room-wise view' }[k];
  if (ui.day == null || !s.bell.counts[ui.day]) ui.day = firstDay(s);
  if (k === 'teacher') list = s.teachers.filter(function (t) { return t.status === 'active'; }).map(function (t) { return { id: t.id, name: t.name, sub: subsOf(s, t) }; });
  if (k === 'class') list = s.classes.map(function (c) { return { id: c.id, name: 'Class ' + c.id, sub: plural(c.size, 'student') }; });
  if (k === 'room') list = s.rooms.map(function (r) { return { id: r.id, name: r.name, sub: r.cap + ' seats' }; });
  var one = ui.one && by(list, ui.one), q = ui.q.toLowerCase(), rows, heading;
  if (one) rows = E.days(s).map(function (d) { return { th: '<b>' + T4T.DAYS[d] + '</b>', cells: cellsOf(one.id, d) }; });
  else rows = list.filter(function (x) { return (x.name + x.sub).toLowerCase().indexOf(q) >= 0; }).map(function (x) { return { th: '<button data-act="one" data-id="' + esc(x.id) + '" title="See the whole week"><b>' + esc(x.name) + '</b><span>' + esc(x.sub) + '</span></button>', cells: cellsOf(x.id, ui.day) }; });
  function cellsOf(id, d) { var o = []; for (var p = 0; p < E.maxP(s); p++) o.push(schedCell(s, tt, b, k, id, d, p)); return o; }
  heading = one ? one.name : title;
  var draft = st.tts.filter(function (t) { return t.status === 'draft' && t.from === tt.id; })[0];
  return '<div class="hasList"><div class="head"><div><h1>' + esc(heading) + '</h1><p>' + (one ? esc(one.sub) + ', whole week' : esc(tt.name)) + '</p></div>' + tabs([['teacher', 'Teacher'], ['room', 'Room'], ['class', 'Class']], k, 'view', true, 'View by') + '</div>' +
    '<div class="bar">' + (one ? btn('All ' + { teacher: 'teachers', class: 'classes', room: 'rooms' }[k], 'allRows', { i: 'left', c: 'text' }) : dayTabs(s, ui.day)) +
    (one ? '' : '<div class="hide-s" style="width:200px"><label class="sr" for="sq">Search</label><input id="sq" type="search" placeholder="Search a name" data-in="q" data-fk="sq" value="' + esc(ui.q) + '"></div>') +
    '<div class="push" style="display:flex;gap:8px;flex-wrap:wrap">' + btn('Print', 'print', { i: 'print' }) + (draft ? '<a class="btn" href="#/build/' + draft.id + '">' + ic('edit') + 'Continue your changes</a>' : btn('Edit timetable', 'editTT', { i: 'edit' })) + '</div></div>' +
    (rows.length ? grid(s, one ? 'Day' : { teacher: 'Teacher', class: 'Class', room: 'Room' }[k], rows, { label: heading }) + dayList(s, tt, b, k, list, one) : empty('No one matches “' + esc(ui.q) + '”', 'Check the spelling, or clear the search.', '')) + '</div>';
};
// phones: one person's day as a list
function dayList(s, tt, b, k, list, one) {
  var id = one ? one.id : (by(list, ui.pid) ? ui.pid : list[0].id), T = E.times(s), h = '<div class="daylist"><label>Show<select data-ch="pid">' + opts(list.map(function (x) { return [x.id, x.name]; }), id) + '</select></label>' + (one ? dayTabs(s, ui.day) : '');
  for (var p = 0; p < s.bell.counts[ui.day]; p++) {
    var x = slot(s, tt, b, k, id, ui.day, p);
    if (p === s.bell.breakAfter && s.bell.breakLen) h += '<div class="line"><div>' + W.brk + '</div></div>';
    h += '<div class="opt' + (!x && k === 'class' ? ' open' : '') + '"><b>' + T4T.ORD[p] + ', ' + T[p].label + ': ' + (x ? (k === 'class' ? '' : esc(x.c) + ' ') + esc(sName(s, x.l.s)) : k === 'class' ? 'No teacher' : W.free) + '</b>' + (x ? '<span>' + esc(k === 'teacher' ? '' : tName(s, x.l.t) + ', ') + esc(roomName(s, x.l)) + '</span>' : '') + '</div>';
  }
  return h + '</div>';
}
CH.pid = function (el) { ui.pid = el.value; ui.one = null; render(); };
A.editTT = function () {
  var o = active(), t = E.copy(o); t.id = uid(); t.status = 'draft'; t.fav = false; t.from = o.id; t.name = o.name + ', new version'; t.updated = Date.now(); t.by = st.user;
  commit('You are editing a copy. The timetable in use does not change until you publish', function () { st.tts.push(t); }, 'edit timetable'); go('build/' + t.id);
};
