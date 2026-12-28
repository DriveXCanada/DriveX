const $ = (id) => document.getElementById(id);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const money = (c) => '$' + (c / 100).toFixed(2);
const when = (ms, date) => new Date(ms).toLocaleString('en-US', { ...(date ? { month: 'short', day: 'numeric' } : {}), hour: 'numeric', minute: '2-digit', timeZone: 'America/Halifax' });
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

let tab = 'orders', past = false, orders = [], drawn = '', menu = [], settings = null, info = {}, me = {}, logins = [], timer, lost = false, audio = null, picks = {}, dirty = false;

async function api(method, path, body) {
  let r;
  try { r = await fetch('/api/admin/' + path, { method, headers: body || method !== 'GET' ? { 'Content-Type': 'application/json' } : {}, body: method === 'GET' ? undefined : JSON.stringify(body || {}), signal: AbortSignal.timeout(20000) }); }
  catch { throw Object.assign(new Error('No connection. Check the internet and try again.'), { offline: true }); }
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== 'login') { clearTimeout(timer); door(); }
  if (!r.ok) throw Object.assign(new Error(j.error || 'Something went wrong. Please try again.'), { status: r.status });
  return j;
}
let toastTimer;
function toast(m) { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(toastTimer); toastTimer = setTimeout(() => { $('toast').hidden = true; }, 4500); }

// Hides what a login cannot do. The server checks again on every request.
const can = (p) => !!me.can?.includes(p);

// ---------- sign in ----------
let setup = false;
async function door(mode) {
  me = await api('GET', 'me');
  if (me.signedIn) return start();
  setup = mode ?? !me.hasLogin;
  $('app').hidden = true; $('door').hidden = false;
  $('doorTitle').textContent = setup ? (me.hasLogin ? 'Set up or reset your login' : 'Create your login') : 'Sign in';
  $('doorHelp').textContent = !setup ? 'Demo: sign in as owner or staff. Any password works.' : me.canSetUp ? 'Enter the setup code from the person who built your site, then choose your own username and password. Staff: ask an owner to give you a new password.' : 'A setup code has not been added yet. In Railway, add a variable named SETUP_CODE with 8 or more characters.';
  $('codeField').hidden = !setup;
  $('doorForm').elements.password.autocomplete = setup ? 'new-password' : 'current-password';
  $('doorBtn').textContent = setup ? 'Save login' : 'Sign in';
  $('doorSwap').textContent = setup ? 'Back to sign in' : 'Set up, or forgot your password?';
  $('doorSwap').hidden = true;
}
$('doorSwap').onclick = () => door(!setup);
$('doorForm').onsubmit = async (e) => {
  e.preventDefault();
  const f = e.target.elements, err = e.target.querySelector('.error'); err.textContent = '';
  try { await api('POST', setup ? 'setup' : 'login', { code: f.code.value, username: f.username.value, password: f.password.value }); e.target.reset(); start(); }
  catch (x) { err.textContent = x.message; }
};

async function start() {
  $('door').hidden = true; $('app').hidden = false;
  me = await api('GET', 'me');
  settings = await api('GET', 'settings');
  menu = can('soldout') ? await api('GET', 'menu') : [];
  logins = can('logins') ? await api('GET', 'logins') : [];
  document.querySelector('[data-tab=menu]').hidden = !can('soldout');
  document.querySelector('[data-tab=settings]').hidden = !can('settings');
  drawn = ''; show('orders'); tick();
}
document.querySelector('.head nav').onclick = (e) => {
  const t = e.target.dataset.tab;
  if (!t || (dirty && !confirm('Leave without saving your settings?'))) return;
  show(t);
};
$('signOut').onclick = async () => {
  if (dirty && !confirm('Sign out without saving your settings?')) return;
  try { await api('POST', 'logout'); location.reload(); } catch (x) { toast(x.message); }
};
function show(t) {
  tab = t; dirty = false;
  document.querySelectorAll('[data-tab]').forEach((b) => (b.dataset.tab === t ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  drawn = '';
  ({ orders: drawOrders, menu: drawMenu, settings: drawSettings })[t]();
  scrollTo(0, 0);
}

// ---------- orders ----------
async function tick() {
  clearTimeout(timer);
  try {
    const r = await api('GET', 'orders');
    info = r; lost = false;
    if (!past) orders = r.orders;
    const waiting = r.orders.filter((o) => o.status === 'new').length;
    document.title = waiting ? `(${waiting}) New order` : 'Restaurant admin';
    document.querySelector('[data-tab=orders]').textContent = waiting ? `Orders (${waiting})` : 'Orders';
    if (waiting) chime();
    if (tab === 'orders' && !past) drawOrders();
  } catch (e) { if (e.status === 401) return; lost = true; }
  alerts();
  timer = setTimeout(tick, 1000);
}
function alerts() {
  const a = [];
  if (lost) a.push('<p class="bad">Connection lost. New orders will not show until it is back.</p>');
  if (info.storageAtRisk) a.push('<p class="bad">Storage is not set up. Add a volume in Railway or orders and menu changes will be lost at the next update.</p>');
  if (info.smsOn === false) a.push('<p>Texts are not connected yet, so customers will not get messages. They can still follow their order on the website.</p>');
  if (settings?.preview) a.push(`<p>The site is in preview. Orders are tests. ${can('logins') ? 'Go live from Settings when the menu is right.' : ''}</p>`);
  if ($('alerts').innerHTML !== a.join('')) $('alerts').innerHTML = a.join('');
}
function chime() {
  if (audio?.state !== 'running') return;
  [0, .22].forEach((t, i) => { const o = audio.createOscillator(), g = audio.createGain(), at = audio.currentTime + t; o.frequency.value = i ? 1175 : 880; g.gain.setValueAtTime(.5, at); g.gain.exponentialRampToValueAtTime(.001, at + .5); o.connect(g).connect(audio.destination); o.start(at); o.stop(at + .5); });
}
async function soundOn() {
  audio ||= new AudioContext(); await audio.resume(); chime();
  try { await navigator.wakeLock?.request('screen'); } catch { /* not supported */ }
  drawn = ''; drawOrders();
}
document.addEventListener('visibilitychange', () => { if (!document.hidden && audio) { audio.resume(); navigator.wakeLock?.request('screen').catch(() => {}); } });

const TEXTS = { received: 'Order received', confirm: 'Confirmation', ready: 'Ready', thanks: 'Thank-you', decline: 'Declined' };
function ticket(o) {
  const last = o.texts.at(-1);
  const due = o.readyAt ? when(o.readyAt) : '';
  const state = { new: `New, sent ${when(o.created)}`, confirmed: `Cooking, due ${due}`, ready: 'Ready, waiting for pickup', done: `Picked up ${when(o.finished, true)}`, declined: `Declined ${when(o.finished, true)}` }[o.status];
  const pick = picks[o.id] ?? settings.defaultMinutes, opts = [...new Set([15, 25, 35, 45, 60, settings.defaultMinutes])].sort((a, b) => a - b);
  const actions = {
    new: `<fieldset style="border:0;padding:0;margin:0"><legend>Ready in how many minutes?</legend><div class="mins">${opts.map((m) => `<label><input type="radio" name="m${o.id}" value="${m}" ${m === pick ? 'checked' : ''}><span>${m}</span></label>`).join('')}</div></fieldset>
      <div class="row"><button class="btn" data-act="confirm" style="flex:1">Confirm order</button><button class="btn danger" data-act="decline">Decline</button></div>`,
    confirmed: '<div class="row"><button class="btn" data-act="ready" style="flex:1">Ready for pickup</button><button class="btn danger" data-act="decline">Cancel</button></div>',
    ready: '<button class="btn wide" data-act="thanks" style="margin:0">Picked up</button>',
  }[o.status] || '';
  return `<article class="ticket ${o.status}" data-id="${o.id}"><div class="row between"><h3>#${o.number}</h3>${o.test ? '<span>Test order</span>' : ''}</div><p class="state">${state}</p>
    <p class="who">${esc(o.name)}, <a href="tel:${o.phone}">${o.phone}</a></p>
    <ul>${o.items.map((l) => `<li><b>${l.qty} ×</b><span>${esc(l.name)}${l.size ? `, ${esc(l.size.toLowerCase())}` : ''}</span></li>`).join('')}</ul>
    ${o.note ? `<p class="note">${esc(o.note)}</p>` : ''}
    <div class="row between"><span>Collect at pickup</span><b>${money(o.total)}</b></div>
    ${last ? `<p class="sent ${last.status === 'failed' ? 'bad' : ''}">${TEXTS[last.kind]} text ${last.status === 'sent' ? `sent ${when(last.at)}` : last.status === 'off' ? 'not sent, texts are not connected' : `failed: ${esc(last.error)}`}</p>${last.status === 'failed' ? '<button class="btn quiet small" data-act="resend">Send text again</button>' : ''}` : ''}
    ${o.textOk ? '' : '<p class="sent">No order texts, the customer did not ask for them. Call if needed.</p>'}
    <div style="margin-top:.8rem">${actions}</div></article>`;
}
function drawOrders() {
  const soundReady = audio?.state === 'running';
  const html = `<div class="row between"><h2>${past ? 'Past orders' : 'Current orders'}</h2><div class="row">
    ${soundReady ? '' : '<button class="btn gold small" data-do="sound">Turn on order sound</button>'}
    <button class="btn quiet small" data-do="pause">${settings.ordering ? 'Pause online orders' : 'Resume online orders'}</button>
    <button class="btn quiet small" data-do="past">${past ? 'Current orders' : 'Past orders'}</button></div></div>
    ${settings.ordering ? '' : '<p class="error">Online orders are paused. The site asks people to call instead.</p>'}
    ${orders.length ? `<div class="orders">${orders.map(ticket).join('')}</div>` : `<div class="empty">${past ? 'Finished orders will be listed here.' : 'No orders waiting. New ones appear here by themselves. Keep this page open, with the sound on.'}</div>`}`;
  if (html === drawn) return;
  drawn = html; $('view').innerHTML = html;
}
async function act(o, action, extra = {}, btn) {
  if (btn) { btn.disabled = true; btn.textContent = 'Working…'; }
  try {
    const r = action === 'resend' ? await api('POST', `orders/${o.id}/resend`) : await api('POST', `orders/${o.id}/action`, { action, ...extra });
    const t = r.texts.length > o.texts.length ? r.texts.at(-1) : null;
    toast(!t ? `Order #${r.number} updated. No text sent.` : t.status === 'sent' ? `Order #${r.number}: ${TEXTS[t.kind].toLowerCase()} text sent.` : t.status === 'off' ? `Order #${r.number} updated. No text sent.` : `Order #${r.number} updated, but the text failed. Call ${r.phone}.`);
  } catch (e) { toast(e.message); }
  drawn = ''; if (past) loadPast(); else tick();
}
async function loadPast() { try { orders = (await api('GET', 'orders?view=past')).orders; } catch (e) { toast(e.message); } drawn = ''; drawOrders(); }

function declineDialog(o) {
  dialog(`<h2>${o.status === 'new' ? 'Decline' : 'Cancel'} order #${o.number}?</h2><p>${o.textOk ? `${esc(o.name)} gets a text with the reason you pick.` : `${esc(o.name)} did not ask for texts. Please call ${o.phone} to tell them.`}</p>
    <label class="field"><span>Reason</span><select name="pick"><option>We are out of one of your dishes.</option><option>The kitchen is too busy right now.</option><option>We are closing soon.</option><option value="">Write my own</option></select></label>
    <label class="field" id="own" hidden><span>Your reason</span><input name="own" maxlength="160"></label>`, o.status === 'new' ? 'Decline order' : 'Cancel order',
  async (f) => { act(o, 'decline', { reason: f.pick.value || f.own.value }); });
  $('dlg').querySelector('select').onchange = (e) => { $('own').hidden = !!e.target.value; };
}

// ---------- menu ----------
const price = (z) => (z.label ? `${esc(z.label)} ` : '') + money(z.price);
function drawMenu() {
  const edit = can('menu');
  $('view').innerHTML = `<div class="row between"><h2>Menu</h2>${edit ? '<div class="row"><button class="btn quiet small" data-do="newCat">Add a section</button><button class="btn small" data-do="newItem">Add a dish</button></div>' : ''}</div>
  ${menu.map((c, ci) => `<section class="sect" data-cat="${c.id}"><div class="row between"><h3>${esc(c.name)}</h3>${edit ? `<div class="row">
    <button class="btn quiet small" data-do="catUp" ${ci ? '' : 'disabled'} aria-label="Move ${esc(c.name)} up">Up</button><button class="btn quiet small" data-do="catDown" ${ci < menu.length - 1 ? '' : 'disabled'} aria-label="Move ${esc(c.name)} down">Down</button>
    <button class="btn quiet small" data-do="editCat">Edit</button></div>` : ''}</div>
    ${c.items.map((i) => `<div class="item ${i.available ? '' : 'off'}" data-item="${i.id}"><div class="txt"><b>${esc(i.name)}</b>${i.spicy ? ' (spicy)' : ''}${i.available ? '' : ', sold out'}<p>${esc(i.description)}</p><span>${i.sizes.map(price).join(', ')}</span></div>
      <div class="row">${edit ? '<button class="btn quiet small" data-do="edit">Edit</button>' : ''}<button class="btn quiet small" data-do="toggle">${i.available ? 'Mark sold out' : 'Back on menu'}</button></div></div>`).join('') || '<p class="help" style="margin-top:.6rem">No dishes yet. Empty sections stay hidden on the site.</p>'}</section>`).join('')}`;
}
async function saveMenu(method, path, body, msg) { menu = await api(method, path, body); drawMenu(); if (msg) toast(msg); }

function dialog(body, save, onSave, onDelete, delLabel) {
  const d = $('dlg');
  d.innerHTML = `<form novalidate>${body}<p class="error" role="alert"></p><div class="row" style="margin-top:1.25rem"><button class="btn" style="flex:1">${save}</button><button type="button" class="btn quiet" data-x>Keep as is</button></div>${onDelete ? `<button type="button" class="btn danger wide" data-del>${delLabel}</button>` : ''}</form>`;
  const form = d.querySelector('form'), run = (fn) => async (e) => { e.preventDefault(); try { await fn(form.elements); d.close(); } catch (x) { form.querySelector('.error').textContent = x.message; } };
  form.onsubmit = run(onSave);
  d.querySelector('[data-x]').onclick = () => d.close();
  if (onDelete) d.querySelector('[data-del]').onclick = run(onDelete);
  d.showModal();
}
function itemDialog(i) {
  const it = i || { name: '', description: '', sizes: [{ label: '', price: null }], spicy: false, available: true, categoryId: menu[0]?.id };
  if (!menu.length) return toast('Add a section first.');
  const row = (z) => `<div><input class="zl" value="${esc(z.label)}" placeholder="Size (optional)" aria-label="Size name" maxlength="30"><input class="zp" value="${z.price == null ? '' : (z.price / 100).toFixed(2)}" placeholder="0.00" inputmode="decimal" aria-label="Price in dollars"><button type="button" class="btn quiet small" data-rm aria-label="Remove this price">×</button></div>`;
  dialog(`<h2>${i ? 'Edit dish' : 'Add a dish'}</h2>
    <label class="field"><span>Name</span><input name="name" value="${esc(it.name)}" maxlength="80"></label>
    <label class="field"><span>Description</span><textarea name="description" maxlength="300">${esc(it.description)}</textarea></label>
    <div class="field"><span>Price</span><div class="sizes">${it.sizes.map(row).join('')}</div><button type="button" class="btn quiet small" data-more style="margin-top:.5rem">Add a size</button></div>
    <label class="field"><span>Section</span><select name="cat">${menu.map((c) => `<option value="${c.id}" ${c.id === it.categoryId ? 'selected' : ''}>${esc(c.name)}</option>`).join('')}</select></label>
    <label class="check"><input type="checkbox" name="spicy" ${it.spicy ? 'checked' : ''}> Spicy</label>
    ${i ? '<div class="row"><button type="button" class="btn quiet small" data-mv="up">Move up</button><button type="button" class="btn quiet small" data-mv="down">Move down</button></div>' : ''}`,
  i ? 'Save dish' : 'Add dish', async (f) => {
    const sizes = [...$('dlg').querySelectorAll('.sizes > div')].map((d) => {
      const p = d.querySelector('.zp').value.trim().replace(/^\$/, '');
      if (!/^\d{1,4}(\.\d{1,2})?$/.test(p)) throw new Error('Enter each price like 12.95.');
      return { label: d.querySelector('.zl').value.trim(), price: Math.round(Number(p) * 100) };
    });
    const b = { name: f.name.value, description: f.description.value, sizes, categoryId: Number(f.cat.value), spicy: f.spicy.checked };
    await saveMenu(i ? 'PATCH' : 'POST', i ? 'items/' + i.id : 'items', b, i ? 'Dish saved.' : 'Dish added.');
  }, i && (async () => { if (!confirm(`Remove ${i.name} from the menu for good?`)) throw new Error(''); await saveMenu('DELETE', 'items/' + i.id, null, 'Dish removed.'); }), 'Remove dish');
  $('dlg').querySelector('form').addEventListener('click', (e) => {
    const box = $('dlg').querySelector('.sizes');
    if (e.target.matches('[data-more]') && box.children.length < 6) box.insertAdjacentHTML('beforeend', row({ label: '', price: null }));
    if (e.target.matches('[data-rm]') && box.children.length > 1) e.target.parentElement.remove();
    if (e.target.dataset.mv) saveMenu('PATCH', 'items/' + i.id, { move: e.target.dataset.mv }, 'Moved.').catch((x) => toast(x.message));
  });
}
function catDialog(c) {
  dialog(`<h2>${c ? 'Edit section' : 'Add a section'}</h2><label class="field"><span>Section name</span><input name="name" value="${esc(c?.name || '')}" maxlength="60"></label>`, c ? 'Save section' : 'Add section',
    (f) => saveMenu(c ? 'PATCH' : 'POST', c ? 'categories/' + c.id : 'categories', { name: f.name.value }, 'Section saved.'),
    c && (() => saveMenu('DELETE', 'categories/' + c.id, null, 'Section removed.')), 'Remove section');
}

// ---------- settings ----------
function drawSettings() {
  const s = settings, f = (k, label, help = '', attrs = '') => `<label class="field"><span>${label}</span><input name="${k}" value="${esc(s[k])}" ${attrs}>${help ? `<small>${help}</small>` : ''}</label>`;
  const area = (k, label, v, help = '', rows = 3) => `<label class="field"><span>${label}</span><textarea name="${k}" rows="${rows}">${esc(v)}</textarea>${help ? `<small>${help}</small>` : ''}</label>`;
  $('view').innerHTML = `<h2>Settings</h2>
  <section class="sect"><div class="row between"><div><h3>${s.preview ? 'The site is in preview' : 'The site is live'}</h3><p>${s.preview ? 'A banner says the menu is still being checked, and Google is asked not to list it.' : 'Customers can order during your opening hours.'}</p></div>${can('logins') ? `<button class="btn ${s.preview ? 'gold' : 'quiet'}" data-do="live">${s.preview ? 'Go live' : 'Back to preview'}</button>` : ''}</div></section>
  ${can('logins') ? loginList() : ''}
  <form id="setForm" novalidate>
  <section class="sect"><h3>Your restaurant</h3><div class="cols">${f('name', 'Name')}${f('tagline', 'Line under the name')}${f('address', 'Address')}${f('phone', 'Phone', '', 'type="tel"')}</div>
    ${area('about', 'Who we are', s.about, 'Leave an empty line between paragraphs.', 6)}
    ${f('reviewLink', 'Google review link', 'In your Google Business Profile, choose “Ask for reviews” and copy the link.', 'type="url" placeholder="https://"')}</section>
  <section class="sect"><h3>Hours</h3><div style="margin-top:.6rem">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<div class="day"><b>${DAYS[d]}</b><label class="check"><input type="checkbox" name="c${d}" ${s.hours[d].closed ? 'checked' : ''}> Closed</label><input type="time" name="o${d}" value="${s.hours[d].open}" aria-label="${DAYS[d]} opens"><input type="time" name="e${d}" value="${s.hours[d].close}" aria-label="${DAYS[d]} closes"></div>`).join('')}</div></section>
  <section class="sect"><h3>Ordering</h3><div class="cols">
    ${f('defaultMinutes', 'Usual pickup time, in minutes', 'Selected for you when you confirm an order.', 'inputmode="numeric"')}
    ${f('lastOrderMinutes', 'Stop online orders before closing, in minutes', '', 'inputmode="numeric"')}
    ${f('taxRate', 'HST, percent', '', 'inputmode="decimal"')}
    ${f('alertPhone', 'Text this number when an order comes in (optional)', '', 'type="tel"')}</div>
    ${f('allergyNote', 'Allergy note at checkout')}</section>
  <section class="sect"><h3>Text messages</h3><p>These fill in by themselves: {name} {order} {time} {total} {address} {phone} {restaurant} {reason} {review}</p>
    ${area('t_received', 'When an order is placed, sent by itself', s.texts.received)}${area('t_confirm', 'When you confirm an order', s.texts.confirm)}${area('t_ready', 'When it is ready', s.texts.ready)}${area('t_thanks', 'When it is picked up', s.texts.thanks)}${area('t_decline', 'When you decline or cancel', s.texts.decline)}
    <button type="button" class="btn quiet" style="margin-top:1rem" data-do="testText">Send a test text</button></section>
  <p class="error" role="alert"></p><button class="btn wide">Save settings</button></form>`;
}
$('view').addEventListener('input', (e) => { if (e.target.form?.id === 'setForm') dirty = true; if (/^m\d+$/.test(e.target.name)) picks[e.target.name.slice(1)] = Number(e.target.value); });
$('view').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = e.target.elements, err = e.target.querySelector('.error'), v = (k) => f[k].value.trim(), num = (k) => (v(k) === '' ? NaN : Number(v(k)));
  err.textContent = '';
  try {
    settings = await api('PUT', 'settings', {
      ...Object.fromEntries(['name', 'tagline', 'address', 'phone', 'about', 'reviewLink', 'alertPhone', 'allergyNote'].map((k) => [k, v(k)])),
      defaultMinutes: num('defaultMinutes'), lastOrderMinutes: num('lastOrderMinutes'), taxRate: num('taxRate'),
      hours: DAYS.map((_, d) => ({ open: v('o' + d), close: v('e' + d), closed: f['c' + d].checked })),
      texts: { received: v('t_received'), confirm: v('t_confirm'), ready: v('t_ready'), thanks: v('t_thanks'), decline: v('t_decline') },
    });
    dirty = false; toast('Settings saved.');
  } catch (x) { err.textContent = x.message; }
});

// ---------- logins ----------
const EXTRAS = { soldout: 'Mark dishes sold out', menu: 'Change the menu and prices', settings: 'Change hours, texts and other settings' };
const access = (l) => (l.role === 'drivex' ? 'DriveX, who built the site. Can do everything.' : l.role === 'owner' ? 'Owner. Can do everything.' : `Staff. ${['Orders', ...l.perms.map((p) => EXTRAS[p].toLowerCase())].join(', ')}.`);
const loginList = () => `<section class="sect"><div class="row between"><h3>Logins</h3><button class="btn small" data-do="newLogin">Add a login</button></div>
  <p class="help" style="margin-top:.4rem">Everyone signs in at this same address, from the restaurant or from home. Give each person their own login.</p>
  ${logins.map((l) => `<div class="item" data-login="${l.id}" style="margin-top:.6rem"><div class="txt"><b>${esc(l.username)}</b>${l.you ? ' (you)' : ''}<p>${access(l)}</p></div>${l.canChange ? '<div class="row"><button class="btn quiet small" data-do="editLogin">Edit</button></div>' : ''}</div>`).join('')}</section>`;
function loginDialog(l) {
  if (dirty) return toast('Save your settings first.');
  const save = async (method, path, body, msg) => { logins = await api(method, path, body); drawSettings(); toast(msg); };
  const role = l?.role ?? 'staff', perms = l?.perms ?? ['soldout'];
  dialog(`<h2>${l ? 'Edit login' : 'Add a login'}</h2>
    <label class="field"><span>Username</span><input name="username" value="${esc(l?.username ?? '')}" maxlength="40" autocomplete="off" autocapitalize="none" spellcheck="false"></label>
    <label class="field"><span>${l ? 'New password' : 'Password'}</span><input name="password" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false"><small>${l ? `Leave empty to keep the old one. A new one signs out ${l.you ? 'your other devices' : 'their devices'}.` : 'At least 10 characters. Tell it to the person who will use this login.'}</small></label>
    ${l?.you ? '' : `<label class="field"><span>Type of login</span><select name="role"><option value="staff" ${role === 'staff' ? 'selected' : ''}>Staff</option><option value="owner" ${role === 'owner' ? 'selected' : ''}>Owner</option></select></label>
    <p id="ownerHelp" class="help" style="margin-top:.75rem">Owners can do everything, including adding and removing logins.</p>
    <div id="extras"><p class="help" style="margin-top:.75rem">Staff can always see, confirm and finish orders, and pause online ordering. They can also:</p>
      ${Object.entries(EXTRAS).map(([k, t]) => `<label class="check" style="margin-top:.25rem"><input type="checkbox" name="p_${k}" ${perms.includes(k) ? 'checked' : ''}> ${t}</label>`).join('')}</div>`}`,
  l ? 'Save login' : 'Add login', (f) => save(l ? 'PATCH' : 'POST', l ? 'logins/' + l.id : 'logins', {
    username: f.username.value, password: f.password.value,
    ...(f.role && { role: f.role.value, perms: Object.keys(EXTRAS).filter((k) => f['p_' + k].checked) }),
  }, l ? 'Login saved.' : 'Login added.'),
  l?.canRemove && (async () => { if (!confirm(`Remove the login ${l.username}? They will be signed out right away.`)) throw new Error(''); await save('DELETE', 'logins/' + l.id, null, 'Login removed.'); }), 'Remove login');
  const pick = $('dlg').querySelector('[name=role]'), sync = () => { $('extras').hidden = pick.value !== 'staff'; $('ownerHelp').hidden = pick.value === 'staff'; };
  if (pick) { pick.onchange = sync; sync(); }
}

// ---------- clicks ----------
$('view').addEventListener('click', async (e) => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.act) {
    const o = orders.find((x) => x.id === Number(b.closest('.ticket').dataset.id));
    if (b.dataset.act === 'decline') return declineDialog(o);
    return act(o, b.dataset.act, b.dataset.act === 'confirm' ? { minutes: picks[o.id] ?? settings.defaultMinutes } : {}, b);
  }
  const cat = menu.find((c) => c.id === Number(b.closest('[data-cat]')?.dataset.cat)), item = cat?.items.find((i) => i.id === Number(b.closest('[data-item]')?.dataset.item));
  try {
    switch (b.dataset.do) {
      case 'sound': return await soundOn();
      case 'pause': settings = await api('PUT', 'settings', { ordering: !settings.ordering }); drawn = ''; return drawOrders();
      case 'past': past = !past; orders = []; return past ? await loadPast() : await tick();
      case 'newItem': return itemDialog();
      case 'edit': return itemDialog(item);
      case 'toggle': return await saveMenu('PATCH', 'items/' + item.id, { available: !item.available }, item.available ? `${item.name} marked sold out.` : `${item.name} is back on the menu.`);
      case 'newCat': return catDialog();
      case 'editCat': return catDialog(cat);
      case 'catUp': case 'catDown': return await saveMenu('PATCH', 'categories/' + cat.id, { move: b.dataset.do === 'catUp' ? 'up' : 'down' });
      case 'live':
        if (dirty) return toast('Save your settings first.');
        if (settings.preview && !confirm('Go live? Check every dish, price and opening hour first.')) return;
        settings = await api('PUT', 'settings', { preview: !settings.preview }); alerts(); drawSettings(); return toast(settings.preview ? 'Back in preview.' : 'The site is live.');
      case 'newLogin': return loginDialog();
      case 'editLogin': return loginDialog(logins.find((l) => l.id === Number(b.closest('[data-login]').dataset.login)));
      case 'testText': { const p = prompt('Send a test text to which number?'); if (p) { await api('POST', 'test-text', { phone: p }); toast('Test text sent.'); } return; }
    }
  } catch (x) { toast(x.message); }
});

door();
