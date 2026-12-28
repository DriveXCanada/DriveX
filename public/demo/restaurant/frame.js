// Runs inside both demo screens. Sends the app's requests to the pretend server
// in the page around it (demo.js), so nothing ever leaves the visitor's browser.
if (parent === window || !parent.demo) location.replace('./');
window.fetch = async (url, opt = {}) => {
  const r = parent.demo.api(opt.method || 'GET', String(url).replace(/^\/api\//, ''), opt.body ? JSON.parse(opt.body) : {});
  return new Response(JSON.stringify(r.body), { status: r.status, headers: { 'Content-Type': 'application/json' } });
};
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href]');
  if (!a || a.getAttribute('href').startsWith('#')) return;
  e.preventDefault();
  parent.demo.say(a.href.startsWith('tel:') ? 'On the real site, this calls the number.' : 'On the real site, this link opens in a new tab.');
}, true);
