// Shared: API client, state, helpers and router.
const $ = s => document.querySelector(s), app = $('#app'), routes = {};
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const peso = c => '₱' + (c / 100).toLocaleString('en-PH', { minimumFractionDigits: 2 });
let noServer = location.protocol === 'file:', user = null, products = [], cart = [];
try { cart = JSON.parse(localStorage.getItem('cart')) || []; } catch {}
async function api(url, method = 'GET', body) {
  if (noServer) return localApi(url, method, body);
  let res;
  try { res = await fetch('/api/' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body && JSON.stringify(body) }); }
  catch { throw new Error('Cannot reach the store. Check your connection and try again.'); }
  const data = await res.json().catch(() => undefined);
  // A plain file server or preview has no /api: switch to the in-browser store.
  if (data === undefined && [200, 404, 405, 501].includes(res.status)) { noServer = true; return localApi(url, method, body); }
  if (data === undefined) throw new Error('The server is not ready. Wait a moment and try again.');
  if (!res.ok || data?.error) throw new Error(data.error);
  return data;
}
const toast = m => { $('#toast').textContent = m; clearTimeout(toast.t); toast.t = setTimeout(() => $('#toast').textContent = '', 3500); };
function saveCart() { try { localStorage.setItem('cart', JSON.stringify(cart)); } catch {} drawNav(); }
function drawNav() {
  const n = cart.reduce((s, i) => s + i.qty, 0);
  $('#nav').innerHTML = `<a href="#/">Shop</a><a href="#/cart">Bag (${n})</a>` + (user ? `<a href="#/orders">My orders</a>${user.role === 'admin' ? '<a href="#/admin">Manage store</a>' : ''}<button class="alt" id="out">Sign out</button>` : '<a href="#/login">Sign in</a>');
  if (user) $('#out').onclick = e => busy(e.target, async () => { await api('logout', 'POST', {}); user = null; location.hash = '#/'; drawNav(); });
}
// Disables the button while a request runs, preventing double submits.
async function busy(btn, fn) {
  if (btn.disabled) return;
  btn.disabled = true;
  try { await fn(); }
  catch (e) { const box = btn.closest('form')?.querySelector('.error'); box ? box.textContent = e.message : toast(e.message); }
  finally { btn.disabled = false; }
}
const onSubmit = (form, fn) => form.onsubmit = e => { e.preventDefault(); busy(form.querySelector('[type=submit]'), () => fn(Object.fromEntries(new FormData(form)))); };
const field = (name, label, value = '', type = 'text', extra = '') => `<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" required ${extra}></label>`;
async function route() {
  const [name, arg] = location.hash.slice(2).split('/');
  app.innerHTML = '<p>Loading…</p>';
  try {
    [user, products] = await Promise.all([api('me'), api('products')]);
    drawNav();
    if (['orders', 'order', 'checkout', 'admin'].includes(name) && !user) return location.hash = '#/login';
    await (routes[name || 'home'] || routes.home)(arg);
    scrollTo(0, 0);
  } catch (e) { app.innerHTML = `<p class="error">${esc(e.message)}</p><button onclick="route()">Try again</button>`; }
}
addEventListener('hashchange', route);
addEventListener('DOMContentLoaded', route);
