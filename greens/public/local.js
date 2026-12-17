// GENERATED from src/ and server.js: lets index.html run with no server (demo only; data stays in this browser).
(() => {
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
const R = { Bad, clean, need, email, phone, price, productInput, PAYMENTS, FLOW };
const id = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), b => b.toString(16).padStart(2, '0')).join('');
const hash = (pw, salt = id()) => { let h = 2166136261; for (let i = 0; i < 5000; i++) for (const c of salt + pw) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return salt + ':' + (h >>> 0).toString(16); };
const verify = (pw, stored) => hash(pw, stored.split(':')[0]) === stored;
const SEED = [["Uniqlo Supima Cotton Tee","Tops",590,"👕"],["Ralph Lauren Oxford Shirt","Tops",5990,"👕"],["Levi's 501 Original Jeans","Bottoms",3999,"👖"],["Zara Pleated Midi Skirt","Bottoms",2295,"👖"],["H&M Floral Sundress","Dresses",1499,"👗"],["Mango Satin Slip Dress","Dresses",2995,"👗"],["Champion Reverse Weave Hoodie","Outerwear",3490,"🧥"],["Levi's Trucker Denim Jacket","Outerwear",4499,"🧥"],["Nike Court Vision Sneakers","Shoes",3895,"👟"],["Charles & Keith Block Heel Sandals","Shoes",2999,"👟"],["Coach Canvas Tote","Bags",14500,"👜"],["Herschel City Backpack","Bags",4990,"👜"],["Pandora Classic Hoop Earrings","Jewelry",3290,"💍"],["Fossil Leather Strap Watch","Accessories",7995,"🧢"],["New Era 9Forty Baseball Cap","Accessories",1595,"🧢"],["Ray-Ban Wayfarer Sunglasses","Accessories",8990,"🧢"],["Hugo Boss Slim Fit Tuxedo","Suits",34900,"🤵"],["Armani Two-Button Wool Suit","Suits",58000,"🤵"],["Zara Tailored Blazer","Suits",4595,"🤵"],["Ted Baker Lace Cocktail Dress","Dresses",12500,"👗"],["Forever 21 Ribbed Bodycon Dress","Dresses",995,"👗"],["Lacoste Classic Polo","Tops",4950,"👕"],["Massimo Dutti Silk Blouse","Tops",5490,"👕"],["Uniqlo Smart Ankle Pants","Bottoms",1990,"👖"],["Dickies 874 Work Trousers","Bottoms",2790,"👖"],["Adidas Adicolor Track Pants","Bottoms",3200,"👖"],["The North Face Puffer Jacket","Outerwear",14800,"🧥"],["Burberry Trench Coat","Outerwear",115000,"🧥"],["Mango Ribbed Knit Cardigan","Outerwear",2795,"🧥"],["Adidas Samba Sneakers","Shoes",6500,"👟"],["Converse Chuck 70 High Tops","Shoes",4790,"👟"],["Dr. Martens 1460 Boots","Shoes",11900,"👟"],["Clarks Leather Oxford Shoes","Shoes",7490,"👟"],["Birkenstock Arizona Sandals","Shoes",6790,"👟"],["Steve Madden Pointed Pumps","Shoes",5995,"👟"],["Crocs Classic Clog","Shoes",2995,"👟"],["Michael Kors Crossbody Bag","Bags",16900,"👜"],["Kate Spade Shoulder Bag","Bags",18500,"👜"],["Longchamp Le Pliage Tote","Bags",9800,"👜"],["JanSport SuperBreak Backpack","Bags",2490,"👜"],["Samsonite Leather Briefcase","Bags",13500,"👜"],["Guess Evening Clutch","Bags",4995,"👜"],["Swarovski Crystal Necklace","Jewelry",8500,"💍"],["Tiffany & Co. Heart Pendant","Jewelry",24500,"💍"],["Pandora Charm Bracelet","Jewelry",4590,"💍"],["Cartier Love Ring","Jewelry",98000,"💍"],["Swarovski Stud Earrings","Jewelry",4900,"💍"],["Fossil Men's Chain Bracelet","Jewelry",2995,"💍"],["Mango Layered Gold Necklace","Jewelry",1295,"💍"],["H&M Stacking Ring Set","Jewelry",499,"💍"],["Casio G-Shock Watch","Accessories",6495,"🧢"],["Seiko 5 Automatic Watch","Accessories",15900,"🧢"],["Daniel Wellington Petite Watch","Accessories",9990,"🧢"],["Gucci GG Leather Belt","Accessories",29900,"🧢"],["Levi's Reversible Belt","Accessories",1799,"🧢"],["Hermès Silk Scarf","Accessories",32000,"🧢"],["Burberry Check Cashmere Scarf","Accessories",29500,"🧢"],["Hugo Boss Silk Necktie","Accessories",4900,"🧢"],["Tommy Hilfiger Bow Tie","Accessories",2200,"🧢"],["Montblanc Cufflinks","Accessories",16500,"🧢"],["Oakley Holbrook Sunglasses","Accessories",7990,"🧢"],["Tommy Hilfiger Leather Wallet","Accessories",2990,"🧢"],["Coach Card Holder","Accessories",5500,"🧢"],["Kangol Bucket Hat","Accessories",3200,"🧢"],["Uniqlo Knit Beanie","Accessories",590,"🧢"],["Aldo Hair Claw Set","Accessories",595,"🧢"],["Nike Everyday Socks 3-Pack","Accessories",795,"🧢"],["Zara Leather Gloves","Accessories",2295,"🧢"],["Muji Folding Umbrella","Accessories",890,"🧢"],["Mango Linen Waistcoat","Suits",2595,"🤵"],["Nike Dri-FIT Training Top","Tops",1895,"👕"],["Cotton On Crop Tank","Tops",499,"👕"],["Uniqlo Denim Shorts","Bottoms",1490,"👖"],["Zara Linen Maxi Dress","Dresses",3295,"👗"],["Columbia Windbreaker","Outerwear",4290,"🧥"],["Havaianas Slim Flip Flops","Shoes",1290,"👟"],["Anello Mini Backpack","Bags",2290,"👜"],["Aldo Statement Earrings","Jewelry",795,"💍"],["Ray-Ban Aviator Sunglasses","Accessories",9490,"🧢"],["H&M Oversized Graphic Tee","Tops",799,"👕"],["Forever 21 Cargo Pants","Bottoms",1795,"👖"],["Topman Black Dinner Jacket","Suits",6995,"🤵"]];
const sizes = (cat, name) => cat === 'Shoes' ? '37,38,39,40,41,42,43' : ['Tops','Bottoms','Dresses','Outerwear','Suits'].includes(cat) ? 'XS,S,M,L,XL,XXL' : /Ring/.test(name) ? '6,7,8' : 'One size';
function seed() {
  const user = (name, mail, pw, role) => ({ id: id(), name, email: mail, pass: hash(pw), role, address: {} });
  return {
    users: [user('Store Admin', 'admin@greens.ph', 'Admin123!', 'admin'), user('Demo Shopper', 'shopper@greens.ph', 'Shop123!', 'customer')],
    products: SEED.map(([title, category, pesos, emoji], n) => ({ id: id(), title, category, price: pesos * 100, was: n % 9 === 4 ? pesos * 130 : 0, emoji, description: `${title}. ${category} picked for the Green$ collection.`, image: '', sku: 'GS-' + (1001 + n), created: Date.now() - n * 36e5, variants: sizes(category, title).split(',').map(name => ({ name, stock: n % 29 === 5 ? 0 : n % 13 === 3 ? 1 : 4 + n % 9 })) })),
    orders: [], sessions: {}
  };
}
let data;
const save = () => localStorage.setItem('greens-db2', JSON.stringify(data));
const pub = u => u && { name: u.name, email: u.email, role: u.role, address: u.address };
const address = b => ({ name: R.need(b.name, 'Recipient name'), phone: R.phone(b.phone), email: R.email(b.email), street: R.need(b.street, 'Street address', 200), city: R.need(b.city, 'City'), province: R.need(b.province, 'Province') });
const find = (list, key) => { const x = list.find(i => i.id === key); if (!x) throw new Bad('Not found.', 404); return x; };
function login(res, u) {
  const token = id() + id();
  data.sessions[token] = { user: u.id, expires: Date.now() + 7 * 864e5 };
  res.setHeader('Set-Cookie', `sid=${token}; HttpOnly; SameSite=Strict; Path=/; Max-Age=604800${false ? '; Secure' : ''}`);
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
window.localApi = async (url, method, body) => {
  data = JSON.parse(localStorage.getItem('greens-db2')) || seed();
  let token = localStorage.getItem('greens-sid');
  const s = data.sessions[token], user = s && s.expires > Date.now() ? data.users.find(u => u.id === s.user) : null;
  const res = { setHeader: (_, v) => localStorage.setItem('greens-sid', /sid=(\w+)/.exec(v)[1]) };
  const out = api(method, url.split('/'), JSON.parse(JSON.stringify(body || {})), user, token, res);
  save(); return JSON.parse(JSON.stringify(out));
};
})();
