/* The timetable logic. No screens here.

   Words used in the code
   lesson : one subject, one class, one teacher, n periods a week
   grid   : "8A|0|2" -> { l: lesson id, by: who placed it }   (class | day | period, all from 0)
   board  : the grid opened up so clashes are quick to look up
   block  : a double period, such as a practical */
(function (root) {
  var C = root.T4T || require('./config.js');
  var E = {};
  var VACANT = E.VACANT = 'vacant';
  var by = E.by = function (list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; };
  var copy = E.copy = function (o) { return JSON.parse(JSON.stringify(o)); };

  /* ---------- time ---------- */
  E.maxP = function (s) { return Math.max.apply(null, s.bell.counts); };
  E.days = function (s) { return s.bell.counts.map(function (n, d) { return n ? d : -1; }).filter(function (d) { return d >= 0; }); };
  var hm = E.hm = function (m) { var h = Math.floor(m / 60), x = m % 60; return ((h + 11) % 12 + 1) + ':' + (x < 10 ? '0' : '') + x; };
  E.times = function (s) {
    var a = s.bell.start.split(':'), m = +a[0] * 60 + +a[1], out = [];
    for (var p = 0; p < E.maxP(s); p++) {
      if (p === s.bell.breakAfter && s.bell.breakLen) { m += s.bell.breakLen; }
      out.push({ from: m, to: m + s.bell.len, label: hm(m) }); m += s.bell.len;
    }
    return out;
  };

  /* ---------- people ---------- */
  E.subj = function (s, id) { return by(s.subjects, id) || { id: id, name: '?' }; };
  E.canTeach = function (s, t, sid) { var x = E.subj(s, sid); return t.subs.indexOf(sid) >= 0 || (!!x.like && t.subs.indexOf(x.like) >= 0); };
  E.load = function (tt, tid) { return tt.lessons.reduce(function (a, l) { return a + (l.t === tid ? +l.n : 0); }, 0); };
  E.works = function (t, d) { return t.status === 'active' && t.off.indexOf(d) < 0; };

  /* ---------- board ---------- */
  function Board(s, tt) {
    this.s = s; this.L = {}; this.c = {}; this.t = {}; this.r = {}; this.n = {}; this.dayC = {}; this.dayT = {};
    var me = this;
    tt.lessons.forEach(function (l) { me.L[l.id] = l; me.n[l.id] = 0; });
    this.size = {}; s.subjects.forEach(function (x) { me.size[x.id] = x.block || 1; });
    this.roomOf = {}; s.subjects.forEach(function (x) { if (x.room) me.roomOf[x.id] = x.room; });
    this.T = {}; s.teachers.forEach(function (x) { me.T[x.id] = x; });
    this.CT = {}; s.classes.forEach(function (x) { me.CT[x.id] = x.ct; });
    Object.keys(tt.grid).forEach(function (k) {
      var a = k.split('|'), v = tt.grid[k];
      if (me.L[v.l]) me.set(a[0], +a[1], +a[2], v.l, v.by);
    });
  }
  E.board = function (s, tt) { return new Board(s, tt); };
  var B = Board.prototype;
  B.set = function (c, d, p, lid, who) {
    var l = this.L[lid], dp = d + '|' + p, r = this.roomOf[l.s];
    this.c[c + '|' + dp] = { l: lid, by: who };
    if (l.t !== VACANT) this.t[l.t + '|' + dp] = c;
    if (r) this.r[r + '|' + dp] = c;
    this.n[lid]++;
    var a = c + '|' + l.s + '|' + d, b = l.t + '|' + d;
    this.dayC[a] = (this.dayC[a] || 0) + 1; this.dayT[b] = (this.dayT[b] || 0) + 1;
  };
  B.unset = function (c, d, p) {
    var k = c + '|' + d + '|' + p, v = this.c[k]; if (!v) return null;
    var l = this.L[v.l], dp = d + '|' + p, r = this.roomOf[l.s];
    delete this.c[k]; if (this.t[l.t + '|' + dp] === c) delete this.t[l.t + '|' + dp];
    if (r && this.r[r + '|' + dp] === c) delete this.r[r + '|' + dp];
    this.n[v.l]--; this.dayC[c + '|' + l.s + '|' + d]--; this.dayT[l.t + '|' + d]--;
    return v;
  };
  B.put = function (l, d, p, who) { for (var i = 0; i < this.size[l.s]; i++) this.set(l.c, d, p + i, l.id, who); };
  // takes out the period, or the whole double period it belongs to. Returns {l,d,p,by}
  B.lift = function (c, d, p) {
    var v = this.c[c + '|' + d + '|' + p]; if (!v) return null;
    var z = this.size[this.L[v.l].s];
    if (z > 1) { while (p > 0 && (this.c[c + '|' + d + '|' + (p - 1)] || {}).l === v.l) p--; }
    for (var i = 0; i < z; i++) this.unset(c, d, p + i);
    return { l: v.l, d: d, p: p, by: v.by };
  };
  B.left = function (l) { return Math.max(0, l.n - this.n[l.id]); };
  B.grid = function () { return copy(this.c); };

  // Why a lesson cannot go here. null = it can. swap:true = something could move out of the way
  B.why = function (l, d, p) {
    var s = this.s, z = this.size[l.s], t = this.T[l.t], room = this.roomOf[l.s], name = l.c;
    var np = s.bell.counts[d], ba = s.bell.breakAfter;
    if (p + z > np) return { text: z > 1 ? 'Needs 2 periods' : 'No period' };
    if (z > 1 && p < ba && p + z > ba) return { text: C.WORDS.brk + ' in between' };
    if (t && t.off.indexOf(d) >= 0) return { text: 'Not in on ' + C.D3[d] };
    for (var i = 0; i < z; i++) {
      var q = p + i, dp = d + '|' + q, rule = this.rule(l, d, q, true);
      if (rule) return { text: rule };
      var other = this.t[l.t + '|' + dp], cell = this.c[name + '|' + dp];
      if (other && l.t !== VACANT) return { text: other === name ? 'Placed' : 'With ' + other, swap: other !== name, own: other === name };
      if (cell) return { text: name + ' has ' + E.subj(s, this.L[cell.l].s).name, swap: true };
      if (room && this.r[room + '|' + dp]) return { text: (by(s.rooms, room) || { name: 'Room' }).name + ': ' + this.r[room + '|' + dp], swap: true };
    }
    // same subject too many times in a row
    var run = z, a = p - 1, b = p + z, self = this;
    var same = function (x) { var v = self.c[name + '|' + d + '|' + x]; return v && self.L[v.l].s === l.s; };
    while (a >= 0 && same(a)) { run++; a--; } while (b < np && same(b)) { run++; b++; }
    if (run > C.MAX_IN_ROW) return { text: 'More than ' + C.MAX_IN_ROW + ' in a row' };
    return null;
  };
  // The school's own rules. must=true checks the ones that block; false the ones we only prefer
  B.rule = function (l, d, p, must) {
    var s = this.s;
    for (var i = 0; i < s.rules.length; i++) {
      var r = s.rules[i]; if (!!r.must !== must) continue;
      if (r.kind === 'teacherOff' && r.t === l.t && (!r.days.length || r.days.indexOf(d) >= 0) && (!r.ps.length || r.ps.indexOf(p) >= 0)) return 'Your rule';
      if (r.kind === 'beforeBreak' && r.s === l.s && p >= s.bell.breakAfter) return 'After ' + C.WORDS.brk.toLowerCase();
      if (r.kind === 'classTeacher' && p === 0 && this.CT[l.c] && this.CT[l.c] !== l.t) return 'Class teacher’s period';
      if (r.kind === 'onceADay' && r.s === l.s && (this.dayC[l.c + '|' + l.s + '|' + d] || 0) >= 1) return 'Already today';
    }
    return null;
  };
  // Lower is better
  B.cost = function (l, d, p) {
    var W = C.WEIGHT, z = this.size[l.s], x = 0, same = this.dayC[l.c + '|' + l.s + '|' + d] || 0, tn = this.dayT[l.t + '|' + d] || 0;
    x += same * W.sameSubjectSameDay;
    for (var i = 0; i < z; i++) if (this.rule(l, d, p + i, false)) x += W.preferRuleBroken;
    if (p === 0 && this.CT[l.c] === l.t && this.s.rules.some(function (r) { return r.kind === 'classTeacher'; })) x -= 8;
    if (this.t[l.t + '|' + d + '|' + (p - 1)] && this.t[l.t + '|' + d + '|' + (p - 2)]) x += W.teacherLongRun;
    if (this.t[l.t + '|' + d + '|' + (p + z)] && this.t[l.t + '|' + d + '|' + (p + z + 1)]) x += W.teacherLongRun;
    if (tn + z >= this.s.bell.counts[d]) x += W.teacherDayFull;
    return x + tn * W.dayBalance + p * 0.05;
  };
  B.reason = function (l, d, p) {
    if (p === 0 && this.CT[l.c] === l.t) return 'Class teacher starts the day';
    if (this.size[l.s] > 1) return 'Lab is free for both periods';
    if (!(this.dayC[l.c + '|' + l.s + '|' + d] || 0)) return 'First ' + E.subj(this.s, l.s).name + ' that day';
    return 'Both are free';
  };
  B.best = function (l) {
    var out = null, s = this.s;
    for (var d = 0; d < 7; d++) for (var p = 0; p < s.bell.counts[d]; p++) {
      if (this.why(l, d, p)) continue;
      var x = this.cost(l, d, p); if (!out || x < out.cost) out = { l: l.id, d: d, p: p, cost: x };
    }
    if (out) out.why = this.reason(l, out.d, out.p);
    return out;
  };

  /* ---------- suggestions for the timetable: one card or one teacher, never the whole school ---------- */
  E.suggest = function (s, tt, lessons) {
    var b = E.board(s, tt), out = [], miss = 0;
    lessons.slice().sort(function (x, y) { return b.size[y.s] - b.size[x.s] || !!b.roomOf[y.s] - !!b.roomOf[x.s]; }).forEach(function (l) {
      while (b.left(l) >= b.size[l.s]) {
        var g = b.best(l); if (!g) { miss += b.left(l); break; }
        b.put(l, g.d, g.p, 'x'); out.push(g);
      }
    });
    out.sort(function (x, y) { return x.d - y.d || x.p - y.p; });
    return { slots: out, miss: miss };
  };

  /* ---------- swaps: make room by moving a few periods ---------- */
  // Tries to place l, moving others out of the way. Changes the board. Returns true if it worked
  B.fit = function (l, depth, tabu, budget) {
    var s = this.s, z = this.size[l.s], opts = [], d, p, me = this;
    for (d = 0; d < 7; d++) for (p = 0; p < s.bell.counts[d]; p++) {
      if (tabu[l.id + '|' + d + '|' + p]) continue;
      var w = this.why(l, d, p);
      if (!w) opts.push([this.cost(l, d, p) - 1000, d, p, 0]); else if (w.swap && depth > 0) opts.push([this.cost(l, d, p), d, p, 1]);
    }
    opts.sort(function (a, b) { return a[0] - b[0]; });
    for (var i = 0; i < opts.length; i++) {
      if (budget.n-- <= 0) return false;
      d = opts[i][1]; p = opts[i][2];
      if (!opts[i][3]) { this.put(l, d, p, 'swap'); return true; }
      if (this.force(l, d, p, depth, tabu, budget)) return true;
    }
    return false;
  };
  B.force = function (l, d, p, depth, tabu, budget) {
    var z = this.size[l.s], out = [], i, room = this.roomOf[l.s], ok = true, me = this;
    var pull = function (c, q) { var v = me.lift(c, d, q); if (v) out.push([c, v]); };
    for (i = 0; i < z; i++) {
      var dp = d + '|' + (p + i);
      if (this.c[l.c + '|' + dp]) pull(l.c, p + i);
      if (l.t !== VACANT && this.t[l.t + '|' + dp]) pull(this.t[l.t + '|' + dp], p + i);
      if (room && this.r[room + '|' + dp]) pull(this.r[room + '|' + dp], p + i);
    }
    var before = null;
    if (out.length > 2 || out.some(function (o) { return me.size[me.L[o[1].l].s] > 1; }) || this.why(l, d, p)) ok = false;
    if (ok) {
      before = copy(this.c); this.put(l, d, p, 'swap');
      var tb = Object.assign({}, tabu);
      out.forEach(function (o) { tb[o[1].l + '|' + d + '|' + p] = 1; }); tb[l.id + '|' + d + '|' + p] = 1;
      for (i = 0; i < out.length && ok; i++) ok = this.fit(this.L[out[i][1].l], depth - 1, tb, budget);
      if (ok) return true;
      this.reset(before);
    }
    out.forEach(function (o) { me.put(me.L[o[1].l], o[1].d, o[1].p, o[1].by); });
    return false;
  };
  B.reset = function (cells) {
    this.c = {}; this.t = {}; this.r = {}; this.dayC = {}; this.dayT = {};
    for (var id in this.n) this.n[id] = 0;
    for (var k in cells) { var a = k.split('|'); this.set(a[0], +a[1], +a[2], cells[k].l, cells[k].by); }
  };
  // What a swap would change, in words the screen can show. at = {d,p} asks for one exact slot
  E.swap = function (s, tt, l, at) {
    var ok = false, b;
    for (var depth = 1; depth <= 4 && !ok; depth++) {
      b = E.board(s, tt);
      ok = at ? b.force(l, at.d, at.p, depth, {}, { n: 6000 }) : b.fit(l, depth, {}, { n: 6000 });
    }
    if (!ok) return null;
    var moves = [], from = {}, to = {};
    Object.keys(tt.grid).forEach(function (k) { if (!b.c[k] || b.c[k].l !== tt.grid[k].l) (from[tt.grid[k].l] = from[tt.grid[k].l] || []).push(k); });
    Object.keys(b.c).forEach(function (k) { if (!tt.grid[k] || tt.grid[k].l !== b.c[k].l) (to[b.c[k].l] = to[b.c[k].l] || []).push(k); });
    Object.keys(to).forEach(function (id) {
      to[id].forEach(function (k, i) { moves.push({ l: id, from: (from[id] || [])[i] || null, to: k }); });
    });
    return { grid: b.grid(), moves: moves };
  };

  /* ---------- check before publishing ---------- */
  E.check = function (s, tt) {
    var b = E.board(s, tt), must = [], prefer = [], seen = {}, left = 0, total = 0;
    tt.lessons.forEach(function (l) {
      total += +l.n; var n = b.left(l); left += n;
      if (n) must.push({ kind: 'left', l: l.id, n: n });
    });
    Object.keys(tt.grid).forEach(function (k) {
      var a = k.split('|'), d = +a[1], p = +a[2], l = b.L[tt.grid[k].l]; if (!l) return;
      if (l.t !== VACANT) {
        var kk = l.t + '|' + d + '|' + p;
        if (seen[kk]) must.push({ kind: 'clash', t: l.t, d: d, p: p, c: [seen[kk], a[0]] }); seen[kk] = a[0];
        var t = b.T[l.t]; if (t && t.off.indexOf(d) >= 0) must.push({ kind: 'off', t: l.t, d: d, p: p, c: a[0] });
      }
      var rm = b.roomOf[l.s]; if (rm) { var rk = 'room ' + rm + d + '|' + p; if (seen[rk]) must.push({ kind: 'room', r: rm, d: d, p: p, c: [seen[rk], a[0]] }); seen[rk] = a[0]; }
      if (b.rule(l, d, p, true)) must.push({ kind: 'rule', l: l.id, d: d, p: p });
      if (b.rule(l, d, p, false)) prefer.push({ kind: 'rule', l: l.id, d: d, p: p, text: b.rule(l, d, p, false) });
    });
    s.teachers.forEach(function (t) {
      E.days(s).forEach(function (d) { if ((b.dayT[t.id + '|' + d] || 0) >= s.bell.counts[d]) prefer.push({ kind: 'full', t: t.id, d: d }); });
      var n = E.load(tt, t.id); if (n > t.max) prefer.push({ kind: 'load', t: t.id, n: n, max: t.max });
    });
    return { must: must, prefer: prefer, left: left, total: total, placed: total - left };
  };

  /* ---------- substitution ---------- */
  E.iso = function (dt) { var m = dt.getMonth() + 1, d = dt.getDate(); return dt.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (d < 10 ? '0' : '') + d; };
  E.date = function (iso) { var a = iso.split('-'); return new Date(+a[0], a[1] - 1, +a[2], 12); };
  E.wd = function (iso) { return (E.date(iso).getDay() + 6) % 7; };
  E.addDays = function (iso, n) { var x = E.date(iso); x.setDate(x.getDate() + n); return E.iso(x); };
  E.holiday = function (st, iso) { return (st.events || []).filter(function (e) { return e.kind === 'Holiday' && iso >= e.from && iso <= e.to; })[0] || null; };
  E.isOpen = function (st, iso) { return st.school.bell.counts[E.wd(iso)] > 0 && !E.holiday(st, iso); };
  E.nextOpen = function (st, iso, step) { for (var i = 0; i < 60; i++) { iso = E.addDays(iso, step); if (E.isOpen(st, iso)) return iso; } return iso; };
  E.day = function (st, iso) { return st.days[iso] || { away: [], cover: {} }; };
  E.isAway = function (day, tid, p) { return day.away.some(function (a) { return a.t === tid && (!a.ps || a.ps.indexOf(p) >= 0); }); };

  // Every period that needs someone on this date, in time order
  E.needs = function (st, tt, iso) {
    var s = st.school, day = E.day(st, iso), d = E.wd(iso), out = [];
    if (!E.isOpen(st, iso)) return out;
    tt.lessons.forEach(function (l) {
      for (var p = 0; p < s.bell.counts[d]; p++) {
        var v = tt.grid[l.c + '|' + d + '|' + p]; if (!v || v.l !== l.id) continue;
        if (l.t === VACANT || E.isAway(day, l.t, p)) out.push({ c: l.c, p: p, l: l.id, s: l.s, t: l.t, cover: day.cover[l.c + '|' + p] || null });
      }
    });
    return out.sort(function (a, b) { return a.p - b.p || (a.c < b.c ? -1 : 1); });
  };
  E.proxies = function (st, tid, iso, span) {
    var n = 0, from = E.addDays(iso, -(span || C.PROXY_WINDOW_DAYS));
    Object.keys(st.days).forEach(function (k) {
      if (k <= from || k > iso) return; var c = st.days[k].cover;
      Object.keys(c).forEach(function (x) { if (c[x].t === tid) n++; });
    });
    return n;
  };
  E.busyToday = function (st, tt, iso, tid) {
    var d = E.wd(iso), day = E.day(st, iso), busy = {};
    var mine = {}; tt.lessons.forEach(function (l) { if (l.t === tid) mine[l.id] = l; });
    Object.keys(tt.grid).forEach(function (k) { var a = k.split('|'); if (+a[1] === d && mine[tt.grid[k].l]) busy[a[2]] = { c: a[0], l: tt.grid[k].l }; });
    Object.keys(day.cover).forEach(function (k) { var a = k.split('|'); if (day.cover[k].t === tid) busy[a[1]] = { c: a[0], proxy: true, ok: day.cover[k].ok }; });
    return busy;
  };
  // Free teachers for one period, best first, with the facts behind the order
  E.cands = function (st, tt, iso, c, p) {
    var s = st.school, d = E.wd(iso), day = E.day(st, iso), v = tt.grid[c + '|' + d + '|' + p], les = v && by(tt.lessons, v.l), now = (day.cover[c + '|' + p] || {}).t, out = [];
    s.teachers.forEach(function (t) {
      if (!E.works(t, d) || E.isAway(day, t.id, p)) return;
      var busy = E.busyToday(st, tt, iso, t.id), b = busy[p];
      if (b && !(b.proxy && b.c === c)) return;
      var used = 0; for (var q = 0; q < s.bell.counts[d]; q++) if (busy[q] || q === p) used++;
      out.push({
        t: t.id, now: t.id === now, freeLeft: s.bell.counts[d] - used,
        proxies: E.proxies(st, t.id, iso) - (t.id === now ? 1 : 0),
        today: Object.keys(busy).filter(function (q) { return busy[q].proxy && +q !== p; }).length,
        knows: tt.lessons.some(function (l) { return l.t === t.id && l.c === c; }),
        subject: !!les && E.canTeach(s, t, les.s), load: used
      });
    });
    return out.sort(function (a, b) {
      return (b.freeLeft >= C.MIN_FREE_PER_DAY) - (a.freeLeft >= C.MIN_FREE_PER_DAY) || a.today - b.today || a.proxies - b.proxies ||
        (b.knows + b.subject) - (a.knows + a.subject) || a.load - b.load || (a.t < b.t ? -1 : 1);
    });
  };
  E.setDay = function (st, iso) { return st.days[iso] || (st.days[iso] = { away: [], cover: {} }); };
  // Fills every open period with a suggestion. ok:false = not confirmed yet
  E.suggestCover = function (st, tt, iso) {
    var day = E.setDay(st, iso), miss = 0, todo = E.needs(st, tt, iso).filter(function (n) { return !n.cover; });
    todo.map(function (n) { n.k = E.cands(st, tt, iso, n.c, n.p).length; return n; }).sort(function (a, b) { return a.k - b.k || a.p - b.p; })
      .forEach(function (n) { var k = E.cands(st, tt, iso, n.c, n.p)[0]; if (k) day.cover[n.c + '|' + n.p] = { t: k.t, ok: false, by: 'help' }; else miss++; });
    return miss;
  };
  // After any change to who is away: drop cover that is no longer needed or possible. Returns periods that reopened
  E.tidyCover = function (st, tt, iso) {
    var day = E.setDay(st, iso), need = {}, reopened = [];
    E.needs(st, tt, iso).forEach(function (n) { need[n.c + '|' + n.p] = 1; });
    Object.keys(day.cover).forEach(function (k) {
      var v = day.cover[k], p = +k.split('|')[1];
      if (!need[k]) delete day.cover[k]; else if (v.t && E.isAway(day, v.t, p)) { delete day.cover[k]; reopened.push(k); }
    });
    return reopened;
  };

  /* ---------- a teacher leaves ---------- */
  E.takers = function (s, tt, l, extra) {
    var b = E.board(s, tt), cells = Object.keys(tt.grid).filter(function (k) { return tt.grid[k].l === l.id; });
    return s.teachers.filter(function (t) { return t.status === 'active' && t.id !== l.t; }).map(function (t) {
      var clash = cells.filter(function (k) { var a = k.split('|'); return b.t[t.id + '|' + a[1] + '|' + a[2]] || t.off.indexOf(+a[1]) >= 0; }).length;
      var after = E.load(tt, t.id) + +l.n + ((extra || {})[t.id] || 0);
      return { t: t.id, can: E.canTeach(s, t, l.s), after: after, max: t.max, over: after > t.max, clash: clash, knows: tt.lessons.some(function (x) { return x.t === t.id && x.c === l.c; }) };
    }).sort(function (a, b) { return b.can - a.can || a.over - b.over || a.clash - b.clash || a.after - b.after; });
  };
  // Gives lessons to new teachers. Periods that would clash come out of the grid, to be placed again
  E.handOver = function (s, tt, plan) {
    var out = copy(tt), freed = 0;
    Object.keys(plan).forEach(function (lid) {
      var l = by(out.lessons, lid), b = E.board(s, out), t = plan[lid], T = by(s.teachers, t);
      Object.keys(out.grid).forEach(function (k) {
        if (out.grid[k].l !== lid) return; var a = k.split('|');
        if (t !== VACANT && (b.t[t + '|' + a[1] + '|' + a[2]] || (T && T.off.indexOf(+a[1]) >= 0))) { delete out.grid[k]; freed++; }
      });
      // never leave half of a double period behind
      var z = E.subj(s, l.s).block || 1, rest = Object.keys(out.grid).filter(function (k) { return out.grid[k].l === lid; });
      if (z > 1 && rest.length % z) rest.forEach(function (k) { delete out.grid[k]; freed++; });
      l.t = t;
    });
    return { tt: out, freed: freed };
  };

  /* ---------- rules in plain words ---------- */
  E.readRule = function (s, text) {
    var x = ' ' + text.toLowerCase().replace(/[^a-z0-9’' ]/g, ' ').replace(/\s+/g, ' ') + ' ';
    var teacher = null, subject = null, days = [], ps = [];
    s.teachers.forEach(function (t) { var last = t.name.toLowerCase().split(' ').pop().replace(/[’']/g, ''); if (x.replace(/[’']/g, '').indexOf(' ' + last + ' ') >= 0) teacher = teacher || t; });
    s.subjects.forEach(function (u) { if (x.indexOf(' ' + u.name.toLowerCase() + ' ') >= 0) subject = subject || u; });
    C.DAYS.forEach(function (d, i) { if (new RegExp(' ' + d.toLowerCase() + 's? | ' + C.D3[i].toLowerCase() + ' ').test(x)) days.push(i); });
    var n = E.maxP(s), ba = s.bell.breakAfter, i;
    var words = ['first|1st', 'second|2nd', 'third|3rd', 'fourth|4th', 'fifth|5th', 'sixth|6th', 'seventh|7th', 'eighth|8th'];
    words.forEach(function (w, k) { if (k < n && new RegExp(' (' + w + ') ').test(x)) ps.push(k); });
    if (/ last /.test(x)) ps.push(n - 1);
    var before = / before (break|recess|lunch) | morning /.test(x), after = / after (break|recess|lunch) | afternoon /.test(x);
    var no = / (not|no|never|busy|leave|leaves|free|off|cannot|can’t|can't|dont|don’t|avoid|unavailable) /.test(x);
    var must = !/ (prefer|prefers|if possible|whenever possible|try|should|better|ideally) /.test(x);
    if (teacher && (days.length || ps.length || before || after)) {
      if (!no && (before || after)) { var flip = before; before = !flip; after = flip; } else if (!no) return null;
      if (before) for (i = 0; i < ba; i++) ps.push(i);
      if (after) for (i = ba; i < n; i++) ps.push(i);
      return { kind: 'teacherOff', t: teacher.id, days: days, ps: ps, must: must };
    }
    if (subject && !teacher) {
      if ((before && !no) || (after && no)) return { kind: 'beforeBreak', s: subject.id, must: must };
      if (/ once a day | one a day | twice /.test(x)) return { kind: 'onceADay', s: subject.id, must: must };
    }
    if (/ class teachers? /.test(x) && ps[0] === 0) return { kind: 'classTeacher', must: must };
    return null;
  };
  E.sayRule = function (s, r) {
    if (r.kind === 'teacherOff') {
      var t = by(s.teachers, r.t), when = r.days.length ? 'on ' + r.days.map(function (d) { return C.DAYS[d]; }).join(' and ') : 'on any day';
      var ps = r.ps.length ? 'in the ' + r.ps.map(function (p) { return C.ORD[p]; }).join(', ') + (r.ps.length > 1 ? ' periods' : ' period') : '';
      return (t ? t.name : 'Teacher') + ' has no class ' + [ps, when].filter(Boolean).join(' ');
    }
    if (r.kind === 'beforeBreak') return E.subj(s, r.s).name + ' is always before the ' + C.WORDS.brk.toLowerCase();
    if (r.kind === 'onceADay') return E.subj(s, r.s).name + ' only once a day for each class';
    if (r.kind === 'classTeacher') return 'The class teacher takes the 1st period';
    return '';
  };

  root.E = E;
  if (typeof module !== 'undefined') module.exports = E;
})(typeof window !== 'undefined' ? window : globalThis);
