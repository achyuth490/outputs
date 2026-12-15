import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(fileURLToPath(import.meta.url));
const databaseFile = join(root, 'data', 'journeys.json');
const port = Number(process.env.PORT || 3000);
const allowedOrigin = process.env.FRONTEND_ORIGIN || '*';
const seed = {
  sessions: [
    { id: 'S-2841', initials: 'JD', customerType: 'Returning visitor', product: 'Everyday Tote', price: 68, source: 'Email campaign', events: [
      { time: '10:41:08', name: 'Arrived from an email campaign', detail: 'Product: Everyday Tote · $68', type: 'normal' },
      { time: '10:42:16', name: 'Compared 3 similar products', detail: 'Spent 48 seconds on delivery and returns details', type: 'normal' },
      { time: '10:44:52', name: 'Added tote to cart, then hesitated', detail: 'Opened shipping information twice · No purchase', type: 'friction' },
      { time: '10:45:20', name: 'Session ended', detail: 'Cart value: $68 · Recovery window: 24 hours', type: 'end' }
    ], signals: ['compared products', 'shipping details viewed twice', 'cart active', 'session ended without purchase'] },
    { id: 'S-1973', initials: 'MK', customerType: 'New visitor', product: 'Linen Weekend Shirt', price: 84, source: 'Organic search', events: [
      { time: '14:02:10', name: 'Arrived from organic search', detail: 'Product: Linen Weekend Shirt · $84', type: 'normal' },
      { time: '14:03:02', name: 'Read size and fit information', detail: 'Visited size guide twice · No size selected', type: 'friction' },
      { time: '14:04:11', name: 'Viewed customer reviews', detail: 'Looked for fit feedback · 4 reviews opened', type: 'normal' },
      { time: '14:05:40', name: 'Session ended', detail: 'No cart created · Recovery window: 24 hours', type: 'end' }
    ], signals: ['size guide viewed twice', 'reviews opened', 'no size selected', 'session ended without cart'] },
    { id: 'S-3308', initials: 'AR', customerType: 'Returning visitor', product: 'Ceramic Pour-over Set', price: 52, source: 'Direct', events: [
      { time: '09:18:03', name: 'Returned to a saved cart', detail: 'Product: Ceramic Pour-over Set · $52', type: 'normal' },
      { time: '09:19:27', name: 'Started checkout', detail: 'Entered delivery details · Cart value: $52', type: 'normal' },
      { time: '09:20:01', name: 'Card payment declined', detail: 'Payment attempt failed · Checkout exited', type: 'friction' },
      { time: '09:20:48', name: 'Session ended', detail: 'Cart still active · Recovery window: 24 hours', type: 'end' }
    ], signals: ['checkout started', 'card payment declined', 'checkout exited', 'cart still active'] }
  ],
  recoveries: []
};

async function readDatabase() {
  try { return JSON.parse(await readFile(databaseFile, 'utf8')); }
  catch (error) {
    if (error.code !== 'ENOENT') throw error;
    await mkdir(dirname(databaseFile), { recursive: true });
    await writeFile(databaseFile, JSON.stringify(seed, null, 2));
    return structuredClone(seed);
  }
}
async function saveDatabase(db) {
  await mkdir(dirname(databaseFile), { recursive: true });
  await writeFile(databaseFile, JSON.stringify(db, null, 2));
}
function send(res, status, value) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': allowedOrigin });
  res.end(JSON.stringify(value));
}
async function bodyJson(req) {
  let body = '';
  for await (const chunk of req) body += chunk;
  return body ? JSON.parse(body) : {};
}
function analyze(session) {
  const joined = session.signals.join(' ').toLowerCase();
  if (joined.includes('payment declined')) return { cause: 'Payment failure', confidence: 94, impact: 'High intent', explanation: 'This shopper reached checkout and attempted payment, then the card was declined and the session ended. The sequence points to a payment interruption rather than low product interest.', actionTitle: 'Offer a secure way to finish checkout', message: `Your ${session.product} is still in your cart. You can try another payment method to complete your order.`, signals: ['Checkout started', 'Card payment declined', 'Cart still active'] };
  if (joined.includes('size guide')) return { cause: 'Sizing uncertainty', confidence: 89, impact: 'Considering', explanation: 'This shopper checked the size guide more than once but never selected a size. The behavior suggests they need fit reassurance before they can confidently add the item to their cart.', actionTitle: 'Share a helpful fit guide', message: `Need help finding your fit? Take another look at the size guide for the ${session.product}.`, signals: ['Size guide viewed twice', 'Reviews opened', 'No size selected'] };
  return { cause: 'Delivery uncertainty', confidence: 87, impact: 'High intent', explanation: 'This shopper showed strong purchase intent, then repeatedly checked delivery details before leaving. Similar sessions that view shipping information twice are 2.4× more likely to abandon. The pattern points to missing delivery clarity rather than low product interest.', actionTitle: 'Send a helpful delivery estimate', message: `Still thinking it over? Your ${session.product} is in stock. Order today to see an estimated delivery date at checkout.`, signals: ['3 products compared', 'Shipping viewed 2×', 'Cart still active'] };
}
function contentType(path) {
  return ({ '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml' })[extname(path)] || 'application/octet-stream';
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  try {
    if (req.method === 'OPTIONS') { res.writeHead(204, { 'access-control-allow-origin': allowedOrigin, 'access-control-allow-methods': 'GET, POST, OPTIONS', 'access-control-allow-headers': 'content-type' }); return res.end(); }
    if (req.method === 'GET' && url.pathname === '/api/health') return send(res, 200, { ok: true, product: 'Threadline demo', storage: 'local JSON database' });
    if (req.method === 'GET' && url.pathname === '/api/sessions') {
      const db = await readDatabase();
      return send(res, 200, { sessions: db.sessions.map(({ id, initials, customerType, product, price }) => ({ id, initials, customerType, product, price })) });
    }
    const analysisMatch = url.pathname.match(/^\/api\/sessions\/([\w-]+)\/analysis$/);
    if (req.method === 'GET' && analysisMatch) {
      const db = await readDatabase();
      const session = db.sessions.find((item) => item.id === analysisMatch[1]);
      if (!session) return send(res, 404, { error: 'Session not found' });
      return send(res, 200, { session, analysis: analyze(session), method: 'transparent demo rules', demo: true });
    }
    if (req.method === 'POST' && url.pathname === '/api/recoveries') {
      const input = await bodyJson(req);
      const db = await readDatabase();
      const session = db.sessions.find((item) => item.id === input.sessionId);
      if (!session) return send(res, 404, { error: 'Session not found' });
      const recovery = { id: `R-${Date.now()}`, sessionId: session.id, action: String(input.action || 'Recovery approved').slice(0, 100), message: String(input.message || '').slice(0, 500), status: 'approved in demo', approvedAt: new Date().toISOString() };
      db.recoveries.push(recovery);
      await saveDatabase(db);
      return send(res, 201, { recovery, note: 'Saved locally for demo. No message was sent.' });
    }
    if (req.method === 'GET' && url.pathname === '/api/recoveries') {
      const db = await readDatabase();
      return send(res, 200, { recoveries: db.recoveries });
    }
    if (req.method !== 'GET') return send(res, 404, { error: 'Route not found' });
    const requested = url.pathname === '/' ? 'index.html' : decodeURIComponent(url.pathname.slice(1));
    const file = normalize(join(root, requested));
    if (!file.startsWith(root) || !existsSync(file)) return send(res, 404, { error: 'File not found' });
    res.writeHead(200, { 'content-type': contentType(file) });
    res.end(await readFile(file));
  } catch (error) {
    console.error(error);
    send(res, 500, { error: 'The local demo server encountered an error.' });
  }
});

server.listen(port, () => console.log(`Threadline demo is running at http://localhost:${port}`));
