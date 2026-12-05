import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { openDatabase, snapshot } from './database.js';
import { users, classes } from './catalog.js';
import { submitBooking } from './booking.js';
import { exportAnalytics } from './analytics.js';
import { purgeExpired } from './retention.js';

const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/style.css': ['style.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};
function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(value));
}
async function readJson(req) {
  const chunks = []; let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 8192) throw Error('Request too large');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString());
}
export function makeServer(db) {
  return createServer(async (req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    try {
      if (req.method === 'GET' && assets[path]) {
        const [file, type] = assets[path];
        res.writeHead(200, {'Content-Type': type, 'Cache-Control':'no-store'});
        return res.end(readFileSync(new URL('../public/' + file, import.meta.url)));
      }
      if (req.method === 'GET' && path === '/api/catalog') return json(res, 200, { users, classes });
      if (req.method === 'GET' && path === '/api/inspection') return json(res, 200, snapshot(db));
      if (req.method === 'GET' && path === '/api/analytics.csv') {
        res.writeHead(200, { 'Content-Type': 'text/csv; charset=utf-8',
          'Content-Disposition': 'attachment; filename="analytics-export.csv"', 'Cache-Control':'no-store' });
        return res.end(exportAnalytics(db));
      }
      if (req.method === 'POST' && path === '/api/bookings') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{message:'Use application/json.'});
        let body; try { body = await readJson(req); } catch { return json(res,400,{message:'Invalid JSON.'}); }
        const result = submitBooking(db, body);
        return json(res, result.status, result.body);
      }
      if (req.method === 'POST' && path === '/api/maintenance/purge') {
        if (req.headers['content-type']?.split(';')[0] !== 'application/json') return json(res,415,{message:'Use application/json.'});
        return json(res, 200, purgeExpired(db));
      }
      return json(res, 404, { message: 'Not found.' });
    } catch (err) {
      console.error('Lab request failed:', err.message);
      return json(res, 500, { message: 'Lab request failed; inspect server console.' });
    }
  });
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const db = openDatabase();
  const port = Number(process.env.PORT || 3000);
  makeServer(db).listen(port, '127.0.0.1', () => console.log('MoveAura Privacy Lab: http://127.0.0.1:' + port));
}
