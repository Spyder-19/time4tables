/* Home, as in V2: today first, then ways to start, then your timetables */
V.home = function () {
  var tt = active(), h = '<div class="page"><div class="head"><div><h1>Welcome to Time4Tables</h1>' + (tt ? '<p>' + esc(tt.school.name) + '</p>' : '<p>Make your school’s timetable, step by step. You stay in charge of every period.</p>') + '</div></div>';
  if (tt) h += todayStrip(tt);
  if (st.setup) h += '<div class="note" style="margin-bottom:16px"><b>You were setting up “' + esc(st.setup.name || 'a new timetable') + '”</b>Everything you entered is saved. <a href="#/setup/' + st.setup.step + '">Continue setup</a></div>';
  h += '<h2>New timetable</h2>' + startCards();
  if (!st.tts.length) return h + '<p class="quiet">Just looking around? ' + btn('Open the sample school', 'sample', { c: 'text' }) + 'It has a finished timetable.</p></div>';
  var f = ui.tf || 'all', L = st.tts.filter(function (t) { return (f === 'all' || (f === 'draft' ? t.status === 'draft' : t.fav)) && t.name.toLowerCase().indexOf(ui.q.toLowerCase()) >= 0; });
  h += '<h2 style="margin-bottom:12px">Your timetables</h2><div class="bar">' + tabs([['all', 'All'], ['draft', 'Drafts'], ['fav', 'Favourites']], f, 'tf', false, 'Show') +
    '<div class="push" style="width:220px"><label class="sr" for="tq">Search timetables</label><input id="tq" type="search" placeholder="Search by name" data-in="q" data-fk="tq" value="' + esc(ui.q) + '"></div></div>';
  if (!L.length) h += empty('Nothing here', f === 'draft' ? 'Drafts appear here while you work on them.' : 'No timetable matches.', btn('Show all', 'tf', { d: { v: 'all' } }));
  else h += '<div class="scroll"><table class="data"><thead><tr><th>Name</th><th>Status</th><th>Periods placed</th><th>Made by</th><th>Changed</th><th></th></tr></thead><tbody>' + L.map(function (t) {
    var c = E.check(t.school, t);
    return '<tr><td><a class="link" style="text-decoration:none" href="#/' + (t.status === 'draft' ? 'build/' + t.id : 'schedule') + '">' + esc(t.name) + '</a></td><td>' + (t.status === 'active' ? '<span class="tag done">In use</span>' : t.status === 'draft' ? '<span class="tag sugg">Draft</span>' : '<span class="tag">Old</span>') +
      '</td><td>' + c.placed + ' of ' + c.total + '</td><td>' + esc(t.by || 'You') + '</td><td>' + new Date(t.updated).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) + '</td><td style="white-space:nowrap">' +
      btn('', 'fav', { c: 'icon' + (t.fav ? ' on' : ''), i: 'star', d: { id: t.id }, aria: t.fav ? 'Remove from favourites' : 'Add to favourites' }) + btn('', 'dupTT', { c: 'icon', i: 'copy', d: { id: t.id }, aria: 'Make a copy' }) + (t.status === 'active' ? '' : btn('', 'delTT', { c: 'icon', i: 'bin', d: { id: t.id }, aria: 'Delete ' + t.name })) + '</td></tr>';
  }).join('') + '</tbody></table></div>';
  return h + '</div>';
};
function todayStrip(tt) {
  var C = ctx(tt), d = today(), hol = E.holiday(C, d), n = E.needs(C, tt, d), open = n.filter(function (x) { return !x.cover || !x.cover.ok; }).length, away = E.day(C, d).away.length;
  var t = hol ? '<b>' + niceDate(d, 1) + ': ' + esc(hol.name) + '</b>School is closed today.' : !E.isOpen(C, d) ? '<b>' + niceDate(d, 1) + '</b>No classes today.' :
    open ? '<b>' + plural(open, 'period') + ' need' + (open === 1 ? 's' : '') + ' cover today</b>' + (away ? plural(away, 'teacher') + ' away.' : 'Some classes have no teacher yet.') : away ? '<b>All covered today</b>' + plural(away, 'teacher') + ' away, ' + plural(n.length, 'period') + ' covered.' : '<b>' + niceDate(d, 1) + '</b>Nobody is marked away.';
  return '<div class="note ' + (open ? 'open' : '') + '" style="display:flex;flex-wrap:wrap;gap:12px;align-items:center;margin-bottom:32px"><div style="margin-right:auto">' + t + '</div><a class="btn' + (open ? ' main' : '') + '" href="#/substitution">' + (open ? 'Arrange cover' : 'Mark a teacher away') + '</a></div>';
}
A.tf = function (el) { ui.tf = el.dataset.v; render(); };
A.fav = function (el) { commit('', function () { var t = getTT(el.dataset.id); t.fav = !t.fav; }, 'favourite'); };
A.dupTT = function (el) { var t = E.copy(getTT(el.dataset.id)); t.id = uid(); t.name = t.name + ' (copy)'; t.status = 'draft'; t.updated = Date.now(); commit('Copy made', function () { st.tts.push(t); }); };
A.delTT = function (el) { var t = getTT(el.dataset.id); ask('Delete “' + esc(t.name) + '”?', 'This ' + (t.status === 'draft' ? 'draft' : 'old timetable') + ' will be removed. The timetable in use is not affected.', 'Delete', 'delTTyes', { id: t.id }); };
A.delTTyes = function (el) { A.close(); commit('Timetable deleted', function () { st.tts = st.tts.filter(function (t) { return t.id !== el.dataset.id; }); }); };
function startCards() {
  return '<div class="starts">' +
    '<button class="start" data-act="startImport">' + ic('upload') + '<b>Import existing</b><span>Use last year’s timetable or a teacher list</span></button>' +
    '<button class="start" data-act="startTemplate">' + ic('schedule') + '<b>Choose a template</b><span>Timings, subjects and teachers are filled in. Change what you like</span></button>' +
    '<button class="start" data-act="startScratch">' + ic('plus') + '<b>Start from scratch</b><span>Enter everything yourself</span></button></div>';
}
