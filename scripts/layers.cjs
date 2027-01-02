// The layer map: which files change functions that an earlier file made, in load order. Reads the code, never runs it, never shipped to players.
// Run: NODE_PATH=$(npm root -g) node scripts/layers.cjs            a summary   (needs typescript, only to read the code)
//      NODE_PATH=$(npm root -g) node scripts/layers.cjs playName   every layer of one function, first to last
//      NODE_PATH=$(npm root -g) node scripts/layers.cjs --dead     functions nothing can reach any more
//      NODE_PATH=$(npm root -g) node scripts/layers.cjs --json     all of it
const ts = require('typescript'), fs = require('fs'), path = require('path'), base = path.resolve(process.env.GAME || path.join(__dirname, '..')), S = ts.SyntaxKind;
const files = [...fs.readFileSync(path.join(base, 'index.html'), 'utf8').matchAll(/<script src="([^"]+)"/g)].map(x => x[1]);
const fnLike = n => n.kind === S.FunctionExpression || n.kind === S.ArrowFunction || n.kind === S.FunctionDeclaration || n.kind === S.MethodDeclaration;
const nameOf = n => n.kind === S.Identifier ? n.text : n.kind === S.PropertyAccessExpression && n.expression.kind === S.Identifier ? n.expression.text + '.' + n.name.text : n.kind === S.ElementAccessExpression && n.expression.kind === S.Identifier && ts.isStringLiteral(n.argumentExpression) ? n.expression.text + '.' + n.argumentExpression.text : null;
const defs = {}, reads = {}, words = {}, whole = {}; let order = 0;
const add = (o, k, v) => (Object.hasOwn(o, k) ? o[k] : (o[k] = [])).push(v);
for (const f of files) {
  const src = fs.readFileSync(path.join(base, f), 'utf8'), sf = ts.createSourceFile(f, src, ts.ScriptTarget.Latest, true), at = n => sf.getLineAndCharacterOfPosition(n.getStart()).line + 1;
  const maybe = n => { for (let p = n.parent; p; p = p.parent) if ([S.IfStatement, S.ConditionalExpression, S.ForStatement, S.ForOfStatement, S.TryStatement].includes(p.kind) || (p.kind === S.BinaryExpression && /^(&&|\|\||\?\?)$/.test(p.operatorToken.getText()))) return true; return false; };
  const note = (name, n, fn, kind) => add(defs, name, { f, maybe: maybe(n), line: at(n), order: order++, kind, start: n.getStart(), end: n.end, body: [fn.getStart(), fn.end], size: fn.end - fn.getStart() });
  // deferred = inside a function that does not run while the file loads
  // a callback handed to a call while loading may run at once, so what it reads counts as read then, and what it sets does not count as a layer
  const walk = (n, deferred, top, cb) => {
    if (n.kind === S.FunctionDeclaration && n.name && !deferred && top) note(n.name.text, n, n, 'made');
    if (n.kind === S.VariableDeclaration && !deferred && top && n.name.kind === S.Identifier && n.initializer) {
      if (fnLike(n.initializer)) note(n.name.text, n, n.initializer, 'made');
      else if (n.initializer.kind === S.ObjectLiteralExpression) for (const p of n.initializer.properties) if (p.name && (p.name.kind === S.Identifier || p.name.kind === S.StringLiteral)) { const v = p.kind === S.MethodDeclaration ? p : p.initializer; if (v && fnLike(v)) note(n.name.text + '.' + p.name.text, p, v, 'made'); }
    }
    if (n.kind === S.BinaryExpression && n.operatorToken.kind === S.EqualsToken && !deferred && !cb) { const k = nameOf(n.left); if (k && fnLike(n.right)) note(k, n, n.right, 'set'); else if (k) add(defs, k, { f, maybe: maybe(n), selfish: new RegExp('(^|[^\\w$.])' + k.replace(/[$.]/g, '\\$&') + '(?![\\w$])').test(n.right.getText()), line: at(n), order: order++, kind: 'value', start: n.getStart(), end: n.end, size: 0 }); }
    if (n.kind === S.CallExpression && !deferred && !cb && n.expression.getText() === 'Object.assign' && n.arguments[0]?.kind === S.Identifier) for (const a of n.arguments.slice(1)) if (a.kind === S.ObjectLiteralExpression) for (const p of a.properties) if (p.name) { const v = p.kind === S.MethodDeclaration ? p : p.initializer; if (v && fnLike(v)) note(n.arguments[0].text + '.' + (p.name.text ?? p.name.getText()), p, v, 'set'); }
    if (n.kind === S.Identifier && !deferred) { const p = n.parent; if (!(p.kind === S.PropertyAccessExpression) && !(p.kind === S.VariableDeclaration && p.name === n) && !(p.kind === S.ElementAccessExpression && p.expression === n && ts.isStringLiteral(p.argumentExpression)) && !(p.kind === S.CallExpression && p.arguments[0] === n && p.expression.getText() === 'Object.assign') && !(p.kind === S.PropertyAssignment && p.name === n)) add(whole, n.text, order++); }
    const k = (n.kind === S.Identifier || n.kind === S.PropertyAccessExpression || n.kind === S.ElementAccessExpression) && nameOf(n);
    if (k) { const p = n.parent, own = (p.name === n && p.kind !== S.PropertyAccessExpression && p.kind !== S.ShorthandPropertyAssignment) || (p.kind === S.PropertyAccessExpression && p.name === n) || (p.kind === S.BinaryExpression && p.left === n && p.operatorToken.kind === S.EqualsToken); if (!own) add(reads, k, { f, line: at(n), pos: n.getStart(), order: order++, deferred }); }
    if (n.kind === S.Identifier || ts.isStringLiteralLike(n) || n.kind === S.TemplateHead || n.kind === S.TemplateMiddle || n.kind === S.TemplateTail) for (const w of new Set(String(n.text).match(/[\w$]+/g) || [])) add(words, w, { f, pos: n.getStart(), end: n.end });
    const runsNow = fnLike(n) && (() => { let p = n.parent; while (p.kind === S.ParenthesizedExpression) p = p.parent; return p.kind === S.CallExpression && (p.expression === n || p.expression.kind === S.ParenthesizedExpression); })();
    const handed = fnLike(n) && !runsNow && n.parent.kind === S.CallExpression, inside = deferred || (fnLike(n) && !runsNow && !handed), keep = top && !fnLike(n) && n.kind !== S.Block;
    ts.forEachChild(n, c => walk(c, inside, keep, cb || handed));
  };
  ts.forEachChild(sf, n => walk(n, false, true));
}
const layers = {};
for (const k in defs) {
  const d = defs[k].filter(x => x.kind !== 'value' || defs[k].some(y => y.size)); if (d.length < 2 || !d.some(x => x.size)) continue;
  // a later layer "wraps" when the function as it was is read while loading, between the layer before it and this one
  d.forEach((x, i) => { if (!i) { x.how = 'made'; return; } const from = d[i - 1].order; const own = k.includes('.') && whole[k.split('.')[0]];
    x.how = x.selfish || (reads[k] || []).some(r => !r.deferred && r.order > from && r.order < x.order) ? 'wraps' : x.maybe || (own || []).some(o => o > from && o < x.order) ? 'may wrap' : 'replaces'; });
  layers[k] = d;
}
const arg = process.argv[2];
// Dead: replaced by a later layer that never looked at it. "nowhere" = made once, and its name is found nowhere else in the game, its texts or index.html.
const html = fs.readFileSync(path.join(base, 'index.html'), 'utf8');
// Not dead, though replaced: the title page is drawn several times while the files load, and the order of LG's keys is the order of its tabs.
const STILL = ['v2ModePage', 'LG.Records'];
const dead = Object.entries(layers).filter(([k]) => !STILL.includes(k)).flatMap(([k, d]) => d.slice(0, -1).filter((x, i) => x.size && d[i + 1].how === 'replaces').map(x => ({ name: k, ...x, by: d[d.indexOf(x) + 1].f + ':' + d[d.indexOf(x) + 1].line })));
const nowhere = Object.entries(defs).filter(([k, d]) => d.length === 1 && d[0].size && !k.includes('.') && !html.includes(k.split('.').pop())).filter(([k, [d]]) => !(words[k.split('.').pop()] || []).some(w => w.f !== d.f || w.pos < d.start || w.pos >= d.end)).map(([name, [d]]) => ({ name, ...d }));
if (arg === '--json') console.log(JSON.stringify({ files, layers, dead, nowhere }));
else if (arg === '--dead') { for (const x of dead) console.log(`${x.name}  ${x.f}:${x.line}  ${x.size} bytes, replaced by ${x.by}`); for (const x of nowhere) console.log(`${x.name}  ${x.f}:${x.line}  ${x.size} bytes, never used`); console.log(`${dead.length} replaced (${dead.reduce((a, x) => a + x.size, 0)} bytes), ${nowhere.length} never used (${nowhere.reduce((a, x) => a + x.size, 0)} bytes)`); }
else if (arg) { for (const x of layers[arg] || defs[arg] || []) console.log(`${x.how || x.kind}  ${x.f}:${x.line}  ${x.size} bytes`); }
else {
  const all = Object.entries(layers), by = {}; for (const [k, d] of all) for (const x of d.slice(1)) if (x.f !== d[0].f) { const b = by[x.f] ||= { wraps: 0, 'may wrap': 0, replaces: 0, over: {} }; b[x.how]++; b.over[d[0].f] = (b.over[d[0].f] || 0) + 1; }
  console.log(`${files.length} scripts, ${all.length} functions changed after they were made, ${all.reduce((a, [, d]) => a + d.length - 1, 0)} layers, deepest:`);
  for (const [k, d] of all.sort((a, b) => b[1].length - a[1].length).slice(0, 40)) console.log(`  ${d.length}  ${k}  ${d.map(x => (x.how === 'replaces' ? '!' : '') + path.basename(x.f, '.js')).join(' > ')}`);
  console.log('\nfile: wraps / may wrap / replaces, of which files'); for (const f of files) if (by[f]) console.log(`  ${f}: ${by[f].wraps} / ${by[f]['may wrap']} / ${by[f].replaces}  ${Object.entries(by[f].over).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([n, c]) => path.basename(n, '.js') + ' ' + c).join(', ')}`);
}
