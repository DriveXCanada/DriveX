const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (c) => '$' + (c / 100).toFixed(2);
const kept = {}, store = { get: (k) => kept[k] ?? null, set(k, v) { kept[k] = v; } };   // the real site uses localStorage
const clock = (t) => { const [h, m] = t.split(':').map(Number); return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h < 12 ? 'am' : 'pm'}`; };
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');

let site = parent.demo.site();
let cart = store.get('demo_cart') || [];            // [{ id, size, qty }]
let key = store.get('demo_key') || newKey();        // stays the same until the order goes through
let tracking = store.get('demo_order');             // private link code for the last order
let order = null, timer;

async function api(path, body) {
  let r;
  try { r = await fetch(path, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : undefined); }
  catch { throw Object.assign(new Error('No connection. Check your internet and try again.'), { offline: true }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { refresh: j.refresh, status: r.status });
  return j;
}

const dishes = () => site.menu.flatMap((c) => c.items);
const lineInfo = (l) => { const it = dishes().find((i) => i.id === l.id && i.available), z = it?.sizes.find((s) => s.label === l.size); return z && { it, z }; };
const totals = () => { const sub = cart.reduce((n, l) => n + lineInfo(l).z.price * l.qty, 0), tax = Math.round(sub * site.taxRate / 100); return { sub, tax, total: sub + tax, n: cart.reduce((n, l) => n + l.qty, 0) }; };

function drawSite() {
  $('preview').hidden = !site.preview;
  $('name').textContent = site.name;
  $('tag').textContent = site.tagline;
  $('open').textContent = site.state.label;
  $('about').innerHTML = site.about.split(/\n\s*\n/).map((p) => `<p>${esc(p)}</p>`).join('');
  $('address').textContent = site.address || 'The address goes here.';
  $('directions').hidden = !site.address;
  $('directions').href = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(`${site.name} ${site.address}`);
  $('call').hidden = !site.phone;
  $('call').href = 'tel:+1' + site.phone.replace(/\D/g, '');
  $('call').textContent = 'Call ' + site.phone;
  const D = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  $('hours').innerHTML = [1, 2, 3, 4, 5, 6, 0].map((d) => { const h = site.hours[d], c = d === site.state.day ? ' class="now"' : ''; return `<dt${c}>${D[d]}</dt><dd${c}>${h.closed ? 'Closed' : `${clock(h.open)} to ${clock(h.close)}`}</dd>`; }).join('');
  $('foot').textContent = [site.name + '', site.address, site.phone].filter(Boolean).join(', ');
  $('jump').innerHTML = site.menu.map((c) => `<a href="#s${c.id}">${esc(c.name)}</a>`).join('');
  $('hint').textContent = site.state.canOrder ? 'Tap a price to add it to your pickup order.' : site.state.why;
  $('textName').textContent = site.name;
  $('textNote').textContent = site.texts ? '' : 'Texting is not switched on yet. For now, follow your order on this page.';
  $('allergy').textContent = site.allergyNote;
  drawMenu();
}

function drawMenu() {
  cart = cart.filter(lineInfo);
  store.set('demo_cart', cart);
  $('dishes').innerHTML = site.menu.map((c) => `<section class="group" id="s${c.id}"><h3>${esc(c.name)}</h3><div class="dishes">${c.items.map((i) => `
    <div class="dish"><div><b>${esc(i.name)}</b>${i.spicy ? '<span class="hot">Spicy</span>' : ''}${i.description ? `<p>${esc(i.description)}</p>` : ''}</div>
    <div class="prices">${i.available ? i.sizes.map((z) => {
      const n = cart.find((l) => l.id === i.id && l.size === z.label)?.qty;
      return `<button class="add" data-id="${i.id}" data-size="${esc(z.label)}" ${n ? `data-n="${n}"` : ''} ${site.state.canOrder ? '' : 'disabled'} aria-label="Add ${esc(i.name)} ${esc(z.label)}, ${money(z.price)}${n ? `, ${n} in your order` : ''}">${n ? `${n} × ` : ''}${esc(z.label) || (n ? '' : 'Add')} ${money(z.price)}</button>`;
    }).join('') : '<button class="add" disabled>Sold out today</button>'}</div></div>`).join('')}</div></section>`).join('');
  drawBar();
}

function drawBar() {
  const live = order && ['new', 'confirmed', 'ready'].includes(order.status);
  $('bar').hidden = !cart.length && !live;
  if (cart.length) { const t = totals(); $('barBtn').innerHTML = `<span>View your order (${t.n})</span><span>${money(t.sub)}</span>`; }
  else if (live) $('barBtn').innerHTML = `<span>Order #${order.number}</span><span>${{ new: 'Waiting to be confirmed', confirmed: 'Being made', ready: 'Ready for pickup' }[order.status]}</span>`;
}

function change(id, size, by) {
  const l = cart.find((x) => x.id === id && x.size === size);
  if (l) l.qty = Math.min(50, l.qty + by); else if (by > 0) cart.push({ id, size, qty: 1 });
  cart = cart.filter((x) => x.qty > 0);
  drawMenu();
}

function drawCart() {
  if (!cart.length) { $('cart').close(); return; }
  $('lines').innerHTML = cart.map((l) => { const { it, z } = lineInfo(l), nm = esc(it.name) + (z.label ? `, ${esc(z.label.toLowerCase())}` : ''); return `<li><span>${nm}</span><span class="amt">${money(z.price * l.qty)}</span><span class="step"><button type="button" data-id="${l.id}" data-size="${esc(l.size)}" data-by="-1" aria-label="One less ${nm}">−</button><span>${l.qty}</span><button type="button" data-id="${l.id}" data-size="${esc(l.size)}" data-by="1" aria-label="One more ${nm}">+</button></span></li>`; }).join('');
  const t = totals();
  $('totals').innerHTML = `<dt>Subtotal</dt><dd>${money(t.sub)}</dd><dt>HST (${site.taxRate}%)</dt><dd>${money(t.tax)}</dd><dt class="big">Total</dt><dd class="big">${money(t.total)}</dd>`;
  $('place').textContent = `Place pickup order, ${money(t.total)}`;
}

function drawTrack() {
  const o = order, at = o.readyAt && new Date(o.readyAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Halifax' }).toLowerCase();
  const step = { new: 1, confirmed: 2, ready: 3, done: 4 }[o.status] || 0;
  $('trackTitle').textContent = `Order #${o.number}`;
  const call = site.phone ? ` Call us at ${esc(site.phone)} with any questions.` : '';
  const head = o.status === 'declined'
    ? `<p class="error">We are not able to make this order. ${esc(o.reason)}${call}</p><br>`
    : `<ol class="steps" style="list-style:none;padding:0">${[
      ['Sent to the restaurant', step === 1 ? 'Waiting for the kitchen to confirm it.' : ''],
      ['Confirmed', step === 2 ? `Ready around ${at}.` : step < 2 ? 'You will see your pickup time here.' : ''],
      ['Ready for pickup', step === 3 ? `Come and get it${site.address ? ` at ${esc(site.address)}` : ''}.` : ''],
      ['Picked up', step === 4 ? 'Thank you! Enjoy your meal.' : ''],
    ].map(([a, b], i) => `<li class="${i < step ? 'on' : ''}"><strong>${a}</strong>${b}</li>`).join('')}</ol>`;
  $('trackBody').innerHTML = head + `<dl class="sum">${o.items.map((l) => `<dt>${l.qty} × ${esc(l.name)}${l.size ? `, ${esc(l.size.toLowerCase())}` : ''}</dt><dd>${money(l.price * l.qty)}</dd>`).join('')}<dt>HST</dt><dd>${money(o.tax)}</dd><dt class="big">Pay at pickup</dt><dd class="big">${money(o.total)}</dd></dl>`;
}

async function poll() {
  clearTimeout(timer);
  if (!tracking) return;
  try {
    const next = await api('/api/orders/' + tracking), changed = next.status !== order?.status;
    order = next;
    if (changed) { drawTrack(); drawBar(); }
    if (['done', 'declined'].includes(order.status)) { tracking = null; store.set('demo_order', null); return; }
  } catch (e) { if (e.status === 404) { tracking = null; store.set('demo_order', null); return; } }
  timer = setTimeout(poll, 1000);
}

$('dishes').addEventListener('click', (e) => { const b = e.target.closest('.add'); if (!b || b.disabled) return; const { id, size } = b.dataset; change(Number(id), size, 1); document.querySelector(`.add[data-id="${id}"][data-size="${CSS.escape(size)}"]`)?.focus({ preventScroll: true }); });
$('lines').addEventListener('click', (e) => { const b = e.target.closest('button'); if (b) { change(Number(b.dataset.id), b.dataset.size, Number(b.dataset.by)); drawCart(); } });
$('order').addEventListener('click', () => { if (cart.length) { drawCart(); $('cart').showModal(); } else $('menu').scrollIntoView(); });
$('barBtn').addEventListener('click', () => { if (cart.length) { $('formError').textContent = ''; drawCart(); $('cart').showModal(); } else { drawTrack(); $('track').showModal(); } });
document.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', () => b.closest('dialog').close()));

$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  if ($('place').disabled) return;
  const f = e.target.elements;
  $('formError').textContent = '';
  $('place').disabled = true;
  store.set('demo_key', key);
  try {
    const r = await api('/api/orders', { key, name: f.name.value, phone: f.phone.value, note: f.note.value, textOk: f.textOk.checked, reviewOk: f.reviewOk.checked, items: cart, total: totals().total });
    tracking = r.token; order = r.order; cart = []; key = newKey();
    store.set('demo_order', tracking); store.set('demo_key', key);
    f.note.value = ''; 
    drawMenu(); drawTrack();
    $('cart').close(); $('track').showModal();
    timer = setTimeout(poll, 1000);
  } catch (err) {
    if (err.refresh || err.status === 409) { site = await api('/api/site').catch(() => site); drawSite(); if (cart.length) drawCart(); }
    $('formError').textContent = err.message;
    if (!cart.length) { $('cart').close(); $('hint').textContent = err.message; $('menu').scrollIntoView(); }
  } finally { $('place').disabled = false; }
});

// Refresh the menu and open/closed state when someone comes back to the tab.
document.addEventListener('visibilitychange', async () => { if (document.hidden) return; poll(); if ($('cart').open) return; site = await api('/api/site').catch(() => site); drawSite(); });

drawSite();
poll();
