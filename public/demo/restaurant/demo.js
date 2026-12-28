// A pretend server for the restaurant demo. Everything lives in this page's memory:
// no requests, no real texts, nothing saved. Reloading starts over.
(() => {
  const dish = (name, description, price, spicy) => ({ name, description, sizes: Array.isArray(price) ? price : [{ label: '', price }], spicy: !!spicy, available: true });
  const two = (a, b) => [{ label: 'Small', price: a }, { label: 'Large', price: b }];
  const MENU = [
    ['Starters', [dish('Garlic fingers', 'With donair sauce on the side.', 1095), dish('Soup of the day', 'Served with a warm roll.', two(595, 895)), dish('Crispy cauliflower', 'Tossed in hot honey.', 1195, true)]],
    ['Mains', [dish('House burger', 'Beef patty, cheddar, pickles and house sauce, with fries.', 1695), dish('Fish and chips', 'One piece or two, with slaw and tartar sauce.', [{ label: 'One piece', price: 1495 }, { label: 'Two piece', price: 1895 }]), dish('Roast chicken bowl', 'Rice, roasted vegetables and herb dressing.', 1595), dish('Spicy noodle bowl', 'Chili, ginger, greens and a soft egg.', 1550, true)]],
    ['Sides and sweets', [dish('Fries', 'Hand cut.', two(450, 650)), dish('House slaw', '', 395), dish('Blueberry crisp', 'With oat topping.', 795)]],
  ];
  let ids = 0;
  const menu = MENU.map(([name, items]) => ({ id: ++ids, name, items: items.map((i) => ({ id: ++ids, ...i })) }));
  menu.forEach((c) => c.items.forEach((i) => { i.categoryId = c.id; }));
  const settings = {
    preview: false, ordering: true, name: 'Sample Street Kitchen', tagline: 'Comfort food, ready when you are.',
    about: 'This is a made-up restaurant for the demo.\n\nYour own story, photos, menu and colours go here.',
    address: '123 Sample Street, Halifax, NS', phone: '902-555-0100', reviewLink: 'https://example.com/review',
    allergyNote: 'Have an allergy? Please call us before you order.', taxRate: 14, lastOrderMinutes: 20, defaultMinutes: 25, alertPhone: '',
    hours: Array.from({ length: 7 }, () => ({ open: '11:00', close: '21:00', closed: false })),
    texts: {
      received: '{restaurant}: Thanks {name}, your order #{order} has been sent to the restaurant. We will text you a pickup time once it is confirmed. Reply STOP to opt out.',
      confirm: '{restaurant}: Thanks {name}, order #{order} is confirmed. It should be ready around {time}. Total {total}, pay at pickup.',
      ready: '{restaurant}: Hi {name}, order #{order} is ready for pickup at {address}.',
      thanks: '{restaurant}: Thank you for your order, {name}! If you have a minute, we would love a Google review: {review}',
      decline: '{restaurant}: Sorry {name}, we are not able to make order #{order}. {reason} Questions? Call {phone}.',
    },
  };
  let users = [{ id: 1, username: 'owner', role: 'owner', perms: [] }, { id: 2, username: 'staff', role: 'staff', perms: ['soldout'] }], user = users[0];
  const orders = [], inbox = [];

  const $ = (id) => document.getElementById(id), copy = (o) => JSON.parse(JSON.stringify(o));
  const fail = (status, error) => { throw { status, error }; };
  const money = (c) => '$' + (c / 100).toFixed(2);
  const clock = (ms) => new Date(ms).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'America/Halifax' }).toLowerCase();
  const text = (v, label, required = true) => { const s = String(v ?? '').trim().slice(0, 1500); if (required && !s) fail(400, `${label} is needed.`); return s; };
  const items = () => menu.flatMap((c) => c.items);
  const state = () => ({ open: true, label: 'Open until 9 pm', canOrder: settings.ordering, why: settings.ordering ? '' : 'Online ordering is paused right now. Please call us to order.', day: new Date().getDay() });
  const site = () => { const { name, tagline, about, address, phone, allergyNote, taxRate, hours, preview } = settings; return copy({ name, tagline, about, address, phone, allergyNote, taxRate, hours, preview, texts: true, state: state(), menu: menu.filter((c) => c.items.length) }); };
  const can = (p) => !!user && (user.role !== 'staff' || p === 'orders' || user.perms.includes(p) || (p === 'soldout' && user.perms.includes('menu')));
  const need = (p) => { if (!can(p)) fail(403, 'Your login does not have access to that. Ask an owner.'); };
  const listLogins = () => copy(users.map((u) => ({ ...u, you: u === user, canChange: true, canRemove: u !== user && u.id !== 1 })));
  const refreshCustomer = () => { const d = $('customer').contentDocument; d?.dispatchEvent(new Event('visibilitychange')); };

  function sendText(o, kind) {
    if (!(kind === 'thanks' ? o.reviewOk : o.textOk)) return;
    const v = { restaurant: settings.name, name: o.name.split(' ')[0], order: o.number, total: money(o.total), time: o.readyAt ? clock(o.readyAt) : '', address: settings.address, phone: settings.phone, reason: o.reason, review: settings.reviewLink };
    inbox.push(settings.texts[kind].replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m)).replace(/ {2,}/g, ' '));
    o.texts.push({ kind, status: 'sent', error: '', at: Date.now() });
    drawInbox();
  }
  function drawInbox() {
    const p = document.createElement('p'); p.textContent = inbox.at(-1);
    $('noTexts').hidden = true; $('inbox').append(p); $('inbox').scrollTop = $('inbox').scrollHeight;
    flag('texts');
  }

  function place(b) {
    const again = orders.find((o) => o.key === b.key); if (again) return again;
    if (!settings.ordering) fail(409, state().why);
    const name = text(b.name, 'Your name'), digits = String(b.phone ?? '').replace(/\D/g, '').replace(/^1(?=\d{10}$)/, '');
    if (digits.length !== 10) fail(400, 'Enter a 10-digit phone number, like 902-555-0123.');
    const lines = b.items.map((l) => { const i = items().find((x) => x.id === l.id), z = i?.sizes.find((s) => s.label === l.size); if (!z || !i.available) fail(409, 'One of your dishes is no longer available. We have updated the menu.'); return { name: i.name, size: z.label, price: z.price, qty: l.qty }; });
    const subtotal = lines.reduce((n, l) => n + l.price * l.qty, 0), tax = Math.round(subtotal * settings.taxRate / 100);
    if (b.total !== subtotal + tax) fail(409, `A price changed while you were ordering. The new total is ${money(subtotal + tax)}.`);
    const id = orders.length + 1;
    const o = { id, number: id + 100, key: b.key, token: String(id).padStart(32, '0'), status: 'new', name, phone: digits.replace(/(\d{3})(\d{3})(\d{4})/, '$1-$2-$3'), note: text(b.note, '', false), items: lines, subtotal, tax, total: subtotal + tax, readyAt: null, reason: '', created: Date.now(), finished: null, test: false, textOk: b.textOk === true, reviewOk: b.reviewOk === true, texts: [] };
    orders.push(o); sendText(o, 'received'); flag('restaurant'); return o;
  }
  function act(id, b) {
    const o = orders.find((x) => x.id === id), from = { confirm: ['new'], ready: ['confirmed'], thanks: ['ready'], decline: ['new', 'confirmed'] }[b.action];
    if (!o || !from?.includes(o.status)) fail(409, 'This order was already updated. The list has been refreshed.');
    o.status = { confirm: 'confirmed', ready: 'ready', thanks: 'done', decline: 'declined' }[b.action];
    if (b.action === 'confirm') o.readyAt = Date.now() + b.minutes * 60000;
    if (b.action === 'decline') o.reason = text(b.reason, '', false);
    if (['thanks', 'decline'].includes(b.action)) o.finished = Date.now();
    sendText(o, b.action); flag('customer'); return o;
  }
  const swap = (list, item, dir) => { const i = list.indexOf(item), j = i + (dir === 'up' ? -1 : 1); if (j >= 0 && j < list.length) [list[i], list[j]] = [list[j], list[i]]; };
  function saveItem(old, b) {
    const n = { ...old, ...b }, cat = menu.find((c) => c.id === n.categoryId);
    n.name = text(n.name, 'Dish name');
    if (n.sizes.length > 1 && n.sizes.some((z) => !z.label)) fail(400, 'Size name is needed.');
    if (!old) { cat.items.push({ id: ++ids, available: true, ...n }); return; }
    if (old.categoryId !== n.categoryId) { const was = menu.find((c) => c.id === old.categoryId); was.items.splice(was.items.indexOf(old), 1); cat.items.push(old); }
    Object.assign(old, n);
  }

  const routes = [
    [/^GET site$/, () => site()],
    [/^POST orders$/, (b) => { const o = place(b); return { token: o.token, order: o }; }],
    [/^GET orders\/(\d{32})$/, (b, t) => orders.find((o) => o.token === t) || fail(404, 'We could not find that order.')],
    [/^GET admin\/me$/, () => ({ signedIn: !!user, hasLogin: true, canSetUp: true, ...(user && { username: user.username, role: user.role, can: ['orders', 'soldout', 'menu', 'settings', 'logins'].filter(can) }) })],
    [/^POST admin\/login$/, (b) => { user = users.find((u) => u.username === String(b.username).trim().toLowerCase()) || fail(401, 'In this demo, sign in as owner or staff. Any password works.'); return {}; }],
    [/^POST admin\/logout$/, () => { user = null; return {}; }],
    [/^GET admin\/orders(\?view=past)?$/, (b, past) => ({ orders: past ? orders.filter((o) => o.finished).reverse() : orders.filter((o) => !o.finished), smsOn: true, storageAtRisk: false }), 'orders'],
    [/^POST admin\/orders\/(\d+)\/action$/, (b, id) => act(+id, b), 'orders'],
    [/^GET admin\/menu$/, () => menu, 'soldout'],
    [/^POST admin\/categories$/, (b) => { menu.push({ id: ++ids, name: text(b.name, 'Section name'), items: [] }); return menu; }, 'menu'],
    [/^PATCH admin\/categories\/(\d+)$/, (b, id) => { const c = menu.find((x) => x.id === +id); if (b.move) swap(menu, c, b.move); else c.name = text(b.name, 'Section name'); return menu; }, 'menu'],
    [/^DELETE admin\/categories\/(\d+)$/, (b, id) => { const c = menu.find((x) => x.id === +id); if (c.items.length) fail(409, 'Move or remove the dishes in this section first.'); menu.splice(menu.indexOf(c), 1); return menu; }, 'menu'],
    [/^POST admin\/items$/, (b) => { saveItem(null, b); return menu; }, 'menu'],
    [/^PATCH admin\/items\/(\d+)$/, (b, id) => { const i = items().find((x) => x.id === +id); if (Object.keys(b).some((k) => k !== 'available')) need('menu'); if (b.move) swap(menu.find((c) => c.id === i.categoryId).items, i, b.move); else saveItem(i, b); return menu; }, 'soldout'],
    [/^DELETE admin\/items\/(\d+)$/, (b, id) => { menu.forEach((c) => { c.items = c.items.filter((i) => i.id !== +id); }); return menu; }, 'menu'],
    [/^GET admin\/settings$/, () => settings, 'orders'],
    [/^PUT admin\/settings$/, (b) => { if (Object.keys(b).some((k) => k !== 'ordering')) need('settings'); if ('name' in b) text(b.name, 'Restaurant name'); Object.assign(settings, copy(b)); return settings; }, 'orders'],
    [/^POST admin\/test-text$/, () => { inbox.push(`${settings.name}: this is a test text from your website. It works!`); drawInbox(); return {}; }, 'settings'],
    [/^GET admin\/logins$/, listLogins, 'logins'],
    [/^POST admin\/logins$/, (b) => { saveLogin({ id: ++ids }, b, true); return listLogins(); }, 'logins'],
    [/^PATCH admin\/logins\/(\d+)$/, (b, id) => { saveLogin(users.find((u) => u.id === +id), b); return listLogins(); }, 'logins'],
    [/^DELETE admin\/logins\/(\d+)$/, (b, id) => { users = users.filter((u) => u.id !== +id); return listLogins(); }, 'logins'],
  ];
  function saveLogin(u, b, isNew) {
    const username = text(b.username, 'Username').toLowerCase();
    if (users.some((x) => x !== u && x.username === username)) fail(409, 'That username is taken. Choose another.');
    if ((isNew || b.password) && String(b.password).length < 10) fail(400, 'Use a password of at least 10 characters.');
    Object.assign(u, { username }, u !== user && { role: b.role, perms: b.role === 'staff' ? b.perms : [] });
    if (isNew) users.push(u);
  }
  function api(method, path, body) {
    try {
      for (const [re, fn, perm] of routes) {
        const m = re.exec(`${method} ${path}`); if (!m) continue;
        if (perm && !user) fail(401, 'Please sign in again.');
        if (perm) need(perm);
        const out = copy(fn(body, ...m.slice(1)));
        if (method !== 'GET' && /^admin\/(items|categories|settings)/.test(path)) setTimeout(refreshCustomer);
        return { status: 200, body: out };
      }
      fail(404, 'This part is not in the demo.');
    } catch (e) { if (!e.status) throw e; return { status: e.status, body: { error: e.error, refresh: e.status === 409 } }; }
  }

  // ---------- the page around the two screens ----------
  let sayTimer;
  const say = (m) => { $('say').textContent = m; $('say').hidden = false; clearTimeout(sayTimer); sayTimer = setTimeout(() => { $('say').hidden = true; }, 3500); };
  const flag = (view) => { const b = document.querySelector(`[data-view="${view}"]`); if (b.getAttribute('aria-pressed') !== 'true') b.classList.add('dot'); };
  addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-view]').forEach((b) => { b.onclick = () => {
      document.querySelectorAll('[data-view]').forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      b.classList.remove('dot'); $('stage').dataset.show = b.dataset.view;
    }; });
    $('again').onclick = () => location.reload();
  });
  window.demo = { api, site, say };
})();
