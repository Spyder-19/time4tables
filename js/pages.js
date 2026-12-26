/* Teachers, classes, subjects, rooms, calendar, settings, help */
// Adding and editing works the same during setup and later. This finds the right school
function curSchool() { return route().name === 'setup' && st.setup ? st.setup.school : active() ? active().school : null; }
var ONE = { teachers: 'teacher', classes: 'class', subjects: 'subject', rooms: 'room' };
A.rec = function (el) {
  var s = curSchool(), k = el.dataset.kind, x = by(s[k], el.dataset.id), n = !x, f = ''; x = x || { subs: [], off: [], n: 5, size: 40, cap: 45, max: T4T.MAX_LOAD, name: '' };
  var chips = function (name, items, on) { return '<div class="chips">' + items.map(function (i) { return '<label class="chip"><input type="checkbox" name="' + name + '" value="' + esc(i[0]) + '"' + (on.indexOf(i[0]) >= 0 ? ' checked' : '') + '><span>' + esc(i[1]) + '</span></label>'; }).join('') + '</div>'; };
  if (k === 'teachers') f = '<label>Name<input name="name" required value="' + esc(x.name) + '"></label><fieldset><legend class="label">Teaches</legend>' + (s.subjects.length ? chips('subs', s.subjects.filter(function (u) { return !u.like; }).map(function (u) { return [u.id, u.name]; }), x.subs) : '<p class="small">Add subjects first.</p>') + '</fieldset><fieldset><legend class="label">Days not in school</legend>' + chips('off', E.days(s).map(function (d) { return [d, T4T.D3[d]]; }), x.off) + '</fieldset><label>Most periods in a week<input name="max" type="number" min="1" max="60" value="' + x.max + '"></label>';
  if (k === 'classes') f = (n ? '<label>Class name<input name="id" required placeholder="For example, 8C"></label>' : '') + '<label>Students<input name="size" type="number" min="1" max="200" value="' + x.size + '"></label><label>Class teacher<select name="ct"><option value="">Not decided</option>' + opts(s.teachers.filter(function (t) { return t.status === 'active'; }).map(function (t) { return [t.id, t.name]; }), x.ct) + '</select></label><label>Own room<select name="room"><option value="">None</option>' + opts(s.rooms.map(function (r) { return [r.id, r.name + ' (' + r.cap + ' seats)']; }), x.room) + '</select></label>';
  if (k === 'subjects') f = '<label>Subject<input name="name" required value="' + esc(x.name) + '"></label><label>Periods a week<input name="n" type="number" min="1" max="48" value="' + x.n + '"></label><label>Needs a shared room<select name="room"><option value="">No, the class’s own room</option>' + opts(s.rooms.filter(function (r) { return r.type !== 'Classroom'; }).map(function (r) { return [r.id, r.name]; }), x.room) + '</select></label><label class="chip" style="width:max-content"><input type="checkbox" name="block" value="2"' + (x.block ? ' checked' : '') + '><span>Always a double period</span></label>';
  if (k === 'rooms') f = '<label>Room name<input name="name" required value="' + esc(x.name) + '"></label><label>Seats<input name="cap" type="number" min="1" value="' + x.cap + '"></label><label>Type<select name="type">' + opts(['Classroom', 'Lab', 'Ground', 'Special', 'Shared'].map(function (v) { return [v, v]; }), x.type || 'Shared') + '</select></label>';
  dialog('<h2>' + (n ? 'Add ' + ONE[k] : 'Edit ' + esc(k === 'classes' ? 'class ' + x.id : x.name)) + '</h2><form data-sub="rec"><input type="hidden" name="_k" value="' + k + '"><input type="hidden" name="_id" value="' + (n ? '' : esc(x.id)) + '">' + f + '<p class="err" id="ferr" role="alert"></p><div class="actions" style="margin:0"><button class="btn main">' + (n ? 'Add ' + ONE[k] : 'Save') + '</button>' + btn('Cancel', 'close') + '</div></form>');
};
SUB.rec = function (f) {
  var o = formData(f), s = curSchool(), k = o._k, x = by(s[k], o._id), inUse = route().name !== 'setup', err = function (m) { $('#ferr').textContent = m; };
  if (o.name !== undefined && !o.name.trim()) return err('Please enter a name.');
  if (k === 'classes' && !x) { o.id = o.id.trim().toUpperCase().replace(/\s|\|/g, ''); if (!o.id) return err('Please enter a class name.'); if (by(s.classes, o.id)) return err('Class ' + o.id + ' is already there.'); }
  if (k === 'classes' && o.room && by(s.rooms, o.room).cap < +o.size) return err(by(s.rooms, o.room).name + ' has ' + by(s.rooms, o.room).cap + ' seats, but the class has ' + o.size + ' students.');
  if (k === 'subjects' && inUse && x && (+o.n !== +x.n || !!o.block !== !!x.block || (o.room || '') !== (x.room || ''))) return err('This changes the timetable in use. Open Schedule, choose Edit timetable, and publish a new version. You can rename the subject here.');
  A.close();
  commit(x ? 'Saved' : 'Added', function () {
    s = curSchool(); x = by(s[k], o._id); if (!x) { x = { id: k === 'classes' ? o.id : uid() }; if (k === 'teachers') { x.status = 'active'; x.role = 'Teacher'; } s[k].push(x); }
    if (o.name !== undefined) x.name = o.name.trim();
    if (k === 'teachers') { x.subs = list(o.subs); x.off = list(o.off).map(Number); x.max = +o.max || T4T.MAX_LOAD; }
    if (k === 'classes') { x.size = +o.size || 40; x.ct = o.ct; x.room = o.room; }
    if (k === 'rooms') { x.cap = +o.cap || 45; x.type = o.type; }
    if (k === 'subjects') { x.n = +o.n || 1; if (o.block) { x.block = 2; if (x.n % 2) x.n++; } else delete x.block; if (o.room) x.room = o.room; else delete x.room; }
  }, (x ? 'edited ' : 'added ') + ONE[k]);
};
A.recDel = function (el) {
  var s = curSchool(), k = el.dataset.kind, id = el.dataset.id, x = by(s[k], id), setup = route().name === 'setup', tt = active();
  if (!setup && k === 'teachers') return go('leave/' + id);
  if (!setup && ((k === 'classes' && tt.lessons.some(function (l) { return l.c === id; })) || (k === 'subjects' && tt.lessons.some(function (l) { return l.s === id; })) || (k === 'rooms' && (s.classes.some(function (c) { return c.room === id; }) || s.subjects.some(function (u) { return u.room === id; }))))) return ask('“' + esc(x.name || x.id) + '” is in the timetable', 'It has periods in the timetable in use, so it cannot be removed here.', 'Open the schedule', 'toSchedule');
  commit((x.name || 'Class ' + x.id) + ' removed', function () {
    s = curSchool(); s[k] = s[k].filter(function (y) { return y.id !== id; }); if (!setup) return; var u = st.setup, a, c;
    if (k === 'subjects') delete u.who[id];
    for (a in u.who) for (c in u.who[a]) if ((k === 'classes' && c === id) || (k === 'teachers' && u.who[a][c] === id)) delete u.who[a][c];
    if (k === 'teachers') { s.classes.forEach(function (y) { if (y.ct === id) y.ct = ''; }); s.rules = s.rules.filter(function (r) { return r.t !== id; }); }
    if (k === 'subjects') { s.rules = s.rules.filter(function (r) { return r.s !== id; }); s.teachers.forEach(function (t) { t.subs = t.subs.filter(function (z) { return z !== id; }); }); }
    if (k === 'rooms') { s.subjects.forEach(function (y) { if (y.room === id) delete y.room; }); s.classes.forEach(function (y) { if (y.room === id) y.room = ''; }); }
  }, 'removed ' + ONE[k]);
};
A.toSchedule = function () { A.close(); go('schedule'); };

function listPage(k, title, heads, row, extra) {
  var tt = active(); if (!tt) return '<h1>' + title + '</h1>' + noTT();
  var s = tt.school, L = s[k].filter(function (x) { return ((x.name || '') + x.id).toLowerCase().indexOf(ui.q.toLowerCase()) >= 0 && (!extra || extra.keep(x)); });
  return '<div class="page"><div class="head"><div><h1>' + title + '</h1><p>' + esc(tt.name) + '</p></div>' + btn('Add ' + ONE[k], 'rec', { i: 'plus', c: 'main', d: { kind: k, id: '' } }) + '</div><div class="bar">' + (extra ? extra.bar : '') + '<div style="width:220px" class="push"><label class="sr" for="lq">Search</label><input id="lq" type="search" placeholder="Search" data-in="q" data-fk="lq" value="' + esc(ui.q) + '"></div></div>' +
    (L.length ? '<div class="scroll"><table class="data"><thead><tr>' + heads.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '<th></th></tr></thead><tbody>' + L.map(function (x) { return '<tr>' + row(s, tt, x).map(function (c) { return '<td>' + c + '</td>'; }).join('') + '<td style="white-space:nowrap;text-align:right">' + btn('', 'rec', { c: 'icon', i: 'edit', d: { kind: k, id: x.id }, aria: 'Edit ' + (x.name || x.id) }) + (k === 'teachers' ? '' : btn('', 'recDel', { c: 'icon', i: 'bin', d: { kind: k, id: x.id }, aria: 'Remove ' + (x.name || x.id) })) + '</td></tr>'; }).join('') + '</tbody></table></div>' : empty('Nothing found', 'Try another word or filter.', '')) + '</div>';
}
function loadBar(tt, t) { var n = E.load(tt, t.id); return '<b>' + n + '</b> of ' + t.max + ' periods<div class="meter" style="width:120px;margin-top:4px"><i style="width:' + Math.min(100, n / t.max * 100) + '%"></i></div>'; }
A.tfil = function (el) { ui.tfil = el.dataset.v; render(); };
V.teachers = function () {
  var f = ui.tfil || 'all', iso = today(), tt = active(), day = tt ? E.day(st, iso) : null, aw = function (t) { return day.away.some(function (a) { return a.t === t.id; }); };
  return listPage('teachers', W.teachers, ['Name', 'Teaches', 'Classes', 'Today', 'Load a week'], function (s, tt, t) {
    var c = tt.lessons.filter(function (l) { return l.t === t.id; }).map(function (l) { return l.c; }).filter(function (x, i, a) { return a.indexOf(x) === i; });
    return ['<a class="link" style="text-decoration:none" href="#/teacher/' + t.id + '">' + esc(t.name) + '</a><br><span>' + esc(t.role || '') + '</span>', esc(subsOf(s, t)), esc(c.join(', ') || 'None'), t.status === 'left' ? '<span class="tag">Left</span>' : t.status === 'long' ? '<span class="tag warn">On long leave</span>' : aw(t) ? '<span class="tag open">Away</span>' : t.off.indexOf(E.wd(iso)) >= 0 ? '<span class="tag">Not in today</span>' : '<span class="tag done">Present</span>', loadBar(tt, t)];
  }, { bar: tabs([['all', 'All'], ['away', 'Away today'], ['gone', 'Left or on leave']], f, 'tfil', false, 'Show'), keep: function (t) { return f === 'gone' ? t.status !== 'active' : t.status === 'active' && (f === 'all' || aw(t)); } });
};
V.teacher = function (id) {
  var tt = active(), s = tt && tt.school, t = s && by(s.teachers, id); if (!t) return noTT(); var b = E.board(s, tt), C = ctx(tt), rows = E.days(s).map(function (d) { var o = []; for (var p = 0; p < E.maxP(s); p++) o.push(schedCell(s, tt, b, 'teacher', id, d, p)); return { th: '<b>' + T4T.DAYS[d] + '</b>', cells: o }; });
  return '<div class="page"><div class="bar"><a class="btn text" href="#/teachers">' + ic('left') + 'All teachers</a></div><div class="head"><div><h1>' + esc(t.name) + '</h1><p>' + esc(t.role || 'Teacher') + '. ' + esc(subsOf(s, t)) + '</p></div>' + btn('Edit', 'rec', { i: 'edit', d: { kind: 'teachers', id: id } }) + (t.status === 'active' ? '<a class="btn" href="#/leave/' + id + '">' + ic('leave') + 'Leaving or on long leave</a>' : t.status === 'long' ? btn('Back from leave', 'backLong', { d: { id: id } }) : '') + '</div>' +
    '<div class="bar" style="gap:32px;margin-bottom:24px"><div>' + loadBar(tt, t) + '</div><div><b>' + E.proxies(C, id, today()) + '</b> proxies in 30 days</div><div>' + (t.off.length ? 'Not in on ' + t.off.map(function (d) { return T4T.DAYS[d]; }).join(', ') : 'In school every day') + '</div></div>' + grid(s, 'Day', rows, { label: t.name + ', whole week' }) + '</div>';
};
A.backLong = function (el) { commit('Marked as back. Edit the timetable to give their classes back', function () { by(active().school.teachers, el.dataset.id).status = 'active'; }); };
V.classes = function () { return listPage('classes', W.classes, ['Class', 'Students', 'Class teacher', 'Room', 'Periods a week'], function (s, tt, c) { var n = tt.lessons.reduce(function (a, l) { return a + (l.c === c.id ? +l.n : 0); }, 0), r = by(s.rooms, c.room); return ['<b>' + esc(c.id) + '</b>', c.size, c.ct ? esc(tName(s, c.ct)) : 'Not decided', r ? esc(r.name) : 'None', n + ' of ' + slotsOf(s)]; }); };
V.subjects = function () { return listPage('subjects', W.subjects, ['Subject', 'Periods a week', 'Teachers', 'Room'], function (s, tt, x) { var w = tt.lessons.filter(function (l) { return l.s === x.id; }).map(function (l) { return tName(s, l.t); }).filter(function (y, i, a) { return a.indexOf(y) === i; }); return ['<b>' + esc(x.name) + '</b>', x.n + (x.block ? ' <span>as a double period</span>' : ''), esc(w.join(', ') || 'None'), x.room && by(s.rooms, x.room) ? esc(by(s.rooms, x.room).name) : 'Own classroom']; }); };
V.rooms = function () { return listPage('rooms', W.rooms, ['Room', 'Type', 'Seats', 'Where', 'Used'], function (s, tt, r) { var b = E.board(s, tt), n = 0; E.days(s).forEach(function (d) { for (var p = 0; p < s.bell.counts[d]; p++) if (slot(s, tt, b, 'room', r.id, d, p)) n++; }); return ['<b>' + esc(r.name) + '</b>', esc(r.type || ''), r.cap, esc(r.place || ''), n + ' of ' + slotsOf(s) + ' periods']; }); };

/* ---------- calendar ---------- */
function monthCells(y, m) { var a = new Date(y, m, 1, 12), lead = (a.getDay() + 6) % 7, n = new Date(y, m + 1, 0).getDate(), o = []; for (var i = 0; i < lead; i++) o.push(null); for (i = 1; i <= n; i++) o.push(E.iso(new Date(y, m, i, 12))); while (o.length % 7) o.push(null); return o; }
function evOn(iso) { return st.events.filter(function (e) { return iso >= e.from && iso <= e.to; }); }
function calTable(y, m, fn, cls) { var c = monthCells(y, m), h = '<table class="cal ' + (cls || '') + '"><thead><tr>' + T4T.D3.map(function (d) { return '<th scope="col">' + (cls ? d : d[0]) + '</th>'; }).join('') + '</tr></thead><tbody>'; for (var i = 0; i < c.length; i += 7) h += '<tr>' + c.slice(i, i + 7).map(fn).join('') + '</tr>'; return h + '</tbody></table>'; }
V.calendar = function () {
  if (!ui.cal) { var n = new Date(); ui.cal = { y: n.getFullYear(), m: n.getMonth(), v: 'month' }; } var c = ui.cal, name = function (m, l) { return new Date(c.y, m, 1).toLocaleString('en', { month: l || 'long' }); };
  var h = '<div class="page"><div class="head"><div><h1>Calendar</h1></div>' + btn('Add event', 'ev', { i: 'plus', c: 'main', d: { id: '' } }) + '</div><div class="bar">' + btn('', 'calGo', { c: 'icon', i: 'left', d: { v: -1 }, aria: 'Earlier' }) + '<b style="font-size:18px;min-width:150px;text-align:center">' + (c.v === 'month' ? name(c.m) + ' ' : '') + c.y + '</b>' + btn('', 'calGo', { c: 'icon', i: 'right', d: { v: 1 }, aria: 'Later' }) + '<div class="push">' + tabs([['month', 'Month'], ['year', 'Year']], c.v, 'calView', true, 'Show') + '</div></div>';
  if (c.v === 'year') { h += '<div class="months">'; for (var m = 0; m < 12; m++) h += '<div class="month"><h3>' + name(m) + '</h3>' + calTable(c.y, m, function (d) { var e = d && evOn(d)[0]; return '<td>' + (d ? '<i class="' + (e ? e.kind : '') + '"' + (e ? ' title="' + esc(e.name) + '"' : '') + '>' + +d.slice(8) + '</i>' : '') + '</td>'; }) + '</div>'; h += '</div>'; }
  else h += '<div class="scroll">' + calTable(c.y, c.m, function (d) { if (!d) return '<td class="off"></td>'; return '<td class="' + (d === today() ? 'today' : '') + '"><button data-act="ev" data-id="" data-d="' + d + '" aria-label="Add an event on ' + niceDate(d, 1) + '">' + +d.slice(8) + '</button>' + evOn(d).map(function (e) { return '<button class="tag ' + (e.kind === 'Holiday' ? 'open' : e.kind === 'Exam' ? 'warn' : 'sugg') + '" data-act="ev" data-id="' + e.id + '">' + esc(e.name) + '</button>'; }).join('') + '</td>'; }, 'big') + '</div>';
  return h + '<p class="small" style="margin-top:12px">On holidays no classes run, so ' + W.job.toLowerCase() + ' has nothing to cover.</p></div>';
};
A.calGo = function (el) { var c = ui.cal, v = +el.dataset.v; if (c.v === 'year') c.y += v; else { c.m += v; if (c.m < 0) { c.m = 11; c.y--; } if (c.m > 11) { c.m = 0; c.y++; } } render(); };
A.calView = function (el) { ui.cal.v = el.dataset.v; render(); };
A.ev = function (el) {
  var e = by(st.events, el.dataset.id), x = e || { name: '', kind: 'Holiday', from: el.dataset.d || today(), to: el.dataset.d || today() };
  dialog('<h2>' + (e ? 'Edit event' : 'Add event') + '</h2><form data-sub="ev"><input type="hidden" name="id" value="' + (e ? e.id : '') + '"><label>Name<input name="name" required value="' + esc(x.name) + '" placeholder="For example, Diwali vacation"></label><label>Type<select name="kind">' + opts([['Holiday', 'Holiday, no classes'], ['Exam', 'Exam'], ['Event', 'Event or meeting']], x.kind) + '</select></label><div class="fields"><label>From<input type="date" name="from" required value="' + x.from + '"></label><label>To<input type="date" name="to" required value="' + x.to + '"></label></div><p class="err" id="ferr" role="alert"></p><div class="actions" style="margin:0"><button class="btn main">' + (e ? 'Save' : 'Add event') + '</button>' + (e ? btn('Remove', 'evDel', { d: { id: e.id } }) : '') + btn('Cancel', 'close') + '</div></form>');
};
SUB.ev = function (f) { var o = formData(f); if (!o.name.trim()) return; if (o.to < o.from) { $('#ferr').textContent = 'The last day is before the first day.'; return; } A.close(); commit(o.id ? 'Saved' : 'Event added', function () { var e = by(st.events, o.id); if (!e) st.events.push(e = { id: uid() }); e.name = o.name.trim(); e.kind = o.kind; e.from = o.from; e.to = o.to; }); };
A.evDel = function (el) { A.close(); commit('Event removed', function () { st.events = st.events.filter(function (e) { return e.id !== el.dataset.id; }); }); };

/* ---------- settings and help ---------- */
V.settings = function () {
  return '<div class="page"><h1 style="margin-bottom:24px">Settings</h1><div class="sect box"><h2>You</h2><div class="fields" style="margin-top:12px"><label>Your name<input value="' + esc(st.user) + '" data-ch="setUser" placeholder="Shown as “made by”"></label></div></div>' +
    '<div class="sect box"><h2>Data in this browser</h2><p>Everything stays on this device. Nothing is sent anywhere.</p><div class="actions" style="margin-top:0">' + btn('Open the sample school', 'sample') + btn('Clear everything', 'wipe') + '</div></div>' +
    '<div class="sect box"><h2>For the test team</h2><p>Give each participant a code. The log records what was done and when, with no names of people or schools.</p><div class="fields"><label>Participant code<input value="' + esc(st.code) + '" data-ch="setCode" placeholder="P01"></label>' + btn('Download the log (' + LOG.length + ')', 'logGet', { i: 'copy' }) + btn('Start a new participant', 'newP') + '</div></div>' +
    '<div class="sect box"><h2>Connected apps</h2><p style="margin:0">ERP, Moodle and biometric attendance are not part of this prototype.</p></div></div>';
};
CH.setUser = function (el) { commit('Saved', function () { st.user = el.value.trim(); }, 'name set'); };
CH.setCode = function (el) { commit('Saved', function () { st.code = el.value.trim(); }, 'code set'); };
A.wipe = function () { ask('Clear everything?', 'All timetables in this browser will be removed. The test log is kept.', 'Clear everything', 'wipeYes'); };
A.wipeYes = function () { A.close(); commit('Cleared', function () { var c = st.code; st = blank(); st.code = c; }); ui.b = ui.lv = ui.imp = null; go('home'); };
A.newP = function () { ask('Start a new participant?', 'This clears the timetables and the log. Download the log first.', 'Start fresh', 'newPyes'); };
A.newPyes = function () { A.close(); st = blank(); LOG = []; undoStack = []; ui = { day: null, view: 'teacher', q: '' }; save(); log('new participant'); go('home'); };
A.logGet = function () { var q = function (x) { x = String(x); if (/^[=+\-@]/.test(x)) x = "'" + x; return '"' + x.replace(/"/g, '""') + '"'; }, a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['participant,time,action,detail\n' + LOG.map(function (r) { return r.map(q).join(','); }).join('\n')], { type: 'text/csv' })); a.download = 'time4tables-log-' + (st.code || 'no-code').replace(/[^\w-]/g, '') + '.csv'; a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000); };
V.help = function () {
  var f = function (t, a) { return '<div class="sect"><h2>' + t + '</h2><ol style="list-style:decimal;padding-left:20px;margin-top:8px">' + a.map(function (x) { return '<li style="margin-bottom:4px">' + x + '</li>'; }).join('') + '</ol></div>'; };
  return '<div class="page"><h1 style="margin-bottom:24px">Help</h1>' + f('Make a timetable', ['On <a href="#/home">Home</a>, choose how to start.', 'Go through the five setup steps. You can come back to any of them.', 'Pick a teacher, pick a card, press a slot. Slots that don’t work say why.', 'Ask for suggestions for one card or one teacher when you want them.', 'Check, then publish.']) + f('Cover an absent teacher', ['Open <a href="#/substitution">Substitution</a> and choose who is away.', 'Pick a period. Free teachers are listed, best match first, with the reason.', 'Confirm, then print the cover sheet or copy it for WhatsApp.']) + f('A teacher leaves the school', ['Open <a href="#/teachers">Teachers</a> and choose the person.', 'Press “Leaving or on long leave”.', 'Choose who takes each class. Periods that clash come back as cards to place.', 'Publish the new timetable.']) + '<p class="quiet">Made a mistake? Press Undo, or Ctrl and Z.</p></div>';
};
