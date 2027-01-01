// Runs before the app: signs out sessions idle for 2 hours, and makes sure the newest version of the app is loaded.
// The app uses no cookies. Its saved login lives in this browser's localStorage, so that is what gets cleared.
(() => {
  'use strict';
  const REF = 'ozxtzteewzdjkkexjszo', IDLE_MS = 2 * 60 * 60 * 1000, LAST = 'ps_last', MSG = 'ps_msg', RELOADED = 'ps_reloaded';
  const get = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const set = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { /* storage blocked */ } };
  const sget = k => { try { return sessionStorage.getItem(k); } catch (e) { return null; } };
  const sset = (k, v) => { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } };

  // Only this app's own keys: other sites on the same github.io address share localStorage and must not be touched.
  function wipe() {
    try {
      Object.keys(localStorage).filter(k => k.startsWith('sb-' + REF) || k.startsWith('ps_')).forEach(k => localStorage.removeItem(k));
      Object.keys(sessionStorage).filter(k => k.startsWith('ps_')).forEach(k => sessionStorage.removeItem(k));
    } catch (e) { /* ignore */ }
    try { document.cookie.split(';').forEach(c => { const n = c.split('=')[0].trim(); if (n) document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/'; }); } catch (e) { /* ignore */ }
  }
  const last = () => Number(get(LAST)) || 0;
  const expired = () => { const l = last(); return l > 0 && Date.now() - l > IDLE_MS; };
  let lastWrite = 0;
  function touch(force) { const n = Date.now(); if (force || n - lastWrite > 30000) { lastWrite = n; set(LAST, String(n)); } }

  const NOTE = 'You were signed out after 2 hours without using PLAYSELF. Please log in again.';
  if (expired()) { wipe(); sset(MSG, NOTE); }
  touch(true);
  ['pointerdown', 'keydown', 'touchstart'].forEach(ev => document.addEventListener(ev, () => touch(), { passive: true, capture: true }));

  // ---- newest version ----
  const meta = document.querySelector('meta[name="app-version"]'), V = meta ? meta.content : '';
  function banner() {
    if (document.getElementById('upd')) return;
    const d = document.createElement('div'); d.id = 'upd'; d.className = 'upd'; d.setAttribute('role', 'status');
    const s = document.createElement('span'); s.textContent = 'A new version of PLAYSELF is available.';
    const b = document.createElement('button'); b.type = 'button'; b.className = 'b'; b.textContent = 'Update now';
    b.addEventListener('click', () => location.reload());
    d.append(s, b); document.body.appendChild(d);
  }
  async function check(safeToReload) {
    if (!V) return;
    try {
      const r = await fetch('version.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) return;
      const j = await r.json();
      if (!j || !j.v || j.v === V) return;
      // reload at most once per new version, so a stale copy on the server can never cause a reload loop
      if (safeToReload() && sget(RELOADED) !== j.v) { sset(RELOADED, j.v); location.reload(); return; }
      banner();
    } catch (e) { /* offline: try again later */ }
  }
  const idleField = () => { const a = document.activeElement; return !!a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName); };
  check(() => true);                                             // just opened: nothing typed yet
  const later = () => check(() => !idleField() && !(window.PSG_BUSY && window.PSG_BUSY()));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') later(); });
  setInterval(later, 5 * 60 * 1000);

  window.PSG = { expired, wipe, touch, takeNote: () => { const m = sget(MSG); try { sessionStorage.removeItem(MSG); } catch (e) { /* ignore */ } return m; }, setNote: m => sset(MSG, m) };
})();
