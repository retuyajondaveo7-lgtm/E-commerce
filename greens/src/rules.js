// Business rules: validation and pricing. All money is in centavos.
class Bad extends Error { constructor(msg, status = 400) { super(msg); this.status = status; } }
const clean = (v, max = 120) => String(v ?? '').trim().slice(0, max);
const need = (v, label, max) => { const s = clean(v, max); if (!s) throw new Bad(`${label} is required.`); return s; };
const email = v => { const s = clean(v).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s)) throw new Bad('Enter a valid email address.'); return s; };
const phone = v => { const s = clean(v).replace(/[\s-]/g, ''); if (!/^(\+63|0)9\d{9}$/.test(s)) throw new Bad('Enter a PH mobile number, like 09171234567.'); return s; };
const whole = (v, label, min) => { const n = Number(v); if (!Number.isInteger(n) || n < min || n > 1e8) throw new Bad(`${label} must be a whole number of at least ${min}.`); return n; };
const DELIVERY = { standard: 9900, express: 19900, pickup: 0 };
const PAYMENTS = ['cod', 'gcash', 'card'];
const FLOW = { 'Pending': ['Paid/Processing', 'Cancelled'], 'Paid/Processing': ['Shipped', 'Cancelled'], 'Shipped': ['Delivered'], 'Delivered': [], 'Cancelled': [] };

// Prices every line from the catalog; client prices are never used.
function price(products, items, delivery = 'standard', promo = '') {
  if (!Array.isArray(items) || !items.length) throw new Bad('Your bag is empty.');
  if (!Object.hasOwn(DELIVERY, delivery)) throw new Bad('Choose a delivery method.');
  const seen = new Set();
  const lines = items.map(i => {
    const p = products.find(x => x.id === i.id), v = p?.variants.find(x => x.name === i.variant);
    if (!v) throw new Bad('An item in your bag is no longer sold. Remove it to continue.', 409);
    const qty = whole(i.qty, 'Quantity', 1), key = p.id + '|' + v.name;
    if (seen.has(key)) throw new Bad('Duplicate bag line.');
    seen.add(key);
    if (qty > v.stock) throw new Bad(`Only ${v.stock} left of ${p.title} (${v.name}).`, 409);
    return { id: p.id, title: p.title, variant: v.name, unit: p.price, qty, total: p.price * qty };
  });
  const subtotal = lines.reduce((s, l) => s + l.total, 0);
  const code = clean(promo, 20).toUpperCase();
  if (code && code !== 'GREEN10') throw new Bad('That promo code is not valid.');
  const discount = code ? Math.round(subtotal * 0.1) : 0;
  const shipping = delivery === 'standard' && subtotal >= 200000 ? 0 : DELIVERY[delivery];
  const total = subtotal - discount + shipping;
  return { lines, count: lines.reduce((s, l) => s + l.qty, 0), subtotal, discount, shipping, vat: Math.round((subtotal - discount) * 12 / 112), total };
}
function productInput(b) {
  const variants = (Array.isArray(b.variants) ? b.variants : []).map(v => ({ name: need(v.name, 'Variant name', 30), stock: whole(v.stock, 'Stock', 0) }));
  if (!variants.length || new Set(variants.map(v => v.name)).size !== variants.length) throw new Bad('Add at least one variant, with unique names.');
  const image = clean(b.image, 90000);
  if (image && !/^(https:\/\/|data:image\/)/.test(image)) throw new Bad('Image URL must start with https://');
  return { title: need(b.title, 'Title'), sku: need(b.sku, 'SKU', 30), category: need(b.category, 'Category', 30), description: need(b.description, 'Description', 600), price: whole(b.price, 'Price (centavos)', 0), image, variants };
}
module.exports = { Bad, clean, need, email, phone, price, productInput, PAYMENTS, FLOW };
