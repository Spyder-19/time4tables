/* Onboarding. Same order as V2: timings, classes and rooms, teachers, subjects, rules */
var STEPS = ['Timings', 'Classes and rooms', 'Teachers', 'Subjects', 'Rules'];
function emptySchool() {
  return { name: '', board: 'State Board', user: '', bell: { start: '08:00', len: 40, breakAfter: 4, breakLen: 20, counts: [7, 7, 7, 7, 7, 7, 0] }, teachers: [], subjects: [], classes: [], rooms: [], rules: [{ id: 'r1', kind: 'classTeacher', must: false }] };
}
function beginSetup(o) { var y = new Date().getFullYear(); commit('', function () { st.setup = Object.assign({ step: 1, name: 'Timetable ' + y + '-' + String(y + 1).slice(2), school: emptySchool(), who: {} }, o); }, 'setup started: ' + o.from); go('setup/1'); }
function whoFrom(lessons) { var w = {}; lessons.forEach(function (l) { (w[l.s] = w[l.s] || {})[l.c] = l.t; }); return w; }
function guard(act, d) { if (st.setup) { ask('Start again?', 'You have an unfinished setup, “' + esc(st.setup.name) + '”. Starting again replaces it.', 'Start again', act, d); return true; } return false; }
A.startScratch = function () { if (!guard('scratchYes')) A.scratchYes(); };
A.scratchYes = function () { if ($('#dlg').open) A.close(); beginSetup({ from: 'scratch' }); };
A.startTemplate = function () { if (!guard('templateYes')) A.templateYes(); };
A.templateYes = function () {
  dialog('<h2>Choose a template</h2><div class="stack"><button class="opt" data-act="tpl" data-v="full"><b>Secondary school, classes 8 to 10</b><span>6 days, 7 periods. 6 classes, 15 sample teachers, 11 subjects. Good for trying things out</span></button>' +
    '<button class="opt" data-act="tpl" data-v="six"><b>Six-day week, no teachers yet</b><span>7 periods of 40 minutes, usual State Board subjects. Add your own classes and teachers</span></button><button class="opt" data-act="tpl" data-v="five"><b>Five-day week, no teachers yet</b><span>8 periods of 35 minutes, usual subjects</span></button></div><div class="actions">' + btn('Cancel', 'close') + '</div>');
};
A.tpl = function (el) {
  A.close(); var s = sampleSchool(), v = el.dataset.v, w = whoFrom(s.lessons); delete s.lessons;
  if (v !== 'full') { s.name = ''; s.teachers = []; s.classes = []; s.rooms = s.rooms.filter(function (r) { return r.type !== 'Classroom'; }); w = {}; }
  if (v === 'five') { s.bell = { start: '08:00', len: 35, breakAfter: 4, breakLen: 25, counts: [8, 8, 8, 8, 8, 0, 0] }; by(s.subjects, 'eng').n = 5; by(s.subjects, 'mat').n = 6; }
  beginSetup({ from: 'template ' + v, school: s, who: w });
};
A.startImport = function () { if (!guard('importYes')) A.importYes(); };
A.importYes = function () {
  var tt = active(); dialog('<h2>Import existing</h2><div class="stack">' + (tt ? '<button class="opt" data-act="fromLast"><b>Use “' + esc(tt.name) + '”</b><span>Keeps teachers, classes and subjects. You place the periods again</span></button>' : '') +
    '<label class="opt" style="position:relative"><b>Upload a teacher list (.csv)</b><span>Columns: Teacher, Subject, Class, Periods per week. In Excel, use Save as, CSV</span><input type="file" accept=".csv,.txt" data-ch="csv" style="margin-top:8px"></label>' +
    '<button class="opt" data-act="csvSample"><b>Try it with a sample list</b><span>50 rows, with one mistake in it</span></button></div><div class="actions">' + btn('Cancel', 'close') + '</div>');
};
A.fromLast = function () { A.close(); var t = active(), s = E.copy(t.school); s.teachers = s.teachers.filter(function (x) { return x.status === 'active'; }); var w = whoFrom(t.lessons); beginSetup({ from: 'last timetable', school: s, who: w }); };
CH.csv = function (el) { var f = el.files[0]; if (!f) return; if (/\.xlsx?$/i.test(f.name)) return toast('Please save the Excel file as CSV first'); f.text().then(readList); };
A.csvSample = function () {
  var s = sampleSchool(), rows = ['Teacher,Subject,Class,Periods per week'], last = '';
  s.teachers.forEach(function (t) { s.lessons.filter(function (l) { return l.t === t.id; }).forEach(function (l) { if (rows.length > 50) return; var n = t.name === last ? '' : t.name; last = t.name; if (l.id === 'mat-9A') n = 'Mr A Sen'; if (l.id === 'mat-9A') last = ''; rows.push(n + ',' + E.subj(s, l.s).name + ',' + l.c + ',' + l.n); }); });
  readList(rows.join('\n'));
};
function csvRow(x) { var out = [], c = '', q = false; for (var i = 0; i < x.length; i++) { var k = x[i]; if (k === '"') { if (q && x[i + 1] === '"') { c += k; i++; } else q = !q; } else if (k === ',' && !q) { out.push(c.trim()); c = ''; } else c += k; } out.push(c.trim()); return out; }
function readList(text) {
  var rows = text.replace(/^\uFEFF/, '').split(/\r?\n/).map(csvRow).filter(function (r) { return r.join(''); }), head = (rows.shift() || []).map(function (x) { return x.toLowerCase(); });
  var col = function (re) { for (var i = 0; i < head.length; i++) if (re.test(head[i])) return i; return -1; }, T = col(/teacher|name/), S = col(/subject|course/), K = col(/class|div|std/), N = col(/period|lecture|week/);
  if ([T, S, K, N].indexOf(-1) >= 0) return dialog('<h2>We could not read this file</h2><p>It needs four columns in the first row: Teacher, Subject, Class, Periods per week.</p><p class="quiet" style="margin-top:8px">We found: ' + esc(head.join(', ') || 'nothing') + '</p><div class="actions">' + btn('Choose another file', 'importYes', { c: 'main' }) + btn('Cancel', 'close') + '</div>');
  var s = emptySchool(), base = sampleSchool(), who = {}, t = '', sub = '', bad = [], nn = {};
  rows.forEach(function (r, i) {
    t = r[T] || t; sub = r[S] || sub; var c = (r[K] || '').replace(/^class\s*/i, '').replace(/\s|-/g, '').toUpperCase(), n = parseInt(r[N], 10);
    if (!t || !sub || !c || !(n > 0)) return bad.push(i + 2);
    var tt = s.teachers.filter(function (x) { return x.name.toLowerCase() === t.toLowerCase(); })[0]; if (!tt) s.teachers.push(tt = { id: uid() + s.teachers.length, name: t, subs: [], role: 'Teacher', off: [], max: T4T.MAX_LOAD, status: 'active' });
    var known = base.subjects.filter(function (x) { return x.name.toLowerCase() === sub.toLowerCase(); })[0], ss = s.subjects.filter(function (x) { return x.name.toLowerCase() === sub.toLowerCase(); })[0];
    if (!ss) { ss = known ? E.copy(known) : { id: uid() + 's' + s.subjects.length, name: sub, n: n }; s.subjects.push(ss); if (ss.room && !by(s.rooms, ss.room)) s.rooms.push(E.copy(by(base.rooms, ss.room))); }
    if (!by(s.classes, c)) s.classes.push({ id: c, size: 40, ct: '', room: '' });
    if (tt.subs.indexOf(ss.id) < 0) tt.subs.push(ss.id); (who[ss.id] = who[ss.id] || {})[c] = tt.id; (nn[ss.id] = nn[ss.id] || []).push(n);
  });
  if (!s.classes.length) return dialog('<h2>The list is empty</h2><p>We found the columns but no rows with a teacher, subject, class and number.</p><div class="actions">' + btn('Choose another file', 'importYes', { c: 'main' }) + '</div>');
  s.subjects.forEach(function (x) { x.n = nn[x.id].sort(function (a, b) { return a - b; })[Math.floor(nn[x.id].length / 2)]; });
  s.classes.sort(function (a, b) { return parseInt(a.id, 10) - parseInt(b.id, 10) || (a.id < b.id ? -1 : 1); });
  ui.imp = { school: s, who: who, bad: bad, rows: rows.length }; importReview();
}
function twins(s) { // the same person written two ways: same last name, same first letter
  var out = [], k = function (n) { var w = n.toLowerCase().replace(/^(mr|mrs|ms|dr|miss)\.? /, '').replace(/\./g, '').split(' '); return w[w.length - 1] + w[0][0]; };
  s.teachers.forEach(function (a, i) { s.teachers.slice(i + 1).forEach(function (b) { if (k(a.name) === k(b.name)) out.push([a, b]); }); }); return out;
}
function importReview() {
  var m = ui.imp, s = m.school, tw = twins(s).filter(function (x) { return (m.not || []).indexOf(x[0].id + x[1].id) < 0; });
  dialog('<h2>Here is what we read</h2><p>' + plural(s.teachers.length, 'teacher') + ', ' + plural(s.classes.length, 'class', 'classes') + ' and ' + plural(s.subjects.length, 'subject') + ' from ' + plural(m.rows, 'row') + '.</p>' +
    tw.map(function (x) { return '<div class="note warn" style="margin-top:12px"><b>Same person?</b>“' + esc(x[0].name) + '” and “' + esc(x[1].name) + '”<div class="actions" style="margin-top:8px">' + btn('Yes, join them', 'twin', { d: { a: x[0].id, b: x[1].id } }) + btn('No, two people', 'twinNo', { d: { a: x[0].id, b: x[1].id } }) + '</div></div>'; }).join('') +
    (m.bad.length ? '<div class="note" style="margin-top:12px"><b>' + plural(m.bad.length, 'row') + ' skipped</b>Something was missing in row ' + m.bad.slice(0, 8).join(', ') + '. You can add these by hand.</div>' : '') +
    '<p class="quiet" style="margin-top:12px">Next you check each part. Nothing is final.</p><div class="actions">' + btn('Check the details', 'importGo', { c: 'main' }) + btn('Cancel', 'close') + '</div>');
}
A.twin = function (el) { var m = ui.imp, s = m.school, a = by(s.teachers, el.dataset.a), b = by(s.teachers, el.dataset.b); if (b.name.length > a.name.length) a.name = b.name; b.subs.forEach(function (x) { if (a.subs.indexOf(x) < 0) a.subs.push(x); }); s.teachers = s.teachers.filter(function (t) { return t !== b; }); Object.keys(m.who).forEach(function (x) { for (var c in m.who[x]) if (m.who[x][c] === b.id) m.who[x][c] = a.id; }); log('import: joined names'); importReview(); };
A.twinNo = function (el) { (ui.imp.not = ui.imp.not || []).push(el.dataset.a + el.dataset.b); importReview(); };
A.importGo = function () { var m = ui.imp; A.close(); beginSetup({ from: 'import', school: m.school, who: m.who }); };

/* ---------- steps ---------- */
function perClass(u, c) { return u.school.subjects.reduce(function (a, x) { return a + ((u.who[x.id] || {})[c] ? +x.n : 0); }, 0); }
function slotsOf(s) { return s.bell.counts.reduce(function (a, b) { return a + b; }, 0); }
function stepNeeds(i) { // what is missing, in plain words
  var u = st.setup, s = u.school, n = slotsOf(s);
  if (i === 1) return !u.name.trim() ? 'Give the timetable a name' : !n ? 'Choose at least one working day' : '';
  if (i === 2) return s.classes.length ? '' : 'Add at least one class';
  if (i === 3) return s.teachers.length ? '' : 'Add at least one teacher';
  if (i === 4) { if (!s.subjects.length) return 'Add at least one subject'; var over = s.classes.filter(function (c) { return perClass(u, c.id) > n; }); if (over.length) return 'Class ' + over[0].id + ' has ' + perClass(u, over[0].id) + ' periods, but the week has ' + n; if (!s.classes.some(function (c) { return perClass(u, c.id); })) return 'Choose who teaches at least one subject'; }
  return '';
}
V.setup = function (id) {
  var u = st.setup; if (!u) return '<div class="page"><h1>New timetable</h1><p class="quiet" style="margin-top:4px">How would you like to start?</p>' + startCards() + '</div>';
  var i = Math.min(5, Math.max(1, +id || u.step)); u.step = i; var miss = stepNeeds(i);
  return '<div class="page"><nav class="steps" aria-label="Setup steps">' + STEPS.map(function (x, k) { var done = k + 1 < i && !stepNeeds(k + 1); return '<button data-act="step" data-v="' + (k + 1) + '"' + (k + 1 === i ? ' aria-current="step"' : ' class="' + (done ? 'done' : '') + '"') + '>' + (done ? '✓ ' : '') + x + '</button>'; }).join('') + '</nav>' +
    [stTimings, stPlaces, stTeachers, stSubjects, stRules][i - 1](u, u.school) +
    '<div class="foot">' + (i > 1 ? btn('Previous', 'step', { d: { v: i - 1 }, i: 'left' }) : '') + '<span class="quiet" role="status">' + esc(miss) + '</span>' + (i < 5 ? btn('Next: ' + STEPS[i], 'step', { c: 'main push', d: { v: i + 1, ck: 1 } }) : btn('Finish setup', 'finish', { c: 'main push' })) + '</div></div>';
};
A.step = function (el) { var i = st.setup.step, m = el.dataset.ck && stepNeeds(i); if (m) return toast(m); st.setup.step = +el.dataset.v; save(); go('setup/' + el.dataset.v); };
function set(fn) { fn(st.setup, st.setup.school); save(); render(); }
CH.su = function (el) { set(function (u, s) { var k = el.dataset.k, v = el.value; if (k === 'name') u.name = v; else if (k === 'school') s.name = v; else if (k === 'user') { st.user = v; s.user = v; } else if (k === 'board') s.board = v; else if (k === 'start') s.bell.start = v || '08:00'; else s.bell[k] = Math.max(k === 'breakLen' ? 0 : 1, +v || 0); if (s.bell.breakAfter >= E.maxP(s)) s.bell.breakAfter = Math.max(1, E.maxP(s) - 1); }); };
CH.dayN = function (el) { set(function (u, s) { s.bell.counts[+el.dataset.d] = Math.max(0, Math.min(10, +el.value || 0)); }); };
function num(k, label, v, min, max) { return '<label>' + label + '<input type="number" min="' + min + '" max="' + max + '" value="' + v + '" data-ch="su" data-k="' + k + '" data-fk="su' + k + '"></label>'; }
function stTimings(u, s) {
  var T = E.maxP(s) ? E.times(s) : [], b = s.bell;
  return '<div class="sect"><h1 style="margin-bottom:16px">Timings</h1><div class="fields"><label>Timetable name<input value="' + esc(u.name) + '" data-ch="su" data-k="name" data-fk="n1"></label><label>School name<input value="' + esc(s.name) + '" data-ch="su" data-k="school" data-fk="n2" placeholder="For example, Sunrise Vidyalaya"></label></div><div class="fields" style="margin-top:12px"><label>Your name<input value="' + esc(st.user) + '" data-ch="su" data-k="user" data-fk="n3" placeholder="Shown as “made by”"></label><label>Board<select data-ch="su" data-k="board">' + opts(['State Board', 'CBSE', 'ICSE', 'GSEB', 'Other'].map(function (x) { return [x, x]; }), s.board) + '</select></label></div></div>' +
    '<div class="sect"><h2>The school day</h2><p>Give the first bell and the lengths. We work out the rest.</p><div class="fields"><label>First period starts<input type="time" value="' + b.start + '" data-ch="su" data-k="start" data-fk="sustart"></label>' + num('len', 'Period length, minutes', b.len, 20, 90) + num('breakAfter', W.brk + ' after period', b.breakAfter, 1, 9) + num('breakLen', W.brk + ' length, minutes', b.breakLen, 0, 90) + '</div></div>' +
    '<div class="sect"><h2>Periods on each day</h2><p>Put 0 for a day off. Saturday can be shorter.</p><div class="fields">' + T4T.DAYS.map(function (d, i) { return '<label style="flex:1 1 90px">' + d + '<input type="number" min="0" max="10" value="' + b.counts[i] + '" data-ch="dayN" data-d="' + i + '" data-fk="d' + i + '"></label>'; }).join('') + '</div></div>' +
    '<div class="sect"><h2>Your day looks like this</h2><div class="chips" style="margin-top:12px">' + T.map(function (t, i) { return (i === b.breakAfter && b.breakLen ? '<span class="tag">' + W.brk + ', ' + b.breakLen + ' min</span>' : '') + '<span class="tag sugg">' + T4T.ORD[i] + ': ' + E.hm(t.from) + ' to ' + E.hm(t.to) + '</span>'; }).join('') + '</div><p class="small" style="margin-top:12px">' + slotsOf(s) + ' periods a week for each class.</p></div>';
}
function lineRow(title, sub, kind, id) { return '<div class="line"><div><b>' + esc(title) + '</b><span>' + esc(sub) + '</span></div>' + btn('Edit', 'rec', { c: 'text', i: 'edit', d: { kind: kind, id: id } }) + btn('', 'recDel', { c: 'icon', i: 'bin', d: { kind: kind, id: id }, aria: 'Remove ' + title }) + '</div>'; }
function stPlaces(u, s) {
  return '<h1 style="margin-bottom:24px">Classes and rooms</h1><div class="sect box"><h2>Classes</h2><p>Every division is one class, such as 8A.</p><form class="fields" data-sub="addClass"><label>Class name<input name="id" placeholder="For example, 8A" required data-fk="ac"></label><label>Students<input name="size" type="number" min="1" max="200" placeholder="40"></label><button class="btn">' + ic('plus') + 'Add class</button></form><div class="lines">' +
    s.classes.map(function (c) { return lineRow('Class ' + c.id, plural(c.size, 'student'), 'classes', c.id); }).join('') + '</div></div><div class="sect box"><h2>Shared rooms</h2><p>Labs, ground, library: places only one class can use at a time. Leave this empty if you have none.</p><form class="fields" data-sub="addRoom"><label>Room name<input name="name" placeholder="For example, Chemistry Lab" required data-fk="ar"></label><label>Seats<input name="cap" type="number" min="1" placeholder="45"></label><button class="btn">' + ic('plus') + 'Add room</button></form><div class="lines">' +
    s.rooms.map(function (r) { return lineRow(r.name, plural(r.cap, 'seat') + (r.type ? ', ' + r.type : ''), 'rooms', r.id); }).join('') + '</div></div>';
}
SUB.addClass = function (f) { var o = formData(f), id = o.id.trim().toUpperCase().replace(/\s|\|/g, ''); if (!id) return; if (by(st.setup.school.classes, id)) return toast('Class ' + id + ' is already there'); set(function (u, s) { s.classes.push({ id: id, size: +o.size || 40, ct: '', room: '' }); }); };
SUB.addRoom = function (f) { var o = formData(f); set(function (u, s) { s.rooms.push({ id: uid(), name: o.name.trim(), cap: +o.cap || 45, type: 'Shared', place: '' }); }); };
function stTeachers(u, s) {
  return '<h1>' + W.teachers + '</h1><p class="quiet" style="margin:4px 0 24px">Add everyone who teaches. You choose their classes in the next step.</p><div class="sect box"><form class="fields" data-sub="addTeacher"><label>Name<input name="name" placeholder="For example, Mrs Nath" required data-fk="at"></label><button class="btn">' + ic('plus') + 'Add teacher</button></form><div class="lines">' +
    s.teachers.map(function (t) { return lineRow(t.name, (subsOf(s, t) || 'No subject yet') + (t.off.length ? '. Not in on ' + t.off.map(function (d) { return T4T.D3[d]; }).join(', ') : ''), 'teachers', t.id); }).join('') + '</div>' + (s.teachers.length ? '' : '<p class="small" style="margin-top:12px">No teachers yet.</p>') + '</div>';
}
SUB.addTeacher = function (f) { var n = formData(f).name.trim(); if (!n) return; set(function (u, s) { s.teachers.push({ id: uid(), name: n, subs: [], role: 'Teacher', off: [], max: T4T.MAX_LOAD, status: 'active' }); }); };
function stSubjects(u, s) {
  var n = slotsOf(s), h = '<h1>' + W.subjects + '</h1><p class="quiet" style="margin:4px 0 24px">How many periods a week, and who teaches each class. Leave a box empty if the class does not have the subject.</p><div class="scroll sect"><table class="data matrix"><thead><tr><th>Subject</th><th>Periods a week</th>' + s.classes.map(function (c) { return '<th>' + esc(c.id) + '</th>'; }).join('') + '<th></th></tr></thead><tbody>';
  s.subjects.forEach(function (x) {
    var ord = s.teachers.slice().sort(function (a, b) { return E.canTeach(s, b, x.id) - E.canTeach(s, a, x.id); });
    h += '<tr><td style="min-width:130px"><b>' + esc(x.name) + '</b>' + (x.block ? '<br><span>Double period</span>' : '') + (x.room && by(s.rooms, x.room) ? '<br><span>' + esc(by(s.rooms, x.room).name) + '</span>' : '') + '</td><td><input type="number" min="1" max="48" aria-label="' + esc(x.name) + ' periods a week" value="' + x.n + '" data-ch="subN" data-id="' + x.id + '" data-fk="sn' + x.id + '"></td>' + s.classes.map(function (c) {
      return '<td><select aria-label="' + esc(x.name + ' for ' + c.id) + '" data-ch="who" data-s="' + x.id + '" data-c="' + esc(c.id) + '" data-fk="w' + x.id + esc(c.id) + '"><option value=""></option>' + opts(ord.map(function (t) { return [t.id, shortName(s, t)]; }).concat([['vacant', 'No teacher yet']]), (u.who[x.id] || {})[c.id] || '') + '</select></td>';
    }).join('') + '<td style="white-space:nowrap">' + btn('', 'rec', { c: 'icon', i: 'edit', d: { kind: 'subjects', id: x.id }, aria: 'Edit ' + x.name }) + btn('', 'recDel', { c: 'icon', i: 'bin', d: { kind: 'subjects', id: x.id }, aria: 'Remove ' + x.name }) + '</td></tr>';
  });
  h += '<tr><td><b>Total</b></td><td>of ' + n + '</td>' + s.classes.map(function (c) { var t = perClass(u, c.id); return '<td><span class="tag ' + (t > n ? 'open' : t === n ? 'done' : '') + '">' + t + (t > n ? ', too many' : t === n ? ', full' : '') + '</span></td>'; }).join('') + '<td></td></tr>';
  h += '<tr><td><b>Class teacher</b></td><td></td>' + s.classes.map(function (c) { return '<td><select aria-label="Class teacher of ' + esc(c.id) + '" data-ch="ct" data-c="' + esc(c.id) + '" data-fk="ct' + esc(c.id) + '"><option value=""></option>' + opts(s.teachers.map(function (t) { return [t.id, shortName(s, t)]; }), c.ct) + '</select></td>'; }).join('') + '<td></td></tr></tbody></table></div>';
  var load = s.teachers.map(function (t) { var a = 0; s.subjects.forEach(function (x) { for (var c in (u.who[x.id] || {})) if (u.who[x.id][c] === t.id) a += +x.n; }); return [t, a]; }), over = load.filter(function (x) { return x[1] > x[0].max; });
  return h + '<div class="actions" style="margin:0 0 24px">' + btn('Add subject', 'rec', { i: 'plus', d: { kind: 'subjects', id: '' } }) + '</div>' + (over.length ? '<div class="note warn"><b>Too many periods</b>' + over.map(function (x) { return esc(x[0].name) + ' has ' + x[1] + ', the limit is ' + x[0].max; }).join('. ') + '. You can still go on.</div>' : '') +
    '<div class="sect" style="margin-top:24px"><h2>Load for each teacher</h2><div class="chips" style="margin-top:12px">' + load.map(function (x) { return '<span class="tag' + (x[1] > x[0].max ? ' warn' : '') + '">' + esc(x[0].name) + ': ' + x[1] + ' of ' + x[0].max + '</span>'; }).join('') + '</div></div>';
}
CH.subN = function (el) { set(function (u, s) { var x = by(s.subjects, el.dataset.id); x.n = Math.max(1, Math.min(48, +el.value || 1)); if (x.block && x.n % x.block) x.n += x.block - x.n % x.block; }); };
CH.who = function (el) { set(function (u, s) { var w = u.who[el.dataset.s] = u.who[el.dataset.s] || {}; if (el.value) w[el.dataset.c] = el.value; else delete w[el.dataset.c]; var t = by(s.teachers, el.value); if (t && !E.canTeach(s, t, el.dataset.s)) t.subs.push(el.dataset.s); }); };
CH.ct = function (el) { set(function (u, s) { by(s.classes, el.dataset.c).ct = el.value; }); };
function stRules(u, s) {
  return '<h1>Rules</h1><p class="quiet" style="margin:4px 0 24px">What should this timetable respect? Nobody can be in two places at once. That one is always on.</p><div class="sect box"><h2>Your rules</h2><div class="lines">' + (s.rules.length ? s.rules.map(function (r) {
    return '<div class="line" style="flex-wrap:wrap"><div><b>' + esc(E.sayRule(s, r)) + '</b><span>' + (r.must ? 'Must: the slot is blocked' : 'Prefer: you are warned, but you can still do it') + '</span></div>' + tabs([['1', 'Must'], ['', 'Prefer']], r.must ? '1' : '', 'ruleMust:' + r.id, true, 'How strict').replace(/data-act="ruleMust:([^"]+)"/g, 'data-act="ruleMust" data-id="$1"') + btn('', 'ruleDel', { c: 'icon', i: 'bin', d: { id: r.id }, aria: 'Remove this rule' }) + '</div>';
  }).join('') : '<p class="small">No rules yet.</p>') + '</div></div><div class="sect box"><h2>Add a rule in your own words</h2><p>We repeat it back so you can check it.</p><form data-sub="rule"><label for="rt">Rule</label><div class="fields"><input id="rt" name="text" data-fk="rt" placeholder="For example, Mr Rana is busy on Friday morning" style="margin:0"><button class="btn">Read my rule</button></div></form>' +
    (ui.rule ? ui.rule.r ? '<div class="note" style="margin-top:12px"><b>We understood: ' + esc(E.sayRule(s, ui.rule.r)) + '</b>' + (ui.rule.r.must ? 'As a must.' : 'As a preference.') + '<div class="actions" style="margin-top:8px">' + btn('Yes, add it', 'ruleAdd', { c: 'main' }) + btn('No, that is wrong', 'ruleNo') + '</div></div>' : '<div class="note warn" style="margin-top:12px"><b>We could not read “' + esc(ui.rule.text) + '”</b>Try a teacher’s name with a day or period, or a subject with “before break”.</div>' : '') +
    '<p class="small" style="margin-top:12px">Works for: a teacher and a day or period, a subject before the break, a subject once a day, the class teacher in the 1st period.</p></div>';
}
SUB.rule = function (f) { var t = formData(f).text.trim(); if (!t) return; ui.rule = { text: t, r: E.readRule(st.setup.school, t) }; log('rule typed', (ui.rule.r ? 'read' : 'not read')); render(); };
A.ruleAdd = function () { var r = ui.rule.r; r.id = uid(); ui.rule = null; set(function (u, s) { s.rules.push(r); }); toast('Rule added'); };
A.ruleNo = function () { ui.rule = null; render(); var x = $('#rt'); if (x) x.focus(); toast('Not added. Try other words'); };
A.ruleMust = function (el) { set(function (u, s) { by(s.rules, el.dataset.id).must = el.dataset.v === '1'; }); };
A.ruleDel = function (el) { commit('Rule removed', function () { var s = st.setup.school; s.rules = s.rules.filter(function (r) { return r.id !== el.dataset.id; }); }); };

/* ---------- V2's "Data received" moment. The person builds it; the tool only offers a head start ---------- */
A.finish = function () {
  for (var i = 1; i < 5; i++) if (stepNeeds(i)) { toast(STEPS[i - 1] + ': ' + stepNeeds(i)); return go('setup/' + i); }
  var u = st.setup, s = u.school, shared = s.subjects.filter(function (x) { return x.room; }), n = 0, tot = 0;
  s.subjects.forEach(function (x) { for (var c in (u.who[x.id] || {})) { tot += +x.n; if (x.room) n += +x.n; } });
  dialog('<h2>Everything is in</h2><p>' + tot + ' periods to place. You decide where each one goes. We check clashes as you work and suggest slots when you ask.</p><div class="stack" style="margin-top:16px"><button class="opt best" data-act="finishGo" data-v="hand"><b>Place them myself</b><span>Start with an empty timetable</span></button>' +
    (n ? '<button class="opt" data-act="finishGo" data-v="labs"><b>Give me a head start</b><span>We place only ' + esc(shared.map(function (x) { return x.name; }).join(', ')) + ' (' + n + ' periods), because rooms are shared. You do the rest</span></button>' : '') + '</div><div class="actions">' + btn('Not yet', 'close') + '</div>');
};
A.finishGo = function (el) {
  A.close(); var u = st.setup, s = E.copy(u.school), t = { id: uid(), name: u.name.trim(), status: 'draft', fav: false, by: st.user, updated: Date.now(), school: s, lessons: [], grid: {} };
  s.subjects.forEach(function (x) { s.classes.forEach(function (c) { var w = (u.who[x.id] || {})[c.id]; if (w) t.lessons.push({ id: x.id + '-' + c.id, c: c.id, s: x.id, t: w, n: +x.n }); }); });
  if (el.dataset.v === 'labs') { var L = t.lessons.filter(function (l) { return E.subj(s, l.s).room; }), b = E.board(s, t); E.suggest(s, t, L).slots.forEach(function (g) { b.put(by(t.lessons, g.l), g.d, g.p, 'help'); }); t.grid = b.grid(); }
  commit('', function () { st.tts.push(t); st.setup = null; }, 'setup finished: ' + el.dataset.v); ui.b = null; go('build/' + t.id);
};
