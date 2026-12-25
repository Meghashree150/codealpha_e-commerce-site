const express = require('express');
const helmet = require('helmet');
const { rateLimit } = require('express-rate-limit');
const crypto = require('node:crypto');
const { promisify } = require('node:util');
const path = require('node:path');
const { openDatabase } = require('./db');
const scrypt = promisify(crypto.scrypt);
const SESSION_SECONDS = 60 * 60 * 24 * 7;
const hashToken = token => crypto.createHash('sha256').update(token).digest('hex');
async function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64);
  return salt + ':' + key.toString('hex');
}
async function verifyPassword(password, stored) {
  const [salt, hex] = stored.split(':');
  const key = await scrypt(password, salt, 64);
  const expected = Buffer.from(hex, 'hex');
  return key.length === expected.length && crypto.timingSafeEqual(key, expected);
}
function productJSON(p) { return { ...p, details: JSON.parse(p.details) }; }
function cookieValue(req, name) {
  return (req.headers.cookie || '').split(';').map(s => s.trim()).find(s => s.startsWith(name + '='))?.slice(name.length + 1);
}
function createApp({ db = openDatabase(), production = process.env.NODE_ENV === 'production' } = {}) {
  const app = express();
  app.disable('x-powered-by');
  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
  app.use(helmet({ contentSecurityPolicy: { directives: {
    defaultSrc: ["'self'"], scriptSrc: ["'self'"], styleSrc: ["'self'"], imgSrc: ["'self'", 'data:'],
    connectSrc: ["'self'"], objectSrc: ["'none'"], baseUri: ["'self'"], frameAncestors: ["'none'"]
  } }, strictTransportSecurity: production ? undefined : false }));
  app.use(express.json({ limit: '32kb' }));
  app.use('/api', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!['GET','HEAD','OPTIONS'].includes(req.method)) {
      const origin = req.get('origin');
      if (origin) {
        let host;
        try { host = new URL(origin).host; } catch { return res.status(403).json({ error: 'Invalid origin.' }); }
        if (host !== req.get('host')) return res.status(403).json({ error: 'Cross-site request rejected.' });
      }
      if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
    }
    const token = cookieValue(req, 'northline_session');
    if (token && /^[a-f0-9]{64}$/.test(token)) {
      req.user = db.prepare('SELECT u.id,u.name,u.email FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').get(hashToken(token), Date.now());
    }
    next();
  });
  const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false, message: { error: 'Too many attempts. Please try again later.' } });
  const requireUser = (req, res, next) => req.user ? next() : res.status(401).json({ error: 'Please sign in to continue.' });
  function startSession(res, userId) {
    const token = crypto.randomBytes(32).toString('hex');
    db.prepare('DELETE FROM sessions WHERE expires_at <= ?').run(Date.now());
    db.prepare('INSERT INTO sessions VALUES (?,?,?)').run(hashToken(token), userId, Date.now() + SESSION_SECONDS * 1000);
    res.cookie('northline_session', token, { httpOnly: true, secure: production, sameSite: 'lax', path: '/', maxAge: SESSION_SECONDS * 1000 });
  }
  app.get('/api/health', (req,res) => res.json({ status: 'ok' }));
  app.get('/api/products', (req,res) => {
    const q = String(req.query.q || '').trim().slice(0,100).toLowerCase();
    const category = String(req.query.category || '').slice(0,50);
    let products = db.prepare('SELECT * FROM products ORDER BY id').all().filter(p =>
      (!category || p.category === category) && (!q || (p.name + ' ' + p.category + ' ' + p.description).toLowerCase().includes(q)));
    if (req.query.sort === 'price-asc') products.sort((a,b) => a.price-b.price);
    if (req.query.sort === 'price-desc') products.sort((a,b) => b.price-a.price);
    if (req.query.sort === 'name') products.sort((a,b) => a.name.localeCompare(b.name));
    res.json(products.map(productJSON));
  });
  app.get('/api/products/:slug', (req,res) => {
    const p = db.prepare('SELECT * FROM products WHERE slug=?').get(req.params.slug);
    return p ? res.json(productJSON(p)) : res.status(404).json({ error: 'Product not found.' });
  });
  app.get('/api/me', (req,res) => res.json({ user: req.user || null }));
  app.post('/api/register', authLimit, async (req,res) => {
    const { name, email, password } = req.body || {};
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 80 ||
        typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || password.length < 8 || password.length > 128)
      return res.status(400).json({ error: 'Enter a valid name, email and password of 8–128 characters.' });
    const normalized = email.trim().toLowerCase();
    const passwordHash = await hashPassword(password);
    let result;
    try { result = db.prepare('INSERT INTO users (name,email,password_hash) VALUES (?,?,?)').run(name.trim(), normalized, passwordHash); }
    catch (e) { if (String(e.message).includes('UNIQUE')) return res.status(409).json({ error: 'An account with this email already exists.' }); throw e; }
    startSession(res, Number(result.lastInsertRowid));
    res.status(201).json({ user: { id: Number(result.lastInsertRowid), name: name.trim(), email: normalized } });
  });
  app.post('/api/login', authLimit, async (req,res) => {
    const { email, password } = req.body || {};
    if (typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
        typeof password !== 'string' || password.length < 8 || password.length > 128)
      return res.status(400).json({ error: 'Enter a valid email and a password of 8–128 characters.' });
    const normalized = email.trim().toLowerCase();
    let user = db.prepare('SELECT * FROM users WHERE email=?').get(normalized);
    if (!user) {
      const name = normalized.split('@')[0].replace(/[._-]+/g, ' ').trim().slice(0,80) || 'Customer';
      const passwordHash = await hashPassword(password);
      const inserted = db.prepare('INSERT OR IGNORE INTO users (name,email,password_hash) VALUES (?,?,?)').run(name,normalized,passwordHash);
      if (inserted.changes) {
        const id = Number(inserted.lastInsertRowid);
        startSession(res, id);
        return res.status(201).json({ user: { id, name, email: normalized }, created: true });
      }
      user = db.prepare('SELECT * FROM users WHERE email=?').get(normalized);
    }
    if (!user || !(await verifyPassword(password, user.password_hash))) return res.status(401).json({ error: 'Incorrect email or password.' });
    startSession(res, user.id);
    res.json({ user: { id: user.id, name: user.name, email: user.email } });
  });
  app.post('/api/logout', (req,res) => {
    const token = cookieValue(req, 'northline_session');
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash=?').run(hashToken(token));
    res.clearCookie('northline_session', { path: '/', httpOnly: true, sameSite: 'lax', secure: production });
    res.json({ ok: true });
  });
  function orderJSON(order) {
    return { ...order, address: JSON.parse(order.address), items: db.prepare('SELECT product_id,name,price,quantity FROM order_items WHERE order_id=?').all(order.id) };
  }
  app.get('/api/orders', requireUser, (req,res) => {
    res.json(db.prepare('SELECT * FROM orders WHERE user_id=? ORDER BY id DESC').all(req.user.id).map(orderJSON));
  });
  app.post('/api/orders', requireUser, (req,res) => {
    const { items, address, requestKey } = req.body || {};
    if (typeof requestKey !== 'string' || !/^[a-zA-Z0-9-]{16,80}$/.test(requestKey))
      return res.status(400).json({ error: 'A valid checkout reference is required.' });
    const prior = db.prepare('SELECT * FROM orders WHERE user_id=? AND request_key=?').get(req.user.id, requestKey);
    if (prior) return res.json(orderJSON(prior));
    const fields = ['name','line1','city','postal','country'];
    if (!address || fields.some(k => typeof address[k] !== 'string' || !address[k].trim() || address[k].length > 150))
      return res.status(400).json({ error: 'Complete all shipping address fields.' });
    if (!Array.isArray(items) || items.length < 1 || items.length > 50 ||
        items.some(i => !i || !Number.isSafeInteger(i.id) || !Number.isSafeInteger(i.quantity) || i.quantity < 1 || i.quantity > 20) ||
        new Set(items.map(i => i.id)).size !== items.length)
      return res.status(400).json({ error: 'Invalid cart items.' });
    db.exec('BEGIN IMMEDIATE');
    try {
      const lines = items.map(i => {
        const p = db.prepare('SELECT * FROM products WHERE id=?').get(i.id);
        if (!p || p.stock < i.quantity) throw new Error('A product is unavailable in the requested quantity.');
        return { ...p, quantity: i.quantity };
      });
      const subtotal = lines.reduce((sum,p) => sum + p.price * p.quantity, 0);
      const total = subtotal + (subtotal >= 15000 ? 0 : 800);
      const cleanAddress = Object.fromEntries(fields.map(k => [k,address[k].trim()]));
      const result = db.prepare('INSERT INTO orders (user_id,request_key,total,address) VALUES (?,?,?,?)').run(req.user.id,requestKey,total,JSON.stringify(cleanAddress));
      const id = Number(result.lastInsertRowid);
      const add = db.prepare('INSERT INTO order_items (order_id,product_id,name,price,quantity) VALUES (?,?,?,?,?)');
      const decrement = db.prepare('UPDATE products SET stock=stock-? WHERE id=?');
      for (const p of lines) { add.run(id,p.id,p.name,p.price,p.quantity); decrement.run(p.quantity,p.id); }
      db.exec('COMMIT');
      res.status(201).json(orderJSON(db.prepare('SELECT * FROM orders WHERE id=?').get(id)));
    } catch (e) {
      db.exec('ROLLBACK');
      if (e.message.includes('unavailable')) return res.status(409).json({ error: e.message });
      throw e;
    }
  });
  app.use('/api', (req,res) => res.status(404).json({ error: 'Endpoint not found.' }));
  const publicDir = path.join(__dirname, '..', 'public');
  app.use(express.static(publicDir));
  app.get(['/', '/shop', '/product/:slug', '/cart', '/checkout', '/account', '/login', '/register', '/orders'], (req,res) => res.sendFile('index.html', { root: publicDir }));
  app.use((err,req,res,next) => {
    if (err.type === 'entity.parse.failed') return res.status(400).json({ error: 'Invalid JSON.' });
    console.error(err);
    res.status(err.status === 413 ? 413 : 500).json({ error: 'Unable to complete the request.' });
  });
  return app;
}
module.exports = { createApp };
