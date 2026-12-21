// A small, conservative JavaScript minifier: removes comments and extra whitespace, never renames.
// It understands strings, template literals and regex literals so their contents are untouched.
const WORD = /[\w$]/;
const REGEX_AFTER = new Set(['return', 'typeof', 'case', 'in', 'of', 'delete', 'void', 'throw', 'new', 'else', 'do', 'yield', 'await']);

export function minifyJs(src) {
  let i = 0;
  const n = src.length;

  function str(q) {
    const s = i;
    i++;
    while (i < n && src[i] !== q) i += src[i] === '\\' ? 2 : 1;
    i++;
    return src.slice(s, i);
  }
  function template() {
    let o = '`';
    i++;
    while (i < n && src[i] !== '`') {
      if (src[i] === '\\') { o += src.slice(i, i + 2); i += 2; }
      else if (src[i] === '$' && src[i + 1] === '{') { i += 2; o += '${' + code(true) + '}'; }
      else o += src[i++];
    }
    i++;
    return o + '`';
  }
  function regex() {
    const s = i;
    i++;
    let cls = false;
    while (i < n && (src[i] !== '/' || cls)) {
      if (src[i] === '\\') i++;
      else if (src[i] === '[') cls = true;
      else if (src[i] === ']') cls = false;
      i++;
    }
    i++;
    while (i < n && WORD.test(src[i])) i++;
    return src.slice(s, i);
  }

  function code(inBrace) {
    let out = '', depth = 0;
    const last = () => out[out.length - 1] || '';
    while (i < n) {
      const c = src[i], d = src[i + 1];
      if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') i++; continue; }
      if (c === '/' && d === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '"' || c === "'") { out += str(c); continue; }
      if (c === '`') { out += template(); continue; }
      if (c === '/') {
        const p = last(), word = (/([\w$]+)$/.exec(out) || [])[1];
        if (!p || '(,=:[!&|?{};+-*%<>~^'.includes(p) || (WORD.test(p) && REGEX_AFTER.has(word))) { out += regex(); continue; }
      }
      if (/\s/.test(c)) {
        let j = i, nl = false;
        while (j < n && /\s/.test(src[j])) { if (src[j] === '\n') nl = true; j++; }
        // a comment right after whitespace must not be mistaken for the next token
        let k = j;
        while (src[k] === '/' && (src[k + 1] === '/' || src[k + 1] === '*')) {
          k = src[k + 1] === '/' ? (src.indexOf('\n', k) < 0 ? n : src.indexOf('\n', k)) : src.indexOf('*/', k + 2) + 2;
          while (k < n && /\s/.test(src[k])) { if (src[k] === '\n') nl = true; k++; }
          j = k;
        }
        i = j;
        const p = last(), nx = src[j] || '';
        if (!out || !nx) continue;
        if (nl) { if (!'{([,;\n'.includes(p) && !')]}.,;:?'.includes(nx)) out += '\n'; }
        else if ((WORD.test(p) && WORD.test(nx)) || (p === '+' && nx === '+') || (p === '-' && nx === '-')) out += ' ';
        continue;
      }
      if (inBrace) {
        if (c === '{') depth++;
        else if (c === '}') { if (depth === 0) { i++; return out; } depth--; }
      }
      out += c; i++;
    }
    return out;
  }
  return code(false).trim();
}
