// LOCAL DEVELOPMENT ONLY (npm start). Deliberately NOT named server.js: Vercel turns a root server.js
// into the whole app's function and ignores api/. On Vercel, api/*.js run as native functions.
// In production Vercel serves /public and runs the files in /api itself.
require('dotenv').config();
const http = require('http');
const fs = require('fs');
const path = require('path');
const { URL } = require('url');
const { logError } = require('./src/utils/logger');

const TYPES = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript' };

http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname.startsWith('/api/')) {
    const file = path.join(__dirname, 'api', path.basename(url.pathname) + '.js');
    if (!fs.existsSync(file)) { res.statusCode = 404; return res.end('{"success":false,"error":"Not found"}'); }
    let body = '';
    req.on('data', (c) => (body += c));
    req.on('end', () => {
      req.query = Object.fromEntries(url.searchParams);
      try { req.body = body ? JSON.parse(body) : {}; } catch { req.body = {}; }
      res.status = (c) => { res.statusCode = c; return res; };
      res.json = (o) => { res.setHeader('Content-Type', 'application/json'); res.end(JSON.stringify(o)); };
      try { Promise.resolve(require(file)(req, res)).catch(fail); } catch (e) { fail(e); }
      function fail(e) {
        logError('api', e);
        res.statusCode = 500; res.setHeader('Content-Type', 'application/json');
        res.end('{"success":false,"error":"Server error. Please try again later."}');
      }
    });
    return;
  }
  const rel = url.pathname === '/' ? 'index.html' : url.pathname;
  const file = path.join(__dirname, 'public', path.normalize(rel).replace(/^(\.\.[\\/])+/, ''));
  fs.readFile(file, (err, data) => {
    if (err) { res.statusCode = 404; return res.end('Not found'); }
    res.setHeader('Content-Type', TYPES[path.extname(file)] || 'application/octet-stream');
    res.end(data);
  });
}).listen(process.env.PORT || 3000, () => console.log('TaxiP running on http://localhost:' + (process.env.PORT || 3000)));
