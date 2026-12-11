const http = require('http');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const DATA_FILE = path.join(DATA_DIR, 'messages.json');

let memoryMessages = null; // запасное хранилище для платформ с эфемерным диском (Render)

function ensureData() {
  try {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
    if (!fs.existsSync(DATA_FILE)) fs.writeFileSync(DATA_FILE, '[]', 'utf8');
  } catch (e) {
    // На Render диск может быть доступен только для чтения — работаем в памяти
  }
}

function readMessages() {
  ensureData();
  try {
    const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
    memoryMessages = Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    if (memoryMessages === null) memoryMessages = [];
  }
  return memoryMessages;
}

function writeMessages(messages) {
  memoryMessages = messages;
  ensureData();
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(messages, null, 2), 'utf8');
  } catch (e) {
    // Данные остаются в памяти процесса — для демонстрации этого достаточно
  }
}


// ---- Фото из Supabase Storage ----
const SUPABASE_URL = (process.env.SUPABASE_URL || '').replace(/\/+$/, '');
const SUPABASE_KEY = process.env.SUPABASE_ANON_KEY || '';
const SUPABASE_BUCKET = process.env.SUPABASE_BUCKET || 'photos';
const IMG_RE = /\.(jpe?g|png|webp|gif|avif)$/i;
let photoCache = { time: 0, data: null };

function demoPhotos() {
  const seeds = ['sky', 'cloud', 'sea', 'forest', 'city', 'mountain', 'sunset', 'river', 'field', 'night'];
  return seeds.map(s => ({ name: s, url: `https://picsum.photos/seed/${s}/900/700` }));
}

async function getPhotos() {
  if (!SUPABASE_URL || !SUPABASE_KEY) return { source: 'demo', photos: demoPhotos() };
  if (photoCache.data && Date.now() - photoCache.time < 60000) return photoCache.data;
  const r = await fetch(`${SUPABASE_URL}/storage/v1/object/list/${encodeURIComponent(SUPABASE_BUCKET)}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: SUPABASE_KEY,
      Authorization: `Bearer ${SUPABASE_KEY}`
    },
    body: JSON.stringify({ prefix: '', limit: 100, sortBy: { column: 'created_at', order: 'desc' } })
  });
  if (!r.ok) throw new Error('Supabase: ' + r.status);
  const files = await r.json();
  const photos = files
    .filter(f => f.name && IMG_RE.test(f.name))
    .map(f => ({
      name: f.name,
      url: `${SUPABASE_URL}/storage/v1/object/public/${encodeURIComponent(SUPABASE_BUCKET)}/${encodeURIComponent(f.name)}`
    }));
  photoCache = { time: Date.now(), data: { source: 'supabase', photos } };
  return photoCache.data;
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon'
};

const server = http.createServer((req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  // ---- API ----
  if (pathname === '/api/health') {
    res.writeHead(200, { 'Content-Type': MIME['.json'] });
    return res.end(JSON.stringify({ status: 'ok', time: new Date().toISOString() }));
  }

  if (pathname === '/api/photos' && req.method === 'GET') {
    getPhotos()
      .then(d => {
        res.writeHead(200, { 'Content-Type': MIME['.json'] });
        res.end(JSON.stringify(d));
      })
      .catch(err => {
        console.error(err.message);
        res.writeHead(502, { 'Content-Type': MIME['.json'] });
        res.end(JSON.stringify({ error: 'Не удалось получить фото' }));
      });
    return;
  }

  if (pathname === '/api/messages' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': MIME['.json'] });
    return res.end(JSON.stringify(readMessages()));
  }

  if (pathname === '/api/messages' && req.method === 'POST') {
    let body = '';
    req.on('data', chunk => {
      body += chunk;
      if (body.length > 100000) req.destroy();
    });
    req.on('end', () => {
      let payload;
      try { payload = JSON.parse(body || '{}'); } catch { payload = {}; }
      const name = String(payload.name || '').trim().slice(0, 40) || 'Аноним';
      const text = String(payload.text || '').trim().slice(0, 500);
      if (!text) {
        res.writeHead(400, { 'Content-Type': MIME['.json'] });
        return res.end(JSON.stringify({ error: 'Сообщение не может быть пустым' }));
      }
      const messages = readMessages();
      messages.unshift({
        id: Date.now().toString(36),
        name,
        text,
        date: new Date().toLocaleString('ru-RU')
      });
      writeMessages(messages.slice(0, 100));
      res.writeHead(200, { 'Content-Type': MIME['.json'] });
      res.end(JSON.stringify({ ok: true, count: Math.min(messages.length, 100) }));
    });
    return;
  }

  // ---- Static files ----
  let rel = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.join(ROOT, path.normalize(rel).replace(/^(\.\.[/\\])+/, ''));
  if (!filePath.startsWith(ROOT)) {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Forbidden');
  }

  fs.readFile(filePath, (err, data) => {
    if (err) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Страница не найдена');
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, { 'Content-Type': MIME[ext] || 'application/octet-stream' });
    res.end(data);
  });
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`✅ Сайт запущен: http://0.0.0.0:${PORT}`);
});
