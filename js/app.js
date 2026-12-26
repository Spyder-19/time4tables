/* The frame around every screen: saved data, undo, menu, dialogs, messages.
   Screens add themselves to V (views) and A (actions). */
var V = {}, A = {}, CH = {}, IN = {}, SUB = {};      // views, clicks, changes, typing, form submits
var st, LOG = [], ui = { day: null, view: 'teacher', q: '' }, undoStack = [], toastTimer, toastAt = 0;
var W = T4T.WORDS, by = E.by;

/* ---------- small helpers ---------- */
function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
function $(q, el) { return (el || document).querySelector(q); }
function uid() { return 'x' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function plural(n, one, many) { return n + ' ' + (n === 1 ? one : (many || one + 's')); }
function initials(n) { return n.replace(/^(Mr|Mrs|Ms|Dr|Miss)\.? /, '').split(' ').map(function (w) { return w[0]; }).slice(0, 2).join(''); }
var ICON = {
  home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M10 20v-6h4v6"/>', schedule: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 10h16M4 15h16M10 10v10M15 10v10"/>',
  sub: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>', cal: '<rect x="4" y="5" width="16" height="15" rx="1"/><path d="M4 9h16M8 3v4M16 3v4"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 19c0-4 3-6 6-6s6 2 6 6M16 5.5a3 3 0 010 5M18 13.500c2 .8 3 2.800 3 5.500"/>', cls: '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v5c3 2 7 2 10 0v-5"/>',
  book: '<path d="M5 4h11a3 3 0 013 3v13H8a3 3 0 01-3-3z"/><path d="M5 17a3 3 0 013-3h11"/>', room: '<path d="M6 20V4h12v16M3 20h18"/><path d="M14 12h.01"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M18.400 5.600l-2.100 2.100M7.700 16.300l-2.100 2.100"/>', help: '<circle cx="12" cy="12" r="9"/><path d="M9.500 9.500a2.500 2.500 0 113.500 2.300c-.7.400-1 .9-1 1.700M12 17h.01"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', edit: '<path d="M5 19l1-4L16 5l3 3L9 18z"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13M10 11v5M14 11v5"/>', print: '<path d="M7 9V4h10v5M7 17H4V9h16v8h-3"/><rect x="7" y="14" width="10" height="6"/>',
  upload: '<path d="M12 16V5M8 9l4-4 4 4M5 19h14"/>', copy: '<rect x="8" y="8" width="11" height="12" rx="1"/><path d="M5 16V4h11"/>', undo: '<path d="M5 9h9a5 5 0 010 10h-3M5 9l4-4M5 9l4 4"/>', left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>',
  star: '<path d="M12 4l2.400 5 5.600.7-4 3.900 1 5.400-5-2.600L7 19l1-5.400-4-3.900 5.600-.7z"/>', menu: '<path d="M4 7h16M4 12h16M4 17h16"/>', check: '<path d="M5 12l5 5 9-10"/>', leave: '<path d="M13 4H5v16h8M10 12h11M17 8l4 4-4 4"/>'
};
function ic(n) { return '<svg class="i" viewBox="0 0 24 24" aria-hidden="true">' + ICON[n] + '</svg>'; }
function btn(label, act, o) {
  o = o || {}; var d = ''; for (var k in (o.d || {})) d += ' data-' + k + '="' + esc(o.d[k]) + '"';
  return '<button type="button" class="btn ' + (o.c || '') + '" data-act="' + act + '"' + d + (o.off ? ' disabled' : '') + (o.aria ? ' aria-label="' + esc(o.aria) + '" title="' + esc(o.aria) + '"' : '') + '>' + (o.i ? ic(o.i) : '') + (label ? '<span>' + label + '</span>' : '') + '</button>';
}
function opts(list, now) { return list.map(function (x) { return '<option value="' + esc(x[0]) + '"' + (String(x[0]) === String(now) ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); }
function tabs(items, now, act, light, label) {
  return '<div class="tabs' + (light ? ' light' : '') + '" role="group" aria-label="' + esc(label || '') + '">' + items.map(function (x) {
    return '<button type="button" data-act="' + act + '" data-v="' + x[0] + '" aria-pressed="' + (String(x[0]) === String(now)) + '">' + x[1] + '</button>';
  }).join('') + '</div>';
}
function niceDate(iso, long) { var d = E.date(iso); return T4T[long ? 'DAYS' : 'D3'][E.wd(iso)] + ', ' + d.getDate() + ' ' + d.toLocaleString('en', { month: long ? 'long' : 'short' }) + (long ? ' ' + d.getFullYear() : ''); }
function today() { return E.iso(new Date()); }

/* ---------- the school being shown ---------- */
function active() { return st.tts.filter(function (t) { return t.status === 'active'; })[0] || null; }
function getTT(id) { return by(st.tts, id); }
function ctx(tt) { return { school: tt.school, days: st.days, events: st.events }; }
function tName(s, id) { if (id === 'vacant') return 'No teacher yet'; var t = by(s.teachers, id); return t ? t.name : 'Former teacher'; }
function sName(s, id) { return E.subj(s, id).name; }
function roomName(s, l) { var sub = E.subj(s, l.s), c = by(s.classes, l.c), r = by(s.rooms, sub.room || (c && c.room)); return r ? r.name : ''; }
function subsOf(s, t) { return t.subs.map(function (x) { return sName(s, x); }).join(', '); }

/* ---------- saving, undo ---------- */
function save() { try { localStorage.setItem(T4T.STORE_KEY, JSON.stringify(st)); } catch (e) { toast('This browser could not save. Changes stay until you close the page.'); } }
function log(a, d) { LOG.push([st.code || '', new Date().toISOString(), a, d || '']); try { localStorage.setItem(T4T.STORE_KEY + '-log', JSON.stringify(LOG)); } catch (e) { /* the log is not essential */ } }
function commit(msg, fn, what) {
  undoStack.push(JSON.stringify(st)); if (undoStack.length > T4T.UNDO_STEPS) undoStack.shift();
  fn(); save(); log(what || msg); render(); if (msg) toast(msg, true);
}
A.undo = function () {
  if (!undoStack.length) return toast('Nothing to undo');
  st = JSON.parse(undoStack.pop()); save(); log('undo'); if (ui.b) { ui.b.sugg = ui.b.swap = ui.b.last = null; }
  toast('Undone'); render();
};
function toast(msg, undo) {
  clearTimeout(toastTimer); $('#toast').innerHTML = '<span>' + esc(msg) + '</span>' + (undo ? '<button data-act="undo">Undo</button>' : '');
  toastAt = Date.now(); toastTimer = setTimeout(function () { $('#toast').innerHTML = ''; }, T4T.TOAST_MS);
}

/* ---------- dialog ---------- */
function dialog(html) { var d = $('#dlg'); d.innerHTML = html; if (!d.open) d.showModal(); }
A.close = function () { $('#dlg').close(); };
function ask(title, text, yes, act, d) { dialog('<h2>' + title + '</h2><p>' + text + '</p><div class="actions">' + btn(yes, act, { c: 'main', d: d }) + btn('Cancel', 'close') + '</div>'); }
function formData(f) { var o = {}; new FormData(f).forEach(function (v, k) { if (o[k] !== undefined) { o[k] = [].concat(o[k], v); } else o[k] = v; }); return o; }
function list(v) { return v === undefined ? [] : [].concat(v); }

/* ---------- drawing the page ---------- */
var NAV = [['home', 'Home', 'home'], ['schedule', W.schedule, 'schedule'], ['substitution', W.job, 'sub'], null, ['calendar', 'Calendar', 'cal'], ['teachers', W.teachers, 'people'], ['classes', W.classes, 'cls'], ['subjects', W.subjects, 'book'], ['rooms', W.rooms, 'room'], null, ['settings', 'Settings', 'gear'], ['help', 'Help', 'help']];
var PARENT = { setup: 'home', build: 'schedule', check: 'schedule', done: 'schedule', sheet: 'substitution', leave: 'teachers', teacher: 'teachers' };
function route() { var a = (location.hash || '#/home').slice(2).split('/'); return { name: V[a[0]] ? a[0] : 'home', id: a[1] ? decodeURIComponent(a[1]) : '' }; }
function go(h) { if (location.hash === '#/' + h) render(); else location.hash = '#/' + h; }
function drawSide(r) {
  var tt = active(), open = 0, d = today();
  if (tt) open = E.needs(ctx(tt), tt, d).filter(function (n) { return !n.cover || !n.cover.ok; }).length;
  $('#side').innerHTML = '<a class="brand" href="#/home"><img src="assets/logo.png" alt=""><span><i>Time4</i>Tables</span></a><nav aria-label="Main">' + NAV.map(function (n) {
    if (!n) return '<hr>';
    return '<a href="#/' + n[0] + '"' + ((PARENT[r.name] || r.name) === n[0] ? ' aria-current="page"' : '') + '>' + ic(n[2]) + n[1] + (n[0] === 'substitution' && open ? '<span class="count" title="Periods to cover today">' + open + '</span>' : '') + '</a>';
  }).join('') + '</nav>';
}
function render() {
  var r = route(), view = $('#view'), el = document.activeElement, fk = el && el.getAttribute && el.getAttribute('data-fk'), pos = el && el.selectionStart;
  var act = !fk && el && view.contains(el) && el.dataset ? [el.dataset.act, el.dataset.v, el.dataset.id] : null;
  var keep = {}; view.querySelectorAll('[data-keep]').forEach(function (x) { keep[x.dataset.keep] = [x.scrollTop, x.scrollLeft]; });
  drawSide(r); view.innerHTML = V[r.name](r.id);
  view.querySelectorAll('[data-keep]').forEach(function (x) { var k = keep[x.dataset.keep]; if (k) { x.scrollTop = k[0]; x.scrollLeft = k[1]; } });
  var back = fk ? view.querySelector('[data-fk="' + CSS.escape(fk) + '"]') : act && act[0] ? Array.prototype.filter.call(view.querySelectorAll('[data-act="' + act[0] + '"]'), function (x) { return x.dataset.v === act[1] && x.dataset.id === act[2]; })[0] : null;
  if (back) { back.focus({ preventScroll: true }); if (pos != null && back.setSelectionRange && back.type !== 'number') try { back.setSelectionRange(pos, pos); } catch (e) { /* not a text field */ } }
}
window.addEventListener('hashchange', function () {
  if (Date.now() - toastAt > 1500) $('#toast').innerHTML = '';
  if ($('#dlg').open) $('#dlg').close(); $('#side').classList.remove('open'); ui.q = ''; log('open', location.hash.slice(2));
  render(); window.scrollTo(0, 0); $('#view').focus({ preventScroll: true }); document.title = ($('#view h1') ? $('#view h1').textContent + ' | ' : '') + 'Time4Tables';
});

/* ---------- a timetable grid. head: first column title. rows: [{ th, cls, cells: [html for each period] }] ---------- */
function grid(s, head, rows, o) {
  o = o || {}; var T = E.times(s), n = E.maxP(s), ba = s.bell.breakAfter, i, h = '<div class="gridwrap" data-keep="grid" tabindex="-1"><table class="grid"' + (o.label ? ' aria-label="' + esc(o.label) + '"' : '') + '><colgroup><col class="name">', hasB = s.bell.breakLen > 0 && ba < n;
  for (i = 0; i < n; i++) { if (hasB && i === ba) h += '<col class="brk">'; h += '<col class="p">'; }
  h += '</colgroup><thead><tr><th scope="col">' + head + '</th>';
  for (i = 0; i < n; i++) { if (hasB && i === ba) h += '<th scope="col" class="brk"><span>' + W.brk + '</span></th>'; h += '<th scope="col"' + (o.on === i ? ' class="on"' : '') + '>' + T4T.ORD[i] + '<span>' + T[i].label + '</span></th>'; }
  h += '</tr></thead><tbody>';
  rows.forEach(function (r) {
    h += '<tr class="' + (r.cls || '') + '"><th scope="row">' + r.th + '</th>';
    for (i = 0; i < n; i++) { if (hasB && i === ba) h += '<td class="brk" aria-hidden="true"></td>'; h += '<td>' + (r.cells[i] || '') + '</td>'; }
    h += '</tr>';
  });
  return h + '</tbody></table></div>';
}
function cell(cls, top, sub, o) {
  o = o || {}; var d = ''; for (var k in (o.d || {})) d += ' data-' + k + '="' + esc(o.d[k]) + '"';
  var body = (top ? '<b>' + esc(top) + '</b>' : '') + (sub ? '<span>' + esc(sub) + '</span>' : '');
  return o.act ? '<button type="button" class="cell ' + cls + '" data-act="' + o.act + '"' + d + (o.fk ? ' data-fk="' + o.fk + '"' : '') + (o.aria ? ' aria-label="' + esc(o.aria) + '"' : '') + '>' + body + '</button>' : '<div class="cell ' + cls + '">' + body + '</div>';
}
function empty(title, text, action) { return '<div class="empty"><h2>' + title + '</h2><p>' + text + '</p>' + action + '</div>'; }
function noTT() { return empty('No timetable yet', 'Make your school’s timetable first, or open the sample school to look around.', '<a class="btn main" href="#/setup">New timetable</a> ' + btn('Open the sample school', 'sample')); }

/* ---------- events ---------- */
function on(type, attr, map) {
  document.addEventListener(type, function (ev) {
    var el = ev.target.closest && ev.target.closest('[data-' + attr + ']'); if (!el || el.disabled) return;
    var f = map[el.getAttribute('data-' + attr)]; if (!f) return; if (type === 'submit') ev.preventDefault(); f(el, ev);
  });
}
on('click', 'act', A); on('change', 'ch', CH); on('input', 'in', IN); on('submit', 'sub', SUB);
IN.q = function (el) { ui.q = el.value; render(); };
A.menu = function () { $('#side').classList.toggle('open'); };
document.addEventListener('keydown', function (ev) {
  if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === 'z' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { ev.preventDefault(); return A.undo(); }
  if (ev.key === 'Escape' && !$('#dlg').open && A.escape) return A.escape();
  var c = document.activeElement; if (!c.classList || !c.classList.contains('cell') || !/^Arrow/.test(ev.key)) return;
  var td = c.closest('td'), tr = td && td.parentNode; if (!td) return; ev.preventDefault();
  var i = Array.prototype.indexOf.call(tr.children, td), dx = ev.key === 'ArrowRight' ? 1 : ev.key === 'ArrowLeft' ? -1 : 0, dy = ev.key === 'ArrowDown' ? 'nextElementSibling' : ev.key === 'ArrowUp' ? 'previousElementSibling' : null, next = null;
  if (dx) for (i += dx; tr.children[i] && !next; i += dx) next = tr.children[i].querySelector('button.cell');
  if (dy) for (tr = tr[dy]; tr && !next; tr = tr[dy]) next = tr.children[i].querySelector('button.cell');
  if (next) { next.focus(); next.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
});

/* ---------- starting data ---------- */
function blank() { return { v: 1, user: '', code: '', tts: [], days: {}, events: [], setup: null }; }
function sampleTT(name) {
  var s = sampleSchool(), lessons = s.lessons, g = {}; delete s.lessons;
  Object.keys(SAMPLE_GRID).forEach(function (k) { g[k] = { l: SAMPLE_GRID[k], by: 'kept' }; });
  return { id: uid(), name: name, status: 'active', fav: true, by: s.user, updated: Date.now(), school: s, lessons: lessons, grid: g };
}
function loadSample() {
  var code = st && st.code; st = blank(); st.code = code || ''; st.user = 'Madhav Mohite';
  var tt = sampleTT('Secondary section 2026-27'); st.tts = [tt];
  var y = new Date().getFullYear();
  [y, y + 1].forEach(function (yr) { [['01-26', 'Republic Day'], ['08-15', 'Independence Day'], ['10-02', 'Gandhi Jayanti'], ['12-25', 'Christmas']].forEach(function (h) { st.events.push({ id: uid(), name: h[1], kind: 'Holiday', from: yr + '-' + h[0], to: yr + '-' + h[0] }); }); });
  // a few past days, so fairness has something to work with
  var d = today(), who = ['khan', 'patil', 'dsouza', 'mehta'];
  who.forEach(function (t) { d = E.nextOpen(ctx(tt), d, -1); st.days[d] = { away: [{ t: t, ps: null }], cover: {} }; E.suggestCover(ctx(tt), tt, d); Object.keys(st.days[d].cover).forEach(function (k) { st.days[d].cover[k].ok = true; }); });
}
A.sample = function () { if (st.tts.length) return ask('Open the sample school?', 'This replaces what is in this browser now.', 'Open the sample school', 'sampleYes'); A.sampleYes(); };
A.sampleYes = function () { if ($('#dlg').open) A.close(); commit('Sample school opened', loadSample, 'sample opened'); go('home'); };
function start() {
  try { st = JSON.parse(localStorage.getItem(T4T.STORE_KEY)); LOG = JSON.parse(localStorage.getItem(T4T.STORE_KEY + '-log')) || []; } catch (e) { st = null; }
  if (!st || st.v !== 1) st = blank();
  $('#menu').innerHTML = ic('menu'); log('open', location.hash.slice(2) || 'home'); render();
}
// "Mr Arijit Sen" -> "Mr Sen", for tight spaces. Keeps the full name if two people would look the same
function shortName(s, t) { var k = function (n) { var w = n.split(' '); return /^(Mr|Mrs|Ms|Dr|Miss)\.?$/.test(w[0]) && w.length > 2 ? w[0] + ' ' + w[w.length - 1] : n; }, x = k(t.name); return s.teachers.filter(function (o) { return k(o.name) === x; }).length > 1 ? t.name : x; }
