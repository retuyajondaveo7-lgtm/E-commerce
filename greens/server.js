// HTTP layer: routing, auth and authorization.
const http = require('http'), fs = require('fs'), path = require('path');
const { data, save, id, hash, verify } = require('./src/db');
const R = require('./src/rules'), { Bad } = R;
const pub = u => u && { name: u.name, email: u.email, role: u.role, address: u.address };
const address = b => ({ name: R.need(b.name, 'Recipient name'), phone: R.phone(b.phone), email: R.email(b.email), street: R.need(b.street, 'Street address', 200), city: R.need(b.city, 'City'), province: R.need(b.province, 'Province') });
const find = (list, key) => { const x = list.find(i => i.id === key); if (!x) throw new Bad('Not found.', 404); return x; };
function login(res, u) {
  const token = id() + id();
  data.sessions[token] = { user: u.id, expires: Date.now() + 7 * 864e5 };
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${process.env.RENDER ? '; Secure' : ''}`);
  save(); return pub(u);
}
function move(order, status) {
  if (!R.FLOW[order.status].includes(status)) throw new Bad(`A ${order.status} order cannot become ${status}.`, 409);
  if (status === 'Cancelled') for (const l of order.lines) { const v = data.products.find(p => p.id === l.id)?.variants.find(v => v.name === l.variant); if (v) v.stock += l.qty; }
  order.status = status; order.history.push({ status, at: Date.now() }); save(); return order;
}
// Handlers are synchronous, so each stock check and deduction runs without interruption (atomic).
function api(method, url, b, user, token, res) {
  const [a, key, sub] = url;
  const auth = () => { if (!user) throw new Bad('Please sign in first.', 401); };
  if (method === 'GET' && a === 'products') return data.products;
  if (method === 'GET' && a === 'me') return pub(user) || null;
  if (method === 'POST' && a === 'register') {
    const email = R.email(b.email), pw = String(b.password || '');
    if (pw.length < 8 || pw.length > 100) throw new Bad('Password needs 8 to 100 characters.');
    if (data.users.some(u => u.email === email)) throw new Bad('That email already has an account.', 409);
    const u = { id: id(), name: R.need(b.name, 'Name'), email, pass: hash(pw), role: 'customer', address: {} };
    data.users.push(u); return login(res, u);
  }
  if (method === 'POST' && a === 'login') {
    const u = data.users.find(u => u.email === R.clean(b.email).toLowerCase());
    if (!u || !verify(String(b.password || ''), u.pass)) throw new Bad('Wrong email or password.', 401);
    return login(res, u);
  }
  if (method === 'POST' && a === 'logout') { delete data.sessions[token]; save(); return {}; }
  if (method === 'POST' && a === 'quote') return R.price(data.products, b.items, b.delivery, b.promo);
  auth();
  if (method === 'POST' && a === 'reviews') {
    const p = find(data.products, b.id), rating = Number(b.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Bad('Choose 1 to 5 stars.');
    if (!data.orders.some(o => o.user === user.id && o.status !== 'Cancelled' && o.lines.some(l => l.id === p.id))) throw new Bad('Only buyers can review this item.', 403);
    p.reviews = (p.reviews || []).filter(r => r.user !== user.id);
    p.reviews.push({ user: user.id, name: user.name, rating, text: R.need(b.text, 'Review', 300) }); save(); return p;
  }
  if (method === 'PUT' && a === 'me') { user.address = address(b); save(); return pub(user); }
  if (a === 'orders') {
    if (method === 'GET') return data.orders.filter(o => o.user === user.id).reverse();
    if (method === 'POST' && !key) {
      const requestKey = R.need(b.key, 'Request key', 40);
      const prior = data.orders.find(o => o.user === user.id && o.key === requestKey);
      if (prior) return prior; // duplicate submit
      if (!R.PAYMENTS.includes(b.payment)) throw new Bad('Choose a payment method.');
      const ship = address(b.shipping || {}), q = R.price(data.products, b.items, b.delivery, b.promo);
      if (q.total !== b.expectedTotal) throw new Bad('Prices changed. Review your order again.', 409);
      for (const l of q.lines) data.products.find(p => p.id === l.id).variants.find(v => v.name === l.variant).stock -= l.qty;
      const status = b.payment === 'cod' ? 'Pending' : 'Paid/Processing';
      const order = { ...q, id: 'GS-' + Date.now().toString(36).toUpperCase() + '-' + id().slice(0, 4).toUpperCase(), user: user.id, key: requestKey, shipping_to: ship, delivery: b.delivery, payment: b.payment, status, date: Date.now(), history: [{ status, at: Date.now() }] };
      data.orders.push(order); user.address = ship; save(); return order;
    }
    if (method === 'POST' && sub === 'cancel') { const o = find(data.orders, key); if (o.user !== user.id) throw new Bad('Not found.', 404); return move(o, 'Cancelled'); }
  }
  if (a === 'admin') {
    if (user.role !== 'admin') throw new Bad('Admins only.', 403);
    if (key === 'orders') return method === 'GET' ? [...data.orders].reverse() : move(find(data.orders, sub), b.status);
    if (key === 'products') {
      if (method === 'DELETE') { find(data.products, sub); data.products.splice(data.products.findIndex(p => p.id === sub), 1); save(); return {}; }
      const input = R.productInput(b);
      if (data.products.some(p => p.sku === input.sku && p.id !== sub)) throw new Bad('That SKU is already used.', 409);
      let p;
      if (method === 'PUT') p = Object.assign(find(data.products, sub), input);
      else data.products.push(p = { ...input, id: id(), emoji: '🛍️', created: Date.now() });
      save(); return p;
    }
  }
  throw new Bad('Not found.', 404);
}
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp' };
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://x').pathname;
  const send = (code, body, type = 'application/json') => { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8', 'X-Content-Type-Options': 'nosniff' }); res.end(body); };
  if (!url.startsWith('/api/')) {
    const name = url === '/' ? 'index.html' : (url.startsWith('/images/') ? 'images/' : '') + path.basename(url);
    return fs.readFile(path.join(__dirname, 'public', name), (e, file) => e ? send(404, 'Not found', 'text/plain') : send(200, file, TYPES[path.extname(name)] || 'text/plain'));
  }
  let raw = '';
  req.on('data', c => { raw += c; if (raw.length > 1e5) req.destroy(); });
  req.on('end', () => {
    try {
      const token = /(?:^|; )sid=([a-f0-9]+)/.exec(req.headers.cookie || '')?.[1];
      const s = data.sessions[token], user = s && s.expires > Date.now() ? data.users.find(u => u.id === s.user) : null;
      if (req.method !== 'GET' && !/json/.test(req.headers['content-type'] || '')) throw new Bad('JSON only.', 415);
      send(200, JSON.stringify(api(req.method, url.slice(5).split('/'), JSON.parse(raw || '{}') || {}, user, token, res)));
    } catch (e) {
      if (!e.status) console.error(e);
      send(e.status || 500, JSON.stringify({ error: e.status ? e.message : 'Something went wrong. Try again.' }));
    }
  });
}).listen(process.env.PORT || 3000, () => console.log('Green$ running on http://localhost:' + (process.env.PORT || 3000)));
