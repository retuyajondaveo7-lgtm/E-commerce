// Views: catalog, product detail, bag, checkout.
const stockOf = p => p.variants.reduce((s, v) => s + v.stock, 0);
const badge = n => { const t = n === 0 ? 'Out of stock' : n <= 5 ? 'Low stock' : 'In stock'; return `<span class="badge ${t.split(' ')[0]}">${t}</span>`; };
const photoNo = p => Number(p.sku.slice(3)) - 1000;
const pic = p => `<img class="pic" src="${esc(p.image || 'images/' + photoNo(p) + '.jpg')}" alt="${esc(p.title)}" onerror="nextPhoto(this,${photoNo(p) || 0},'${art(p)}')">`;
function nextPhoto(img, n, fallback) { const ext = ['png', 'jpeg', 'webp'][img.dataset.try || 0]; img.dataset.try = Number(img.dataset.try || 0) + 1; if (ext) img.src = `images/${n}.${ext}`; else { img.onerror = null; img.src = fallback; } }
const tag = c => `<span class="tag price">${peso(c)}</span>`;
const filter = { q: '', cat: '', sort: 'new' };

routes.home = () => {
  const cats = [...new Set(products.map(p => p.category))];
  app.innerHTML = `<section class="hero"><h1>Wear what's fresh.</h1><p>Clothes, shoes, bags and jewelry for every day.</p></section>
  <div class="filters"><input id="q" type="search" aria-label="Search products" placeholder="Search products" value="${esc(filter.q)}">
  <select id="cat" aria-label="Category"><option value="">All categories</option>${cats.map(c => `<option ${c === filter.cat ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select>
  <select id="sort" aria-label="Sort by"><option value="new">Newest</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option></select></div><div class="grid" id="grid"></div><nav class="pager" id="pages" aria-label="Pages"></nav>`;
  $('#sort').value = filter.sort;
  const draw = () => {
    const q = filter.q.toLowerCase();
    const list = products.filter(p => (!filter.cat || p.category === filter.cat) && (p.title + p.description + p.category).toLowerCase().includes(q))
      .sort((a, b) => filter.sort === 'low' ? a.price - b.price : filter.sort === 'high' ? b.price - a.price : b.created - a.created);
    const pages = Math.max(1, Math.ceil(list.length / 12));
    filter.page = Math.min(pages, Math.max(1, filter.page || 1));
    $('#grid').innerHTML = list.slice((filter.page - 1) * 12, filter.page * 12).map(p => {
      const flag = !stockOf(p) ? 'SOLD OUT' : p.was > p.price ? 'SALE' : Number(p.sku.slice(3)) <= 1008 ? 'NEW' : '';
      return `<div data-id="${p.id}"><a class="card" href="#/product/${p.id}">${flag ? `<span class="flag">${flag}</span>` : ''}${pic(p)}<small>${esc(p.category)}</small><h2 title="${esc(p.title)}">${esc(p.title)}</h2></a><span class="price">${peso(p.price)}</span> ${p.was > p.price ? `<s class="price">${peso(p.was)}</s>` : ''}<br>${badge(stockOf(p))}
      <div class="sizes">${p.variants.map(v => `<button data-size="${esc(v.name)}" ${v.stock ? '' : 'disabled'}>${esc(v.name)}</button>`).join('')}</div><button class="add" ${stockOf(p) ? '' : 'disabled'}>Add to cart</button></div>`;
    }).join('') || '<p>No products match. Try another search or category.</p>';
    app.querySelectorAll('#grid > div[data-id]').forEach(card => {
      const p = products.find(p => p.id === card.dataset.id);
      let size = p.variants.find(v => v.stock)?.name;
      card.querySelectorAll('[data-size]').forEach(b => { b.classList.toggle('on', b.dataset.size === size); b.onclick = () => { size = b.dataset.size; card.querySelectorAll('[data-size]').forEach(x => x.classList.toggle('on', x === b)); }; });
      card.querySelector('.add').onclick = () => addToCart(p, size, 1);
    });
    $('#pages').innerHTML = `<button data-go="${filter.page - 1}" aria-label="Previous page" ${filter.page === 1 ? 'disabled' : ''}>←</button>${Array.from({ length: pages }, (_, i) => `<button class="${i + 1 === filter.page ? '' : 'alt'}" data-go="${i + 1}">${i + 1}</button>`).join('')}<button data-go="${filter.page + 1}" aria-label="Next page" ${filter.page === pages ? 'disabled' : ''}>→</button>`;
    app.querySelectorAll('[data-go]').forEach(b => b.onclick = () => { filter.page = Number(b.dataset.go); draw(); $('#grid').scrollIntoView(); });
  };
  for (const k of ['q', 'cat', 'sort']) $('#' + k).oninput = e => { filter[k] = e.target.value; filter.page = 1; draw(); };
  draw();
};
function addToCart(p, variant, qty) {
  const stock = p.variants.find(v => v.name === variant)?.stock || 0;
  let line = cart.find(i => i.id === p.id && i.variant === variant);
  if (!Number.isInteger(qty) || qty < 1) return toast('Enter a quantity of at least 1.');
  if (!stock) return toast('That option is out of stock.');
  if (!line) cart.push(line = { id: p.id, variant, qty: 0 });
  const next = line.qty + qty;
  line.qty = Math.min(next, stock); saveCart();
  toast(next > stock ? `Only ${stock} available. Your bag has the maximum.` : `Added to bag (${variant}).`);
}
routes.product = pid => {
  const p = products.find(x => x.id === pid);
  if (!p) return app.innerHTML = '<p>That product is gone. <a href="#/">Back to shop</a></p>';
  const first = p.variants.find(v => v.stock) || p.variants[0];
  app.innerHTML = `<p><a href="#/">Back to shop</a></p><div class="two">${pic(p)}<div><h1>${esc(p.title)}</h1><p>${tag(p.price)}</p><p>${esc(p.description)}</p><p>${esc(p.category)}, SKU ${esc(p.sku)}</p>
  <label>Size or color<select id="v">${p.variants.map(v => `<option value="${esc(v.name)}" ${v === first ? 'selected' : ''}>${esc(v.name)}${v.stock ? '' : ' (sold out)'}</option>`).join('')}</select></label><p id="left"></p>
  <label>Quantity<input id="n" type="number" min="1" value="1"></label><button id="add">Add to bag</button></div></div>`;
  const update = () => { const v = p.variants.find(v => v.name === $('#v').value); $('#left').innerHTML = `${badge(v.stock)}, ${v.stock} remaining`; $('#add').disabled = !v.stock; $('#n').max = v.stock; };
  $('#v').onchange = update; update();
  $('#add').onclick = () => addToCart(p, $('#v').value, Number($('#n').value));
};
const summary = q => `<table>${q.lines.map(l => `<tr><td>${esc(l.title)} (${esc(l.variant)})<br>${l.qty} × ${peso(l.unit)}</td><td>${peso(l.total)}</td></tr>`).join('')}
<tr><td>Subtotal (${q.count} items)</td><td>${peso(q.subtotal)}</td></tr><tr><td>Discount</td><td>-${peso(q.discount)}</td></tr><tr><td>Shipping</td><td>${peso(q.shipping)}</td></tr><tr><td><b>Total</b> (includes ${peso(q.vat)} VAT)</td><td><b>${peso(q.total)}</b></td></tr></table>`;

routes.cart = () => {
  // Trim the bag to what is still in stock.
  cart = cart.filter(i => { const v = products.find(p => p.id === i.id)?.variants.find(v => v.name === i.variant); if (v) i.qty = Math.min(i.qty, v.stock); return v && i.qty > 0; });
  saveCart();
  if (!cart.length) return app.innerHTML = '<h1>Your bag is empty</h1><a class="btn" href="#/">Start shopping</a>';
  const rows = cart.map((i, n) => { const p = products.find(p => p.id === i.id); return `<div class="panel row"><div><b>${esc(p.title)}</b> (${esc(i.variant)})<br><span class="price">${peso(p.price)}</span></div><div class="row"><button class="alt" data-n="${n}" data-d="-1" aria-label="Decrease">−</button><input class="qty" type="number" min="1" data-n="${n}" value="${i.qty}" aria-label="Quantity"><button class="alt" data-n="${n}" data-d="1" aria-label="Increase">+</button><button class="danger" data-n="${n}" data-remove>Remove</button></div></div>`; }).join('');
  const sub = cart.reduce((s, i) => s + products.find(p => p.id === i.id).price * i.qty, 0);
  const ship = sub >= 200000 ? 0 : 9900;
  app.innerHTML = `<h1>Your bag</h1><div class="two"><div>${rows}</div><div class="panel price"><p class="row"><span>Subtotal (${cart.reduce((s, i) => s + i.qty, 0)} items)</span>${peso(sub)}</p><p class="row"><span>Estimated shipping</span>${peso(ship)}</p><p class="row"><b>Estimated total</b><b>${peso(sub + ship)}</b></p><a class="btn" href="#/checkout">Check out</a> <button class="alt" id="clear">Clear bag</button></div></div>`;
  const setQty = (n, qty) => {
    const i = cart[n], stock = products.find(p => p.id === i.id).variants.find(v => v.name === i.variant).stock;
    if (qty > stock) toast(`Only ${stock} available.`);
    i.qty = Math.max(1, Math.min(stock, Math.floor(qty) || 1)); saveCart(); routes.cart();
  };
  app.querySelectorAll('[data-d]').forEach(b => b.onclick = () => setQty(b.dataset.n, cart[b.dataset.n].qty + Number(b.dataset.d)));
  app.querySelectorAll('input.qty').forEach(x => x.onchange = () => setQty(x.dataset.n, Number(x.value)));
  app.querySelectorAll('[data-remove]').forEach(b => b.onclick = () => { if (confirm('Remove this item?')) { cart.splice(b.dataset.n, 1); saveCart(); routes.cart(); } });
  $('#clear').onclick = () => { if (confirm('Clear your whole bag?')) { cart = []; saveCart(); routes.cart(); } };
};
routes.checkout = () => {
  if (!cart.length) return location.hash = '#/cart';
  const a = user.address || {}, key = crypto.randomUUID();
  let quote = null, ticket = 0;
  app.innerHTML = `<h1>Checkout</h1><form class="two"><div class="panel">${field('name', 'Recipient name', a.name || user.name)}${field('phone', 'Mobile number', a.phone, 'tel')}${field('email', 'Email', a.email || user.email, 'email')}${field('street', 'Street and barangay', a.street)}${field('city', 'City or municipality', a.city)}${field('province', 'Province', a.province)}
  <label>Delivery<select name="delivery"><option value="standard">Standard, 3 to 5 days</option><option value="express">Express, 1 to 2 days</option><option value="pickup">Store pickup</option></select></label>
  <label>Payment (simulated)<select name="payment"><option value="cod">Cash on delivery</option><option value="gcash">GCash</option><option value="card">Card</option></select></label><label>Promo code<input name="promo"></label></div>
  <div class="panel"><h2>Order review</h2><div id="review"></div><p class="error" role="alert"></p><button type="submit">Place order</button></div></form>`;
  const form = app.querySelector('form');
  const refresh = async () => {
    const t = ++ticket; quote = null; $('#review').textContent = 'Updating total…'; form.querySelector('.error').textContent = '';
    try { const q = await api('quote', 'POST', { items: cart, delivery: form.delivery.value, promo: form.promo.value }); if (t !== ticket) return; quote = q; $('#review').innerHTML = summary(q); }
    catch (e) { if (t === ticket) { $('#review').textContent = ''; form.querySelector('.error').textContent = e.message; } }
  };
  form.delivery.onchange = form.promo.onchange = refresh; refresh();
  onSubmit(form, async f => {
    if (!quote) throw new Error('Wait for the total, or fix the problem above.');
    if (f.payment !== 'cod' && !confirm(`Simulate a ${f.payment === 'gcash' ? 'GCash' : 'card'} payment of ${peso(quote.total)}?`)) return;
    const order = await api('orders', 'POST', { items: cart, shipping: f, delivery: f.delivery, payment: f.payment, promo: f.promo, expectedTotal: quote.total, key });
    cart = []; saveCart(); location.hash = '#/order/' + order.id;
  });
};
