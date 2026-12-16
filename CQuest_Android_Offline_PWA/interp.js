/* ===================================================================
   Mini C interpreter for the Code Lab.
   Supports: int/char/short/long/float/double, pointers, 1-D arrays,
   strings, if/for/while/do/switch, functions + recursion, #define
   (plain constants), printf and a small standard library,
   malloc/free with leak, out-of-bounds and NULL checks.
   Not supported yet: structs, typedef, enums, multi-D arrays, scanf.
   =================================================================== */
const CInterp = (() => {
  class CErr extends Error { constructor(m, line) { super(m); this.line = line; } }
  class Fl { constructor(x) { this.x = x; } }          // a floating-point value
  class Ptr { constructor(m, i) { this.m = m; this.i = i; } }   // pointer: memory block + index
  const isF = v => v instanceof Fl;
  const TYPEW = new Set(['int', 'char', 'float', 'double', 'long', 'short', 'void', 'unsigned', 'signed', 'const', 'static', 'bool', 'size_t']);
  const UNSUP = { struct: 'structs', typedef: 'typedef', enum: 'enums', union: 'unions' };

  /* ---------------- Lexer ---------------- */
  const ESC = { n: 10, t: 9, r: 13, '0': 0, '\\': 92, '"': 34, "'": 39, a: 7, b: 8 };
  function lex(src) {
    const toks = [], defs = { NULL: [{ t: 'num', v: 0, line: 0 }], true: [{ t: 'num', v: 1, line: 0 }], false: [{ t: 'num', v: 0, line: 0 }] };
    let i = 0, line = 1; const n = src.length;
    const P2 = ['<<=', '>>=', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '==', '!=', '<=', '>=', '&&', '||', '<<', '>>', '->'];
    const readEsc = () => { i++; const c = src[i]; if (!(c in ESC)) throw new CErr('unknown escape sequence \\' + c, line); i++; return ESC[c]; };
    while (i < n) {
      const ch = src[i];
      if (ch === '\n') { line++; i++; continue; }
      if (/\s/.test(ch)) { i++; continue; }
      if (ch === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (ch === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
      if (ch === '#') {
        let j = i; while (j < n && src[j] !== '\n') j++;
        const m = /^#\s*define\s+(\w+)(\(?)\s*(.*)$/.exec(src.slice(i, j));
        if (m) { if (m[2]) throw new CErr('function-like macros are not supported in Code Lab yet', line); defs[m[1]] = lex(m[3]).toks.map(t => ({ ...t, line })); }
        i = j; continue;
      }
      if (ch === '"') {
        i++; const cs = [];
        while (i < n && src[i] !== '"') { if (src[i] === '\n') throw new CErr('missing terminating " character', line); cs.push(src[i] === '\\' ? readEsc() : src.charCodeAt(i++)); }
        if (i >= n) throw new CErr('missing terminating " character', line);
        i++; toks.push({ t: 'str', v: cs, line }); continue;
      }
      if (ch === "'") {
        i++; const v = src[i] === '\\' ? readEsc() : src.charCodeAt(i++);
        if (src[i] !== "'") throw new CErr('bad character literal', line); i++; toks.push({ t: 'num', v, line }); continue;
      }
      let m;
      if ((m = /^(0[xX][0-9a-fA-F]+|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)([fFlLuU]*)/.exec(src.slice(i, i + 40))) && (/\d/.test(ch) || (ch === '.' && /\d/.test(src[i + 1])))) {
        const txt = m[1], f = !/^0[xX]/.test(txt) && (/[.eE]/.test(txt) || /f/i.test(m[2]));
        toks.push({ t: 'num', v: f ? parseFloat(txt) : Number(txt), f, line }); i += m[0].length; continue;
      }
      if ((m = /^[A-Za-z_]\w*/.exec(src.slice(i, i + 64)))) { toks.push({ t: 'id', v: m[0], line }); i += m[0].length; continue; }
      const p3 = src.substr(i, 3), p2 = src.substr(i, 2);
      if (P2.includes(p3)) { toks.push({ t: 'p', v: p3, line }); i += 3; continue; }
      if (P2.includes(p2)) { toks.push({ t: 'p', v: p2, line }); i += 2; continue; }
      if ('+-*/%=<>!&|^~?:;,.(){}[]'.includes(ch)) { toks.push({ t: 'p', v: ch, line }); i++; continue; }
      throw new CErr(`stray '${ch}' in program`, line);
    }
    return { toks, defs };
  }
  function expand(toks, defs) {
    let cur = toks;
    for (let pass = 0; pass < 4; pass++) {
      let changed = false, out = [];
      for (const t of cur) {
        if (t.t === 'id' && defs[t.v]) { changed = true; defs[t.v].forEach(d => out.push({ ...d, line: t.line })); } else out.push(t);
      }
      cur = out; if (!changed) break;
    }
    return cur;
  }

  /* ---------------- Parser ---------------- */
  const ASSIGN = new Set(['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>=']);
  const BIN = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  class Parser {
    constructor(toks) { this.t = toks; this.p = 0; }
    peek(k = 0) { return this.t[this.p + k] || { t: 'eof', v: 'end of file', line: (this.t[this.t.length - 1] || { line: 1 }).line }; }
    next() { return this.t[this.p++] || this.peek(); }
    is(v) { const t = this.peek(); return t.t === 'p' && t.v === v; }
    accept(v) { if (this.is(v)) { this.p++; return true; } return false; }
    expect(v) {
      if (this.accept(v)) return;
      const t = this.peek(), prev = this.t[this.p - 1];
      throw new CErr(`expected '${v}' before '${t.t === 'str' ? 'string' : t.v}'`, (v === ';' || v === ')') && prev ? prev.line : t.line);
    }
    isType(k = 0) { const t = this.peek(k); return t.t === 'id' && TYPEW.has(t.v); }
    typeSpec() {
      const ty = { base: 'int', ptr: 0, unsigned: false }; let got = false, longs = 0;
      for (;;) {
        const t = this.peek();
        if (t.t === 'id' && UNSUP[t.v]) throw new CErr(`${UNSUP[t.v]} are not supported in Code Lab yet`, t.line);
        if (t.t !== 'id' || !TYPEW.has(t.v)) break; this.p++; got = true;
        if (t.v === 'unsigned') ty.unsigned = true;
        else if (t.v === 'long') { longs++; ty.base = 'long'; }
        else if (t.v === 'size_t') { ty.base = 'long'; ty.unsigned = true; }
        else if (t.v === 'bool') ty.base = 'int';
        else if (!['signed', 'const', 'static'].includes(t.v)) ty.base = t.v;
      }
      return got ? ty : null;
    }
    program() {
      const items = [];
      while (this.peek().t !== 'eof') {
        const ty = this.typeSpec();
        if (!ty) { const t = this.peek(); throw new CErr(UNSUP[t.v] ? `${UNSUP[t.v]} are not supported in Code Lab yet` : `unexpected '${t.v}' at top level`, t.line); }
        let ptr = 0; while (this.accept('*')) ptr++;
        const nameTok = this.next(); if (nameTok.t !== 'id') throw new CErr(`expected a name before '${nameTok.v}'`, nameTok.line);
        if (this.is('(')) items.push(this.func({ ...ty, ptr }, nameTok));
        else { this.p -= 1; items.push(this.declRest(ty, true)); }
      }
      return items;
    }
    func(ret, nameTok) {
      this.expect('('); const params = [];
      if (!(this.is(')'))) {
        if (this.peek().v === 'void' && this.peek(1).v === ')') this.p++;
        else do {
          const ty = this.typeSpec(); if (!ty) throw new CErr('expected a parameter type', this.peek().line);
          let ptr = 0; while (this.accept('*')) ptr++;
          const nm = this.next(); if (nm.t !== 'id') throw new CErr('expected a parameter name', nm.line);
          if (this.accept('[')) { while (!this.accept(']')) this.next(); ptr++; }
          params.push({ name: nm.v, type: { ...ty, ptr } });
        } while (this.accept(','));
      }
      this.expect(')');
      if (this.accept(';')) return { k: 'proto' };
      return { k: 'func', name: nameTok.v, ret, params, body: this.block(), line: nameTok.line };
    }
    declRest(ty, top) {
      const items = [];
      do {
        let ptr = 0; while (this.accept('*')) ptr++;
        const nm = this.next(); if (nm.t !== 'id') throw new CErr(`expected a variable name before '${nm.v}'`, nm.line);
        const it = { name: nm.v, type: { ...ty, ptr }, line: nm.line, arr: false };
        if (this.accept('[')) { it.arr = true; it.size = this.is(']') ? null : this.assign(); this.expect(']'); if (this.is('[')) throw new CErr('multi-dimensional arrays are not supported in Code Lab yet', nm.line); }
        if (this.accept('=')) {
          if (this.is('{')) { this.next(); it.list = []; while (!this.is('}')) { it.list.push(this.assign()); if (!this.accept(',')) break; } this.expect('}'); }
          else it.init = this.assign();
        }
        items.push(it);
      } while (this.accept(','));
      this.expect(';');
      return { k: 'decl', items };
    }
    block() {
      const open = this.peek(); this.expect('{'); const st = [];
      while (!this.is('}')) { if (this.peek().t === 'eof') throw new CErr("expected '}' at end of input (is a brace missing?)", open.line); st.push(this.stmt()); }
      this.next(); return { k: 'block', st };
    }
    stmt() {
      const t = this.peek();
      if (this.is('{')) return this.block();
      if (this.accept(';')) return { k: 'empty' };
      if (this.isType()) { const ty = this.typeSpec(); return this.declRest(ty); }
      if (t.t === 'id') {
        if (UNSUP[t.v]) throw new CErr(`${UNSUP[t.v]} are not supported in Code Lab yet`, t.line);
        switch (t.v) {
          case 'if': { this.next(); this.expect('('); const c = this.expr(); this.expect(')'); const a = this.stmt(); let b = null; if (this.peek().v === 'else' && this.peek().t === 'id') { this.next(); b = this.stmt(); } return { k: 'if', c, a, b, line: t.line }; }
          case 'while': { this.next(); this.expect('('); const c = this.expr(); this.expect(')'); return { k: 'while', c, body: this.stmt(), line: t.line }; }
          case 'do': { this.next(); const body = this.stmt(); if (this.peek().v !== 'while') throw new CErr("expected 'while' after do-body", t.line); this.next(); this.expect('('); const c = this.expr(); this.expect(')'); this.expect(';'); return { k: 'do', c, body, line: t.line }; }
          case 'for': {
            this.next(); this.expect('('); let init = null;
            if (this.isType()) { const ty = this.typeSpec(); init = this.declRest(ty); } else if (this.accept(';')) init = null; else { init = { k: 'expr', e: this.expr(), line: t.line }; this.expect(';'); }
            const c = this.is(';') ? null : this.expr(); this.expect(';');
            const step = this.is(')') ? null : this.expr(); this.expect(')');
            return { k: 'for', init, c, step, body: this.stmt(), line: t.line };
          }
          case 'switch': { this.next(); this.expect('('); const e = this.expr(); this.expect(')'); this.expect('{'); const items = []; while (!this.is('}')) {
              if (this.peek().t === 'eof') throw new CErr("expected '}'", t.line);
              if (this.peek().v === 'case') { this.next(); const v = this.cond(); this.expect(':'); items.push({ k: 'case', v }); }
              else if (this.peek().v === 'default') { this.next(); this.expect(':'); items.push({ k: 'default' }); }
              else items.push(this.stmt()); } this.next(); return { k: 'switch', e, items, line: t.line }; }
          case 'break': this.next(); this.expect(';'); return { k: 'break' };
          case 'continue': this.next(); this.expect(';'); return { k: 'continue' };
          case 'return': { this.next(); const e = this.is(';') ? null : this.expr(); this.expect(';'); return { k: 'return', e, line: t.line }; }
        }
      }
      const e = this.expr(); this.expect(';'); return { k: 'expr', e, line: t.line };
    }
    expr() { let e = this.assign(); while (this.accept(',')) { const r = this.assign(); e = { k: 'comma', a: e, b: r }; } return e; }
    assign() {
      const l = this.cond(), t = this.peek();
      if (t.t === 'p' && ASSIGN.has(t.v)) { this.next(); return { k: 'assign', op: t.v, l, r: this.assign(), line: t.line }; }
      return l;
    }
    cond() { const c = this.bin(0); if (this.accept('?')) { const a = this.expr(); this.expect(':'); return { k: 'cond', c, a, b: this.cond() }; } return c; }
    bin(l) {
      if (l === BIN.length) return this.unary();
      let e = this.bin(l + 1);
      for (;;) { const t = this.peek(); if (t.t === 'p' && BIN[l].includes(t.v)) { this.next(); e = { k: 'bin', op: t.v, a: e, b: this.bin(l + 1), line: t.line }; } else return e; }
    }
    unary() {
      const t = this.peek();
      if (t.t === 'p') {
        if (['-', '+', '!', '~'].includes(t.v)) { this.next(); return { k: 'un', op: t.v, a: this.unary(), line: t.line }; }
        if (t.v === '*') { this.next(); return { k: 'deref', a: this.unary(), line: t.line }; }
        if (t.v === '&') { this.next(); return { k: 'addr', a: this.unary(), line: t.line }; }
        if (t.v === '++' || t.v === '--') { this.next(); return { k: 'inc', op: t.v[0], pre: true, a: this.unary(), line: t.line }; }
        if (t.v === '(' && this.isType(1)) { this.next(); const ty = this.typeSpec(); let ptr = 0; while (this.accept('*')) ptr++; this.expect(')'); return { k: 'cast', type: { ...ty, ptr }, a: this.unary(), line: t.line }; }
      }
      if (t.t === 'id' && t.v === 'sizeof') {
        this.next();
        if (this.is('(') && this.isType(1)) { this.next(); const ty = this.typeSpec(); let ptr = 0; while (this.accept('*')) ptr++; this.expect(')'); return { k: 'sizeofT', type: { ...ty, ptr } }; }
        return { k: 'sizeofE', a: this.unary() };
      }
      return this.postfix();
    }
    postfix() {
      let e = this.primary();
      for (;;) {
        const t = this.peek();
        if (this.accept('[')) { const i = this.expr(); this.expect(']'); e = { k: 'idx', a: e, i, line: t.line }; }
        else if (this.is('(')) {
          this.next(); const args = [];
          if (!this.is(')')) do args.push(this.assign()); while (this.accept(','));
          this.expect(')'); if (e.k !== 'id') throw new CErr('only named functions can be called', t.line);
          e = { k: 'call', name: e.name, args, line: t.line };
        }
        else if (t.t === 'p' && (t.v === '++' || t.v === '--')) { this.next(); e = { k: 'inc', op: t.v[0], pre: false, a: e, line: t.line }; }
        else if (t.t === 'p' && (t.v === '.' || t.v === '->')) throw new CErr('structs are not supported in Code Lab yet', t.line);
        else return e;
      }
    }
    primary() {
      const t = this.next();
      if (t.t === 'num') return { k: 'num', v: t.v, f: t.f };
      if (t.t === 'str') { let cs = t.v.slice(); while (this.peek().t === 'str') cs = cs.concat(this.next().v); return { k: 'str', v: cs }; }
      if (t.t === 'id') return { k: 'id', name: t.v, line: t.line };
      if (t.t === 'p' && t.v === '(') { const e = this.expr(); this.expect(')'); return e; }
      throw new CErr(`unexpected '${t.v}'`, t.line);
    }
  }

  /* ---------------- Runtime helpers ---------------- */
  const SIZE = { char: 1, short: 2, int: 4, float: 4, long: 8, double: 8, void: 1 };
  const sz = t => t.ptr ? 8 : SIZE[t.base] || 4;
  const isFloatT = t => !t.ptr && (t.base === 'float' || t.base === 'double');
  /* Convert a value to a declared type (wrap integers, round floats). */
  function conv(t, v) {
    if (!t || t.ptr) return v;
    if (isFloatT(t)) { if (v instanceof Ptr) throw new CErr('cannot convert a pointer to a decimal number'); const x = isF(v) ? v.x : v; return new Fl(t.base === 'float' ? Math.fround(x) : x); }
    if (v instanceof Ptr) return v;
    let x = isF(v) ? Math.trunc(v.x) : v;
    if (t.base === 'char') return t.unsigned ? x & 255 : (x << 24) >> 24;
    if (t.base === 'short') return t.unsigned ? x & 65535 : (x << 16) >> 16;
    if (t.base === 'int') return t.unsigned ? x >>> 0 : x | 0;
    return x;
  }
  const zeroOf = t => isFloatT(t) ? new Fl(0) : 0;
  const num = v => { if (v instanceof Ptr) throw new CErr('a pointer cannot be used as a number here'); return isF(v) ? v.x : v; };
  const truthy = v => v instanceof Ptr ? true : isF(v) ? v.x !== 0 : v !== 0;
  const strMem = cs => { const m = cs.slice(); m.push(0); m.t = { base: 'char', ptr: 0 }; return m; };

  function run(src, opts = {}) {
    const out = []; let outLen = 0, steps = 0, depth = 0, seed = 12345;
    const allocs = new Set(), warnings = [], LIMIT = opts.limit || 1500000;
    const result = () => ({ out: out.join(''), error: null, warnings });
    try {
      const { toks, defs } = lex(src);
      const prog = new Parser(expand(toks, defs)).program();
      const funcs = {}, genv = { v: new Map(), p: null };
      prog.forEach(it => { if (it.k === 'func') funcs[it.name] = it; });
      if (!funcs.main) throw new CErr("undefined reference to 'main'. Every C program needs a main function.", 1);
      const tick = line => { if (++steps > LIMIT) throw new CErr('Your program ran for too long. Is there an infinite loop?', line); };
      const find = (env, name) => { for (let e = env; e; e = e.p) if (e.v.has(name)) return e.v.get(name); return null; };

      /* ----- memory access with safety checks ----- */
      const chk = (p, line) => {
        if (!(p instanceof Ptr)) { if (p === 0) throw new CErr('Segmentation fault: dereferenced a NULL pointer', line); throw new CErr('Tried to use a number as a pointer', line); }
        if (p.m.freed) throw new CErr('Use after free: that memory was already released with free()', line);
        if (p.i < 0 || p.i >= p.m.length) throw new CErr(`Out-of-bounds access: index ${p.i} in a block of ${p.m.length} item(s). In real C this is undefined behaviour.`, line);
      };
      const load = (p, line) => { chk(p, line); return p.m[p.i]; };
      const store = (p, v, line) => { chk(p, line); p.m[p.i] = conv(p.m.t, v); return p.m[p.i]; };

      const arith = (op, a, b, line) => {
        if (a instanceof Ptr || b instanceof Ptr) {
          if (op === '+' && a instanceof Ptr && !(b instanceof Ptr)) return new Ptr(a.m, a.i + num(b));
          if (op === '+' && b instanceof Ptr && !(a instanceof Ptr)) return new Ptr(b.m, b.i + num(a));
          if (op === '-' && a instanceof Ptr && !(b instanceof Ptr)) return new Ptr(a.m, a.i - num(b));
          if (op === '-' && a instanceof Ptr && b instanceof Ptr) return a.i - b.i;
          if (op === '==' || op === '!=') { const eq = a instanceof Ptr && b instanceof Ptr ? a.m === b.m && a.i === b.i : false; return (op === '==') === eq ? 1 : 0; }
          if (['<', '>', '<=', '>='].includes(op) && a instanceof Ptr && b instanceof Ptr) return cmp(op, a.i, b.i);
          throw new CErr(`invalid operands for '${op}' with a pointer`, line);
        }
        if (isF(a) || isF(b)) {
          const x = num(a), y = num(b);
          switch (op) {
            case '+': return new Fl(x + y); case '-': return new Fl(x - y); case '*': return new Fl(x * y); case '/': return new Fl(x / y);
            case '==': case '!=': case '<': case '>': case '<=': case '>=': return cmp(op, x, y);
            default: throw new CErr(`'${op}' cannot be used with decimal numbers`, line);
          }
        }
        switch (op) {
          case '+': return a + b; case '-': return a - b; case '*': return a * b;
          case '/': if (b === 0) throw new CErr('Division by zero (undefined behaviour in C)', line); return Math.trunc(a / b);
          case '%': if (b === 0) throw new CErr('Modulo by zero (undefined behaviour in C)', line); return a % b;
          case '<<': return a << b; case '>>': return a >> b; case '&': return a & b; case '|': return a | b; case '^': return a ^ b;
          default: return cmp(op, a, b);
        }
      };
      const cmp = (op, x, y) => (op === '==' ? x === y : op === '!=' ? x !== y : op === '<' ? x < y : op === '>' ? x > y : op === '<=' ? x <= y : x >= y) ? 1 : 0;

      /* ----- sizeof ----- */
      const sizeofE = (n, env) => {
        if (n.k === 'id') { const v = find(env, n.name); if (v) return v.arr ? v.m.length * sz(v.t) : sz(v.t); }
        if (n.k === 'idx' && n.a.k === 'id') { const v = find(env, n.a.name); if (v) return sz(v.t); }
        if (n.k === 'str') return n.v.length + 1;
        if (n.k === 'num') return n.f ? 8 : 4;
        return 4;
      };

      /* ----- strings & printf ----- */
      const readStr = (p, line) => {
        if (p === 0) return '(null)'; if (!(p instanceof Ptr)) throw new CErr('expected a string here', line);
        let s = '', i = p.i; while (i < p.m.length && p.m[i] !== 0) s += String.fromCharCode(p.m[i++]); return s;
      };
      const emit = s => { outLen += s.length; if (outLen > 20000) throw new CErr('Too much output (limit 20,000 characters)', 0); out.push(s); };
      const printf = (args, line) => {
        const f = readStr(args[0], line); let ai = 1, o = '';
        for (let i = 0; i < f.length; i++) {
          if (f[i] !== '%') { o += f[i]; continue; }
          const m = /^%([-+ 0#]*)(\d+)?(?:\.(\d+))?(hh|h|ll|l|z)?([diuoxXfFeEgGcsp%])/.exec(f.slice(i));
          if (!m) { o += '%'; continue; }
          i += m[0].length - 1; const [, flags, w, pr, len, cv] = m;
          if (cv === '%') { o += '%'; continue; }
          if (ai >= args.length) throw new CErr('printf: not enough arguments for the format string', line);
          const a = args[ai++]; let s, numeric = true;
          const big = len === 'l' || len === 'll' || len === 'z';
          if (cv === 'd' || cv === 'i') { let n = Math.trunc(isF(a) ? a.x : num(a)); if (!big) n |= 0; s = (n < 0 ? '-' : flags.includes('+') ? '+' : flags.includes(' ') ? ' ' : '') + Math.abs(n); }
          else if (cv === 'u') { let n = Math.trunc(num(a)); s = String(big ? n : n >>> 0); }
          else if (cv === 'x' || cv === 'X' || cv === 'o') { let n = Math.trunc(num(a)); n = big ? n : n >>> 0; s = n.toString(cv === 'o' ? 8 : 16); if (cv === 'X') s = s.toUpperCase(); if (flags.includes('#') && n) s = (cv === 'o' ? '0' : cv === 'x' ? '0x' : '0X') + s; }
          else if ('fFeEgG'.includes(cv)) { const x = num(a); const p = pr === undefined ? 6 : +pr;
            s = cv === 'f' || cv === 'F' ? x.toFixed(p) : cv === 'e' || cv === 'E' ? x.toExponential(p).replace(/e([+-])(\d)$/, 'e$10$2') : String(Number(x.toPrecision(p || 1)));
            if (x >= 0 && flags.includes('+')) s = '+' + s; }
          else if (cv === 'c') { s = String.fromCharCode(num(a)); numeric = false; }
          else if (cv === 's') { s = readStr(a, line); if (pr !== undefined) s = s.slice(0, +pr); numeric = false; }
          else { s = '0x' + (a instanceof Ptr ? (0x1000 + a.i * 4).toString(16) : '0'); numeric = false; }
          if (w && s.length < +w) s = flags.includes('-') ? s.padEnd(+w) : flags.includes('0') && numeric ? (/^[+-]/.test(s) ? s[0] + s.slice(1).padStart(+w - 1, '0') : s.padStart(+w, '0')) : s.padStart(+w);
          o += s;
        }
        emit(o); return o.length;
      };

      /* ----- standard library ----- */
      const S = (p, l) => readStr(p, l), toMem = (str) => strMem([...str].map(c => c.charCodeAt(0)));
      const lib = {
        printf: (a, l) => printf(a, l),
        puts: (a, l) => { emit(S(a[0], l) + '\n'); return 1; },
        putchar: a => { emit(String.fromCharCode(num(a[0]))); return num(a[0]); },
        strlen: (a, l) => S(a[0], l).length,
        strcmp: (a, l) => { const x = S(a[0], l), y = S(a[1], l); return x === y ? 0 : x < y ? -1 : 1; },
        strcpy: (a, l) => { const s = S(a[1], l); for (let i = 0; i <= s.length; i++) store(new Ptr(a[0].m, a[0].i + i), i < s.length ? s.charCodeAt(i) : 0, l); return a[0]; },
        strcat: (a, l) => { const d = S(a[0], l), s = S(a[1], l); for (let i = 0; i <= s.length; i++) store(new Ptr(a[0].m, a[0].i + d.length + i), i < s.length ? s.charCodeAt(i) : 0, l); return a[0]; },
        abs: a => Math.abs(Math.trunc(num(a[0]))), labs: a => Math.abs(Math.trunc(num(a[0]))),
        fabs: a => new Fl(Math.abs(num(a[0]))), sqrt: a => new Fl(Math.sqrt(num(a[0]))), pow: a => new Fl(Math.pow(num(a[0]), num(a[1]))),
        floor: a => new Fl(Math.floor(num(a[0]))), ceil: a => new Fl(Math.ceil(num(a[0]))), sin: a => new Fl(Math.sin(num(a[0]))), cos: a => new Fl(Math.cos(num(a[0]))), log: a => new Fl(Math.log(num(a[0]))), exp: a => new Fl(Math.exp(num(a[0]))),
        rand: () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed; }, srand: a => { seed = num(a[0]); return 0; },
        atoi: (a, l) => parseInt(S(a[0], l), 10) || 0,
        toupper: a => { const c = num(a[0]); return c >= 97 && c <= 122 ? c - 32 : c; }, tolower: a => { const c = num(a[0]); return c >= 65 && c <= 90 ? c + 32 : c; },
        isalpha: a => /[A-Za-z]/.test(String.fromCharCode(num(a[0]))) ? 1 : 0, isdigit: a => /[0-9]/.test(String.fromCharCode(num(a[0]))) ? 1 : 0,
        isalnum: a => /[A-Za-z0-9]/.test(String.fromCharCode(num(a[0]))) ? 1 : 0, isspace: a => /\s/.test(String.fromCharCode(num(a[0]))) ? 1 : 0,
        isupper: a => /[A-Z]/.test(String.fromCharCode(num(a[0]))) ? 1 : 0, islower: a => /[a-z]/.test(String.fromCharCode(num(a[0]))) ? 1 : 0,
        malloc: (a, l) => { const n = Math.max(0, Math.trunc(num(a[0]))); if (n > 100000) throw new CErr('malloc: that is too much memory for Code Lab', l); const m = new Array(n).fill(0); allocs.add(m); return new Ptr(m, 0); },
        calloc: (a, l) => lib.malloc([num(a[0]) * num(a[1])], l),
        free: (a, l) => { const p = a[0]; if (p === 0) return 0; if (!(p instanceof Ptr)) throw new CErr('free() needs a pointer', l); if (p.m.freed) throw new CErr('Double free: this memory was already freed', l); if (!allocs.has(p.m)) throw new CErr('free() called on memory that was not allocated with malloc', l); p.m.freed = true; allocs.delete(p.m); return 0; },
        memset: (a, l) => { for (let i = 0; i < num(a[2]); i++) if (a[0].i + i < a[0].m.length) store(new Ptr(a[0].m, a[0].i + i), num(a[1]), l); return a[0]; },
        exit: a => { throw { exit: num(a[0]) }; },
        scanf: (a, l) => { throw new CErr('Keyboard input (scanf) is not available in Code Lab yet. Put test values in your code instead.', l); },
      };
      lib.getchar = lib.scanf; lib.fgets = lib.scanf;

      /* ----- expressions ----- */
      const lval = (n, env) => {
        if (n.k === 'id') { const v = find(env, n.name); if (!v) throw new CErr(`'${n.name}' undeclared (first use in this function)`, n.line); if (v.arr) throw new CErr(`cannot assign to array '${n.name}'`, n.line); return new Ptr(v.m, 0); }
        if (n.k === 'idx') { const p = ev(n.a, env), i = num(ev(n.i, env)); if (!(p instanceof Ptr)) throw new CErr('subscripted value is neither an array nor a pointer', n.line); return new Ptr(p.m, p.i + i); }
        if (n.k === 'deref') { const p = ev(n.a, env); chk(p, n.line); return p; }
        throw new CErr('this cannot be assigned to', n.line);
      };
      const ev = (n, env) => {
        switch (n.k) {
          case 'num': return n.f ? new Fl(n.v) : n.v;
          case 'str': return new Ptr(n.mem || (n.mem = strMem(n.v)), 0);
          case 'id': { const v = find(env, n.name); if (!v) throw new CErr(`'${n.name}' undeclared (first use in this function)`, n.line); return v.arr ? new Ptr(v.m, 0) : v.m[0]; }
          case 'assign': {
            const lv = lval(n.l, env); let val = ev(n.r, env);
            if (n.op !== '=') val = arith(n.op.slice(0, -1), load(lv, n.line), val, n.line);
            return store(lv, val, n.line);
          }
          case 'bin': {
            if (n.op === '&&') return truthy(ev(n.a, env)) && truthy(ev(n.b, env)) ? 1 : 0;
            if (n.op === '||') return truthy(ev(n.a, env)) || truthy(ev(n.b, env)) ? 1 : 0;
            return arith(n.op, ev(n.a, env), ev(n.b, env), n.line);
          }
          case 'un': { const v = ev(n.a, env);
            if (n.op === '!') return truthy(v) ? 0 : 1; if (n.op === '-') return isF(v) ? new Fl(-v.x) : -num(v); if (n.op === '+') return v; return ~num(v); }
          case 'deref': return load(ev(n.a, env), n.line);
          case 'addr': { if (n.a.k === 'id') { const v = find(env, n.a.name); if (!v) throw new CErr(`'${n.a.name}' undeclared`, n.line); return new Ptr(v.m, 0); } return lval(n.a, env); }
          case 'idx': return load(lval(n, env), n.line);
          case 'inc': { const lv = lval(n.a, env), cur = load(lv, n.line), nv = store(lv, arith(n.op, cur, 1, n.line), n.line); return n.pre ? nv : cur; }
          case 'cond': return truthy(ev(n.c, env)) ? ev(n.a, env) : ev(n.b, env);
          case 'comma': ev(n.a, env); return ev(n.b, env);
          case 'cast': return conv(n.type, ev(n.a, env));
          case 'sizeofT': return sz(n.type);
          case 'sizeofE': return sizeofE(n.a, env);
          case 'call': return call(n, env);
        }
        throw new CErr('unsupported expression', n.line);
      };
      const call = (n, env) => {
        tick(n.line);
        const args = n.args.map(a => ev(a, env));
        const f = funcs[n.name];
        if (!f) { if (lib[n.name]) return lib[n.name](args, n.line); throw new CErr(`implicit declaration of function '${n.name}'. Is it defined, and is the name spelled correctly?`, n.line); }
        if (args.length !== f.params.length) throw new CErr(`function '${n.name}' expects ${f.params.length} argument(s) but got ${args.length}`, n.line);
        if (++depth > 1500) throw new CErr('Stack overflow: too many nested calls. Is your recursion missing a base case?', n.line);
        const fenv = { v: new Map(), p: genv };
        f.params.forEach((p, i) => { const m = [conv(p.type, args[i])]; m.t = p.type; fenv.v.set(p.name, { m, t: p.type, arr: false }); });
        const s = exec(f.body, fenv); depth--;
        if (s && s.k === 'r') return f.ret.base === 'void' && !f.ret.ptr ? 0 : conv(f.ret, s.v);
        return 0;
      };
      const declare = (env, it) => {
        let v;
        if (it.arr) {
          let size = it.size ? num(ev(it.size, env)) : null;
          const t = it.type, m = [];
          if (it.init && it.init.k === 'str') { const cs = it.init.v; size = size === null ? cs.length + 1 : size; for (let i = 0; i < size; i++) m.push(i < cs.length ? cs[i] : 0); }
          else if (it.list) { size = size === null ? it.list.length : size; for (let i = 0; i < size; i++) m.push(i < it.list.length ? conv(t, ev(it.list[i], env)) : zeroOf(t)); }
          else { if (size === null) throw new CErr(`array size missing in '${it.name}'`, it.line); for (let i = 0; i < size; i++) m.push(zeroOf(t)); }
          if (size < 0 || size > 100000) throw new CErr('bad array size', it.line);
          m.t = t; v = { m, t, arr: true };
        } else {
          const m = [it.init ? conv(it.type, ev(it.init, env)) : zeroOf(it.type)]; m.t = it.type; v = { m, t: it.type, arr: false };
        }
        env.v.set(it.name, v);
      };

      /* ----- statements ----- */
      const exec = (s, env) => {
        switch (s.k) {
          case 'block': { const e = { v: new Map(), p: env }; for (const st of s.st) { const r = exec(st, e); if (r) return r; } return; }
          case 'decl': tick(s.items[0].line); s.items.forEach(it => declare(env, it)); return;
          case 'expr': tick(s.line); ev(s.e, env); return;
          case 'empty': return;
          case 'if': tick(s.line); if (truthy(ev(s.c, env))) return exec(s.a, env); else if (s.b) return exec(s.b, env); return;
          case 'while': while (truthy(ev(s.c, env))) { tick(s.line); const r = exec(s.body, env); if (r) { if (r.k === 'b') break; if (r.k === 'r') return r; } } return;
          case 'do': do { tick(s.line); const r = exec(s.body, env); if (r) { if (r.k === 'b') break; if (r.k === 'r') return r; } } while (truthy(ev(s.c, env))); return;
          case 'for': {
            const e = { v: new Map(), p: env }; if (s.init) exec(s.init, e);
            while (!s.c || truthy(ev(s.c, e))) { tick(s.line); const r = exec(s.body, e); if (r) { if (r.k === 'b') break; if (r.k === 'r') return r; } if (s.step) ev(s.step, e); }
            return;
          }
          case 'switch': {
            tick(s.line); const v = num(ev(s.e, env)); let start = -1;
            s.items.forEach((it, i) => { if (start < 0 && it.k === 'case' && num(ev(it.v, env)) === v) start = i; });
            if (start < 0) start = s.items.findIndex(it => it.k === 'default');
            if (start < 0) return;
            const e = { v: new Map(), p: env };
            for (let i = start; i < s.items.length; i++) { const it = s.items[i]; if (it.k === 'case' || it.k === 'default') continue; const r = exec(it, e); if (r) { if (r.k === 'b') return; return r; } }
            return;
          }
          case 'break': return { k: 'b' };
          case 'continue': return { k: 'c' };
          case 'return': tick(s.line); return { k: 'r', v: s.e ? ev(s.e, env) : 0 };
        }
      };

      prog.forEach(it => { if (it.k === 'decl') it.items.forEach(d => declare(genv, d)); });
      const code = call({ name: 'main', args: [], line: funcs.main.line }, genv);
      if (allocs.size) warnings.push(`Memory leak: ${allocs.size} allocation(s) were never released with free().`);
      const r = result(); r.exit = code; return r;
    } catch (e) {
      if (e && e.exit !== undefined) { const r = result(); r.exit = e.exit; return r; }
      if (e instanceof CErr) { const r = result(); r.error = { msg: e.message, line: e.line }; return r; }
      if (e instanceof RangeError) { const r = result(); r.error = { msg: 'Stack overflow: too many nested calls.', line: 0 }; return r; }
      const r = result(); r.error = { msg: 'Internal error: ' + (e && e.message), line: 0 }; return r;
    }
  }
  return { run };
})();
if (typeof module !== 'undefined') module.exports = CInterp;
