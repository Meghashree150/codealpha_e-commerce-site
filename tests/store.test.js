const { test } = require('node:test');
const assert = require('node:assert/strict');
const { openDatabase } = require('../src/db');
const { createApp } = require('../src/app');

test('storefront account and order lifecycle', async t => {
  const db = openDatabase(':memory:');
  const server = createApp({ db, production: false }).listen(0, '127.0.0.1');
  await new Promise(resolve => server.once('listening', resolve));
  t.after(async () => { await new Promise(resolve => server.close(resolve)); db.close(); });
  const base = 'http://127.0.0.1:' + server.address().port;
  let cookie = '';
  async function call(path, body, useCookie = true) {
    const response = await fetch(base + '/api' + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(body === undefined ? {} : {'Content-Type':'application/json'}), ...(useCookie && cookie ? {Cookie:cookie} : {}) },
      ...(body === undefined ? {} : {body:JSON.stringify(body)})
    });
    return { status:response.status, body:await response.json(), headers:response.headers };
  }
  const page = await fetch(base + '/product/arc-table-lamp');
  assert.equal(page.status,200);
  assert.match(await page.text(), /Northline Market/);
  const catalog = await call('/products');
  assert.equal(catalog.body.length,16);
  const product = catalog.body[0];
  assert.equal((await call('/products?category=Lighting')).body.length,3);
  assert.equal((await call('/orders')).status,401);
  assert.equal((await call('/register',{name:'A',email:'bad',password:'short'})).status,400);
  const registration = await call('/register',{name:'Test Customer',email:'customer@example.test',password:'safe-password-123'});
  assert.equal(registration.status,201);
  cookie = registration.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/me')).body.user.email,'customer@example.test');
  assert.equal((await call('/register',{name:'Duplicate',email:'customer@example.test',password:'safe-password-123'})).status,409);
  const address = {name:'Test Customer',line1:'1 Example Street',city:'Portland',postal:'97201',country:'US'};
  const order = {address,requestKey:'test-checkout-reference-0001',items:[{id:product.id,quantity:2}],total:1};
  assert.equal((await call('/orders',{...order,items:[{id:product.id,quantity:999}]})).status,400);
  const placed = await call('/orders',order);
  assert.equal(placed.status,201);
  assert.equal(placed.body.total,product.price*2);
  assert.equal((await call('/orders',order)).body.id,placed.body.id);
  assert.equal((await call('/orders')).body.length,1);
  assert.equal((await call('/products/'+product.slug)).body.stock,product.stock-2);
  assert.equal((await call('/orders',{...order,requestKey:'test-checkout-reference-0002',items:[{id:product.id,quantity:20}]})).status,409);
  assert.equal((await call('/logout',{})).status,200);
  assert.equal((await call('/orders')).status,401);
  assert.equal((await call('/login',{email:'customer@example.test',password:'wrong-password'})).status,401);
  assert.equal((await call('/login',{email:'customer@example.test',password:'safe-password-123'})).status,200);
  await call('/logout',{});
  const firstLogin = await call('/login',{email:'new.customer@example.test',password:'new-password-123'});
  assert.equal(firstLogin.status,201);
  assert.equal(firstLogin.body.created,true);
  cookie = firstLogin.headers.get('set-cookie').split(';')[0];
  assert.equal((await call('/me')).body.user.email,'new.customer@example.test');
  assert.equal((await call('/login',{email:'new.customer@example.test',password:'wrong-password'})).status,401);
  assert.equal((await call('/login',{email:'invalid',password:'new-password-123'})).status,400);
  const cross = await fetch(base+'/api/logout',{method:'POST',headers:{'Content-Type':'application/json',Origin:'https://other.example'},body:'{}'});
  assert.equal(cross.status,403);
});
