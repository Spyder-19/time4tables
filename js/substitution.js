/* Substitution: who is away, who covers, and the cover sheet. Then: a teacher leaves for good */
function subDate() { var C = ctx(active()); if (!ui.date) { ui.date = today(); if (!E.isOpen(C, ui.date)) ui.date = E.nextOpen(C, ui.date, 1); } return ui.date; }
function coverText(s, v) { return !v ? '' : v.t ? tName(s, v.t) : v.alt; }
A.date = function (el) { ui.date = E.nextOpen(ctx(active()), subDate(), +el.dataset.v); ui.pick = null; render(); };
A.dateToday = function () { ui.date = null; ui.pick = null; render(); };
CH.date = function (el) { if (el.value) { ui.date = el.value; ui.pick = null; render(); } };

V.substitution = function () {
  var tt = active(); if (!tt) return '<h1>' + W.job + '</h1>' + noTT();
  var s = tt.school, C = ctx(tt), iso = subDate(), d = E.wd(iso), day = E.day(C, iso), need = E.needs(C, tt, iso), hol = E.holiday(C, iso);
  var rel = iso === today() ? 'Today, ' : iso === E.addDays(today(), 1) ? 'Tomorrow, ' : '';
  var h = '<div class="hasPanel"><div class="head"><div><h1>' + W.job + '</h1></div></div><div class="bar">' + '<div class="datebar">' + btn('', 'date', { c: 'icon', i: 'left', d: { v: -1 }, aria: 'Previous school day' }) +
    '<b>' + rel + niceDate(iso, 1) + '</b>' + btn('', 'date', { c: 'icon', i: 'right', d: { v: 1 }, aria: 'Next school day' }) +
    '</div><div><label class="sr" for="dt">Pick a date</label><input id="dt" type="date" data-ch="date" value="' + iso + '" style="margin:0;width:160px"></div>' + (iso === today() ? '' : btn('Go to today', 'dateToday', { c: 'text' })) +
    '<div class="push" style="display:flex;gap:8px">' + btn('Undo', 'undo', { i: 'undo', off: !undoStack.length }) + (need.length ? '<a class="btn" href="#/sheet/' + iso + '">' + ic('print') + 'Cover sheet</a>' : '') + '</div></div>';
  if (!E.isOpen(C, iso)) return h + empty(hol ? esc(hol.name) : 'No classes on this day', 'There is nothing to cover.', btn('Next school day', 'date', { d: { v: 1 } })) + '</div>';
  var pick = ui.pick && need.filter(function (n) { return n.c + '|' + n.p === ui.pick; })[0]; if (!pick) ui.pick = null;
  var K = pick ? E.cands(C, tt, iso, pick.c, pick.p) : [], best = K[0] && K[0].t, awayIds = day.away.map(function (a) { return a.t; }), b = E.board(s, tt);
  var staff = s.teachers.filter(function (t) { return t.status === 'active'; });
  var order = staff.filter(function (t) { return awayIds.indexOf(t.id) >= 0; }).concat(staff.filter(function (t) { return awayIds.indexOf(t.id) < 0; }));
  var rows = order.map(function (t) {
    var a = day.away.filter(function (x) { return x.t === t.id; })[0], cells = [], busy = a ? null : E.busyToday(C, tt, iso, t.id);
    for (var p = 0; p < E.maxP(s); p++) cells.push(a && (!a.ps || a.ps.indexOf(p) >= 0) ? awayCell(t, p) : cellFor(t, p, busy || E.busyToday(C, tt, iso, t.id)));
    return { cls: a ? 'pin' : '', th: '<b>' + esc(t.name) + '</b><span>' + (a ? '<span class="tag">' + (a.ps ? 'Away part of day' : 'Absent') + '</span>' : esc(subsOf(s, t))) + '</span>', cells: cells };
  });
  // classes without a teacher get a row of their own at the top
  var vac = need.filter(function (n) { return n.t === 'vacant'; });
  if (vac.length) { var vc = []; for (var p = 0; p < E.maxP(s); p++) vc.push(vac.filter(function (n) { return n.p === p; }).map(needCell).join('')); rows.unshift({ cls: 'pin', th: '<b>No teacher yet</b><span>Post is empty</span>', cells: vc }); }
  function needCell(n) {
    var v = n.cover, k = n.c + '|' + n.p, cls = (v ? (v.ok ? 'proxy' : 'sugg') : 'open') + (ui.pick === k ? ' picked' : '');
    return cell(cls, n.c, v ? (v.ok ? 'Covered' : 'Not confirmed') : 'Needs cover', { act: 'pick', d: { k: k }, fk: 'n' + k, aria: 'Class ' + n.c + ', ' + T4T.ORD[n.p] + ' period, ' + (v ? 'covered by ' + coverText(s, v) : 'needs cover') });
  }
  function awayCell(t, p) { var n = need.filter(function (x) { return x.t === t.id && x.p === p; })[0]; return n ? needCell(n) : p < s.bell.counts[d] ? cell('free', '', '') : ''; }
  function cellFor(t, p, busy) {
    if (p >= s.bell.counts[d]) return '';
    var x = busy[p], k = pick && pick.p === p && K.filter(function (c) { return c.t === t.id; })[0];
    if (k) return cell(k.now ? 'proxy picked' : 'can', pick.c, k.now ? 'Chosen' : t.id === best ? 'Best match' : 'Possible', { act: 'cover', d: { t: t.id }, fk: 'c' + t.id + p, aria: 'Give class ' + pick.c + ' to ' + t.name });
    if (x && x.proxy) return cell(x.ok ? 'proxy' : 'sugg', x.c, W.proxy, { act: 'pick', d: { k: x.c + '|' + p }, fk: 'x' + t.id + p, aria: t.name + ' covers class ' + x.c });
    if (x) return cell('', x.c, sName(s, by(tt.lessons, x.l).s));
    return cell('free', '', E.works(t, d) ? W.free : 'Not in');
  }
  return h + '<div class="split">' + grid(s, 'Teacher', rows, { on: pick ? pick.p : -1, label: W.job + ' for ' + niceDate(iso, 1) }) + '<aside class="panel" data-keep="panel" aria-label="Cover">' + (pick ? pickPanel(s, tt, iso, pick, K) : dayPanel(s, day, need, staff, awayIds)) + '</aside></div></div>';
};

function dayPanel(s, day, need, staff, awayIds) {
  var open = need.filter(function (n) { return !n.cover; }).length, wait = need.filter(function (n) { return n.cover && !n.cover.ok; }).length, h = '<h2>Who is away?</h2>';
  h += day.away.map(function (a) { return '<div class="line"><div><b>' + esc(tName(s, a.t)) + '</b><span>' + (a.ps ? a.ps.map(function (p) { return T4T.ORD[p]; }).join(', ') : 'Full day') + '</span></div>' + btn('', 'awayEdit', { c: 'icon', i: 'edit', d: { id: a.t }, aria: 'Choose periods for ' + tName(s, a.t) }) + btn('', 'back', { c: 'icon', i: 'undo', d: { id: a.t }, aria: 'Mark ' + tName(s, a.t) + ' present' }) + '</div>'; }).join('');
  h += '<label>' + (day.away.length ? 'Add another teacher' : 'Teacher') + '<select data-ch="away"><option value="">Choose a teacher</option>' + opts(staff.filter(function (t) { return awayIds.indexOf(t.id) < 0; }).map(function (t) { return [t.id, t.name]; })) + '</select></label>';
  if (!need.length) return h + (day.away.length ? '<div class="note done"><b>Nothing to cover</b>They have no classes then.</div>' : '<p class="small">Their periods will appear here, in time order. You choose who covers each one.</p>');
  h += '<h2>' + plural(need.length, 'period') + ' to cover</h2>' + '<div class="meter" role="img" aria-label="' + (need.length - open) + ' of ' + need.length + ' chosen"><i style="width:' + Math.round((need.length - open) / need.length * 100) + '%"></i></div><div class="stack">' + need.map(function (n) {
    var v = n.cover; return '<button class="opt row' + (v ? '' : ' open') + '" data-act="pick" data-k="' + n.c + '|' + n.p + '" data-fk="p' + n.c + n.p + '"><div><b>' + T4T.ORD[n.p] + ', class ' + esc(n.c) + '</b><span>' + esc(v ? coverText(s, v) : sName(s, n.s)) + '</span></div>' + (v ? v.ok ? '<span class="tag done">Covered</span>' : '<span class="tag sugg">Suggested</span>' : ic('right')) + '</button>';
  }).join('') + '</div>';
  if (wait) h += '<p class="small">Suggestions are not final. Tap one to change it.</p>' + btn('Confirm ' + plural(wait, 'period'), 'confirmCover', { c: 'main wide' });
  if (open) h += btn(open === need.length ? 'Suggest teachers' : 'Suggest for the rest', 'suggestCover', { c: wait ? 'wide' : 'wide' });
  if (!open && !wait) h += '<div class="note done"><b>All ' + need.length + ' covered</b>Print the sheet or send it to the teachers.</div><a class="btn main" href="#/sheet/' + subDate() + '">Open cover sheet</a>';
  return h;
}
function whyLine(k) {
  var a = [];
  if (k.subject) a.push('teaches this subject'); else if (k.knows) a.push('teaches this class');
  a.push(k.freeLeft ? plural(k.freeLeft, 'free period') + ' left today' : 'no free period left today');
  a.push(k.proxies ? plural(k.proxies, 'proxy', 'proxies') + ' in 30 days' : 'no proxies in 30 days');
  var t = a.join(', '); return t[0].toUpperCase() + t.slice(1) + '.';
}
function pickPanel(s, tt, iso, n, K) {
  var v = n.cover, T = E.times(s)[n.p], d = E.wd(iso), b = E.board(s, tt), lib = s.rooms.filter(function (r) { return /library/i.test(r.name) && !b.r[r.id + '|' + d + '|' + n.p]; })[0];
  var std = String(n.c).replace(/[^0-9]/g, ''), sib = s.classes.filter(function (c) { return c.id !== n.c && String(c.id).replace(/[^0-9]/g, '') === std && std; })[0], all = ui.more || K.length <= 5;
  var h = '<div>' + btn('All periods', 'unpick', { c: 'text', i: 'left' }) + '</div><div><h2>' + T4T.ORD[n.p] + ' period, class ' + esc(n.c) + '</h2><p class="small">' + esc(sName(s, n.s)) + ', ' + E.hm(T.from) + ' to ' + E.hm(T.to) + '</p></div>';
  if (v) h += '<div class="note"><b>' + esc(coverText(s, v)) + '</b>' + (v.ok ? 'Confirmed. ' : 'Suggested, not confirmed. ') + '</div>' + btn('Clear this', 'uncover', { c: 'text' });
  if (!K.length) h += '<div class="note warn"><b>No teacher is free</b>Use one of the options below.</div>';
  else h += '<h3>Free teachers, best match first</h3><div class="stack">' + (all ? K : K.slice(0, 5)).map(function (k, i) {
    return '<button class="opt' + (i === 0 && !v ? ' best' : '') + '" data-act="cover" data-t="' + k.t + '" data-fk="k' + k.t + '" aria-pressed="' + k.now + '"><b>' + esc(tName(s, k.t)) + '</b><span>' + whyLine(k) + '</span></button>';
  }).join('') + '</div>' + (all ? '' : btn('Show all ' + K.length, 'more', { c: 'text' }));
  h += '<h3>Without a teacher</h3><div class="stack">' + (sib ? '<button class="opt" data-act="alt" data-v="Joined with ' + esc(sib.id) + '"><b>Join with ' + esc(sib.id) + '</b><span>' + (n.c && by(s.classes, n.c) ? by(s.classes, n.c).size + sib.size + ' students together' : '') + '</span></button>' : '') +
    (lib ? '<button class="opt" data-act="alt" data-v="Library"><b>Send to the library</b><span>It is free then</span></button>' : '') + '<button class="opt" data-act="alt" data-v="Self study, class monitor"><b>Self study</b><span>Class monitor in charge</span></button></div>';
  return h;
}
A.pick = function (el) { ui.pick = el.dataset.k; ui.more = false; render(); };
A.unpick = A.escape = function () { if (ui.b && route().name === 'build') { ui.b.hand = ui.b.sugg = ui.b.swap = null; } ui.pick = null; render(); };
A.more = function () { ui.more = true; render(); };
CH.away = function (el) { var id = el.value; if (id) markAway(id, null); };
function markAway(id, ps) {
  var tt = active(), C = ctx(tt), iso = subDate(), re;
  commit(tName(tt.school, id) + (ps ? ': periods saved' : ' marked away'), function () {
    var day = E.setDay(st, iso), a = day.away.filter(function (x) { return x.t === id; })[0];
    if (a) a.ps = ps; else day.away.push({ t: id, ps: ps }); re = E.tidyCover(C, tt, iso);
  }, 'marked away');
  if (re && re.length) toast(plural(re.length, 'period') + ' they were covering ' + (re.length === 1 ? 'is' : 'are') + ' open again', true);
}
A.awayEdit = function (el) {
  var tt = active(), s = tt.school, iso = subDate(), id = el.dataset.id, a = E.day(st, iso).away.filter(function (x) { return x.t === id; })[0], h = '', p;
  for (p = 0; p < s.bell.counts[E.wd(iso)]; p++) h += '<label class="chip"><input type="checkbox" name="ps" value="' + p + '"' + (!a.ps || a.ps.indexOf(p) >= 0 ? ' checked' : '') + '><span>' + T4T.ORD[p] + '</span></label>';
  dialog('<h2>When is ' + esc(tName(s, id)) + ' away?</h2><form data-sub="awayPs"><input type="hidden" name="id" value="' + id + '"><fieldset><legend class="label">Periods</legend><div class="chips">' + h + '</div></fieldset><div class="actions" style="margin:0"><button class="btn main">Save</button>' + btn('Cancel', 'close') + '</div></form>');
};
SUB.awayPs = function (f) { var o = formData(f), ps = list(o.ps).map(Number), n = active().school.bell.counts[E.wd(subDate())]; A.close(); if (!ps.length) return present(o.id); markAway(o.id, ps.length === n ? null : ps); };
A.back = function (el) { var n = E.needs(ctx(active()), active(), subDate()).filter(function (x) { return x.t === el.dataset.id && x.cover; }).length; if (n) ask(esc(tName(active().school, el.dataset.id)) + ' is present?', plural(n, 'proxy', 'proxies') + ' arranged for them will be removed.', 'Mark present', 'backYes', { id: el.dataset.id }); else present(el.dataset.id); };
A.backYes = function (el) { A.close(); present(el.dataset.id); };
function present(id) { var tt = active(), iso = subDate(); commit(tName(tt.school, id) + ' marked present', function () { var day = E.setDay(st, iso); day.away = day.away.filter(function (a) { return a.t !== id; }); E.tidyCover(ctx(tt), tt, iso); }, 'marked present'); }
A.cover = function (el) {
  var tt = active(), s = tt.school, a = ui.pick.split('|'), t = el.dataset.t, k = E.cands(ctx(tt), tt, subDate(), a[0], +a[1]).filter(function (x) { return x.t === t; })[0]; if (!k) return;
  var key = ui.pick; ui.pick = nextOpen(key);
  commit(tName(s, t) + ' covers ' + a[0] + ', ' + T4T.ORD[+a[1]] + ' period' + (k.freeLeft < 1 ? '. No free period left for them today' : ''), function () { E.setDay(st, subDate()).cover[key] = { t: t, ok: true, by: 'you' }; }, 'cover chosen');
};
A.alt = function (el) { var key = ui.pick, a = key.split('|'); ui.pick = nextOpen(key); commit(a[0] + ', ' + T4T.ORD[+a[1]] + ' period: ' + el.dataset.v, function () { E.setDay(st, subDate()).cover[key] = { alt: el.dataset.v, ok: true, by: 'you' }; }, 'cover without teacher'); };
A.uncover = function () { commit('Cover cleared', function () { delete E.setDay(st, subDate()).cover[ui.pick]; }); };
// after choosing, move on to the next period that still needs someone
function nextOpen(key) { var tt = active(), n = E.needs(ctx(tt), tt, subDate()).filter(function (x) { return !x.cover && x.c + '|' + x.p !== key; })[0]; return n ? n.c + '|' + n.p : null; }
A.suggestCover = function () { var miss, tt = active(); commit('Suggestions ready. Check them, then confirm', function () { miss = E.suggestCover(ctx(tt), tt, subDate()); }, 'cover suggested'); if (miss) toast(plural(miss, 'period') + ' has no free teacher. Choose another option', true); };
A.confirmCover = function () { commit('Cover confirmed', function () { var c = E.setDay(st, subDate()).cover; Object.keys(c).forEach(function (k) { c[k].ok = true; }); }); };

/* ---------- cover sheet ---------- */
V.sheet = function (iso) {
  var tt = active(); if (!tt) return noTT(); iso = /^\d{4}-\d\d-\d\d$/.test(iso) ? iso : subDate();
  var s = tt.school, C = ctx(tt), need = E.needs(C, tt, iso), T = E.times(s), open = need.filter(function (n) { return !n.cover; }).length, away = E.day(C, iso).away;
  return '<div class="page"><div class="bar"><a class="btn text" href="#/substitution">' + ic('left') + 'Back to ' + W.job.toLowerCase() + '</a><div class="push" style="display:flex;gap:8px">' + btn('Copy for WhatsApp', 'copySheet', { i: 'copy', d: { iso: iso } }) + btn('Print', 'print', { i: 'print', c: 'main' }) + '</div></div>' +
    '<div class="head"><div><h1>Substitution, ' + niceDate(iso, 1) + '</h1><p>' + esc(s.name) + (away.length ? '. Away: ' + away.map(function (a) { return esc(tName(s, a.t)); }).join(', ') : '') + '</p></div></div>' + (open ? '<div class="note warn" style="margin-bottom:16px"><b>' + plural(open, 'period') + ' still open</b>The sheet is not complete.</div>' : '') +
    (need.length ? '<div class="scroll"><table class="data"><thead><tr><th>Period</th><th>Class</th><th>Subject</th><th>Room</th><th>In place of</th><th>' + W.proxy + '</th><th>Sign</th></tr></thead><tbody>' + need.map(function (n) {
      return '<tr><td><b>' + T4T.ORD[n.p] + '</b> <span>' + T[n.p].label + '</span></td><td><b>' + esc(n.c) + '</b></td><td>' + esc(sName(s, n.s)) + '</td><td>' + esc(roomName(s, by(tt.lessons, n.l))) + '</td><td>' + esc(tName(s, n.t)) + '</td><td><b>' + esc(n.cover ? coverText(s, n.cover) : 'Open') + '</b>' + (n.cover && !n.cover.ok ? ' <span>(not confirmed)</span>' : '') + '</td><td style="min-width:90px"></td></tr>';
    }).join('') + '</tbody></table></div>' : empty('Nothing to cover', 'No teacher is marked away on this day.', '')) + '</div>';
};
A.copySheet = function (el) {
  var tt = active(), s = tt.school, need = E.needs(ctx(tt), tt, el.dataset.iso), T = E.times(s);
  var text = '*Substitution, ' + niceDate(el.dataset.iso, 1) + '*\n' + need.map(function (n) { return T4T.ORD[n.p] + ' (' + T[n.p].label + ') ' + n.c + ', ' + roomName(s, by(tt.lessons, n.l)) + ': ' + (n.cover ? coverText(s, n.cover) : 'OPEN'); }).join('\n');
  var fail = function () { dialog('<h2>Copy this message</h2><textarea rows="10" readonly>' + esc(text) + '</textarea><div class="actions">' + btn('Close', 'close', { c: 'main' }) + '</div>'); };
  if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(function () { log('sheet copied'); toast('Copied. Paste it in your WhatsApp group'); }, fail); else fail();
};

/* ---------- a teacher leaves: hand over every class, then finish the new timetable ---------- */
V.leave = function (id) {
  var tt = active(), s = tt && tt.school, t = s && by(s.teachers, id); if (!t) return noTT();
  if (!ui.lv || ui.lv.id !== id) ui.lv = { id: id, plan: {}, kind: 'left' };
  var L = tt.lessons.filter(function (l) { return l.t === id; }), P = ui.lv.plan, extra = {};
  L.forEach(function (l) { if (P[l.id] && P[l.id] !== 'vacant') extra[P[l.id]] = (extra[P[l.id]] || 0) + +l.n; });
  var done = L.filter(function (l) { return P[l.id]; }).length, h = '<div class="page"><div class="bar"><a class="btn text" href="#/teacher/' + id + '">' + ic('left') + esc(t.name) + '</a></div><div class="head"><div><h1>Hand over ' + esc(t.name) + '’s classes</h1><p>' + plural(E.load(tt, id), 'period') + ' a week in ' + plural(L.length, 'part') + '. The timetable in use stays the same until you publish the new one.</p></div></div>';
  if (!L.length) return h + empty('No classes to hand over', esc(t.name) + ' is not teaching in this timetable.', btn('Mark as left', 'leftNow', { c: 'main', d: { id: id } })) + '</div>';
  h += '<div class="sect"><h2>What is happening?</h2>' + tabs([['left', 'Leaving the school'], ['long', 'On long leave']], ui.lv.kind, 'lvKind', false, 'Reason') + '</div><div class="sect"><h2>Who takes each class?</h2><p>Teachers of the subject come first. Periods that clash come back to you as cards to place again.</p><div class="stack">';
  L.forEach(function (l) {
    var minus = P[l.id] && P[l.id] !== 'vacant' ? (function () { var e = Object.assign({}, extra); e[P[l.id]] -= +l.n; return e; })() : extra, K = E.takers(s, tt, l, minus), now = P[l.id], k = now && K.filter(function (x) { return x.t === now; })[0];
    h += '<div class="line" style="flex-wrap:wrap;padding:8px 8px 8px 12px"><div style="flex:1 1 180px"><b>Class ' + esc(l.c) + ', ' + esc(sName(s, l.s)) + '</b><span>' + plural(l.n, 'period') + ' a week</span></div><div style="flex:2 1 320px"><label class="sr" for="lv' + l.id + '">Who takes class ' + esc(l.c) + '</label><select id="lv' + l.id + '" data-ch="lvPick" data-id="' + l.id + '" data-fk="lv' + l.id + '" style="margin:0"><option value="">Choose</option>' +
      '<optgroup label="Teaches this subject">' + opts(K.filter(function (x) { return x.can; }).map(lab), now) + '</optgroup><option value="vacant"' + (now === 'vacant' ? ' selected' : '') + '>No teacher yet, arrange cover daily</option><optgroup label="Other teachers">' + opts(K.filter(function (x) { return !x.can; }).map(lab), now) + '</optgroup></select>' +
      (k && k.over ? '<span class="err">Over the limit of ' + k.max + ' periods a week</span>' : k && !k.can ? '<span>Does not usually teach this subject</span>' : '') + '</div></div>';
  });
  function lab(x) { return [x.t, tName(s, x.t) + ': ' + x.after + ' of ' + x.max + ' periods' + (x.clash ? ', ' + plural(x.clash, 'clash', 'clashes') : ', no clashes')]; }
  return h + '</div><div class="actions">' + btn('Suggest for all', 'lvSuggest') + btn('A new teacher takes everything', 'lvNew') + '</div></div>' +
    '<div class="foot"><span class="quiet">' + done + ' of ' + L.length + ' decided</span>' + btn('Make the new timetable', 'lvGo', { c: 'main push', off: done < L.length }) + '</div></div>';
};
A.lvKind = function (el) { ui.lv.kind = el.dataset.v; render(); };
CH.lvPick = function (el) { if (el.value) ui.lv.plan[el.dataset.id] = el.value; else delete ui.lv.plan[el.dataset.id]; render(); };
A.lvSuggest = function () {
  var tt = active(), s = tt.school, extra = {}; ui.lv.plan = {};
  tt.lessons.filter(function (l) { return l.t === ui.lv.id; }).forEach(function (l) { var k = E.takers(s, tt, l, extra)[0]; if (k && k.can && !k.over) { ui.lv.plan[l.id] = k.t; extra[k.t] = (extra[k.t] || 0) + +l.n; } else ui.lv.plan[l.id] = 'vacant'; });
  log('handover suggested'); render(); toast('Suggested. Change any of them');
};
A.lvNew = function () { dialog('<h2>New teacher</h2><form data-sub="lvNew"><label>Name<input name="name" required placeholder="For example, Mrs Desai" autofocus></label><p class="small">They take the same periods, so nothing else in the timetable moves.</p><div class="actions" style="margin:0"><button class="btn main">Hand over everything</button>' + btn('Cancel', 'close') + '</div></form>'); };
SUB.lvNew = function (f) { var name = formData(f).name.trim(); if (!name) return; A.close(); handOver({ name: name }); };
A.lvGo = function () { handOver(null); };
function handOver(fresh) {
  var o = active(), id = ui.lv.id, kind = ui.lv.kind, plan = ui.lv.plan, t = E.copy(o), old = by(t.school.teachers, id), r;
  if (fresh) { var n = { id: uid(), name: fresh.name, subs: old.subs.slice(), role: 'Teacher', off: old.off.slice(), max: old.max, status: 'active' }; t.school.teachers.push(n); plan = {}; t.lessons.forEach(function (l) { if (l.t === id) plan[l.id] = n.id; }); }
  r = E.handOver(t.school, t, plan); t = r.tt; by(t.school.teachers, id).status = kind;
  t.school.classes.forEach(function (c) { if (c.ct === id) { var a = t.lessons.filter(function (l) { return l.c === c.id && l.t !== 'vacant'; })[0]; c.ct = fresh ? t.school.teachers[t.school.teachers.length - 1].id : a ? a.t : ''; } });
  t.id = uid(); t.status = 'draft'; t.fav = false; t.from = o.id; t.by = st.user; t.updated = Date.now(); t.name = o.name + ', after ' + old.name; ui.lv = null;
  commit(r.freed ? plural(r.freed, 'period') + ' clashed and need a new slot' : 'Nothing clashed. Check it, then publish', function () { st.tts.push(t); }, 'handover'); go((r.freed ? 'build/' : 'check/') + t.id);
}
A.leftNow = function (el) { commit('Saved', function () { by(active().school.teachers, el.dataset.id).status = 'left'; }); go('teachers'); };
