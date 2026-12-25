const main = document.querySelector('#main');
const categories = ['Lighting','Decor','Textiles','Furniture','Dining'];
const money = cents => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents / 100);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let user = null, products = [], routeVersion = 0, checkoutKey = null, detailQuantity = 1, authMode = 'login';
let cart = {};
try {
  const saved = JSON.parse(localStorage.getItem('northline-cart') || '{}');
  for (const [id,n] of Object.entries(saved)) if (/^\d+$/.test(id) && Number.isInteger(n) && n > 0 && n <= 20) cart[id] = n;
} catch {}
async function api(url, data) {
  const response = await fetch('/api' + url, data === undefined ? {} : {
    method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data)
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || 'Something went wrong.');
  return body;
}
let toastTimer;
function toast(message) {
  const el = document.querySelector('#toast');
  el.textContent = message; el.classList.add('show');
  clearTimeout(toastTimer); toastTimer = setTimeout(() => el.classList.remove('show'),2800);
}
function saveCart() {
  try { localStorage.setItem('northline-cart',JSON.stringify(cart)); } catch {}
  checkoutKey = null;
  document.querySelector('#cart-count').textContent = Object.values(cart).reduce((a,b)=>a+b,0);
}
function addToCart(id,quantity=1) {
  const p = products.find(p=>p.id===id);
  if (!p || p.stock < 1) return toast('This product is unavailable.');
  const next = (cart[id] || 0) + quantity;
  if (next > Math.min(p.stock,20)) return toast('Maximum available quantity reached.');
  cart[id] = next; saveCart(); toast(p.name + ' added to your cart.');
}
function navigate(url, replace=false) {
  if (replace) history.replaceState({},'',url); else history.pushState({},'',url);
  document.querySelector('#search-form').hidden = true;
  document.querySelector('#search-toggle').setAttribute('aria-expanded','false');
  render(); window.scrollTo(0,0);
}
const icon = (path) => '<svg viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const benefitIcons = [
  icon('<path d="M2 6h13v11H2zM15 10h4l3 4v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="18" cy="18" r="2"/>'),
  icon('<path d="m12 2 3 6 6 3-6 3-3 7-3-7-6-3 6-3z"/>'),
  icon('<path d="M12 2 20 5v6c0 5-3 8-8 11-5-3-8-6-8-11V5zM8 12l3 3 5-6"/>')
];
function card(p) {
  return `<article class="product-card">
    <div class="product-image"><a class="image-link" href="/product/${esc(p.slug)}" aria-label="View ${esc(p.name)}"><img src="/photos/${esc(p.slug)}.jpg" alt="Stock photograph for ${esc(p.name)}" loading="lazy"></a>
    ${p.badge ? `<span class="badge">${esc(p.badge)}</span>` : ''}
    <button class="quick-add" data-add="${p.id}" aria-label="Add ${esc(p.name)} to cart" ${p.stock<1?'disabled':''}>+</button></div>
    <div class="card-meta"><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}</a></h3><span class="price">${money(p.price)}</span></div>
    <p class="category">${esc(p.category)}${p.stock<1?' · Sold out':''}</p></article>`;
}
function chips(active='') {
  return `<div class="filters" aria-label="Product categories">${['',...categories].map(c=>
    `<a class="chip ${c===active?'active':''}" href="/shop${c?'?category='+encodeURIComponent(c):''}" ${c===active?'aria-current="page"':''}>${c||'All products'}</a>`).join('')}</div>`;
}
function home() {
  return `<div class="wrap">
    <section class="hero"><div class="hero-copy"><div class="eyebrow">The home collection</div>
    <h1>Make room<br>for living.</h1><p>Thoughtfully chosen furniture, lighting and objects for a home that feels like you.</p>
    <div class="hero-buttons"><a class="button primary" href="/shop">Shop the collection <span aria-hidden="true">→</span></a><a class="text-link" href="#story">Our story</a></div></div>
    <div class="hero-art"><img src="/photos/hero.jpg" alt="A minimalist wooden console styled with ceramic vases"><span class="art-caption">NORTHLINE / HOME 01</span></div></section>
    <div class="benefits">${['Free shipping over $150','Curated for everyday living','Secure account checkout'].map((b,i)=>`<div class="benefit">${benefitIcons[i]}<span>${b}</span></div>`).join('')}</div>
    <section class="catalog"><div class="section-heading"><div><div class="eyebrow">Explore the shop</div><h2>Featured pieces</h2></div><a class="text-link" href="/shop">View all →</a></div>
    ${chips()}<div class="product-grid">${products.slice(0,4).map(card).join('')}</div></section>
    <section class="catalog"><div class="section-heading"><div><div class="eyebrow">Fresh arrivals</div><h2>More to explore</h2></div><a class="text-link" href="/shop">View all →</a></div>
    <div class="product-grid">${products.slice(8,12).map(card).join('')}</div></section>
    <section id="story" class="story"><div><div class="eyebrow">About Northline</div><h2>Considered objects, everyday comfort.</h2><p>Northline Market brings together warm materials, practical details and timeless shapes for the spaces you use most.</p></div><a class="button secondary" href="/shop">Explore the shop →</a></section></div>`;
}
function shop() {
  const params = new URLSearchParams(location.search);
  const category = params.get('category') || '', q = params.get('q') || '', sort = params.get('sort') || '';
  let list = products.filter(p=>(!category || p.category===category) && (!q || (p.name+' '+p.category+' '+p.description).toLowerCase().includes(q.toLowerCase())));
  if (sort==='price-asc') list.sort((a,b)=>a.price-b.price);
  if (sort==='price-desc') list.sort((a,b)=>b.price-a.price);
  if (sort==='name') list.sort((a,b)=>a.name.localeCompare(b.name));
  return `<div class="wrap page"><div class="eyebrow">The collection</div><h1 class="page-heading">${q?'Search results':category?esc(category):'Shop all'}</h1>
    <p class="subtle">${q?'Results for “'+esc(q)+'” · ':''}${list.length} products</p>${chips(category)}
    <div class="toolbar"><span></span><label>Sort by <select id="sort"><option value="">Featured</option>
    ${[['price-asc','Price: low to high'],['price-desc','Price: high to low'],['name','Name']].map(([v,t])=>`<option value="${v}" ${sort===v?'selected':''}>${t}</option>`).join('')}</select></label></div>
    ${list.length?`<div class="product-grid">${list.map(card).join('')}</div>`:'<div class="empty"><h2>No products found</h2><p class="subtle">Try another search or browse the collection.</p><a class="button primary" href="/shop">Browse all</a></div>'}</div>`;
}
function detail(slug) {
  const p = products.find(p=>p.slug===slug);
  if (!p) return missing();
  detailQuantity = 1;
  return `<div class="wrap page"><div class="breadcrumb"><a href="/">Home</a> / <a href="/shop">Shop</a> / ${esc(p.name)}</div>
    <section class="detail"><img class="detail-image" src="/photos/${esc(p.slug)}.jpg" alt="Stock photograph for ${esc(p.name)}">
    <div><div class="eyebrow">${esc(p.category)}</div><h1>${esc(p.name)}</h1><div class="price">${money(p.price)}</div>
    <p>${esc(p.description)}</p><ul>${p.details.map(d=>`<li>${esc(d)}</li>`).join('')}</ul>
    <p class="subtle">${p.stock>0?'In stock':'Sold out'}</p>
    <div class="purchase"><div class="quantity"><button data-detail-step="-1" aria-label="Decrease quantity">−</button><span id="detail-quantity">1</span><button data-detail-step="1" aria-label="Increase quantity">+</button></div>
    <button class="button primary" data-detail-add="${p.id}" ${p.stock<1?'disabled':''}>Add to cart →</button></div></div></section></div>`;
}
function cartLines() {
  return Object.entries(cart).map(([id,quantity])=>({p:products.find(p=>p.id===Number(id)),quantity,id:Number(id)})).filter(l=>l.p);
}
function totals(lines) {
  const subtotal = lines.reduce((s,l)=>s+l.p.price*l.quantity,0);
  const shipping = subtotal >= 15000 || subtotal===0 ? 0 : 800;
  return {subtotal,shipping,total:subtotal+shipping};
}
function summary(lines) {
  const t = totals(lines);
  return `<div class="summary-line"><span>Subtotal</span><span>${money(t.subtotal)}</span></div>
  <div class="summary-line"><span>Shipping</span><span>${t.shipping?money(t.shipping):'Free'}</span></div>
  <div class="summary-line summary-total"><span>Total</span><span>${money(t.total)}</span></div>`;
}
function cartPage() {
  const lines = cartLines();
  if (!lines.length) return `<div class="wrap page"><h1 class="page-heading">Your cart</h1><div class="empty"><h2>Your cart is empty</h2><p class="subtle">Find something for your home.</p><a class="button primary" href="/shop">Shop the collection</a></div></div>`;
  return `<div class="wrap page"><h1 class="page-heading">Your cart</h1><div class="columns"><div class="panel">
    ${lines.map(({p,quantity})=>`<div class="cart-row"><a href="/product/${esc(p.slug)}"><img src="/photos/${esc(p.slug)}.jpg" alt=""></a>
    <div class="grow"><h3><a href="/product/${esc(p.slug)}">${esc(p.name)}</a></h3><p class="subtle">${money(p.price)} each</p>
    <button class="remove" data-remove="${p.id}">Remove</button></div>
    <div class="quantity"><button data-cart-step="-1" data-id="${p.id}" aria-label="Decrease quantity">−</button><span>${quantity}</span><button data-cart-step="1" data-id="${p.id}" aria-label="Increase quantity">+</button></div>
    <span class="price">${money(p.price*quantity)}</span></div>`).join('')}</div>
    <aside class="panel"><h2>Order summary</h2>${summary(lines)}<a class="button primary full" href="/checkout">Continue to checkout →</a></aside></div></div>`;
}
function field(label,name,type='text',autocomplete='',value='') {
  return `<div class="field"><label for="f-${name}">${label}</label><input id="f-${name}" name="${name}" type="${type}" ${autocomplete?`autocomplete="${autocomplete}"`:''} value="${esc(value)}" maxlength="150" required></div>`;
}
function account() {
  if (user) return `<div class="wrap page"><div class="panel narrow"><div class="eyebrow">Your account</div><h1 class="page-heading">Hello, ${esc(user.name)}</h1>
    <p class="subtle">${esc(user.email)}</p><div class="purchase"><a class="button primary" href="/orders">My orders</a><button class="button secondary" id="logout">Sign out</button></div></div></div>`;
  const register = authMode==='register';
  const suffix = location.search;
  return `<div class="wrap page auth-page"><section class="auth-layout">
    <div class="auth-visual"><img src="/photos/account-still-life.jpg" alt="A bedside lamp and vase styled on a wooden cabinet">
      <div class="auth-visual-top"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span> NORTHLINE MARKET</div>
      <div class="auth-visual-copy"><span class="auth-kicker">THE NORTHLINE EDIT</span><h2>A home for<br> your favorites.</h2>
      <p>Sign in to keep track of your orders and discover your account.</p></div>
    </div>
    <div class="auth-form-panel"><div class="auth-form-inner"><div class="eyebrow">Member access</div>
    <h1>${register?'Create an account':'Welcome back.'}</h1>
    <p class="auth-intro">${register?'Join Northline Market to start placing and tracking orders.':'Enter your email and password. New customers will get an account automatically.'}</p>
    <nav class="auth-tabs" aria-label="Account access"><a class="${!register?'selected':''}" href="/login${esc(suffix)}" ${!register?'aria-current="page"':''}>Sign in</a>
    <a class="${register?'selected':''}" href="/register${esc(suffix)}" ${register?'aria-current="page"':''}>Create account</a></nav>
    <form id="auth-form">${register?field('Full name','name','text','name'):''}${field('Email address','email','email','email')}
    <div class="field"><label for="f-password">Password</label><div class="password-field">
    <input id="f-password" name="password" type="password" autocomplete="${register?'new-password':'current-password'}" maxlength="128" minlength="8" required>
    <button type="button" id="toggle-password" aria-label="Show password" aria-pressed="false">Show</button></div></div>
    <p class="password-hint">Use at least 8 characters.</p><div id="form-error" role="alert"></div>
    <button class="button primary full auth-submit" type="submit">${register?'Create account':'Sign in'} <span aria-hidden="true">→</span></button></form>
    <p class="auth-foot">Your account details are protected with secure sign-in.</p></div></div>
    </section></div>`;
}
function checkout() {
  const lines = cartLines();
  if (!lines.length) return cartPage();
  if (!user) return `<div class="wrap page"><div class="panel narrow"><h1 class="page-heading">Checkout</h1><p>Sign in or create an account to place your order.</p><div class="purchase"><a class="button primary" href="/account?return=checkout">Continue to account →</a></div></div></div>`;
  return `<div class="wrap page"><h1 class="page-heading">Checkout</h1><div class="columns"><form id="checkout-form" class="panel">
    <h2>Shipping details</h2><div class="stack">${field('Full name','name','text','shipping name',user.name)}
    ${field('Street address','line1','text','shipping address-line1')}${field('City','city','text','shipping address-level2')}
    ${field('Postal code','postal','text','shipping postal-code')}${field('Country','country','text','shipping country-name')}</div>
    <p class="notice">Payment method · Pay on delivery</p><div id="form-error" role="alert"></div>
    <button class="button primary full" type="submit">Place order →</button></form>
    <aside class="panel"><h2>Order summary</h2>${lines.map(l=>`<div class="summary-line"><span>${esc(l.p.name)} × ${l.quantity}</span><span>${money(l.p.price*l.quantity)}</span></div>`).join('')}${summary(lines)}</aside></div></div>`;
}
async function orders() {
  if (!user) return `<div class="wrap page"><h1 class="page-heading">My orders</h1><p>Sign in to view your orders.</p><a class="button primary" href="/account?return=orders">Sign in</a></div>`;
  const list = await api('/orders');
  return `<div class="wrap page"><h1 class="page-heading">My orders</h1>${list.length?list.map(o=>`<article class="panel order-card">
    <div class="section-heading"><h2>Order #${o.id}</h2><span class="chip active">${esc(o.status)}</span></div>
    <p class="subtle">${esc(o.created_at)} UTC</p>${o.items.map(i=>`<div class="summary-line"><span>${esc(i.name)} × ${i.quantity}</span><span>${money(i.price*i.quantity)}</span></div>`).join('')}
    <div class="summary-line summary-total"><span>Total including shipping</span><span>${money(o.total)}</span></div>
    <p class="subtle">Ship to ${esc(o.address.name)}, ${esc(o.address.line1)}, ${esc(o.address.city)}, ${esc(o.address.postal)}, ${esc(o.address.country)}</p></article>`).join(''):'<div class="empty"><p>No orders yet.</p><a class="button primary" href="/shop">Shop the collection</a></div>'}</div>`;
}
function missing() { return '<div class="wrap page"><h1 class="page-heading">Page not found</h1><a class="button primary" href="/shop">Browse products</a></div>'; }
async function render() {
  const version = ++routeVersion;
  try {
    const list = await api('/products');
    if (version!==routeVersion) return;
    products = list;
    const path = location.pathname;
    let html;
    if (path==='/') html=home();
    else if (path==='/shop') html=shop();
    else if (path.startsWith('/product/')) html=detail(decodeURIComponent(path.slice(9)));
    else if (path==='/cart') html=cartPage();
    else if (['/account','/login','/register'].includes(path)) { authMode=path==='/register'?'register':'login'; html=account(); }
    else if (path==='/checkout') html=checkout();
    else if (path==='/orders') html=await orders();
    else html=missing();
    if (version!==routeVersion) return;
    main.innerHTML = html;
    document.querySelector('.account-link').href = user ? '/account' : '/login';
    document.title = (path==='/shop'?'Shop':path==='/cart'?'Your cart':['/account','/login','/register'].includes(path)?'Account':path==='/orders'?'My orders':path==='/checkout'?'Checkout':'Home & Living') + ' — Northline Market';
    if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  } catch (e) {
    if (version===routeVersion) main.innerHTML = `<div class="wrap page"><p class="notice error">${esc(e.message)}</p><button class="button primary" id="retry">Try again</button></div>`;
  }
}
document.addEventListener('click', e => {
  const link = e.target.closest('a');
  if (link && !e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey && e.button===0) {
    const url = new URL(link.href,location.href);
    if (url.origin===location.origin && !link.target && !link.hasAttribute('download')) {
      e.preventDefault();
      if (url.hash && url.pathname===location.pathname && url.search===location.search) {
        history.pushState({},'',url); document.getElementById(url.hash.slice(1))?.scrollIntoView();
      } else navigate(url.pathname+url.search+url.hash);
      return;
    }
  }
  const b = e.target.closest('button'); if (!b) return;
  if (b.id==='search-toggle') {
    const f=document.querySelector('#search-form'); f.hidden=!f.hidden; b.setAttribute('aria-expanded',String(!f.hidden)); if (!f.hidden) f.querySelector('input').focus();
  } else if (b.id==='toggle-password') {
    const input=document.querySelector('#f-password'), showing=input.type==='password';
    input.type=showing?'text':'password'; b.textContent=showing?'Hide':'Show';
    b.setAttribute('aria-label',showing?'Hide password':'Show password'); b.setAttribute('aria-pressed',String(showing));
  } else if (b.dataset.add) addToCart(Number(b.dataset.add));
  else if (b.dataset.detailStep) {
    const p=products.find(p=>p.slug===location.pathname.slice(9));
    detailQuantity=Math.max(1,Math.min(20,p?.stock||1,detailQuantity+Number(b.dataset.detailStep)));
    document.querySelector('#detail-quantity').textContent=detailQuantity;
  } else if (b.dataset.detailAdd) addToCart(Number(b.dataset.detailAdd),detailQuantity);
  else if (b.dataset.remove) { delete cart[b.dataset.remove]; saveCart(); render(); }
  else if (b.dataset.cartStep) {
    const id=b.dataset.id, p=products.find(p=>p.id===Number(id));
    cart[id]=Math.min(20,p?.stock||0,(cart[id]||0)+Number(b.dataset.cartStep));
    if (cart[id]<1) delete cart[id]; saveCart(); render();
  } else if (b.dataset.auth) { authMode=b.dataset.auth; main.innerHTML=account(); }
  else if (b.id==='logout') api('/logout',{}).then(()=>{user=null; authMode='login'; navigate('/'); toast('Signed out.');}).catch(e=>toast(e.message));
  else if (b.id==='retry') render();
});
document.addEventListener('change',e=>{
  if (e.target.id==='sort') {
    const params=new URLSearchParams(location.search);
    if (e.target.value) params.set('sort',e.target.value); else params.delete('sort');
    navigate('/shop'+(params.size?'?'+params.toString():''));
  }
});
document.querySelector('#search-form').addEventListener('submit',e=>{
  e.preventDefault(); const q=new FormData(e.target).get('q').trim(); if(q) navigate('/shop?q='+encodeURIComponent(q));
});
document.addEventListener('submit',async e=>{
  if (!['auth-form','checkout-form'].includes(e.target.id)) return;
  e.preventDefault(); const form=e.target, data=Object.fromEntries(new FormData(form));
  const submit=form.querySelector('[type=submit]'), error=form.querySelector('#form-error');
  submit.disabled=true; error.textContent=''; error.className='';
  try {
    if (form.id==='auth-form') {
      const result=await api('/'+authMode,data); user=result.user;
      const target=new URLSearchParams(location.search).get('return');
      navigate(target==='checkout'?'/checkout':target==='orders'?'/orders':'/account'); toast('Signed in successfully.');
    } else {
      if (!checkoutKey) checkoutKey=crypto.randomUUID();
      const order=await api('/orders',{address:data,requestKey:checkoutKey,items:cartLines().map(l=>({id:l.id,quantity:l.quantity}))});
      cart={}; saveCart();
      navigate('/orders'); toast('Order #'+order.id+' confirmed.');
    }
  } catch (err) { error.className='notice error'; error.textContent=err.message; }
  finally { submit.disabled=false; }
});
window.addEventListener('popstate',render);
document.querySelector('#year').textContent=new Date().getFullYear();
saveCart();
api('/me').then(r=>{user=r.user; render();}).catch(()=>render());
