/* Браузерде жұмыс істейтін шағын SQL базасы. XAMPP ішіндегі MariaDB-ге ұқсатып жазылған:
   сол жазылу ережесі, сол қате нөмірлері, мәтінді бас-кіші әріпке қарамай салыстыру, қатаң емес режим.
   Деректер тек беттің жадында тұрады. test/sql-course.test.mjs оны нақты MariaDB нәтижелерімен салыстырады. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.SqlEngine = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';

  class SqlError extends Error { constructor(code, text) { super(text); this.code = code; } }
  const fail = (code, text) => { throw new SqlError(code, text); };
  /* Ондық сан: s — нүктеден кейінгі цифр саны. Dbl — жуық сан (SQRT сияқты) */
  class Dec { constructor(v, s) { this.v = v; this.s = s; } toString() { return fixed(this.v, this.s); } }
  class Dbl { constructor(v) { this.v = v; } toString() { return String(this.v); } }
  const fixed = (v, s) => { const r = roundTo(v, s).toFixed(s); return /^-0(\.0*)?$/.test(r) ? r.slice(1) : r; };
  function roundTo(v, s) {
    const k = 10 ** s, x = Math.abs(v) * k, r = Math.round(x + x * Number.EPSILON * 4);
    return Math.sign(v) * r / k;
  }

  /* ---------- Мәтінді бөлшектеу ---------- */
  const WORD = /[\p{L}\p{N}_$]/u;
  function tokenize(src) {
    const out = []; let i = 0;
    const syntax = at => { const e = near(src, at); throw e; };
    while (i < src.length) {
      const c = src[i], two = src.slice(i, i + 2);
      if (/\s/.test(c)) { i++; continue; }
      if (c === '#' || (two === '--' && (i + 2 >= src.length || /\s/.test(src[i + 2])))) { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (two === '/*') { const e = src.indexOf('*/', i + 2); i = e < 0 ? src.length : e + 2; continue; }
      const start = i;
      if (c === "'" || c === '"') {
        let s = ''; i++;
        for (;;) {
          if (i >= src.length) syntax(start);
          if (src[i] === '\\' && i + 1 < src.length) { const n = src[i + 1]; s += { n: '\n', t: '\t', r: '\r', 0: '\0' }[n] ?? (n === '%' || n === '_' ? '\\' + n : n); i += 2; continue; }
          if (src[i] === c) { if (src[i + 1] === c) { s += c; i += 2; continue; } i++; break; }
          s += src[i++];
        }
        out.push({ t: 'str', v: s, at: start, end: i }); continue;
      }
      if (c === '`') { const e = src.indexOf('`', i + 1); if (e < 0) syntax(start); i = e + 1; out.push({ t: 'id', v: src.slice(start + 1, e), q: true, at: start, end: i }); continue; }
      if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1] || ''))) {
        const m = /^(\d+(\.\d*)?|\.\d+)(e[+-]?\d+)?/i.exec(src.slice(i));
        if (!m[2] && !m[3] && c !== '.' && WORD.test(src[i + m[0].length] || '')) { while (i < src.length && WORD.test(src[i])) i++; out.push({ t: 'id', v: src.slice(start, i), at: start, end: i }); continue; }
        i += m[0].length; out.push({ t: 'num', v: m[0], at: start, end: i }); continue;
      }
      if (c === '@' || WORD.test(c)) { i++; while (i < src.length && WORD.test(src[i])) i++; out.push({ t: 'id', v: src.slice(start, i), at: start, end: i }); continue; }
      const op = ['<=>', '<=', '>=', '<>', '!=', '||', '&&'].find(o => src.startsWith(o, i)) || c;
      i += op.length;
      out.push({ t: 'op', v: op, at: start, end: i });
    }
    return out;
  }
  function near(src, at) {
    const rest = src.slice(at).replace(/;\s*$/, '');
    const line = src.slice(0, at).split('\n').length;
    return new SqlError(1064, "You have an error in your SQL syntax; check the manual that corresponds to your MariaDB server version for the right syntax to use near '" + rest.slice(0, 80) + "' at line " + line);
  }
  /* Бірнеше нұсқауды нүктелі үтірмен бөлу */
  function split(src) {
    const list = []; let from = 0, toks;
    try { toks = tokenize(src); } catch (e) {
      /* Жабылмаған тырнақша: соған дейінгі нұсқаулар бөлек, қалғаны бір бөлік */
      return src.trim() ? [src.trim()] : [];
    }
    let used = false;
    for (const t of toks) {
      if (t.t === 'op' && t.v === ';') { if (used) list.push(src.slice(from, t.at).trim()); from = t.end; used = false; } else used = true;
    }
    if (used) list.push(src.slice(from).trim());
    return list;
  }

  /* ---------- Талдау ---------- */
  const RESERVED = new Set('SELECT FROM WHERE GROUP BY HAVING ORDER LIMIT AS ON JOIN INNER LEFT RIGHT CROSS OUTER NATURAL USING AND OR NOT IN LIKE BETWEEN IS NULL INSERT INTO VALUES UPDATE SET DELETE CREATE TABLE DROP ALTER ADD CHANGE PRIMARY KEY KEYS FOREIGN REFERENCES UNIQUE DEFAULT CHECK CONSTRAINT INDEX DISTINCT UNION ALL ASC DESC CASE WHEN THEN ELSE EXISTS INTERVAL DATABASE DATABASES DESCRIBE SHOW USE TRUE FALSE DIV MOD XOR IF RENAME TO CASCADE RESTRICT INT INTEGER BIGINT SMALLINT TINYINT DECIMAL VARCHAR CHAR FLOAT DOUBLE CONDITION RANGE ROWS READ WRITE EXPLAIN FULLTEXT GRANT REVOKE TRIGGER WITH FOR REPLACE MATCH ANALYZE LINES LOAD NUMERIC REAL'.split(' '));
  const NOALIAS = RESERVED;
  function parser(src) {
    const toks = tokenize(src); let p = 0;
    const bad = (t = toks[p]) => { throw near(src, t ? t.at : src.length); };
    const peek = (k = 0) => toks[p + k];
    const isKw = (w, k = 0) => { const t = toks[p + k]; return !!t && t.t === 'id' && !t.q && t.v.toUpperCase() === w; };
    const kw = (...ws) => { if (ws.every((w, k) => isKw(w, k))) { p += ws.length; return true; } return false; };
    const need = (...ws) => { for (const w of ws) if (!kw(w)) bad(); };
    const isOp = (v, k = 0) => { const t = toks[p + k]; return !!t && t.t === 'op' && t.v === v; };
    const op = v => isOp(v) && !!++p;
    const needOp = v => { if (!op(v)) bad(); };
    const ident = () => { const t = peek(); if (!t || t.t !== 'id' || (!t.q && RESERVED.has(t.v.toUpperCase()))) bad(); p++; return t.v; };
    const tableName = () => { let a = ident(), db = null; if (op('.')) { db = a; a = ident(); } return { db, name: a }; };
    const list = fn => { const a = [fn()]; while (op(',')) a.push(fn()); return a; };
    const names = () => { needOp('('); const a = list(() => { const n = ident(); if (op('(')) { p++; needOp(')'); } kw('ASC') || kw('DESC'); return n; }); needOp(')'); return a; };
    const int = () => { const t = peek(); if (!t || t.t !== 'num' || !/^\d+$/.test(t.v)) bad(); p++; return Number(t.v); };

    /* өрнектер */
    const expr = () => orE();
    function orE() { let a = xorE(); while (kw('OR') || op('||')) a = { k: 'or', a, b: xorE() }; return a; }
    function xorE() { let a = andE(); while (kw('XOR')) a = { k: 'xor', a, b: andE() }; return a; }
    function andE() { let a = notE(); while (kw('AND') || op('&&')) a = { k: 'and', a, b: notE() }; return a; }
    function notE() { return kw('NOT') ? { k: 'not', a: notE() } : cmpE(); }
    function cmpE() {
      let a = addE();
      for (;;) {
        const o = ['=', '<=>', '!=', '<>', '<=', '>=', '<', '>'].find(x => isOp(x));
        if (o) {
          p++;
          const q = kw('ANY') || kw('SOME') ? 'any' : kw('ALL') ? 'all' : null;
          if (q) { needOp('('); const s = select(); needOp(')'); a = { k: 'quant', q, op: o, a, s }; } else a = { k: 'cmp', op: o === '<>' ? '!=' : o, a, b: addE() };
          continue;
        }
        if (kw('IS')) { const n = kw('NOT'); if (kw('NULL')) a = { k: 'isnull', a, n }; else if (kw('TRUE')) a = { k: 'istrue', a, n }; else if (kw('FALSE')) a = { k: 'istrue', a: { k: 'not', a }, n }; else bad(); continue; }
        const at = p, n = kw('NOT');
        if (kw('IN')) {
          needOp('(');
          if (isKw('SELECT')) { const s = select(); needOp(')'); a = { k: 'insub', a, s, n }; } else { const l = list(expr); needOp(')'); a = { k: 'in', a, l, n }; }
          continue;
        }
        if (kw('LIKE')) { a = { k: 'like', a, b: addE(), n }; continue; }
        if (kw('REGEXP') || kw('RLIKE')) { a = { k: 'regexp', a, b: addE(), n }; continue; }
        if (kw('BETWEEN')) { const lo = addE(); need('AND'); a = { k: 'between', a, lo, hi: addE(), n }; continue; }
        if (n) { p = at; bad(peek(1) || undefined); }
        return a;
      }
    }
    function addE() {
      let a = mulE();
      for (;;) {
        const o = isOp('+') ? '+' : isOp('-') ? '-' : null; if (!o) return a; p++;
        if (kw('INTERVAL')) { const n = expr(), u = unit(); a = { k: 'fn', name: o === '+' ? 'DATE_ADD' : 'DATE_SUB', args: [a, n], unit: u }; } else a = { k: 'bin', op: o, a, b: mulE() };
      }
    }
    function mulE() {
      let a = unary();
      for (;;) { const o = op('*') ? '*' : op('/') ? '/' : op('%') || kw('MOD') ? '%' : kw('DIV') ? 'div' : null; if (!o) return a; a = { k: 'bin', op: o, a, b: unary() }; }
    }
    function unary() { if (op('-')) return { k: 'neg', a: unary() }; if (op('+')) return unary(); if (op('!')) return { k: 'not', a: unary() }; return prim(); }
    const unit = () => { const t = peek(); if (!t || !/^(DAY|WEEK|MONTH|YEAR|HOUR|MINUTE|SECOND)$/i.test(t.v)) bad(); p++; return t.v.toUpperCase(); };
    function prim() {
      const t = peek(); if (!t) bad();
      if (t.t === 'num') { p++; return { k: 'lit', v: /e/i.test(t.v) ? new Dbl(Number(t.v)) : t.v.includes('.') ? new Dec(Number(t.v), t.v.split('.')[1].length) : Number(t.v) }; }
      if (t.t === 'str') { p++; let v = t.v; while (peek()?.t === 'str') v += toks[p++].v; return { k: 'lit', v }; }
      if (op('(')) {
        if (isKw('SELECT')) { const s = select(); needOp(')'); return { k: 'sub', s }; }
        const e = expr(); needOp(')'); return e;
      }
      if (t.t !== 'id') bad();
      const w = t.q ? '' : t.v.toUpperCase();
      if (w === 'NULL') { p++; return { k: 'lit', v: null }; }
      if (w === 'TRUE') { p++; return { k: 'lit', v: 1 }; }
      if (w === 'FALSE') { p++; return { k: 'lit', v: 0 }; }
      if (w === 'EXISTS') { p++; needOp('('); const s = select(); needOp(')'); return { k: 'exists', s }; }
      if (w === 'CASE') {
        p++; const base = isKw('WHEN') ? null : expr(), whens = [];
        while (kw('WHEN')) { const c = expr(); need('THEN'); whens.push([c, expr()]); }
        if (!whens.length) bad();
        const other = kw('ELSE') ? expr() : null; need('END');
        return { k: 'case', base, whens, other };
      }
      if ((w === 'DATE' || w === 'TIMESTAMP') && peek(1)?.t === 'str') { p += 2; return { k: 'lit', v: toks[p - 1].v }; }
      if (AGG.has(w) && isOp('(', 1) && isOp('*', 2) && peek(1).at !== t.end) { p += 2; bad(); }
      if (!t.q && isOp('(', 1) && (peek(1).at === t.end || !AGG.has(w)) && !/^(FROM|WHERE|ON|AND|OR|VALUES|SELECT)$/.test(w)) {
        p += 2;
        if (w === 'COUNT' && op('*')) { needOp(')'); return { k: 'agg', name: 'COUNT', star: true }; }
        if (AGG.has(w)) {
          const distinct = kw('DISTINCT'), args = list(expr); let order = null, sep = ',';
          if (w === 'GROUP_CONCAT') { if (kw('ORDER', 'BY')) order = orderList(); if (kw('SEPARATOR')) { if (peek()?.t !== 'str') bad(); sep = toks[p++].v; } }
          needOp(')'); return { k: 'agg', name: w, distinct, args, order, sep };
        }
        if (w === 'TIMESTAMPDIFF') { const u = unit(); needOp(','); const args = list(expr); needOp(')'); return { k: 'fn', name: w, args, unit: u }; }
        if (w === 'DATE_ADD' || w === 'DATE_SUB') { const a = expr(); needOp(','); need('INTERVAL'); const n = expr(), u = unit(); needOp(')'); return { k: 'fn', name: w, args: [a, n], unit: u }; }
        if (w === 'CAST') { const a = expr(); need('AS'); const ty = type(); needOp(')'); return { k: 'cast', a, ty }; }
        const args = isOp(')') ? [] : list(expr); needOp(')');
        return { k: 'fn', name: w, raw: t.v, args };
      }
      if (/^(CURRENT_DATE|CURRENT_TIMESTAMP)$/.test(w)) { p++; return { k: 'fn', name: w === 'CURRENT_DATE' ? 'CURDATE' : 'NOW', args: [] }; }
      if (!t.q && RESERVED.has(w)) bad();
      p++;
      if (op('.')) {
        if (isOp('*')) bad();
        let c = peek(); if (!c || c.t !== 'id') bad(); p++;
        if (op('.')) { const d = peek(); if (!d || d.t !== 'id') bad(); p++; return { k: 'col', t: c.v, c: d.v }; }
        return { k: 'col', t: t.v, c: c.v };
      }
      return { k: 'col', t: null, c: t.v };
    }
    const orderList = () => list(() => { const e = expr(); return { e, desc: kw('DESC') || (kw('ASC'), false) }; });

    /* SELECT */
    function selectItem() {
      if (op('*')) return { star: true };
      if (peek()?.t === 'id' && isOp('.', 1) && isOp('*', 2)) { const t = toks[p].v; p += 3; return { star: true, t }; }
      const at = peek()?.at, e = expr(), text = src.slice(at, toks[p - 1].end);
      let as = null;
      if (kw('AS')) { const t = peek(); if (!t || (t.t !== 'id' && t.t !== 'str') || (t.t === 'id' && !t.q && RESERVED.has(t.v.toUpperCase()))) bad(); p++; as = t.v; } else { const t = peek(); if (t && (t.t === 'str' || (t.t === 'id' && (t.q || !NOALIAS.has(t.v.toUpperCase()))))) { p++; as = t.v; } }
      return { e, as, name: as ?? (e.k === 'col' ? e.c : e.k === 'lit' && typeof e.v === 'string' ? e.v : text) };
    }
    const alias = () => { if (kw('AS')) return ident(); const t = peek(); if (t && t.t === 'id' && (t.q || !NOALIAS.has(t.v.toUpperCase()))) { p++; return t.v; } return null; };
    function source() {
      if (op('(')) { const s = select(); needOp(')'); const a = alias(); if (!a) bad(); return { sub: s, as: a }; }
      const t = tableName(); return { ...t, as: alias() || t.name };
    }
    function from() {
      const tree = [{ ...source(), join: null }];
      for (;;) {
        if (op(',')) { tree.push({ ...source(), join: 'cross' }); continue; }
        let j = null;
        if (kw('LEFT')) { kw('OUTER'); need('JOIN'); j = 'left'; } else if (kw('RIGHT')) { kw('OUTER'); need('JOIN'); j = 'right'; } else if (kw('CROSS')) { need('JOIN'); j = 'cross'; } else if (kw('INNER')) { need('JOIN'); j = 'inner'; } else if (kw('JOIN')) j = 'inner'; else return tree;
        const s = { ...source(), join: j };
        if (kw('ON')) s.on = expr(); else if (kw('USING')) s.using = names(); else if (j === 'left' || j === 'right') bad();
        tree.push(s);
      }
    }
    function core() {
      need('SELECT');
      const s = { k: 'select', distinct: kw('DISTINCT') || (kw('ALL'), false), items: list(selectItem) };
      if (kw('FROM')) s.from = from();
      if (kw('WHERE')) s.where = expr();
      if (kw('GROUP')) { need('BY'); s.group = list(expr); }
      if (kw('HAVING')) s.having = expr();
      return s;
    }
    const orderBy = () => kw('ORDER') && (need('BY'), true);
    function limit() { if (!kw('LIMIT')) return null; let a = int(); if (op(',')) return { off: a, n: int() }; if (kw('OFFSET')) return { off: int(), n: a }; return { off: 0, n: a }; }
    function select() {
      const branch = () => { if (op('(')) { const s = select(); needOp(')'); return s; } return core(); };
      const first = branch(), more = [];
      while (kw('UNION')) more.push({ all: kw('ALL') || (kw('DISTINCT'), false), s: branch() });
      const s = more.length ? { k: 'union', first, more } : first;
      if (orderBy()) s.order = orderList();
      const l = limit(); if (l) s.limit = l;
      return s;
    }

    /* кесте құрылымы */
    function type() {
      const t = peek(); if (!t || t.t !== 'id') bad();
      const w = t.v.toUpperCase(); p++;
      const base = { INT: 'int', INTEGER: 'int', BIGINT: 'bigint', SMALLINT: 'smallint', TINYINT: 'tinyint', MEDIUMINT: 'mediumint', BOOLEAN: 'bool', BOOL: 'bool', DECIMAL: 'decimal', NUMERIC: 'decimal', FLOAT: 'float', DOUBLE: 'double', VARCHAR: 'varchar', CHAR: 'char', TEXT: 'text', LONGTEXT: 'longtext', DATE: 'date', DATETIME: 'datetime', TIMESTAMP: 'timestamp', TIME: 'time', YEAR: 'year', ENUM: 'enum', SIGNED: 'bigint', UNSIGNED: 'bigint' }[w];
      if (!base) { if (['PRIMARY', 'NOT', 'NULL', 'DEFAULT', 'UNIQUE'].includes(w)) bad(t); throw new SqlError(4161, "Unknown data type: '" + t.v + "'"); }
      const ty = { base };
      if (base === 'enum') { needOp('('); ty.values = list(() => { const s = peek(); if (s?.t !== 'str') bad(); p++; return s.v; }); needOp(')'); } else if (op('(')) { ty.len = int(); if (op(',')) ty.dec = int(); needOp(')'); }
      if (base === 'varchar' && !ty.len) bad();
      if (base === 'decimal') { ty.len ??= 10; ty.dec ??= 0; }
      if (base === 'char') ty.len ??= 1;
      if (kw('UNSIGNED')) ty.unsigned = true;
      if (kw('CHARACTER', 'SET') || kw('CHARSET')) ident();
      if (kw('COLLATE')) ident();
      return ty;
    }
    const fkRef = () => {
      need('REFERENCES'); const f = { table: ident(), refs: names(), del: 'RESTRICT', upd: 'RESTRICT' };
      while (kw('ON')) { const k = kw('DELETE') ? 'del' : (need('UPDATE'), 'upd'); f[k] = kw('CASCADE') ? 'CASCADE' : kw('SET', 'NULL') ? 'SET NULL' : kw('RESTRICT') ? 'RESTRICT' : (need('NO', 'ACTION'), 'NO ACTION'); }
      return f;
    };
    function column() {
      const c = { name: ident(), ty: type(), notnull: false, def: undefined, auto: false };
      for (;;) {
        if (kw('NOT')) { need('NULL'); c.notnull = true; } else if (kw('NULL')) c.notnull = false; else if (kw('AUTO_INCREMENT')) c.auto = true; else if (kw('PRIMARY')) { need('KEY'); c.pk = true; } else if (kw('UNIQUE')) { kw('KEY'); c.unique = true; } else if (kw('DEFAULT')) c.def = unary(); else if (kw('CHECK')) { needOp('('); const at = peek().at; c.check = expr(); c.checkText = src.slice(at, toks[p - 1].end); needOp(')'); } else if (kw('COMMENT')) p++; else if (kw('ON', 'UPDATE')) { ident(); if (op('(')) needOp(')'); c.onupd = true; } else if (isKw('REFERENCES')) fkRef(); else return c;
      }
    }
    function constraint() {
      let name = null; if (kw('CONSTRAINT')) { if (!isKw('PRIMARY') && !isKw('FOREIGN') && !isKw('UNIQUE') && !isKw('CHECK')) name = ident(); }
      if (kw('PRIMARY')) { need('KEY'); return { c: 'pk', cols: names() }; }
      if (kw('UNIQUE')) { kw('KEY') || kw('INDEX'); if (!isOp('(')) name = ident(); return { c: 'unique', name, cols: names() }; }
      if (kw('FOREIGN')) { need('KEY'); if (!isOp('(')) name = name || ident(); return { c: 'fk', name, cols: names(), ...fkRef() }; }
      if (kw('CHECK')) { needOp('('); const e = expr(); needOp(')'); return { c: 'check', name, e }; }
      if (kw('INDEX') || kw('KEY')) { if (!isOp('(')) name = ident(); return { c: 'index', name, cols: names() }; }
      bad();
    }
    const isConstraint = () => ['CONSTRAINT', 'PRIMARY', 'UNIQUE', 'FOREIGN', 'CHECK', 'INDEX', 'KEY'].some(w => isKw(w));
    const ifNot = () => kw('IF') && (need('NOT', 'EXISTS'), true);
    const ifEx = () => kw('IF') && (need('EXISTS'), true);
    function dbOptions() { for (;;) { if (kw('DEFAULT')) continue; if (kw('CHARACTER', 'SET') || kw('CHARSET') || kw('COLLATE')) { op('='); ident(); } else return; } }

    function statement() {
      if (isKw('SELECT') || isOp('(')) return select();
      if (kw('EXPLAIN')) return { k: 'explain', s: select() };
      if (kw('CREATE')) {
        if (kw('DATABASE') || kw('SCHEMA')) { const s = { k: 'createdb', soft: ifNot(), name: ident() }; dbOptions(); return s; }
        const orReplace = kw('OR') && (need('REPLACE'), true);
        if (kw('VIEW')) { const s = { k: 'createview', orReplace, name: ident() }; need('AS'); s.s = select(); return s; }
        const uniq = kw('UNIQUE');
        if (kw('INDEX')) { const s = { k: 'createindex', uniq, name: ident() }; need('ON'); s.table = ident(); s.cols = names(); return s; }
        if (uniq) bad();
        need('TABLE');
        const s = { k: 'createtable', soft: ifNot(), ...{ table: tableName() }, cols: [], cons: [] };
        if (kw('LIKE')) { s.like = ident(); return s; }
        if (kw('AS') || isKw('SELECT')) { s.as = select(); return s; }
        needOp('(');
        do { if (isConstraint()) s.cons.push(constraint()); else s.cols.push(column()); } while (op(','));
        needOp(')');
        for (;;) { if (kw('ENGINE') || kw('AUTO_INCREMENT') || kw('COMMENT')) { const auto = toks[p - 1].v.toUpperCase() === 'AUTO_INCREMENT'; op('='); const t = peek(); if (!t) bad(); p++; if (auto) s.start = Number(t.v); } else if (isKw('DEFAULT') || isKw('CHARSET') || isKw('CHARACTER') || isKw('COLLATE')) dbOptions(); else break; op(','); }
        return s;
      }
      if (kw('DROP')) {
        if (kw('DATABASE') || kw('SCHEMA')) return { k: 'dropdb', soft: ifEx(), name: ident() };
        if (kw('VIEW')) return { k: 'dropview', soft: ifEx(), name: ident() };
        if (kw('INDEX')) { const name = ident(); need('ON'); return { k: 'dropindex', name, table: ident() }; }
        need('TABLE'); return { k: 'droptable', soft: ifEx(), names: list(ident) };
      }
      if (kw('TRUNCATE')) { kw('TABLE'); return { k: 'truncate', table: tableName() }; }
      if (kw('RENAME')) { need('TABLE'); const a = ident(); need('TO'); return { k: 'alter', table: { name: a }, acts: [{ a: 'rename', to: ident() }] }; }
      if (kw('ALTER')) {
        need('TABLE'); const s = { k: 'alter', table: tableName(), acts: [] };
        const place = () => kw('FIRST') ? { first: true } : kw('AFTER') ? { after: ident() } : {};
        s.acts = list(() => {
          if (kw('ADD')) { if (isConstraint()) return { a: 'addcon', con: constraint() }; kw('COLUMN'); if (op('(')) { const c = column(); needOp(')'); return { a: 'add', col: c }; } return { a: 'add', col: column(), ...place() }; }
          if (kw('DROP')) { if (kw('PRIMARY')) { need('KEY'); return { a: 'droppk' }; } if (kw('FOREIGN')) { need('KEY'); return { a: 'dropfk', name: ident() }; } if (kw('INDEX') || kw('KEY')) return { a: 'dropidx', name: ident() }; if (kw('CONSTRAINT')) return { a: 'dropfk', name: ident() }; kw('COLUMN'); return { a: 'drop', soft: ifEx(), name: ident() }; }
          if (kw('MODIFY')) { kw('COLUMN'); const c = column(); return { a: 'change', from: c.name, col: c, ...place() }; }
          if (kw('CHANGE')) { kw('COLUMN'); const f = ident(), c = column(); return { a: 'change', from: f, col: c, ...place() }; }
          if (kw('RENAME')) { if (kw('COLUMN')) { bad(toks[p - 1]); } kw('TO') || kw('AS'); return { a: 'rename', to: ident() }; }
          if (kw('ALTER')) { kw('COLUMN'); const n = ident(); if (kw('DROP')) { need('DEFAULT'); return { a: 'default', name: n }; } need('SET', 'DEFAULT'); return { a: 'default', name: n, def: unary() }; }
          if (kw('AUTO_INCREMENT')) { op('='); return { a: 'auto', n: int() }; }
          bad();
        });
        return s;
      }
      if (kw('INSERT')) {
        const ignore = kw('IGNORE'); kw('INTO');
        const s = { k: 'insert', ignore, table: tableName(), cols: null };
        if (kw('SET')) { const sets = list(() => { const c = ident(); needOp('='); return [c, expr()]; }); s.cols = sets.map(x => x[0]); s.rows = [sets.map(x => x[1])]; return s; }
        if (isOp('(') && !isKw('SELECT', 1)) { p++; s.cols = isOp(')') ? [] : list(ident); needOp(')'); }
        if (isKw('SELECT')) { s.s = select(); return s; }
        if (!kw('VALUES') && !kw('VALUE')) bad();
        s.rows = list(() => { needOp('('); const r = isOp(')') ? [] : list(() => kw('DEFAULT') ? { k: 'default' } : expr()); needOp(')'); return r; });
        return s;
      }
      if (kw('UPDATE')) {
        const s = { k: 'update', table: tableName() }; s.as = alias() || s.table.name; need('SET');
        s.sets = list(() => { let c = ident(); if (op('.')) c = ident(); needOp('='); return [c, kw('DEFAULT') ? { k: 'default' } : expr()]; });
        if (kw('WHERE')) s.where = expr(); if (kw('ORDER', 'BY')) s.order = orderList(); const l = limit(); if (l) s.limit = l; return s;
      }
      if (kw('DELETE')) { if (!isKw('FROM')) { ident(); if (!isKw('FROM')) bad(); } need('FROM'); const s = { k: 'delete', table: tableName() }; s.as = s.table.name; if (kw('WHERE')) s.where = expr(); if (kw('ORDER', 'BY')) s.order = orderList(); const l = limit(); if (l) s.limit = l; return s; }
      if (kw('USE')) return { k: 'use', name: ident() };
      if (kw('SHOW')) {
        if (kw('DATABASES')) return { k: 'showdbs', like: kw('LIKE') ? toks[p++].v : null }; if (kw('TABLES')) return { k: 'showtables' };
        if (kw('COLUMNS')) { need('FROM'); return { k: 'desc', table: tableName() }; }
        if (kw('INDEX') || kw('INDEXES') || kw('KEYS')) { need('FROM'); return { k: 'showindex', table: tableName() }; }
        if (kw('CREATE')) { need('TABLE'); return { k: 'showcreate', table: tableName() }; }
        bad();
      }
      if (kw('DESCRIBE') || kw('DESC')) return { k: 'desc', table: tableName() };
      if (kw('START')) { need('TRANSACTION'); return { k: 'begin' }; }
      if (kw('BEGIN')) return { k: 'begin' };
      if (kw('COMMIT')) return { k: 'commit' };
      if (kw('ROLLBACK')) return { k: 'rollback' };
      if (kw('SET')) { const words = []; while (peek()) { words.push(peek().v); p++; } return { k: 'set', words }; }
      bad();
    }
    return () => { const s = statement(); if (peek()) bad(); return s; };
  }
  const AGG = new Set(['COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'GROUP_CONCAT']), PICK = new Set(['IFNULL', 'COALESCE', 'IF']);
  /* IFNULL(AVG(x), 0) нөлді де төрт таңбамен шығарады: бөлшек ұзындығы дәлелдердің ең ұзынымен бірдей */
  const digits = e => e.k === 'lit' ? e.v instanceof Dec ? e.v.s : 0 : e.k === 'agg' ? e.name === 'AVG' ? 4 : 0 : e.k !== 'fn' ? 0 : e.name === 'ROUND' ? e.args[1]?.k === 'lit' ? Math.max(0, raw(e.args[1].v)) : 0 : PICK.has(e.name) ? Math.max(...e.args.slice(e.name === 'IF' ? 1 : 0).map(digits)) : 0;

  /* ---------- Мәндер ---------- */
  /* MariaDB бөлшекті іште 9 (18) цифрмен сақтап, экранға s цифрын ғана шығарады */
  const ratio = (v, s) => { const p = 10 ** (s > 9 ? 12 : 9); return new Dec(Math.trunc(Number((v * p).toPrecision(15))) / p, s); };
  const isNum = v => typeof v === 'number' || v instanceof Dec || v instanceof Dbl;
  const raw = v => typeof v === 'number' ? v : v.v;
  const num = v => v === null ? null : isNum(v) ? raw(v) : parseFloat(/^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?/i.exec(v)?.[0] ?? '0');
  /* Арифметикаға: мәтін Dbl болады */
  const numeric = v => v === null || isNum(v) ? v : new Dbl(num(v));
  const scale = v => typeof v === 'number' ? 0 : v.s;
  const text = v => v === null ? null : typeof v === 'string' ? v : String(v);
  const fold = s => s.toUpperCase().replace(/Ё/g, 'Е').replace(/Й/g, 'И').replace(/ +$/, '');
  const isDate = s => typeof s === 'string' && /^\d{4}-\d{1,2}-\d{1,2}/.test(s);
  function compare(a, b) {
    if (typeof a === 'string' && typeof b === 'string') {
      const x = fold(a), y = fold(b); return x < y ? -1 : x > y ? 1 : 0;
    }
    const x = num(a), y = num(b); return x < y ? -1 : x > y ? 1 : 0;
  }
  const truth = v => v === null ? null : num(v) !== 0;
  const bool = b => b === null ? null : b ? 1 : 0;
  function arith(op, a, b) {
    a = numeric(a); b = numeric(b); if (a === null || b === null) return null;
    const x = raw(a), y = raw(b), dbl = a instanceof Dbl || b instanceof Dbl;
    if ((op === '/' || op === '%' || op === 'div') && y === 0) return null;
    if (op === 'div') return Math.trunc(x / y);
    if (op === '/') return dbl ? new Dbl(x / y) : ratio(x / y, scale(a) + 4);
    const r = op === '+' ? x + y : op === '-' ? x - y : op === '*' ? x * y : x % y;
    if (dbl) return new Dbl(r);
    const s = op === '*' ? scale(a) + scale(b) : Math.max(scale(a), scale(b));
    return s ? new Dec(roundTo(r, Math.max(s, 9)), s) : r;
  }
  const like = (s, pat) => {
    let re = '';
    const cs = Array.from(fold2(pat));
    for (let i = 0; i < cs.length; i++) re += cs[i] === '\\' && i + 1 < cs.length ? esc(cs[++i]) : cs[i] === '%' ? '[\\s\\S]*' : cs[i] === '_' ? '[\\s\\S]' : esc(cs[i]);
    return new RegExp('^' + re + '$', 'u').test(fold2(s));
  };
  const fold2 = s => s.toUpperCase().replace(/Ё/g, 'Е').replace(/Й/g, 'И');
  const esc = c => c.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&');

  /* күн мен уақыт */
  const pad = (n, k = 2) => String(n).padStart(k, '0');
  function date(v) {
    if (v === null) return null;
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{1,2})(?::(\d{1,2}))?)?/.exec(text(v)); if (!m) return null;
    const [y, mo, d, h, mi, s] = m.slice(1).map(x => Number(x || 0));
    const u = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
    if (u.getUTCMonth() !== mo - 1 || u.getUTCDate() !== d) return null;
    u.hasTime = m[4] !== undefined; return u;
  }
  const showDate = u => u.getUTCFullYear() + '-' + pad(u.getUTCMonth() + 1) + '-' + pad(u.getUTCDate());
  const showTime = u => pad(u.getUTCHours()) + ':' + pad(u.getUTCMinutes()) + ':' + pad(u.getUTCSeconds());
  const showStamp = u => showDate(u) + ' ' + showTime(u);
  const MONTHS = 'January February March April May June July August September October November December'.split(' ');
  const DAYS = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' ');
  function shift(u, n, unit) {
    const r = new Date(u), day = r.getUTCDate();
    if (unit === 'YEAR' || unit === 'MONTH') {
      r.setUTCDate(1); r.setUTCMonth(r.getUTCMonth() + n * (unit === 'YEAR' ? 12 : 1));
      r.setUTCDate(Math.min(day, new Date(Date.UTC(r.getUTCFullYear(), r.getUTCMonth() + 1, 0)).getUTCDate()));
    } else r.setTime(r.getTime() + n * { DAY: 864e5, WEEK: 6048e5, HOUR: 36e5, MINUTE: 6e4, SECOND: 1e3 }[unit]);
    r.hasTime = u.hasTime || ['HOUR', 'MINUTE', 'SECOND'].includes(unit); return r;
  }
  function roundFn(v, d) {
    v = numeric(v); if (v === null || d === null) return null; const n = Math.trunc(num(d));
    if (n < 0) { const k = 10 ** -n; return Math.sign(raw(v)) * Math.round(Math.abs(raw(v)) / k) * k; }
    if (typeof v === 'number') return v;
    if (v instanceof Dbl) return new Dbl(roundTo(v.v, n));
    const s = Math.min(n, v.s); return s ? new Dec(roundTo(v.v, s), s) : roundTo(v.v, 0);
  }
  const str1 = fn => a => a.some(x => x === null) ? null : fn(...a.map(x => text(x)));
  const dt = fn => ([v]) => { const u = date(v); return u ? fn(u) : null; };
  const chars = s => Array.from(s);
  const FN = {
    CONCAT: [1, 99, str1((...s) => s.join(''))],
    CONCAT_WS: [2, 99, ([sep, ...a]) => sep === null ? null : a.filter(x => x !== null).map(text).join(text(sep))],
    UPPER: [1, 1, str1(s => s.toUpperCase())], UCASE: [1, 1, str1(s => s.toUpperCase())],
    LOWER: [1, 1, str1(s => s.toLowerCase())], LCASE: [1, 1, str1(s => s.toLowerCase())],
    CHAR_LENGTH: [1, 1, str1(s => chars(s).length)], CHARACTER_LENGTH: [1, 1, str1(s => chars(s).length)],
    LENGTH: [1, 1, str1(s => new TextEncoder().encode(s).length)],
    LEFT: [2, 2, str1((s, n) => chars(s).slice(0, Math.max(0, num(n))).join(''))],
    RIGHT: [2, 2, str1((s, n) => { const c = chars(s); return c.slice(Math.max(0, c.length - Math.max(0, num(n)))).join(''); })],
    SUBSTRING: [2, 3, str1((s, from, len) => { const c = chars(s); let i = num(from); if (i === 0) return ''; i = i > 0 ? i - 1 : c.length + i; if (i < 0) return ''; return c.slice(i, len === undefined ? undefined : i + Math.max(0, num(len))).join(''); })],
    TRIM: [1, 1, str1(s => s.replace(/^ +| +$/g, ''))], LTRIM: [1, 1, str1(s => s.replace(/^ +/, ''))], RTRIM: [1, 1, str1(s => s.replace(/ +$/, ''))],
    REPLACE: [3, 3, str1((s, a, b) => a === '' ? s : s.split(a).join(b))],
    SUBSTRING_INDEX: [3, 3, str1((s, d, n) => { const a = s.split(d), k = num(n); return k > 0 ? a.slice(0, k).join(d) : k < 0 ? a.slice(k).join(d) : ''; })],
    REVERSE: [1, 1, str1(s => chars(s).reverse().join(''))],
    REPEAT: [2, 2, str1((s, n) => s.repeat(Math.max(0, num(n))))],
    LPAD: [3, 3, str1((s, n, f) => { const c = chars(s), k = num(n); return c.length >= k ? c.slice(0, k).join('') : chars(f.repeat(k)).slice(0, k - c.length).join('') + s; })],
    RPAD: [3, 3, str1((s, n, f) => { const c = chars(s), k = num(n); return c.length >= k ? c.slice(0, k).join('') : s + chars(f.repeat(k)).slice(0, k - c.length).join(''); })],
    LOCATE: [2, 2, str1((a, s) => fold2(s).indexOf(fold2(a)) + 1)], INSTR: [2, 2, str1((s, a) => fold2(s).indexOf(fold2(a)) + 1)],
    ROUND: [1, 2, ([v, d = 0]) => roundFn(v, d)],
    CEIL: [1, 1, ([v]) => v === null ? null : Math.ceil(num(v))], CEILING: [1, 1, ([v]) => v === null ? null : Math.ceil(num(v))],
    FLOOR: [1, 1, ([v]) => v === null ? null : Math.floor(num(v))],
    ABS: [1, 1, ([v]) => { v = numeric(v); return v === null ? null : typeof v === 'number' ? Math.abs(v) : v instanceof Dec ? new Dec(Math.abs(v.v), v.s) : new Dbl(Math.abs(v.v)); }],
    MOD: [2, 2, ([a, b]) => arith('%', a, b)],
    POWER: [2, 2, ([a, b]) => a === null || b === null ? null : new Dbl(num(a) ** num(b))], POW: [2, 2, ([a, b]) => a === null || b === null ? null : new Dbl(num(a) ** num(b))],
    SQRT: [1, 1, ([v]) => v === null || num(v) < 0 ? null : new Dbl(Math.sqrt(num(v)))],
    FORMAT: [2, 2, ([v, d]) => v === null ? null : fixed(num(v), num(d)).replace(/\B(?=(\d{3})+(?!\d))(?<!\.\d*)/g, ',')],
    GREATEST: [2, 99, a => a.includes(null) ? null : a.reduce((x, y) => compare(y, x) > 0 ? y : x)],
    LEAST: [2, 99, a => a.includes(null) ? null : a.reduce((x, y) => compare(y, x) < 0 ? y : x)],
    IF: [3, 3, ([c, a, b]) => truth(c) ? a : b],
    IFNULL: [2, 2, ([a, b]) => a === null ? b : a],
    NULLIF: [2, 2, ([a, b]) => a !== null && b !== null && compare(a, b) === 0 ? null : a],
    COALESCE: [1, 99, a => a.find(x => x !== null) ?? null],
    YEAR: [1, 1, dt(u => u.getUTCFullYear())], MONTH: [1, 1, dt(u => u.getUTCMonth() + 1)], DAY: [1, 1, dt(u => u.getUTCDate())], DAYOFMONTH: [1, 1, dt(u => u.getUTCDate())],
    HOUR: [1, 1, dt(u => u.getUTCHours())], MINUTE: [1, 1, dt(u => u.getUTCMinutes())],
    DATE: [1, 1, dt(showDate)], MONTHNAME: [1, 1, dt(u => MONTHS[u.getUTCMonth()])], DAYNAME: [1, 1, dt(u => DAYS[u.getUTCDay()])],
    DAYOFWEEK: [1, 1, dt(u => u.getUTCDay() + 1)], WEEKDAY: [1, 1, dt(u => (u.getUTCDay() + 6) % 7)],
    LAST_DAY: [1, 1, dt(u => showDate(new Date(Date.UTC(u.getUTCFullYear(), u.getUTCMonth() + 1, 0))))],
    DATEDIFF: [2, 2, ([a, b]) => { const x = date(a), y = date(b); return x && y ? Math.floor(x / 864e5) - Math.floor(y / 864e5) : null; }],
    DATE_FORMAT: [2, 2, ([v, f]) => {
      const u = date(v); if (!u || f === null) return null;
      return f.replace(/%(.)/g, (_, c) => ({ Y: u.getUTCFullYear(), y: pad(u.getUTCFullYear() % 100), m: pad(u.getUTCMonth() + 1), c: u.getUTCMonth() + 1, d: pad(u.getUTCDate()), e: u.getUTCDate(), H: pad(u.getUTCHours()), i: pad(u.getUTCMinutes()), s: pad(u.getUTCSeconds()), S: pad(u.getUTCSeconds()), M: MONTHS[u.getUTCMonth()], W: DAYS[u.getUTCDay()], '%': '%' })[c] ?? c);
    }]
  };
  FN.SUBSTR = FN.MID = FN.SUBSTRING;

  /* ---------- Орындау ---------- */
  const RANGE = { tinyint: 127, smallint: 32767, mediumint: 8388607, int: 2147483647, bigint: Number.MAX_SAFE_INTEGER, bool: 127 };
  const isText = b => ['varchar', 'char', 'text', 'longtext', 'enum'].includes(b);
  function typeName(ty) {
    const b = ty.base, u = ty.unsigned ? ' unsigned' : '';
    if (b === 'bool') return 'tinyint(1)';
    if (b in RANGE) return b + '(' + (ty.len ?? ({ tinyint: 4, smallint: 6, mediumint: 9, int: 11, bigint: 20 }[b] - (ty.unsigned ? 1 : 0))) + ')' + u;
    if (b === 'decimal') return 'decimal(' + ty.len + ',' + ty.dec + ')' + u;
    if (b === 'varchar' || b === 'char') return b + '(' + ty.len + ')';
    if (b === 'enum') return 'enum(' + ty.values.map(v => "'" + v + "'").join(',') + ')';
    if (b === 'year') return 'year(4)';
    return b;
  }

  class Database {
    constructor(opt = {}) {
      this.now = opt.now || null; this.dbs = new Map([['information_schema', new Map()]]); this.db = null; this.saved = null; this.lastId = 0; this.warnings = [];
      if (opt.setup) for (const r of this.run(opt.setup)) if (r.type === 'error') throw new Error(r.message + '\n' + r.sql);
    }
    /* Бірнеше нұсқау. Бірінші қатеде тоқтайды, phpMyAdmin сияқты */
    run(sql) {
      const out = [];
      for (const one of split(sql)) {
        const r = this.exec(one); out.push({ ...r, sql: one }); if (r.type === 'error') break;
      }
      return out;
    }
    exec(sql) {
      this.warnings = [];
      try { return { ...this.statement(parser(sql)()), warnings: this.warnings }; } catch (e) {
        if (e instanceof SqlError) return { type: 'error', code: e.code, message: e.message };
        if (e instanceof RangeError) return { type: 'error', code: 1105, message: 'Unknown error' };
        throw e;
      }
    }
    clone(tables) { return new Map([...tables].map(([k, t]) => [k, t.view ? t : { ...t, cols: t.cols.map(c => ({ ...c })), rows: t.rows.map(r => [...r]), uniq: t.uniq.map(u => ({ ...u })), fks: t.fks.map(f => ({ ...f })), idx: t.idx.map(i => ({ ...i })), checks: [...t.checks] }])); }
    get tables() { if (!this.db) fail(1046, 'No database selected'); return this.dbs.get(this.db); }
    clock() { if (this.now) return new Date(this.now.replace(' ', 'T') + 'Z'); const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4); }
    table(ref, any) {
      const name = ref.name ?? ref, where = ref.db ? this.dbs.get(ref.db) : this.tables;
      if (!where) fail(1049, "Unknown database '" + ref.db + "'");
      const t = where.get(name.toLowerCase()); if (!t || (t.view && !any)) fail(1146, "Table '" + (ref.db || this.db) + '.' + name + "' doesn't exist");
      return t;
    }
    /* Қатаң режимде ескерту қатеге айналады */
    note(message, code) { if (this.strict) fail(code, message); this.warnings.push(message); }
    ok(affected = 0, extra = {}) { return { type: 'ok', affected, ...extra }; }
    commitImplicit() { this.saved = null; }
    statement(s) {
      switch (s.k) {
        case 'select': case 'union': return this.output(this.select(s, null));
        case 'createdb': this.commitImplicit(); if (this.dbs.has(s.name.toLowerCase())) { if (!s.soft) fail(1007, "Can't create database '" + s.name + "'; database exists"); this.warnings.push("Can't create database '" + s.name + "'; database exists"); return this.ok(0, { what: 'exists' }); } this.dbs.set(s.name.toLowerCase(), new Map()); return this.ok(1, { what: 'db' });
        case 'dropdb': { const n = s.name.toLowerCase(), d = this.dbs.get(n); if (!d) { if (s.soft) return this.ok(0); fail(1008, "Can't drop database '" + s.name + "'; database doesn't exist"); } this.dbs.delete(n); if (this.db === n) this.db = null; return this.ok(d.size, { what: 'dropped' }); }
        case 'use': if (!this.dbs.has(s.name.toLowerCase())) fail(1049, "Unknown database '" + s.name + "'"); this.db = s.name.toLowerCase(); return this.ok(0, { what: 'use', name: s.name });
        case 'showdbs': return { type: 'rows', cols: ['Database' + (s.like === null ? '' : ' (' + s.like + ')')], num: [false], rows: [...this.dbs.keys()].sort().filter(x => s.like === null || like(x, s.like)).map(x => [x]) };
        case 'showtables': return { type: 'rows', cols: ['Tables_in_' + this.db], num: [false], rows: [...this.tables.values()].map(t => [t.name]).sort((a, b) => a[0] < b[0] ? -1 : 1) };
        case 'desc': return this.describe(this.table(s.table, true));
        case 'showindex': return this.showIndex(this.table(s.table));
        case 'createtable': return this.createTable(s);
        case 'droptable': {
          this.commitImplicit();
          for (const n of s.names) { const t = this.tables.get(n.toLowerCase()); if (!t || t.view) { if (s.soft) { this.warnings.push("Unknown table '" + this.db + '.' + n + "'"); continue; } fail(1051, "Unknown table '" + this.db + '.' + n + "'"); }
            if ([...this.tables.values()].some(o => !o.view && o !== t && !s.names.some(x => x.toLowerCase() === o.name.toLowerCase()) && o.fks.some(f => f.table.toLowerCase() === t.name.toLowerCase()))) fail(1451, 'Cannot delete or update a parent row: a foreign key constraint fails');
          }
          for (const n of s.names) this.tables.delete(n.toLowerCase());
          return this.ok(0, { what: 'dropped' });
        }
        case 'truncate': { this.commitImplicit(); const t = this.table(s.table); const ch = this.child(t)[0]; if (ch) fail(1701, 'Cannot truncate a table referenced in a foreign key constraint (`' + this.db + '`.`' + ch.t.name + '`, CONSTRAINT `' + ch.f.name + '` FOREIGN KEY (`' + ch.f.cols[0] + '`) REFERENCES `' + this.db + '`.`' + t.name + '` (`' + ch.f.refs[0] + '`))'); t.rows = []; t.next = 1; return this.ok(0); }
        case 'alter': return this.alter(s);
        case 'createview': { const old = this.tables.get(s.name.toLowerCase()); if (old && !(s.orReplace && old.view)) fail(1050, "Table '" + s.name + "' already exists"); this.select(s.s, null); this.tables.set(s.name.toLowerCase(), { name: s.name, view: s.s }); return this.ok(0); }
        case 'dropview': if (!this.tables.get(s.name.toLowerCase())?.view) { if (s.soft) return this.ok(0); fail(4092, "Unknown VIEW: '" + this.db + '.' + s.name + "'"); } this.tables.delete(s.name.toLowerCase()); return this.ok(0);
        case 'createindex': return this.addConstraint(this.table(s.table), { c: s.uniq ? 'unique' : 'index', name: s.name, cols: s.cols }), this.ok(0);
        case 'dropindex': return this.dropIndex(this.table(s.table), s.name), this.ok(0);
        case 'insert': return this.insert(s);
        case 'update': return this.atomic(() => this.update(s));
        case 'delete': return this.atomic(() => this.remove(s));
        case 'begin': this.saved = this.db && this.clone(this.tables); this.savedDb = this.db; return this.ok(0, { what: 'begin' });
        case 'commit': this.saved = null; return this.ok(0, { what: 'commit' });
        case 'rollback': if (this.saved) { for (const [k, t] of this.saved) if (!t.view) { const live = this.dbs.get(this.savedDb).get(k); if (live) t.next = live.next; } this.dbs.set(this.savedDb, this.saved); this.saved = null; } return this.ok(0, { what: 'rollback' });
        case 'set': if (s.words.some(w => /^sql_mode$/i.test(w))) this.strict = s.words.some(w => /STRICT/i.test(w)); return this.ok(0);
        case 'explain': fail(1105, 'EXPLAIN тек XAMPP ішінде жұмыс істейді');
        default: fail(1105, 'Бұл нұсқау жаттықтырғышта жоқ: ' + s.k);
      }
    }
    /* Қате шықса, нұсқаудың бәрі кері қайтады */
    atomic(fn) { const before = this.clone(this.tables); try { return fn(); } catch (e) { for (const [k, t] of before) if (!t.view) this.tables.get(k).rows = t.rows; throw e; } }
    output(r) {
      return { type: 'rows', cols: r.cols.map(c => c.name), num: r.cols.map((c, i) => r.rows.some(x => isNum(x[i])) && r.rows.every(x => x[i] === null || isNum(x[i]))), rows: r.rows.map(x => x.map(text)) };
    }

    /* --- құрылым --- */
    createTable(s) {
      this.commitImplicit();
      const key = s.table.name.toLowerCase(), name = s.table.name;
      if (this.tables.has(key)) { if (s.soft) { this.warnings.push("Table '" + name + "' already exists"); return this.ok(0, { what: 'exists' }); } fail(1050, "Table '" + name + "' already exists"); }
      const t = { name, cols: [], rows: [], pk: null, uniq: [], fks: [], idx: [], checks: [], next: s.start || 1 };
      if (s.like) { const o = this.table(s.like); Object.assign(t, { cols: o.cols.map(c => ({ ...c })), pk: o.pk, uniq: [...o.uniq], idx: [...o.idx], checks: [...o.checks] }); this.tables.set(key, t); return this.ok(0, { what: 'table' }); }
      if (s.as) { const r = this.select(s.as, null); t.cols = r.cols.map(c => ({ name: c.name, ty: c.ty || { base: 'varchar', len: 255 }, notnull: false })); t.rows = r.rows; this.tables.set(key, t); return this.ok(r.rows.length); }
      for (const c of s.cols) this.addColumn(t, c);
      if (!t.cols.length) fail(1113, 'A table must have at least 1 column');
      for (const c of s.cons) this.addConstraint(t, c);
      const auto = t.cols.filter(c => c.auto);
      if (auto.length > 1 || (auto.length && !this.keyed(t, auto[0].name))) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
      this.tables.set(key, t); return this.ok(0, { what: 'table' });
    }
    keyed(t, name) { const n = name.toLowerCase(); return [t.pk, ...t.uniq.map(u => u.cols), ...t.idx.map(u => u.cols)].some(k => k && k[0].toLowerCase() === n); }
    at(t, name, clause) { const i = t.cols.findIndex(c => c.name.toLowerCase() === name.toLowerCase()); if (i < 0) clause === 'key' ? fail(1072, "Key column '" + name + "' doesn't exist in table") : fail(1054, "Unknown column '" + name + "' in '" + (clause || t.name) + "'"); return i; }
    addColumn(t, c, at = t.cols.length) {
      if (t.cols.some(x => x.name.toLowerCase() === c.name.toLowerCase())) fail(1060, "Duplicate column name '" + c.name + "'");
      const col = { name: c.name, ty: c.ty, notnull: c.notnull || !!c.pk, auto: c.auto, def: undefined, now: false };
      this.setDefault(col, c.def);
      if (c.pk && t.pk) fail(1068, 'Multiple primary key defined');
      t.cols.splice(at, 0, col);
      if (c.pk) t.pk = [c.name];
      if (c.unique) this.addConstraint(t, { c: 'unique', cols: [c.name] });
      if (c.check) t.checks.push({ name: t.name + '.' + c.name, e: c.check });
      return col;
    }
    setDefault(col, def) {
      col.def = undefined; col.now = false; if (def === undefined) return;
      if (def.k === 'fn' && def.name === 'NOW') { col.now = true; return; }
      const v = this.ev(def, null), n = this.warnings.length;
      if (v !== null) { this.store(col, v); if (this.warnings.length > n) { this.warnings.length = n; fail(1067, "Invalid default value for '" + col.name + "'"); } }
      if (v === null && col.notnull) fail(1067, "Invalid default value for '" + col.name + "'");
      col.def = v === null ? null : this.store(col, v);
    }
    addConstraint(t, c) {
      if (c.cols) c.cols = c.cols.map(n => t.cols[this.at(t, n, 'key')].name);
      if (c.c === 'pk') {
        if (t.pk) fail(1068, 'Multiple primary key defined');
        this.checkDup(t, c.cols, 'PRIMARY'); t.pk = c.cols; for (const n of c.cols) t.cols[this.at(t, n)].notnull = true;
      } else if (c.c === 'unique') {
        const name = this.keyName(t, c); this.checkDup(t, c.cols, name); t.uniq.push({ name, cols: c.cols });
      } else if (c.c === 'index') t.idx.push({ name: this.keyName(t, c), cols: c.cols });
      else if (c.c === 'check') {
        const k = { name: c.name || 'CONSTRAINT_' + (t.checks.filter(x => /^CONSTRAINT_/.test(x.name)).length + 1), e: c.e };
        for (const row of t.rows) if (truth(this.ev(k.e, this.scope(t, row))) === false) this.checkFail(t, k); t.checks.push(k);
      } else if (c.c === 'fk') {
        const same = this.tables.get(c.table.toLowerCase()), parent = same || (c.table.toLowerCase() === t.name.toLowerCase() ? t : null);
        const wrong = () => fail(1005, "Can't create table `" + this.db + '`.`' + t.name + '` (errno: 150 "Foreign key constraint is incorrectly formed")');
        if (!parent || parent.view) wrong();
        c.refs.forEach((r, i) => { const pc = parent.cols.find(x => x.name.toLowerCase() === r.toLowerCase()); const cc = t.cols[this.at(t, c.cols[i])]; if (!pc || !this.keyed(parent, r) || pc.ty.base !== cc.ty.base || !!pc.ty.unsigned !== !!cc.ty.unsigned || (c.del === 'SET NULL' && cc.notnull)) wrong(); });
        const f = { name: c.name || t.name + '_ibfk_' + (t.fks.length + 1), cols: c.cols, table: parent.name, refs: c.refs, del: c.del, upd: c.upd };
        for (const row of t.rows) this.checkParent(t, row, f);
        t.fks.push(f); if (!this.keyed(t, c.cols[0])) t.idx.push({ name: c.name || c.cols[0], cols: c.cols, fk: true });
      }
    }
    keyName(t, c) {
      const all = [...t.uniq, ...t.idx].map(k => k.name.toLowerCase());
      if (c.name) { if (all.includes(c.name.toLowerCase())) fail(1061, "Duplicate key name '" + c.name + "'"); return c.name; }
      let n = c.cols[0], i = 2; while (all.includes(n.toLowerCase())) n = c.cols[0] + '_' + i++; return n;
    }
    checkDup(t, cols, name) {
      const seen = new Set();
      for (const r of t.rows) { const vs = cols.map(n => r[this.at(t, n)]); if (vs.includes(null)) continue; const k = vs.map(v => fold(text(v))).join('\u0001'); if (seen.has(k)) fail(1062, "Duplicate entry '" + vs.map(text).join('-') + "' for key '" + name + "'"); seen.add(k); }
    }
    dropIndex(t, name) {
      const n = name.toLowerCase(), i = t.idx.findIndex(x => x.name.toLowerCase() === n), u = t.uniq.findIndex(x => x.name.toLowerCase() === n);
      if (i < 0 && u < 0) fail(1091, "Can't DROP INDEX `" + name + '`; check that it exists');
      if (i >= 0) { if (t.fks.some(f => f.cols[0] === t.idx[i].cols[0])) fail(1553, "Cannot drop index '" + name + "': needed in a foreign key constraint"); t.idx.splice(i, 1); } else t.uniq.splice(u, 1);
    }
    alter(s) {
      this.commitImplicit();
      const t = this.table(s.table); let affected = 0;
      const work = this.clone(this.tables).get(t.name.toLowerCase());
      for (const a of s.acts) {
        const w = work;
        if (a.a === 'add') {
          if (a.col.auto && !a.col.pk && !a.col.unique) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
          const at = a.first ? 0 : a.after ? this.at(w, a.after) + 1 : w.cols.length, uniq = a.col.unique && !a.col.auto;
          const col = this.addColumn(w, { ...a.col, unique: a.col.auto && a.col.unique }, at);
          w.rows.forEach(r => r.splice(at, 0, col.auto ? w.next++ : col.now ? this.store(col, showStamp(this.clock())) : col.def !== undefined ? col.def : col.notnull ? this.zero(col) : null));
          if (uniq) this.addConstraint(w, { c: 'unique', cols: [col.name] });
        } else if (a.a === 'drop') {
          const i = w.cols.findIndex(c => c.name.toLowerCase() === a.name.toLowerCase());
          if (i < 0) { if (a.soft) continue; fail(1091, "Can't DROP COLUMN `" + a.name + '`; check that it exists'); }
          if (w.cols.length === 1) fail(1090, "You can't delete all columns with ALTER TABLE; use DROP TABLE instead");
          const f = w.fks.find(x => x.cols.some(c => c.toLowerCase() === a.name.toLowerCase()));
          if (f) fail(1553, "Cannot drop index '" + (w.idx.find(x => x.cols[0] === f.cols[0])?.name || f.name) + "': needed in a foreign key constraint");
          w.cols.splice(i, 1); w.rows.forEach(r => r.splice(i, 1));
          const cut = k => ({ ...k, cols: k.cols.filter(c => c.toLowerCase() !== a.name.toLowerCase()) });
          w.uniq = w.uniq.map(cut).filter(k => k.cols.length); w.idx = w.idx.map(cut).filter(k => k.cols.length);
          if (w.pk) { w.pk = w.pk.filter(c => c.toLowerCase() !== a.name.toLowerCase()); if (!w.pk.length) w.pk = null; }
          w.checks = w.checks.filter(c => c.name !== w.name + '.' + a.name);
        } else if (a.a === 'change') {
          const i = w.cols.findIndex(c => c.name.toLowerCase() === a.from.toLowerCase());
          if (i < 0) fail(1054, "Unknown column '" + a.from + "' in '" + w.name + "'");
          const old = w.cols[i], c = a.col;
          if (c.name.toLowerCase() !== old.name.toLowerCase() && w.cols.some(x => x.name.toLowerCase() === c.name.toLowerCase())) fail(1060, "Duplicate column name '" + c.name + "'");
          const col = { name: c.name, ty: c.ty, notnull: c.notnull || !!w.pk?.includes(old.name), auto: c.auto, def: undefined, now: false }; this.setDefault(col, c.def);
          if (c.pk) { if (w.pk) fail(1068, 'Multiple primary key defined'); w.pk = [col.name]; col.notnull = true; }
          if (col.auto && !this.keyed(w, old.name) && !c.pk) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key');
          w.cols[i] = col; const ren = l => l.map(x => x === old.name ? col.name : x);
          if (w.pk) w.pk = ren(w.pk); for (const k of [...w.uniq, ...w.idx, ...w.fks]) k.cols = ren(k.cols);
          const changed = typeName(old.ty) !== typeName(col.ty) || old.notnull !== col.notnull;
          const quiet = this.warnings.length; this.storing = w.name;
          w.rows.forEach((r, n) => { r[i] = r[i] === null ? (col.notnull ? (this.warnings.push("Data truncated for column '" + col.name + "' at row " + (n + 1)), this.zero(col)) : null) : this.store(col, r[i], n + 1); });
          if (this.warnings.length > quiet) affected = w.rows.length;
          const grows = old.ty.base === 'varchar' && col.ty.base === 'varchar' && col.ty.len >= old.ty.len && old.ty.len * 4 > 255 === col.ty.len * 4 > 255;
          if (changed && typeName(old.ty) !== typeName(col.ty) && !grows) affected = w.rows.length;
          if (c.unique) this.addConstraint(w, { c: 'unique', cols: [col.name] });
          if (a.first || a.after) { const to0 = w.cols.splice(i, 1)[0], j = a.first ? 0 : this.at(w, a.after) + 1; w.cols.splice(j, 0, to0); w.rows.forEach(r => { const v = r.splice(i, 1)[0]; r.splice(j, 0, v); }); }
        } else if (a.a === 'rename') {
          if (this.tables.has(a.to.toLowerCase())) fail(1050, "Table '" + a.to + "' already exists");
          this.tables.delete(t.name.toLowerCase()); for (const o of this.tables.values()) if (!o.view) o.fks.forEach(f => { if (f.table === t.name) f.table = a.to; }); w.name = a.to;
        } else if (a.a === 'addcon') { this.addConstraint(w, a.con); if (a.con.c === 'fk' || a.con.c === 'check') affected = w.rows.length; } else if (a.a === 'droppk') { if (!w.pk) fail(1091, "Can't DROP INDEX `PRIMARY`; check that it exists"); if (w.cols.some(c => c.auto)) fail(1075, 'Incorrect table definition; there can be only one auto column and it must be defined as a key'); w.pk = null; affected = w.rows.length; } else if (a.a === 'dropidx') this.dropIndex(w, a.name);
        else if (a.a === 'dropfk') { const i = w.fks.findIndex(f => f.name.toLowerCase() === a.name.toLowerCase()), k = w.checks.findIndex(f => f.name.toLowerCase() === a.name.toLowerCase()); if (i >= 0) w.fks.splice(i, 1); else if (k >= 0) w.checks.splice(k, 1); else fail(1091, "Can't DROP FOREIGN KEY `" + a.name + '`; check that it exists'); } else if (a.a === 'default') this.setDefault(w.cols[this.at(w, a.name)], a.def);
        else if (a.a === 'auto') w.next = Math.max(a.n, w.next);
      }
      this.tables.set(work.name.toLowerCase(), work);
      return this.ok(affected);
    }
    describe(t) {
      const cols = t.view ? this.select(t.view, null).cols.map(c => ({ name: c.name, ty: c.ty || { base: 'varchar', len: 255 }, notnull: false })) : t.cols;
      const key = n => t.view ? '' : t.pk?.includes(n) ? 'PRI' : t.uniq.some(u => u.cols.length === 1 && u.cols[0] === n) ? 'UNI' : [...t.idx, ...t.uniq].some(u => u.cols[0] === n) ? 'MUL' : '';
      return { type: 'rows', cols: ['Field', 'Type', 'Null', 'Key', 'Default', 'Extra'], num: Array(6).fill(false), rows: cols.map(c => [c.name, typeName(c.ty), c.notnull ? 'NO' : 'YES', key(c.name), c.now ? 'current_timestamp()' : c.def === undefined || c.def === null ? null : text(c.def), c.auto ? 'auto_increment' : '']) };
    }
    showIndex(t) {
      const list = [...(t.pk ? [{ name: 'PRIMARY', cols: t.pk, u: 1 }] : []), ...t.uniq.map(u => ({ ...u, u: 1 })), ...t.idx];
      return { type: 'rows', cols: ['Table', 'Non_unique', 'Key_name', 'Seq_in_index', 'Column_name'], num: [false, true, false, true, false], rows: list.flatMap(k => k.cols.map((c, i) => [t.name, k.u ? '0' : '1', k.name, String(i + 1), c])) };
    }

    /* --- мән сақтау: XAMPP қатаң емес режимде, сыймаған мән қиылып, ескерту шығады --- */
    zero(c) { const b = c.ty.base; return b === 'decimal' ? new Dec(0, c.ty.dec) : b === 'float' || b === 'double' ? new Dbl(0) : b in RANGE ? 0 : b === 'date' ? '0000-00-00' : b === 'datetime' || b === 'timestamp' ? '0000-00-00 00:00:00' : b === 'time' ? '00:00:00' : b === 'year' ? '0000' : b === 'enum' ? c.ty.values[0] : ''; }
    store(c, v, rowNo = 1) {
      if (v === null) return null;
      const b = c.ty.base, at = "' for column `" + this.db + '`.`' + this.storing + '`.`' + c.name + '` at row ' + rowNo, trunc = () => this.note("Data truncated for column '" + c.name + "' at row " + rowNo, 1265), out = () => this.note("Out of range value for column '" + c.name + "' at row " + rowNo, 1264);
      if (b in RANGE || b === 'decimal' || b === 'float' || b === 'double') {
        if (typeof v === 'string') { const m = /^\s*[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?\s*/i.exec(v); if (!m) this.note('Incorrect ' + (b in RANGE ? 'integer' : b) + " value: '" + v + at, 1366); else if (m[0] !== v) trunc(); }
        let x = num(v);
        if (b in RANGE) { x = roundTo(x, 0); const max = c.ty.unsigned ? RANGE[b] * 2 + 1 : RANGE[b], min = c.ty.unsigned ? 0 : -RANGE[b] - 1; if (x > max || x < min) { out(); x = x > max ? max : min; } return x || 0; }
        if (b === 'decimal') { const max = 10 ** (c.ty.len - c.ty.dec) - 10 ** -c.ty.dec; x = roundTo(x, c.ty.dec); if (Math.abs(x) > max) { out(); x = Math.sign(x) * max; } if (c.ty.unsigned && x < 0) { out(); x = 0; } return new Dec(x, c.ty.dec); }
        return new Dbl(b === 'float' ? Number(Math.fround(x).toPrecision(6)) : x);
      }
      const s = text(v);
      if (b === 'date' || b === 'datetime' || b === 'timestamp') {
        const loose = /^(\d{4})[./-](\d{1,2})[./-](\d{1,2})(.*)$/.exec(s.trim()), compact = /^(\d{4})(\d{2})(\d{2})$/.exec(s.trim());
        const u = date(loose ? loose[1] + '-' + loose[2] + '-' + loose[3] + loose[4] : compact ? compact.slice(1).join('-') : s);
        if (!u) { if (this.strict) fail(1292, 'Incorrect ' + (b === 'date' ? 'date' : 'datetime') + " value: '" + s + at); trunc(); return this.zero(c); }
        return b === 'date' ? showDate(u) : showStamp(u);
      }
      if (b === 'time') { const m = /^(\d{1,3}):(\d{2})(?::(\d{2}))?$/.exec(s); if (!m) { trunc(); return '00:00:00'; } return pad(m[1]) + ':' + m[2] + ':' + (m[3] || '00'); }
      if (b === 'year') { const n = Math.trunc(num(v)); if (n < 1901 || n > 2155) { out(); return '0000'; } return String(n); }
      if (b === 'enum') { const f = c.ty.values.find(x => fold(x) === fold(s)); if (f === undefined) { trunc(); return ''; } return f; }
      if (c.ty.len && chars(s).length > c.ty.len) { if (this.strict) fail(1406, "Data too long for column '" + c.name + "' at row " + rowNo); trunc(); return chars(s).slice(0, c.ty.len).join(''); }
      return b === 'char' ? s.replace(/ +$/, '') : s;
    }
    scope(t, row, as) { return { src: [{ as: (as || t.name), cols: t.cols, row }], up: null }; }
    checkFail(t, k) { fail(4025, 'CONSTRAINT `' + k.name + '` failed for `' + this.db + '`.`' + t.name + '`'); }
    fkText(t, f) { return '(`' + this.db + '`.`' + t.name + '`, CONSTRAINT `' + f.name + '` FOREIGN KEY (`' + f.cols.join('`, `') + '`) REFERENCES `' + f.table + '` (`' + f.refs.join('`, `') + '`)' + (f.del !== 'RESTRICT' ? ' ON DELETE ' + f.del : '') + (f.upd !== 'RESTRICT' ? ' ON UPDATE ' + f.upd : '') + ')'; }
    checkParent(t, row, f) {
      const vs = f.cols.map(c => row[this.at(t, c)]); if (vs.includes(null)) return;
      const parent = f.table.toLowerCase() === t.name.toLowerCase() ? t : this.tables.get(f.table.toLowerCase());
      if (!parent.rows.some(r => f.refs.every((c, i) => { const v = r[this.at(parent, c)]; return v !== null && compare(v, vs[i]) === 0; }))) fail(1452, 'Cannot add or update a child row: a foreign key constraint fails ' + this.fkText(t, f));
    }
    checkRow(t, row, skip) {
      for (const k of t.checks) if (truth(this.ev(k.e, this.scope(t, row))) === false) this.checkFail(t, k);
      for (const [name, cols] of [...(t.pk ? [['PRIMARY', t.pk]] : []), ...t.uniq.map(u => [u.name, u.cols])]) {
        const at = cols.map(c => this.at(t, c)), vs = at.map(i => row[i]); if (vs.includes(null)) continue;
        if (t.rows.some(r => r !== skip && at.every((i, k) => r[i] !== null && compare(r[i], vs[k]) === 0))) fail(1062, "Duplicate entry '" + vs.map(text).join('-') + "' for key '" + name + "'");
      }
    }
    insert(s) {
      const t = this.table(s.table); this.storing = t.name;
      const at = s.cols ? s.cols.map(n => this.at(t, n, 'field list')) : t.cols.map((_, i) => i);
      if (new Set(at).size !== at.length) { const d = at.find((x, i) => at.indexOf(x) !== i); fail(1110, "Column '" + t.cols[d].name + "' specified twice"); }
      const picked = s.s ? this.select(s.s, null) : null, rows = picked ? picked.rows : s.rows;
      if (picked && picked.cols.length !== at.length) fail(1136, "Column count doesn't match value count at row 1");
      if (!picked) s.rows.forEach((r, i) => { if (r.length !== at.length && !(r.length === 0 && !s.cols)) fail(1136, "Column count doesn't match value count at row " + (i + 1)); });
      const before = t.rows.length, next = t.next; let first = null, count = 0;
      try {
        rows.forEach((r, no) => {
          const row = t.cols.map(() => undefined);
          at.forEach((i, k) => {
            const c = t.cols[i]; if (!r.length) return;
            let v = picked ? r[k] : r[k].k === 'default' ? undefined : this.ev(r[k], { src: [{ as: t.name, cols: t.cols, row }], up: null }, 'field list');
            if (v === undefined) { row[i] = undefined; return; }
            if (v === null && c.notnull && !c.auto && !(c.ty.base === 'timestamp')) { if (rows.length === 1 && !picked) fail(1048, "Column '" + c.name + "' cannot be null"); this.warnings.push("Column '" + c.name + "' cannot be null"); v = this.zero(c); }
            row[i] = v === null ? null : this.store(c, v, no + 1);
          });
          t.cols.forEach((c, i) => {
            if (c.auto && (row[i] === undefined || row[i] === null || row[i] === 0)) { row[i] = t.next; first ??= t.next; }
            if (row[i] === undefined) { if (c.now) row[i] = this.store(c, showStamp(this.clock())); else if (c.def !== undefined) row[i] = c.def; else if (c.notnull) { const w = "Field '" + c.name + "' doesn't have a default value"; if (!this.warnings.includes(w)) this.note(w, 1364); row[i] = this.zero(c); } else row[i] = null; }
            if (c.auto) t.next = Math.max(t.next, row[i] + 1);
          });
          try { this.checkRow(t, row); for (const f of t.fks) this.checkParent(t, row, f); } catch (e) { if (s.ignore) { this.warnings.push(e.message); return; } throw e; }
          t.rows.push(row); count++;
        });
      } catch (e) { t.rows.length = before; throw e; }
      /* InnoDB жолдарды бастапқы кілт ретімен сақтайды */
      this.arrange(t);
      if (first !== null) this.lastId = first;
      return this.ok(count, { id: first });
    }
    arrange(t) { if (t.pk) { const at = t.pk.map(c => this.at(t, c)); t.rows.sort((a, b) => { for (const i of at) { const c = compare(a[i], b[i]); if (c) return c; } return 0; }); } }
    child(t) { return [...this.tables.values()].filter(o => !o.view).flatMap(o => o.fks.filter(f => f.table.toLowerCase() === t.name.toLowerCase()).map(f => ({ t: o, f }))).filter(x => x.t !== t); }
    chosen(s, t) {
      let rows = t.rows.filter(r => !s.where || truth(this.ev(s.where, this.scope(t, r, s.as), 'where clause')));
      if (!t.rows.length && s.where) this.probe(s.where, t, s.as);
      if (s.order) rows = this.sort(rows.map(r => ({ r, k: s.order.map(o => this.ev(o.e, this.scope(t, r, s.as), 'order clause')) })), s.order).map(x => x.r);
      return s.limit ? rows.slice(0, s.limit.n) : rows;
    }
    /* Бос кестеде де баған атының қатесі көрінсін */
    probe(e, t, as) { this.ev(e, this.scope(t, t.cols.map(() => null), as), 'where clause'); }
    childMove(t, old, fresh) {
      const all = [...this.child(t), ...t.fks.filter(f => f.table.toLowerCase() === t.name.toLowerCase()).map(f => ({ t, f }))];
      for (const { t: o, f } of all) {
        const vs = f.refs.map(c => old[this.at(t, c)]); if (vs.includes(null)) continue;
        if (fresh && f.refs.every((c, i) => compare(fresh[this.at(t, c)] ?? '', vs[i]) === 0)) continue;
        const at = f.cols.map(c => this.at(o, c)), hit = o.rows.filter(r => at.every((i, k) => r[i] !== null && compare(r[i], vs[k]) === 0));
        if (!hit.length) continue;
        const act = fresh ? f.upd : f.del;
        if (act === 'CASCADE') { if (fresh) hit.forEach(r => { const was = [...r]; at.forEach((i, k) => { r[i] = fresh[this.at(t, f.refs[k])]; }); this.childMove(o, was, r); }); else hit.forEach(r => { this.childMove(o, r, null); o.rows.splice(o.rows.indexOf(r), 1); }); } else if (act === 'SET NULL') hit.forEach(r => at.forEach(i => { r[i] = null; }));
        else fail(1451, 'Cannot delete or update a parent row: a foreign key constraint fails ' + this.fkText(o, f));
      }
    }
    update(s) {
      const t = this.table(s.table); this.storing = t.name; let changed = 0;
      const sets = s.sets.map(([n, e]) => [this.at(t, n, 'field list'), e]), rows = this.chosen(s, t);
      if (!t.rows.length) sets.forEach(([, e]) => e.k !== 'default' && this.probe(e, t, s.as));
      rows.forEach((r, no) => {
        const was = [...r], fresh = [...r];
        for (const [i, e] of sets) {
          const c = t.cols[i]; let v = e.k === 'default' ? (c.def ?? null) : this.ev(e, this.scope(t, fresh, s.as), 'field list');
          if (v === null && c.notnull) { this.warnings.push("Column '" + c.name + "' cannot be null"); fresh[i] = this.zero(c); } else fresh[i] = v === null ? null : this.store(c, v, no + 1);
        }
        if (fresh.every((v, i) => text(v) === text(was[i]))) return;
        this.checkRow(t, fresh, r); for (const f of t.fks) if (f.cols.some(c => text(fresh[this.at(t, c)]) !== text(was[this.at(t, c)]))) this.checkParent(t, fresh, f);
        this.childMove(t, was, fresh); fresh.forEach((v, i) => { r[i] = v; }); changed++;
      });
      this.arrange(t);
      return this.ok(changed, { matched: rows.length });
    }
    remove(s) { const t = this.table(s.table), rows = this.chosen(s, t); for (const r of rows) { this.childMove(t, r, null); const i = t.rows.indexOf(r); if (i >= 0) t.rows.splice(i, 1); } return this.ok(rows.length); }

    /* --- SELECT --- */
    source(f, up) {
      if (f.sub) { const r = this.select(f.sub, up); return { as: f.as, cols: r.cols, rows: r.rows }; }
      if (!f.db && this.db === null) fail(1046, 'No database selected');
      const t = this.table(f, true);
      if (t.view) { const r = this.select(t.view, null); return { as: f.as, cols: r.cols, rows: r.rows, name: t.name }; }
      return { as: f.as, cols: t.cols, rows: t.rows, name: t.name };
    }
    select(s, up, trace) {
      if (s.k === 'union') {
        const a = this.select(s.first, up); let rows = a.rows;
        const uniq = l => { const seen = new Set(); return l.filter(r => { const k = this.rowKey(r); return !seen.has(k) && seen.add(k); }); };
        for (const m of s.more) { const b = this.select(m.s, up); if (b.cols.length !== a.cols.length) fail(1222, 'The used SELECT statements have a different number of columns'); rows = rows.concat(b.rows); if (!m.all) rows = uniq(rows); }
        if (s.order) rows = this.sort(rows.map(r => ({ r, k: s.order.map(o => this.ev(o.e, { src: [{ as: '', cols: a.cols, row: r }], up }, 'order clause')) })), s.order, a.cols.length).map(x => x.r);
        if (s.limit) rows = rows.slice(s.limit.off, s.limit.off + s.limit.n);
        return { cols: a.cols, rows };
      }
      /* FROM және JOIN: әр жиын — кестелерден алынған жолдар тізімі */
      let srcs = [], sets = [[]];
      const snap = (step, extra) => trace && trace.push({ step, ...extra });
      if (s.from) {
        srcs = [this.source(s.from[0], up)]; sets = srcs[0].rows.map(r => [r]);
        snap('from', { srcs, sets, text: srcs[0].name || srcs[0].as });
        for (const f of s.from.slice(1)) {
          const right = this.source(f, up); if (srcs.some(x => x.as.toLowerCase() === right.as.toLowerCase())) fail(1066, "Not unique table/alias: '" + right.as + "'");
          const next = [...srcs, right], out = [], usedR = new Set();
          const cond = f.on || (f.using && f.using.map(c => ({ k: 'cmp', op: '=', a: { k: 'col', t: srcs.find(x => x.cols.some(y => y.name.toLowerCase() === c.toLowerCase()))?.as, c }, b: { k: 'col', t: right.as, c } })).reduce((a, b) => ({ k: 'and', a, b })));
          const test = row => !cond || truth(this.ev(cond, this.frame(next, row, up), 'on clause'));
          if (!sets.length || !right.rows.length) cond && this.ev(cond, this.frame(next, next.map(x => x.cols.map(() => null)), up), 'on clause');
          if (f.join === 'right') { right.rows.forEach(r => { const m = sets.filter(l => test([...l, r])); if (m.length) m.forEach(l => out.push([...l, r])); else out.push([...srcs.map(() => null), r]); }); } else for (const l of sets) {
            let hit = false;
            right.rows.forEach((r, i) => { if (test([...l, r])) { out.push([...l, r]); hit = true; usedR.add(i); } });
            if (!hit && f.join === 'left') out.push([...l, null]);
          }
          srcs = next; sets = out; snap('join', { srcs, sets, join: f.join, text: right.name || right.as });
        }
      }
      if (s.where) {
        if (this.hasAgg(s.where)) fail(1111, 'Invalid use of group function');
        if (!sets.length) this.ev(s.where, this.frame(srcs, srcs.map(x => x.cols.map(() => null)), up), 'where clause');
        const was = sets; sets = sets.filter(r => truth(this.ev(s.where, this.frame(srcs, r, up), 'where clause')));
        snap('where', { srcs, sets: was, keep: was.map(r => sets.includes(r)) });
      }
      /* * белгісін ашу */
      const items = s.items.flatMap(it => {
        if (!it.star) return [it];
        if (!srcs.length) fail(1096, 'No tables used');
        const from = it.t ? srcs.filter(x => x.as.toLowerCase() === it.t.toLowerCase()) : srcs; if (!from.length) fail(1051, "Unknown table '" + it.t + "'");
        return from.flatMap(x => x.cols.map(c => ({ e: { k: 'col', t: x.as, c: c.name }, name: c.name })));
      });
      const names = new Map(); items.forEach((it, i) => { const n = it.name.toLowerCase(); if (!names.has(n)) names.set(n, i); });
      const pos = e => e.k === 'lit' && typeof e.v === 'number' ? e.v - 1 : -1;
      const aggregated = !!s.group || items.some(it => this.hasAgg(it.e)) || (s.having && this.hasAgg(s.having)) || (s.order || []).some(o => this.hasAgg(o.e));
      let frames;
      if (aggregated) {
        const groups = new Map();
        if (s.group) {
          const keys = s.group.map(e => { const i = pos(e); if (i >= 0) { if (!items[i]) fail(1054, "Unknown column '" + (i + 1) + "' in 'group statement'"); return items[i].e; } if (e.k === 'col' && !e.t && !srcs.some(x => x.cols.some(c => c.name.toLowerCase() === e.c.toLowerCase())) && names.has(e.c.toLowerCase())) return items[names.get(e.c.toLowerCase())].e; if (this.hasAgg(e)) fail(1056, "Can't group on '" + e.name + "'"); return e; });
          if (keys.some(k => this.hasAgg(k))) fail(1056, "Can't group on aggregate");
          if (!sets.length) keys.forEach(k => this.ev(k, this.frame(srcs, srcs.map(x => x.cols.map(() => null)), up), 'group statement'));
          for (const r of sets) { const vs = keys.map(k => this.ev(k, this.frame(srcs, r, up), 'group statement')), k = this.rowKey(vs); if (!groups.has(k)) groups.set(k, { vs, rows: [] }); groups.get(k).rows.push(r); }
        } else groups.set('', { vs: [], rows: sets });
        let list = [...groups.values()];
        if (s.group) list = this.sort(list.map(g => ({ g, k: g.vs })), s.group.map(() => ({ desc: false }))).map(x => x.g);
        snap('group', { srcs, groups: list.map(g => ({ key: g.vs.map(text), rows: g.rows })), all: !s.group });
        frames = list.map(g => ({ ...this.frame(srcs, g.rows[0] || srcs.map(x => x.cols.map(() => null)), up), group: g.rows, srcs }));
      } else {
        frames = sets.map(r => this.frame(srcs, r, up));
        if (!frames.length && srcs.length) items.forEach(it => this.ev(it.e, this.frame(srcs, srcs.map(x => x.cols.map(() => null)), up), 'field list'));
      }
      const rowOf = f => items.map(it => this.ev(it.e, f, 'field list'));
      let rows = frames.map(f => { f.items = items; f.names = names; return { f, r: rowOf(f) }; });
      if (s.having) { const was = rows; rows = rows.filter(x => { x.f.values = x.r; return truth(this.ev(s.having, x.f, 'having clause')); }); snap('having', { rows: was.map(x => x.r), keep: was.map(x => rows.includes(x)), cols: items.map(i => i.name) }); }
      const cols = items.map(it => ({ name: it.name, ty: this.typeOf(it.e, srcs) }));
      snap('select', { cols: cols.map(c => c.name), rows: rows.map(x => x.r) });
      if (s.distinct) { const seen = new Set(); rows = rows.filter(x => { const k = this.rowKey(x.r); return !seen.has(k) && seen.add(k); }); snap('distinct', { cols: cols.map(c => c.name), rows: rows.map(x => x.r) }); }
      if (s.order) {
        const key = (x, o) => { const i = pos(o.e); if (i >= 0) { if (i >= items.length) fail(1054, "Unknown column '" + (i + 1) + "' in 'order clause'"); return x.r[i]; } if (o.e.k === 'col' && !o.e.t && names.has(o.e.c.toLowerCase())) return x.r[names.get(o.e.c.toLowerCase())]; x.f.values = x.r; return this.ev(o.e, x.f, 'order clause'); };
        if (!rows.length && srcs.length) { const f = { ...this.frame(srcs, srcs.map(x => x.cols.map(() => null)), up), group: aggregated ? [] : undefined, srcs, items, names, values: items.map(() => null) }; s.order.forEach(o => pos(o.e) < 0 && this.ev(o.e, f, 'order clause')); }
        rows = this.sort(rows.map(x => ({ x, k: s.order.map(o => key(x, o)) })), s.order).map(y => y.x);
        snap('order', { cols: cols.map(c => c.name), rows: rows.map(x => x.r) });
      }
      if (s.limit) { const was = rows; rows = rows.slice(s.limit.off, s.limit.off + s.limit.n); snap('limit', { cols: cols.map(c => c.name), rows: was.map(x => x.r), keep: was.map(x => rows.includes(x)) }); }
      return { cols, rows: rows.map(x => x.r) };
    }
    /* SELECT нұсқауының қадамдары: беттегі «Қадамдап орындау» көрінісі үшін */
    steps(sql) { const s = parser(split(sql)[0])(), trace = []; if (s.k !== 'select') fail(1105, 'Тек SELECT'); this.select(s, null, trace); return trace; }
    typeOf(e, srcs) { if (e.k === 'col') for (const x of srcs) if (!e.t || x.as.toLowerCase() === e.t.toLowerCase()) { const c = x.cols.find(c => c.name.toLowerCase() === e.c.toLowerCase()); if (c) return c.ty; } if (e.k === 'agg') return e.name === 'COUNT' ? { base: 'bigint' } : e.name === 'MIN' || e.name === 'MAX' ? this.typeOf(e.args[0], srcs) : { base: 'decimal', len: 14, dec: e.name === 'AVG' ? 4 : 0 }; return null; }
    rowKey(r) { return r.map(v => v === null ? '\u0000' : isNum(v) ? String(raw(v)) : fold(v)).join('\u0001'); }
    sort(list, order) { return list.map((x, i) => ({ x, i })).sort((a, b) => { for (let j = 0; j < order.length; j++) { const p = a.x.k[j], q = b.x.k[j]; const c = p === null ? (q === null ? 0 : -1) : q === null ? 1 : compare(p, q); if (c) return order[j].desc ? -c : c; } return a.i - b.i; }).map(y => y.x); }
    frame(srcs, rows, up) { return { src: srcs.map((x, i) => ({ as: x.as, cols: x.cols, row: rows[i] })), up }; }
    hasAgg(e) {
      if (!e || typeof e !== 'object') return false;
      if (e.k === 'agg') return true; if (e.k === 'sub' || e.k === 'exists') return false;
      if (e.k === 'insub' || e.k === 'quant') return this.hasAgg(e.a);
      return Object.values(e).some(v => Array.isArray(v) ? v.some(x => Array.isArray(x) ? x.some(y => this.hasAgg(y)) : this.hasAgg(x)) : typeof v === 'object' && v !== null && this.hasAgg(v));
    }
    col(e, f, clause) {
      const name = e.c.toLowerCase(), t = e.t?.toLowerCase();
      for (let s = f; s; s = s.up) {
        const found = [];
        for (const x of s.src) { if (t && x.as.toLowerCase() !== t) continue; const i = x.cols.findIndex(c => c.name.toLowerCase() === name); if (i >= 0) found.push(x.row ? x.row[i] : null); }
        if (!t && s.values && s.names?.has(name) && (clause === 'having clause' || clause === 'order clause')) return s.values[s.names.get(name)];
        if (found.length > 1) fail(1052, "Column '" + e.c + "' in " + clause + ' is ambiguous');
        if (found.length) return found[0] === undefined ? null : found[0];
      }
      fail(1054, "Unknown column '" + (e.t ? e.t + '.' : '') + e.c + "' in '" + clause + "'");
    }
    agg(e, f, clause) {
      if (!f || !f.group) fail(1111, 'Invalid use of group function');
      const rowFrame = r => ({ ...this.frame(f.srcs, r, f.up) });
      if (!f.group.length && e.args && f.srcs.length) e.args.forEach(a => this.ev(a, rowFrame(f.srcs.map(x => x.cols.map(() => null))), clause));
      if (e.star) return f.group.length;
      let list = f.group.map(r => ({ r, v: e.args.map(a => this.ev(a, rowFrame(r), clause)) })).filter(x => !x.v.includes(null));
      if (e.distinct) { const seen = new Set(); list = list.filter(x => { const k = this.rowKey(x.v); return !seen.has(k) && seen.add(k); }); }
      if (e.name === 'COUNT') return list.length;
      if (!list.length) return null;
      if (e.name === 'GROUP_CONCAT') { if (e.order) list = this.sort(list.map(x => ({ ...x, k: e.order.map(o => this.ev(o.e, rowFrame(x.r), clause)) })), e.order); return list.map(x => x.v.map(text).join('')).join(e.sep); }
      const vs = list.map(x => x.v[0]);
      if (e.name === 'MIN') return vs.reduce((a, b) => compare(b, a) < 0 ? b : a);
      if (e.name === 'MAX') return vs.reduce((a, b) => compare(b, a) > 0 ? b : a);
      const sum = vs.map(numeric).reduce((a, b) => arith('+', a, b));
      if (e.name === 'SUM') return sum;
      return sum instanceof Dbl ? new Dbl(sum.v / vs.length) : ratio(raw(sum) / vs.length, scale(sum) + 4);
    }
    ev(e, f, clause = 'field list') {
      const go = x => this.ev(x, f, clause);
      switch (e.k) {
        case 'lit': return e.v;
        case 'col': return this.col(e, f, clause);
        case 'agg': return this.agg(e, f, clause);
        case 'and': { const a = truth(go(e.a)), b = truth(go(e.b)); return a === false || b === false ? 0 : a === null || b === null ? null : 1; }
        case 'or': { const a = truth(go(e.a)), b = truth(go(e.b)); return a || b ? 1 : a === null || b === null ? null : 0; }
        case 'xor': { const a = truth(go(e.a)), b = truth(go(e.b)); return a === null || b === null ? null : bool(a !== b); }
        case 'not': { const a = truth(go(e.a)); return a === null ? null : bool(!a); }
        case 'cmp': { const a = go(e.a), b = go(e.b); if (e.op === '<=>') return bool(a === null || b === null ? a === b : compare(a, b) === 0); return this.cmp(e.op, a, b); }
        case 'isnull': return bool((go(e.a) === null) !== !!e.n);
        case 'istrue': return bool((truth(go(e.a)) === true) !== !!e.n);
        case 'in': { const a = go(e.a); return this.inList(a, e.l.map(go), e.n); }
        case 'insub': { const a = go(e.a), r = this.select(e.s, f); if (r.cols.length !== 1) fail(1241, 'Operand should contain 1 column(s)'); return this.inList(a, r.rows.map(x => x[0]), e.n); }
        case 'exists': return bool(this.select(e.s, f).rows.length > 0);
        case 'quant': { const a = go(e.a), rs = this.select(e.s, f).rows.map(x => this.cmp(e.op === '<>' ? '!=' : e.op, a, x[0])); if (e.q === 'any') return rs.includes(1) ? 1 : rs.includes(null) ? null : 0; return rs.includes(0) ? 0 : rs.includes(null) ? null : 1; }
        case 'sub': { const r = this.select(e.s, f); if (r.cols.length !== 1) fail(1241, 'Operand should contain 1 column(s)'); if (r.rows.length > 1) fail(1242, 'Subquery returns more than 1 row'); return r.rows.length ? r.rows[0][0] : null; }
        case 'like': { const a = go(e.a), b = go(e.b); return a === null || b === null ? null : bool(like(text(a), text(b)) !== !!e.n); }
        case 'regexp': { const a = go(e.a), b = go(e.b); return a === null || b === null ? null : bool(new RegExp(text(b), 'iu').test(text(a)) !== !!e.n); }
        case 'between': { const a = go(e.a), x = this.cmp('>=', a, go(e.lo)), y = this.cmp('<=', a, go(e.hi)); const r = x === 0 || y === 0 ? 0 : x === null || y === null ? null : 1; return r === null ? null : e.n ? 1 - r : r; }
        case 'bin': return arith(e.op, go(e.a), go(e.b));
        case 'neg': { const a = numeric(go(e.a)); return a === null ? null : typeof a === 'number' ? -a : a instanceof Dec ? new Dec(-a.v, a.s) : new Dbl(-a.v); }
        case 'case': { const base = e.base && go(e.base); for (const [c, v] of e.whens) if (e.base ? this.cmp('=', base, go(c)) : truth(go(c))) return go(v); return e.other ? go(e.other) : null; }
        case 'cast': { const v = go(e.a); return v === null ? null : this.store({ name: '', ty: e.ty }, v); }
        case 'fn': { const v = this.fn(e, e.args.map(go)); if (!PICK.has(e.name) || (typeof v !== 'number' && !(v instanceof Dec))) return v; const s = digits(e); return s > scale(v) ? new Dec(raw(v), s) : v; }
        default: fail(1105, 'Белгісіз өрнек');
      }
    }
    cmp(op, a, b) {
      if (a === null || b === null) return null;
      /* '2026-9-1' сияқты күндер де салыстырылсын */
      if (isDate(a) && isDate(b)) { const x = date(a), y = date(b); if (x && y) { a = x.getTime(); b = y.getTime(); } }
      const c = compare(a, b); return bool(op === '=' ? c === 0 : op === '!=' ? c !== 0 : op === '<' ? c < 0 : op === '>' ? c > 0 : op === '<=' ? c <= 0 : c >= 0);
    }
    inList(a, l, n) { if (a === null) return l.length ? null : bool(!!n); const r = l.map(x => this.cmp('=', a, x)); const v = r.includes(1) ? 1 : r.includes(null) ? null : 0; return v === null ? null : n ? 1 - v : v; }
    fn(e, a) {
      switch (e.name) {
        case 'NOW': return showStamp(this.clock());
        case 'CURDATE': return showDate(this.clock());
        case 'CURTIME': return showTime(this.clock());
        case 'DATABASE': return this.db;
        case 'VERSION': return '10.4.32-MariaDB';
        case 'LAST_INSERT_ID': return this.lastId;
        case 'RAND': return new Dbl(Math.random());
        case 'DATE_ADD': case 'DATE_SUB': { const u = date(a[0]); if (!u || a[1] === null) return null; const r = shift(u, num(a[1]) * (e.name === 'DATE_ADD' ? 1 : -1), e.unit); return r.hasTime ? showStamp(r) : showDate(r); }
        case 'TIMESTAMPDIFF': {
          const x = date(a[0]), y = date(a[1]); if (!x || !y) return null;
          if (e.unit === 'YEAR' || e.unit === 'MONTH') { const [p, q, sg] = x <= y ? [x, y, 1] : [y, x, -1]; let m = (q.getUTCFullYear() - p.getUTCFullYear()) * 12 + q.getUTCMonth() - p.getUTCMonth(); const t = u => u.getUTCDate() * 864e5 + u.getTime() % 864e5; if (t(q) < t(p)) m--; return sg * (e.unit === 'YEAR' ? Math.floor(m / 12) : m) || 0; }
          return Math.trunc((y - x) / { DAY: 864e5, WEEK: 6048e5, HOUR: 36e5, MINUTE: 6e4, SECOND: 1e3 }[e.unit]) || 0;
        }
      }
      const def = FN[e.name]; if (!def) fail(1305, 'FUNCTION ' + (this.db || '') + '.' + (e.raw || e.name) + ' does not exist');
      if (a.length < def[0] || a.length > def[1]) fail(1582, "Incorrect parameter count in the call to native function '" + (e.raw || e.name) + "'");
      return def[2](a);
    }
  }
  return { Database, SqlError, split, tokenize, text };
});
