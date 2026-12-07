// Deployment-configuration guards (Vercel). These cannot replace a real deploy, but they catch
// the mistakes behind "Using server.js as the root entrypoint" and MODULE_NOT_FOUND.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { builtinModules } = require('node:module');

const root = path.join(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8');
const pkg = JSON.parse(read('package.json'));
const jsFiles = (dir) => fs.readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? jsFiles(path.join(dir, d.name)) : d.name.endsWith('.js') ? [path.join(dir, d.name)] : []);

test('no file Vercel treats as a Node server entrypoint (server.* in root or src/)', () => {
  const re = /^server\.(js|cjs|mjs|ts|cts|mts)$/;
  for (const dir of ['.', 'src']) {
    const bad = fs.readdirSync(path.join(root, dir)).filter((f) => re.test(f));
    assert.deepStrictEqual(bad, [], `${dir}/ contains ${bad}`);
  }
});
test('package.json: no "main" server file; npm start uses local-server.js', () => {
  assert.ok(!pkg.main || !/server/.test(pkg.main), 'main = ' + pkg.main);
  assert.strictEqual(pkg.scripts.start, 'node local-server.js');
  assert.ok(fs.existsSync(path.join(root, 'local-server.js')));
});
test('vercel.json serves public/ and defines no rewrites/routes that could hide api/', () => {
  const v = JSON.parse(read('vercel.json'));
  assert.strictEqual(v.outputDirectory, 'public');
  assert.ok(!v.rewrites && !v.routes && !v.builds);
  assert.ok(fs.existsSync(path.join(root, 'public', 'index.html')));
});
test('api/ has the three functions and each exports a handler', () => {
  for (const f of ['places', 'estimate', 'reports']) {
    assert.match(read(`api/${f}.js`), /module\.exports\s*=\s*async\s*\(req,\s*res\)/, f);
  }
});
test('api/ and src/ use only static requires (dynamic require cannot be traced by Vercel)', () => {
  for (const f of [...jsFiles('api'), ...jsFiles('src')]) {
    assert.ok(!/require\(\s*[^'"\s]/.test(read(f)), f + ' has a dynamic require()');
  }
});
test('every require in api/ and src/ resolves, and packages are listed in dependencies', () => {
  const builtins = new Set(builtinModules);
  for (const f of [...jsFiles('api'), ...jsFiles('src')]) {
    for (const m of read(f).matchAll(/require\(\s*['"]([^'"]+)['"]\s*\)/g)) {
      const req = m[1];
      if (req.startsWith('.')) {
        const base = path.resolve(root, path.dirname(f), req);
        assert.ok([base, base + '.js', path.join(base, 'index.js')].some((p) => fs.existsSync(p) && fs.statSync(p).isFile()),
          `${f}: cannot resolve ${req}`);
      } else {
        const name = req.replace(/^node:/, '').split('/')[0];
        assert.ok(builtins.has(name) || pkg.dependencies[name], `${f}: ${name} missing from dependencies`);
      }
    }
  }
});
