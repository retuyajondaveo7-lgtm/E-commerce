// Storefront extras: product art, wishlist, reviews, size finder, outfit builder, help, effects.
const load = k => { try { return JSON.parse(localStorage.getItem(k)) || []; } catch { return []; } };
const keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const SHAPES = [
 'M70 60l30-15q20 20 40 0l30 15 30 40-30 20-10-12v112H80V108l-10 12-30-20z',
 'M75 55l30-10 15 20 15-20 30 10 30 100-25 8-10-45v102H80V118l-10 45-25-8z',
 'M80 45h80l12 190h-38l-14-130-14 130H68z', 'M90 70h60l40 150q-70 25-140 0z',
 'M95 40l10 35h30l10-35 5 60 35 125q-65 25-130 0l35-125z', 'M100 40h6l4 45h20l4-45h6l-2 65 22 130H80l22-130z',
 'M85 65q35-50 70 0l35 35 12 90-27 5-10-60v90H75v-90l-10 60-27-5 12-90z',
 'M75 60l35-15 10 25 10-25 35 15 22 135-27 4-10-75v101H90V124l-10 75-27-4z',
 'M35 150l50-5 30-30 30 35q60 10 65 40v15H35z', 'M40 190h160v18H40zM60 190q30-60 70 0h-14q-20-30-40 0zM170 208h16v30h-16z',
 'M55 105h130l-12 130H67zM85 105q0-55 35-55t35 55h-12q0-40-23-40t-23 40z',
 'M70 100q0-50 50-50t50 50v130H70zM90 160v45h60v-45z',
 'M120 70a70 70 0 1 0 1 0zm0 20a50 50 0 1 1-1 0z',
 'M100 40h40l6 55a50 50 0 0 1 0 90l-6 55h-40l-6-55a50 50 0 0 1 0-90zM120 110a30 30 0 1 0 1 0z',
 'M55 160q0-85 70-85t65 85l35 20q-40 18-70-5H55z',
 'M25 115h80q0 60-40 60t-40-60zm110 0h80q0 60-40 60t-40-60zm-32 5h34v10h-34z'];
const byCat = { Tops: 0, Bottoms: 2, Dresses: 4, Outerwear: 6, Suits: 7, Shoes: 8, Bags: 10, Jewelry: 12, Accessories: 14 };
function art(p) {
  const n = Number(p.sku.slice(3)) - 1001, i = SHAPES[n] ? n : byCat[p.category] ?? 0, h = (i * 47 + 140) % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 300"><defs><linearGradient id="b" x2="1" y2="1"><stop stop-color="hsl(${h},80%,92%)"/><stop offset="1" stop-color="hsl(${h + 60},75%,78%)"/></linearGradient><linearGradient id="c" x2="1" y2="1"><stop stop-color="hsl(${h},60%,45%)"/><stop offset="1" stop-color="hsl(${h + 50},65%,25%)"/></linearGradient></defs><rect width="240" height="300" fill="url(#b)"/><ellipse cx="120" cy="262" rx="75" ry="9" opacity=".12"/><path transform="translate(0 8)" d="${SHAPES[i]}" fill="url(#c)" fill-rule="evenodd"/><text x="120" y="290" font-size="14" text-anchor="middle" font-family="sans-serif">Photo ${n + 1}</text></svg>`;
  return 'data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27');
}
const readPhoto = input => { const f = input.files[0]; if (!f) return; if (f.size > 60000) return toast('Photo must be under 60 KB.'); const r = new FileReader(); r.onload = () => input.form.image.value = r.result; r.readAsDataURL(f); };
const mini = list => `<div class="grid">${list.map(p => `<div><a class="card" href="#/product/${p.id}">${pic(p)}<h2>${esc(p.title)}</h2></a><span class="price">${peso(p.price)}</span></div>`).join('')}</div>`;
// Hearts on every catalog card
new MutationObserver(() => app.querySelectorAll('#grid > div:not([data-h])').forEach(d => {
  d.dataset.h = 1; const pid = d.querySelector('a').hash.split('/')[2], b = document.createElement('button');
  const paint = () => { const on = load('wish').includes(pid); b.textContent = on ? '♥' : '♡'; b.setAttribute('aria-label', on ? 'Remove from wishlist' : 'Save to wishlist'); };
  b.className = 'alt heart'; b.onclick = () => { const w = load('wish'); keep('wish', w.includes(pid) ? w.filter(x => x !== pid) : [...w, pid]); paint(); }; paint(); d.append(b);
})).observe(app, { childList: true, subtree: true });
routes.wishlist = () => { const l = products.filter(p => load('wish').includes(p.id)); app.innerHTML = '<h1>My wishlist</h1>' + (l.length ? mini(l) : '<p>Nothing saved yet. Tap a heart in the shop.</p>'); };
const home = routes.home;
routes.home = () => {
  home();
  const h = app.querySelector('.hero');
  h.insertAdjacentHTML('afterend', `<div class="chips">${Object.keys(byCat).map(c => `<button class="alt">${c}</button>`).join('')}</div>`);
  app.querySelectorAll('.chips button').forEach(b => b.onclick = () => { const s = $('#cat'); s.value = b.textContent; s.dispatchEvent(new Event('input')); });
};
const detail = routes.product;
routes.product = pid => {
  detail(pid);
  const p = products.find(x => x.id === pid); if (!p) return;
  const seen = load('seen').filter(x => x !== pid), r = p.reviews || [];
  keep('seen', [pid, ...seen].slice(0, 4));
  if (p.variants.some(v => v.name === 'M')) {
    $('#left').insertAdjacentHTML('afterend', '<details><summary>Find my size</summary><label>Height (cm)<input id="ht" type="number"></label><label>Weight (kg)<input id="wt" type="number"></label><p id="fit"></p><small>S: chest 86–91 cm, M: 96–101, L: 106–111, XL: 116–121. An estimate only.</small></details>');
    $('#ht').oninput = $('#wt').oninput = () => { const h = +$('#ht').value, w = +$('#wt').value; $('#fit').textContent = h > 100 && w > 25 ? 'Suggested size: ' + (w < 55 ? 'S' : w < 70 ? 'M' : w < 85 ? 'L' : 'XL') + (h > 180 ? ' (consider one up for length)' : '') : ''; };
  }
  const also = products.filter(x => x.category !== p.category && stockOf(x)).slice(0, 4), past = seen.map(i => products.find(x => x.id === i)).filter(Boolean);
  app.insertAdjacentHTML('beforeend', `<h2>Reviews ${r.length ? '★ ' + (r.reduce((s, x) => s + x.rating, 0) / r.length).toFixed(1) : ''}</h2>${r.map(x => `<div class="panel">${'★'.repeat(x.rating)} <b>${esc(x.name)}</b><br>${esc(x.text)}</div>`).join('') || '<p>No reviews yet.</p>'}
  ${user ? '<form id="rev" class="panel"><label>Stars<select name="rating"><option>5</option><option>4</option><option>3</option><option>2</option><option>1</option></select></label>' + field('text', 'Your review') + '<p class="error" role="alert"></p><button type="submit">Post review</button></form>' : ''}
  <h2>Complete the look</h2>${mini(also)}${past.length ? '<h2>Recently viewed</h2>' + mini(past) : ''}`);
  if (user) onSubmit($('#rev'), async f => { await api('reviews', 'POST', { ...f, id: p.id }); await route(); });
};
routes.looks = () => {
  const groups = { Top: ['Tops', 'Outerwear', 'Dresses', 'Suits'], Bottom: ['Bottoms'], Shoes: ['Shoes'], Extra: ['Bags', 'Jewelry', 'Accessories'] };
  app.innerHTML = '<h1>Mix and match</h1><p>Build an outfit and see it together.</p><div class="grid">' + Object.entries(groups).map(([g, c]) => `<div><label>${g}<select data-look><option value="">None</option>${products.filter(p => c.includes(p.category) && stockOf(p)).map(p => `<option value="${p.id}">${esc(p.title)}</option>`).join('')}</select></label><div></div></div>`).join('') + '</div><h2 id="sum" class="price"></h2><button id="all">Add outfit to bag</button>';
  const picks = () => [...app.querySelectorAll('[data-look]')].map(s => products.find(p => p.id === s.value));
  const draw = () => { app.querySelectorAll('[data-look]').forEach((s, i) => s.parentElement.nextElementSibling.innerHTML = picks()[i] ? pic(picks()[i]) : ''); $('#sum').textContent = 'Outfit total: ' + peso(picks().reduce((t, p) => t + (p?.price || 0), 0)); };
  app.querySelectorAll('[data-look]').forEach(s => s.onchange = draw); draw();
  $('#all').onclick = () => { const l = picks().filter(Boolean); if (!l.length) return toast('Pick at least one item.'); l.forEach(p => addToCart(p, p.variants.find(v => v.stock).name, 1)); location.hash = '#/cart'; };
};
routes.help = () => app.innerHTML = '<h1>Help center</h1>' + [['How long is delivery?', 'Standard takes 3 to 5 days, express 1 to 2. Pickup is free.'], ['Can I cancel?', 'Yes, from the receipt page, until the order ships.'], ['Returns', 'Unworn items can be returned within 7 days (school demo policy).'], ['Payments', 'COD, GCash and card are simulated. No money moves.'], ['Contact', 'help@greens.ph (demo address).']].map(([q, a]) => `<details class="panel"><summary>${q}</summary><p>${a}</p></details>`).join('');
const cartView = routes.cart;
routes.cart = () => {
  cartView(); if (!cart.length) return;
  const s = cart.reduce((t, i) => t + products.find(p => p.id === i.id).price * i.qty, 0);
  app.querySelector('h1').insertAdjacentHTML('afterend', `<p>${s >= 200000 ? 'You have free standard shipping.' : peso(200000 - s) + ' more for free standard shipping.'}</p><progress max="200000" value="${s}" aria-label="Free shipping progress"></progress>`);
};
const receipt = routes.order;
routes.order = async oid => {
  await receipt(oid);
  const box = app.querySelector('.noprint'); if (!box) return;
  const o = (await api(user.role === 'admin' ? 'admin/orders' : 'orders')).find(o => o.id === oid);
  const step = { 'Pending': 1, 'Paid/Processing': 2, 'Shipped': 3, 'Delivered': 4 }[o.status] || 0;
  box.insertAdjacentHTML('beforebegin', `<progress max="4" value="${step}" aria-label="Order progress: ${o.status}"></progress>`);
  box.insertAdjacentHTML('beforeend', ' <button class="alt" id="again">Buy again</button>');
  $('#again').onclick = () => { o.lines.forEach(l => { const p = products.find(p => p.id === l.id); if (p) addToCart(p, l.variant, l.qty); }); location.hash = '#/cart'; };
};
document.querySelector('footer').insertAdjacentHTML('afterbegin', '<p><a href="#/looks">Mix and match</a> | <a href="#/wishlist">Wishlist</a> | <a href="#/help">Help and returns</a></p>');
$('header').insertAdjacentHTML('beforeend', '<div class="tools"><a href="#/looks">Outfits</a><a href="#/wishlist">♥ Wishlist</a><button class="alt" id="dark" aria-label="Toggle dark mode">◐</button></div>');
$('#dark').onclick = () => keep('dark', document.body.classList.toggle('dark'));
if (load('dark') === true) document.body.classList.add('dark');
// Cursor glow and a color burst when pointing at something clickable
if (!matchMedia('(prefers-reduced-motion: reduce)').matches && matchMedia('(hover: hover)').matches) {
  const glow = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'glow' }));
  let hue = 140, last;
  addEventListener('pointermove', e => { glow.style.translate = `${e.clientX}px ${e.clientY}px`; });
  addEventListener('pointerover', e => {
    const t = e.target.closest('a,button,select,input,summary'); if (!t || t === last) { last = t; return; }
    last = t; hue = (hue + 67) % 360; glow.style.setProperty('--h', hue);
    const s = document.body.appendChild(Object.assign(document.createElement('i'), { className: 'burst' }));
    s.style.cssText = `left:${e.clientX}px;top:${e.clientY}px;--h:${hue}`; s.onanimationend = () => s.remove();
  });
}
