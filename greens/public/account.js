// Views: sign in, orders, receipt, store management.
const when = t => new Date(t).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' });
routes.login = () => {
  let register = false;
  const draw = () => {
    app.innerHTML = `<form class="panel" style="max-width:420px;margin:auto"><h1>${register ? 'Create account' : 'Sign in'}</h1>${register ? field('name', 'Full name') : ''}${field('email', 'Email', '', 'email')}${field('password', 'Password', '', 'password', 'minlength="8"')}<p class="error" role="alert"></p><button type="submit">${register ? 'Create account' : 'Sign in'}</button> <button type="button" class="alt" id="swap">${register ? 'I have an account' : 'I’m new here'}</button></form>`;
    $('#swap').onclick = () => { register = !register; draw(); };
    onSubmit(app.querySelector('form'), async f => { user = await api(register ? 'register' : 'login', 'POST', f); location.hash = cart.length ? '#/checkout' : '#/'; });
  };
  draw();
};
routes.orders = async () => {
  const list = await api('orders'), a = user.address || {};
  app.innerHTML = `<h1>My orders</h1>` + (list.map(o => `<a class="panel row card" href="#/order/${o.id}"><b>${o.id}</b><span>${when(o.date)}</span><span class="badge">${o.status}</span><span class="price">${peso(o.total)}</span></a>`).join('') || '<p>No orders yet. <a href="#/">Find something you like</a>.</p>')
    + `<h2>Saved shipping details</h2><form class="panel">${field('name', 'Recipient name', a.name || user.name)}${field('phone', 'Mobile number', a.phone, 'tel')}${field('email', 'Email', a.email || user.email, 'email')}${field('street', 'Street and barangay', a.street)}${field('city', 'City or municipality', a.city)}${field('province', 'Province', a.province)}<p class="error" role="alert"></p><button type="submit">Save details</button></form>`;
  onSubmit(app.querySelector('form'), async f => { user = await api('me', 'PUT', f); toast('Details saved.'); });
};
routes.order = async oid => {
  const o = (await api(user.role === 'admin' ? 'admin/orders' : 'orders')).find(o => o.id === oid);
  if (!o) return app.innerHTML = '<p>Order not found.</p>';
  const s = o.shipping_to;
  app.innerHTML = `<div class="panel" style="max-width:640px;margin:auto"><h1>Green$ receipt</h1><p>${o.status === 'Cancelled' ? 'This order was cancelled.' : 'Thank you for your order.'}</p><p><b>${o.id}</b><br>${when(o.date)}<br>Status: ${o.status}<br>Payment: ${o.payment.toUpperCase()} (simulated), delivery: ${o.delivery}</p>
  <p>${esc(s.name)}, ${esc(s.phone)}, ${esc(s.email)}<br>${esc(s.street)}, ${esc(s.city)}, ${esc(s.province)}</p>${summary(o)}
  <h2>Tracking</h2><ol>${o.history.map(h => `<li>${h.status}, ${when(h.at)}</li>`).join('')}</ol>
  <div class="noprint"><button id="print">Print receipt</button> ${['Pending', 'Paid/Processing'].includes(o.status) && user.role !== 'admin' ? '<button class="danger" id="cancel">Cancel order</button>' : ''}</div></div>`;
  $('#print').onclick = () => print();
  if ($('#cancel')) $('#cancel').onclick = e => { if (confirm('Cancel this order?')) busy(e.target, async () => { await api(`orders/${o.id}/cancel`, 'POST', {}); await route(); }); };
};
const NEXT = { 'Pending': ['Paid/Processing', 'Cancelled'], 'Paid/Processing': ['Shipped', 'Cancelled'], 'Shipped': ['Delivered'] };
routes.admin = async () => {
  if (user.role !== 'admin') return app.innerHTML = '<p>Admins only.</p>';
  const orders = await api('admin/orders');
  const sales = orders.filter(o => o.status !== 'Cancelled').reduce((s, o) => s + o.total, 0);
  app.innerHTML = `<h1>Manage store</h1><p>${orders.length} orders, ${peso(sales)} in order value, ${products.filter(p => stockOf(p) <= 5).length} products low or out of stock.</p><div class="two"><section><h2>Products</h2><button id="new">Add product</button><div id="editor"></div>
  ${products.map(p => `<div class="panel row"><span>${esc(p.title)}<br>${peso(p.price)}, stock ${stockOf(p)} ${badge(stockOf(p))}</span><span><button class="alt" data-edit="${p.id}">Edit</button> <button class="danger" data-del="${p.id}">Delete</button></span></div>`).join('') || '<p>No products.</p>'}</section>
  <section><h2>Orders</h2>${orders.map(o => `<div class="panel row"><span><a href="#/order/${o.id}">${o.id}</a><br>${esc(o.shipping_to.name)}, ${peso(o.total)}<br><b>${o.status}</b></span><span>${(NEXT[o.status] || []).map(n => `<button class="alt" data-order="${o.id}" data-status="${n}">${n}</button>`).join(' ')}</span></div>`).join('') || '<p>No orders yet.</p>'}</section></div>`;
  const edit = (p = {}) => {
    $('#editor').innerHTML = `<form class="panel">${field('title', 'Title', p.title)}${field('sku', 'SKU', p.sku)}${field('category', 'Category', p.category)}${field('price', 'Price in pesos', p.price >= 0 ? p.price / 100 : '', 'number', 'min="0" step="0.01"')}
    <label>Description<textarea name="description" required>${esc(p.description)}</textarea></label><label>Photo link (optional)<input name="image" value="${esc(p.image)}"></label><label>Or upload a photo under 60 KB<input type="file" accept="image/*" onchange="readPhoto(this)"></label>
    ${field('variants', 'Variants and stock, like S:5, M:10', p.variants?.map(v => v.name + ':' + v.stock).join(', '))}<p class="error" role="alert"></p><button type="submit">Save product</button></form>`;
    onSubmit($('#editor form'), async f => {
      const variants = f.variants.split(',').filter(x => x.trim()).map(x => { const [name, stock] = x.split(':'); return { name: name.trim(), stock: stock?.trim() ? Number(stock) : -1 }; });
      if (variants.some(v => !Number.isInteger(v.stock) || v.stock < 0)) throw new Error('Give each variant a stock of 0 or more, like M:10.');
      await api('admin/products' + (p.id ? '/' + p.id : ''), p.id ? 'PUT' : 'POST', { ...f, price: Math.round(f.price * 100), variants });
      toast('Product saved.'); await route();
    });
    $('#editor').scrollIntoView();
  };
  $('#new').onclick = () => edit();
  app.querySelectorAll('[data-edit]').forEach(b => b.onclick = () => edit(products.find(p => p.id === b.dataset.edit)));
  app.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { if (confirm('Delete this product? Past orders keep their details.')) busy(b, async () => { await api('admin/products/' + b.dataset.del, 'DELETE', {}); await route(); }); });
  app.querySelectorAll('[data-order]').forEach(b => b.onclick = () => { if (confirm(`Mark as ${b.dataset.status}?`)) busy(b, async () => { await api('admin/orders/' + b.dataset.order, 'PATCH', { status: b.dataset.status }); await route(); }); });
};
