(() => {
'use strict';
const C = window.PLAYSELF;
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
});
const $app = document.getElementById('app');
const G = window.PSG || { expired: () => false, wipe() {}, touch() {}, takeNote: () => null, setNote() {} };
const bootNote = G.takeNote();
const noteOnce = () => { const n = bootNote && !noteOnce.used ? { t: bootNote, ok: true } : null; noteOnce.used = true; return n; };

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const lbl = l => l < 1.5 ? 'Beginner' : l < 3 ? 'Improver' : l < 4.5 ? 'Intermediate' : l < 6 ? 'Advanced' : 'Expert';
// same formula as the database function submit_level_answers (the database is the one that counts)
const calc = a => {
  let l = { few: 1, learn: 2, comp: 3 }[a.played] || 1;
  if (a.classes === 'yes') l += .25;
  if (a.club === 'yes') l += .5;
  l += { none: 0, beg: 0, mid: .75, adv: 1.75, pro: 2.5 }[a.tour] || 0;
  if (a.pro === 'yes') l = Math.max(l + 1, 4.5);
  return Math.round(Math.min(5.5, Math.max(.5, l)) * 4) / 4;
};
const here = () => location.origin + location.pathname;

const S = { view: 'loading', profile: null, uid: null, ans: {}, step: 'q', note: null, busy: false, tab: 'home', pf: {}, mine: null, open: null, ld: {}, flt: 'all', cur: null, err: null, flash: null, from: null, leaving: false, props: null, result: null, delta: null, msgs: [], notes: null, unread: 0, repId: null, chatTimer: null, pollTimer: null, draft: '', soc: null, sr: null, qtext: '', pv: null, pvd: null, priv: null, prevTab: 'profile', cb: null, inviting: false, media: [], upl: false, comps: null, comp: null, compEdit: null, cmDel: null, cdel: false, invs: [], invites: [], fb: null, myreq: null, coach: null, pcoach: null, isAdmin: false, adm: null, replyId: null, mm: null, yt: null, ytCur: null, ytAsked: false, pend: [], mode: null, sel: null, editing: false, cancelAsk: false, gview: 'list', calM: null, calD: null, feed: null, chats: null, stats: null, troph: null, ptroph: null, prole: 'all', crange: 'all', alarm: '0', pwform: false };

const ICONS = {
  play: 'M8 5v14l11-7z',
  podium: 'M3 21h18M9 21V10h6v11M3 21v-6h6M15 21v-8h6v8M12 3l1 2 2 .3-1.5 1.4.4 2-1.9-1-1.9 1 .4-2L9 5.3 11 5z',
  thumb: 'M7 10v11M15 5.9 14 10h5.8a2 2 0 0 1 1.9 2.6l-2.3 8a2 2 0 0 1-1.9 1.4H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.8a2 2 0 0 0 1.8-1.1L12 2a3.1 3.1 0 0 1 3 3.9z',
  help: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM9.2 9a3 3 0 1 1 4.6 2.5c-.9.6-1.8 1.2-1.8 2.5M12 17.2a.3.3 0 1 0 0 .01',
  share: 'M18 8a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM18 22a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM8.6 13.5l6.8 4M15.4 6.5l-6.8 4',
  pencil: 'M4 20h4L19 9l-4-4L4 16v4zM13 7l4 4',
  userplus: 'M15 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM19 8v6M16 11h6',
  logout: 'M9 21H5V3h4M16 17l5-5-5-5M21 12H9',
  think: 'M6.5 15a4 4 0 0 1-.4-7.98A5.5 5.5 0 0 1 16.8 6.6 4.5 4.5 0 0 1 17.5 15H6.5zM8 19.2a.6.6 0 1 0 0 .01M5 22a.3.3 0 1 0 0 .01',
  chat: 'M21 11.5a8.4 8.4 0 0 1-9 8.4 8.6 8.6 0 0 1-3.8-.9L3 21l1.9-5.2A8.4 8.4 0 0 1 3 11.5 8.5 8.5 0 0 1 12 3a8.5 8.5 0 0 1 9 8.5z',
  plus: 'M12 5v14M5 12h14',
  search: 'M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM21 21l-4.3-4.3',
  home: 'M3 10.5 12 3l9 7.5V21a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
  cal: 'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM16 2v4M8 2v4M3 10h18',
  globe: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zM2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20',
  cup: 'M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3',
  bell: 'M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9M13.7 21a2 2 0 0 1-3.4 0',
  user: 'M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'
};
const ico = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;
function go(view, note) { S.view = view; S.note = note || null; render(); }
function say(t, ok) {            // update the message line without re-rendering (keeps what was typed)
  S.note = t ? { t, ok: !!ok } : null;
  const m = document.getElementById('msg');
  if (m) { m.textContent = t || ''; m.className = 'msg' + (ok ? ' ok' : ''); }
}
function busy(on) { S.busy = on; document.querySelectorAll('button[data-a],button[type=submit]').forEach(b => b.disabled = on); }

/* ---------- views ---------- */
const msgEl = () => `<div id="msg" class="msg${S.note && S.note.ok ? ' ok' : ''}" role="alert">${esc(S.note ? S.note.t : '')}</div>`;
const selOpts = (list, v) => '<option value="">—</option>' + (v && !list.includes(v) ? list.concat([v]) : list).map(x => `<option${x === v ? ' selected' : ''}>${esc(x)}</option>`).join('');
const pickSel = (id, label, list, v) => `<div><label class="l" for="${id}">${label}</label><select id="${id}">${selOpts(list, v || '')}</select></div>`;
const clubSel = (id, label, v) => {
  const names = (S.clubs || []).map(c => c.name), oth = !!(S.oth && S.oth[id]);
  return `<div><label class="l" for="${id}">${label}</label><select id="${id}" data-oth="1"><option value="">—</option>${(v && !oth && !names.includes(v) ? names.concat([v]) : names).map(x => `<option${x === v && !oth ? ' selected' : ''}>${esc(x)}</option>`).join('')}<option value="__other"${oth ? ' selected' : ''}>Other (type it)</option></select>${oth ? `<input id="${id}o" maxlength="60" placeholder="Club name" aria-label="${label}, club name" autocomplete="off">` : ''}</div>`;
};
const clubVal = id => { const v = val(id); return v === '__other' ? val(id + 'o') : v; };
const inp = (id, label, type, attrs = '') => `<div><label class="l" for="${id}">${label}</label><input id="${id}" type="${type}" ${attrs}></div>`;
const logo = sub => `<div class="mb20 center lgo"><div class="brand"><span class="dot"></span><b>PLAYSELF</b></div>${sub ? `<div class="mt4 m">${sub}</div>` : ''}</div>`;

const hdr = (l, r) => `<div class="hrow"><div class="row">${l}</div><div class="row">${r}</div></div>`;
const ib = (t, icon, label, n, cls) => `<button class="ib${cls ? ' ' + cls : ''}" data-a="tab" data-t="${t}" aria-label="${label}" title="${label}">${ico(icon)}${n > 0 ? `<span class="ibb">${n > 9 ? '9+' : n}</span>` : ''}</button>`;
const bk = t => `<div class="mt12"><button class="b" data-a="tab" data-t="${t}">← Back</button></div>`;
const BANNER = '<svg class="banner" viewBox="0 0 420 130" role="img" aria-label="Padel court at dusk"><rect class="bn-bg" width="420" height="130"/><rect class="bn-floor" x="14" y="76" width="392" height="46" rx="4"/><path class="bn-l2" d="M30 122 L70 76 M390 122 L350 76 M210 122 L210 76"/><path class="bn-l" d="M14 122 H406 M14 76 H406"/><rect class="bn-net" x="204" y="70" width="12" height="8"/><circle class="bn-ball" cx="318" cy="92" r="9"/><path class="bn-seam" d="M311 92 q7 -6 14 0"/><ellipse class="bn-sh" cx="318" cy="112" rx="14" ry="3"/><text class="bn-t" x="22" y="40">PLAYSELF</text><text class="bn-s" x="22" y="60">Play more. Play with your level. Play in your community.</text></svg>';
const BRAND = {
  google: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M23 12.3c0-.8-.1-1.5-.2-2.2H12v4.2h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-4.9 3.4-8.4z"/><path fill="#34A853" d="M12 23.5c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.3 1.1-3.9 1.1-3 0-5.5-2-6.4-4.7H1.8v3A11.5 11.5 0 0 0 12 23.5z"/><path fill="#FBBC05" d="M5.6 14.2a6.9 6.9 0 0 1 0-4.4v-3H1.8a11.5 11.5 0 0 0 0 10.4l3.8-3z"/><path fill="#EA4335" d="M12 5.4c1.7 0 3.2.6 4.4 1.7l3.3-3.3A11.5 11.5 0 0 0 1.8 6.8l3.8 3C6.5 7.4 9 5.4 12 5.4z"/></svg>',
  microsoft: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="#F25022" d="M2 2h9.5v9.5H2z"/><path fill="#7FBA00" d="M12.5 2H22v9.5h-9.5z"/><path fill="#00A4EF" d="M2 12.5h9.5V22H2z"/><path fill="#FFB900" d="M12.5 12.5H22V22h-9.5z"/></svg>',
  apple: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M16.4 12.6c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9s-1.8-.8-3-.8c-1.5 0-3 .9-3.8 2.3-1.6 2.800-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.800.7 3 .7c1.300 0 2.100-1.1 2.800-2.200.9-1.300 1.300-2.500 1.300-2.600 0 0-2.500-1-2.500-3.900zM14.200 5.800c.6-.8 1.1-1.900.9-3-.9 0-2.100.6-2.700 1.400-.6.700-1.1 1.800-1 2.9 1.1.1 2.200-.5 2.800-1.300z"/></svg>'
};
const brand = n => BRAND[n] || '';
const legalLine = () => '<p class="m legal">By continuing, you accept the <a href="terms.html">Terms of use</a> and the <a href="privacy.html">Privacy notice</a> of PLAYSELF.</p>';
const views = {
  loading: () => `<p class="m center pad">Loading…</p>`,

  entry: () => `<form class="pad" data-f="login" novalidate>${logo('Schedule games and find players at your level.')}
    <div class="t">Log in</div>
    <div class="mt10">
      <button type="button" class="big" data-a="social" data-p="google">${brand('google')}Continue with Google</button>
      <button type="button" class="big" data-a="social" data-p="microsoft">${brand('microsoft')}Continue with Microsoft</button>
      <button type="button" class="big" data-a="social" data-p="apple">${brand('apple')}Continue with Apple</button>
    </div>
    ${legalLine()}
    <div class="orline"><span>or</span></div>
    ${inp('em', 'Email', 'email', 'autocomplete="email" maxlength="80"')}
    ${inp('pw', 'Password', 'password', 'autocomplete="current-password" maxlength="128"')}
    <div class="mt8"><button type="button" class="lk" data-a="toforgot">Forgot password?</button></div>
    ${msgEl()}
    <button type="submit" class="big p">Log in</button>
    <div class="rule"></div>
    <div class="m center">New to PLAYSELF? <button type="button" class="lk" data-a="tosignup">Join now</button></div>
  </form>`,

  signup: () => `<form class="pad-s" data-f="signup" novalidate>
    <button type="button" class="b" data-a="toentry">← Back</button>
    <div class="h">Create your account</div>
    <div class="two">${inp('f', 'First name', 'text', 'maxlength="30" autocomplete="given-name"')}${inp('l', 'Last name', 'text', 'maxlength="30" autocomplete="family-name"')}</div>
    <div class="two">${inp('ag', 'Age', 'number', 'min="13" max="99" inputmode="numeric"')}
      <div><label class="l" for="ge">Gender</label><select id="ge"><option value="">Select</option><option value="female">Female</option><option value="male">Male</option><option value="non_binary">Non-binary</option><option value="prefer_not_to_say">Prefer not to say</option></select></div></div>
    ${inp('e', 'Email', 'email', 'maxlength="80" autocomplete="email"')}
    ${inp('ph', 'Phone', 'tel', 'maxlength="20" placeholder="+351 ..." autocomplete="tel"')}
    <div class="mt12 m">Where do you play?</div>
    <div class="two">${pickSel('co', 'Country', PS_COUNTRIES, '')}${inp('ci', 'City', 'text', 'maxlength="40"')}</div>
    ${clubSel('cl', 'Club (optional)', '')}
    ${inp('p1', 'Password', 'password', 'maxlength="128" autocomplete="new-password"')}
    <div class="mt4 m">At least 8 characters.</div>
    ${legalLine()}
    ${msgEl()}
    <button type="submit" class="big p">Create account</button>
  </form>`,

  forgot: () => `<form class="pad-s" data-f="forgot" novalidate>
    <button type="button" class="b" data-a="toentry">← Back</button>
    <div class="h">Reset your password</div>
    <div class="m">Enter your email and we will send you a link to choose a new password.</div>
    ${inp('em', 'Email', 'email', 'autocomplete="email" maxlength="80"')}
    ${msgEl()}
    <button type="submit" class="big p">Send reset link</button>
  </form>`,

  recover: () => `<form class="pad-s" data-f="recover" novalidate>
    <div class="h">Choose a new password</div>
    ${inp('p1', 'New password', 'password', 'maxlength="128" autocomplete="new-password"')}
    ${inp('p2', 'Repeat it', 'password', 'maxlength="128" autocomplete="new-password"')}
    ${msgEl()}
    <button type="submit" class="big p">Save password</button>
  </form>`,

  level: () => {
    const a = S.ans;
    if (S.step === 'result') {
      const l = calc(a);
      return `<div class="pad center"><div class="t">Your starting level</div><div class="level">${l.toFixed(2)}</div><div class="m">${lbl(l)}</div>
        <div class="note m">Based on your answers. Once you continue you cannot change it. From then on, your level only moves with the results of your competitive games.</div>
        ${msgEl()}
        <div class="mt14 row c"><button class="b" data-a="lvback">Change answers</button><button class="b chip" aria-pressed="true" data-a="lvok">Continue</button></div></div>`;
    }
    const q = (k, o) => `<div class="row w">${o.map(x => `<button type="button" class="b chip" data-a="ans" data-k="${k}" data-v="${x[0]}" aria-pressed="${a[k] === x[0]}">${x[1]}</button>`).join('')}</div>`;
    const yn = [['yes', 'Yes'], ['no', 'No']];
    return `<div class="pad-s"><div class="t">Find your padel level</div><div class="m">A few questions to estimate where you start. You only do this once.</div>
      <label class="l">Have you played padel before?</label>${q('played', [['few', 'A few times'], ['learn', 'Still learning'], ['comp', 'I compete']])}
      <label class="l">Do you have classes?</label>${q('classes', yn)}${a.classes === 'yes' ? inp('cw', 'Where?', 'text', `maxlength="60" value="${esc(a.cw || '')}"`) : ''}
      <label class="l">Are you a pro player or in the national padel federation?</label>${q('pro', yn)}
      <label class="l">Do you represent any clubs?</label>${q('club', yn)}${a.club === 'yes' ? inp('cn', 'Which club?', 'text', `maxlength="60" value="${esc(a.cn || '')}"`) : ''}
      <label class="l">At social padel tournaments, what level do you play?</label>${q('tour', [['none', 'I don’t play them'], ['beg', 'Beginners'], ['mid', 'Intermediate'], ['adv', 'Advanced'], ['pro', 'Pro']])}
      ${msgEl()}
      <button type="button" class="big p" data-a="calc">Calculate my level</button></div>`;
  },

  home: () => {
    const p = S.profile, t = S.tab;
    const body = t === 'games' ? gamesTab() : t === 'open' ? openTab() : t === 'alerts' ? alertsTab() : t === 'chats' ? chatsTab() : t === 'profile' ? profileTab() : t === 'player' ? playerTab() : t === 'new' ? newTab() : t === 'game' ? gameTab()
      : t === 'compete' ? compListTab() : t === 'compnew' ? compNewTab() : t === 'comp' ? compView() : t === 'cmatch' ? cmatchTab() : t === 'admin' ? adminTab() : t === 'media' ? mediaTab() : t === 'faq' ? faqTab() : homeTab();
    const tabs = [['media', 'Media', 'play'], ['home', 'Home', 'home'], ['games', 'Calendar', 'cal']];
    const fromHome = S.from === 'home';
    const active = t === 'media' ? 'media' : t === 'game' ? (fromHome ? 'home' : 'games') : t === 'new' ? 'games' : t === 'player' ? (S.prevTab === 'profile' || S.prevTab === 'home' ? 'home' : 'games') : ['games', 'open', 'compete', 'compnew', 'comp', 'cmatch'].includes(t) ? 'games' : 'home';
    return `<div class="shell"><div class="pad-s">
      ${S.flash ? `<div class="card ok-card" role="status">${esc(S.flash)}</div>` : ''}
      ${body}</div>
      ${S.alOpen ? alertsPop() : ''}
      <nav class="tabs" aria-label="Main">${tabs.map(x => `<button data-a="tab" data-t="${x[0]}" aria-current="${active === x[0]}">${ico(x[2])}<span>${x[1]}</span></button>`).join('')}</nav></div>`;
  },

  error: () => `<div class="pad center"><div class="t">Something went wrong</div><div class="my8-14 m">${esc(S.note ? S.note.t : 'Please try again.')}</div><button class="b" data-a="logout">Log out</button></div>`
};

let lastKey = '';
function render() {
  const c = document.getElementById('cmsg'); if (c) S.draft = c.value;
  const had = c && document.activeElement === c, list = document.getElementById('chatlist'), top = list ? list.scrollTop : 0, stick = list ? list.scrollHeight - list.scrollTop - list.clientHeight < 60 : true;
  // keep what the person has typed (never passwords) when the same screen is redrawn, e.g. after data finishes loading
  const key = S.view + ':' + S.tab, typed = {}, fa = document.activeElement;
  if (key === lastKey) $app.querySelectorAll('input[id],textarea[id],select[id]').forEach(e => {
    if (e.type === 'password' || e.id === 'cmsg') return;
    if (e.type === 'checkbox' ? e.checked !== e.defaultChecked : e.value !== e.defaultValue) typed[e.id] = e.type === 'checkbox' ? e.checked : e.value;
  });
  const focusId = fa && fa.id && $app.contains(fa) && fa.type !== 'password' ? fa.id : null, selS = focusId && fa.selectionStart !== undefined ? [fa.selectionStart, fa.selectionEnd] : null;
  $app.innerHTML = (views[S.view] || views.loading)();
  if (key === lastKey) Object.keys(typed).forEach(id => { const e = document.getElementById(id); if (e) { if (e.type === 'checkbox') e.checked = typed[id]; else e.value = typed[id]; } });
  if (focusId && key === lastKey) { const e = document.getElementById(focusId); if (e && e.id !== 'cmsg') { e.focus(); try { if (selS) e.setSelectionRange(selS[0], selS[1]); } catch (x) { /* not a text field */ } } }
  lastKey = key;
  const n = document.getElementById('cmsg'); if (n) { n.value = S.draft || ''; if (had) n.focus(); }
  const l2 = document.getElementById('chatlist'); if (l2) l2.scrollTop = stick ? l2.scrollHeight : top;
}

/* ---------- games ---------- */
const initialsOf = p => ((p.first_name || '?')[0] + ((p.last_name || '')[0] || '')).toUpperCase();
const fmtDay = iso => new Date(iso).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
const fmtTime = iso => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
const nm = id => { const p = S.pf[id]; return p ? `${p.first_name} ${p.last_name}`.trim() : 'Player'; };
const ini = id => S.pf[id] ? initialsOf(S.pf[id]) : '?';
const gone = id => !!(S.pf[id] && (S.pf[id].deleted_at || S.pf[id].guest_of));
const lv = id => S.pf[id] && S.pf[id].level !== null ? Number(S.pf[id].level).toFixed(2) : '–';
const members = g => (g.match_players || []).filter(p => p.invite === 'accepted');
const isMember = g => members(g).some(p => p.user_id === S.uid);
const future = g => new Date(g.starts_at) > new Date();
const spots = g => 4 - members(g).length;
const pending = () => (S.invites || []).find(i => i.user_id === S.uid);
const avgLv = g => { const a = members(g).filter(p => !gone(p.user_id)).map(p => S.pf[p.user_id] && S.pf[p.user_id].level).filter(x => x !== null && x !== undefined).map(Number); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const TYPE = { friendly: 'Friendly', competitive: 'Competitive' }, EVT = { casual: 'Casual', tournament: 'Tournament', mix: 'Mix', league: 'League' }, GEN = { mixed: 'Mixed', male: 'Men', female: 'Women' };
const RPC_MSG = {
  'you have another game at that time': 'You already have a game at that time.',
  'game is full': 'This game is already full.', 'that club is already in the list': 'That club is already in the list.', 'the club name must be 2 to 60 characters': 'The club name must be 2 to 60 characters.', 'guests can only play friendly games': 'Guests can only be added to friendly games.', 'that spot is taken': 'That spot was just taken. Choose another.', 'only players can add a guest': 'Only players of this game can add a guest.', 'too many guests today': 'You added too many guests today. Try again tomorrow.', 'the name must be 1 to 30 characters': 'The name can have up to 30 characters.', 'the name has invalid characters': 'The name has invalid characters.', 'game not available': 'This game is no longer available.',
  'you cannot join this game': 'You cannot join this game.', 'already in this game': 'You are already in this game.',
  'start time must be in the future': 'The game must start in the future.', 'start time is too far away': 'Choose a date within the next year.',
  'invalid duration': 'Choose a duration between 30 minutes and 4 hours.', 'place is too long': 'The place name is too long.',
  'set your level first': 'Answer the level questions first.',
  'you cannot decide this': 'Only the other team can approve this result.', 'proposal not found': 'This result was already decided.',
  'match has not ended': 'You can add the result once the game has ended.', 'a result is already waiting for approval': 'A result is already waiting for approval.',
  'result already recorded': 'The result of this game is already recorded.', 'sets are level': 'The sets cannot be level. One team must win more sets.',
  'invalid set': 'Check the set scores: 0 to 7, and a set cannot be tied.', 'invalid sets': 'Enter between 1 and 3 sets.',
  'not enough players': 'At least two players are needed to record a result.', 'only players can propose': 'Only players of this game can do this.',
  'cannot report': 'You cannot report this message.', 'only the organizer': 'Only an organizer can do this.', 'only the creator': 'Only the person who created it can do this.', 'already the creator': 'The creator is always an organizer.', 'already in': 'This player is already in.', 'player not found': 'Player not found.', 'too many players': 'This competition is full.',
  'you can only invite friends': 'You can only invite your friends.', 'this player has not set a level yet': 'This player has not set a level yet.',
  'you cannot invite this player': 'You cannot invite this player.', 'only players can invite': 'Only players of this game can invite.',
  'no invitation': 'This invitation is no longer available.', 'you blocked this player': 'You blocked this player. Unblock them first.',
  'already requested or friends': 'You already sent a request or are friends.', 'player not found': 'Player not found.', 'no pending request': 'This request is no longer available.',
  'cannot add yourself': 'You cannot add yourself.',
  'already invited': 'You already invited this player.', 'too many invitations': 'This game has too many open invitations.',
  'organizer only': 'Only the organizer can do this.', 'choose at least 4 players': 'Choose at least 4 players, counting yourself.', 'at most 32 players': 'A competition can have up to 32 players.',
  'tournaments need an even number of players': 'Tournaments need an even number of players, counting yourself.', 'you can only add friends': 'You can only add your friends.',
  'too many competitions': 'You already organize the maximum number of competitions.', 'name must be 1 to 40 characters': 'The name must have 1 to 40 characters.',
  'each team needs the same number of players (1 or 2)': 'Each team needs the same number of players, one or two.', 'a player cannot be in both teams': 'A player cannot be in both teams.',
  'player is not in this competition': 'That player is not in this competition.', 'too many matches': 'This competition has the maximum number of matches.',
  'enter 1 to 3 sets': 'Enter between 1 and 3 sets.', 'invalid score': 'Check the set scores: 0 to 7, and a set cannot be tied.',
  'message must be 1 to 500 characters': 'Write a message of up to 500 characters.', 'too many messages today': 'You sent many messages today. Please try again tomorrow.',
  'specialties must be 1 to 80 characters': 'Write your specialties in up to 80 characters.', 'languages are too long': 'The languages are too long.', 'price must be between 0 and 500': 'The price must be between 0 and 500.',
  'only the creator can edit this game': 'Only the person who created the game can do this.', 'invalid player': 'That player is not in this game.', 'not enough players to decide': 'At least three players are needed to decide on this.', 'already proposed': 'This was already proposed.', 'file not found': 'The upload did not finish. Please try again.', 'bad path': 'The upload did not finish. Please try again.', 'bad slot': 'Choose where the photo goes.', 'this kind of proposal is not available yet': 'This is not available yet.',
  'max 3 videos': 'A game can have up to 3 videos.', 'not in this game': 'Only players of this game can add photos and videos.', 'cannot remove': 'You can only remove your own uploads.'
};
const rpcErr = e => RPC_MSG[(e && e.message) || ''] || 'Something went wrong. Please try again.';
const safeLink = u => /^https?:\/\//i.test(u || '') ? u : '';

const GSEL = 'id,created_by,type,starts_at,ends_at,location,is_open,status,event_type,event_name,gender,court,city,event_link,competition_id,match_players(team,side,user_id,invite)';
const AV_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
const avIn = id => { const a = S.avu && S.avu[id], pr = id === S.uid ? S.profile : S.pf[id]; return a && a.u && httpsUrl(a.u) ? `<img class="avi" src="${esc(httpsUrl(a.u))}" alt="">` : esc(pr && pr.first_name ? initialsOf(pr) : '?'); };
async function signAv(ids) {
  S.avu = S.avu || {}; const now = Date.now();
  const need = [...new Set(ids)].filter(id => { const pr = id === S.uid ? S.profile : S.pf[id], a = S.avu[id]; return pr && pr.avatar_path && !(a && a.path === pr.avatar_path && now - a.t < 20 * 3600e3); });
  if (!need.length) return false;
  const paths = need.map(id => (id === S.uid ? S.profile : S.pf[id]).avatar_path);
  const r = await sb.storage.from('avatars').createSignedUrls(paths, 86400); if (r.error || !r.data) return false;
  const map = {}; r.data.forEach(x => { if (x && x.signedUrl) map[x.path] = x.signedUrl; });
  need.forEach(id => { const pth = (id === S.uid ? S.profile : S.pf[id]).avatar_path; if (map[pth]) S.avu[id] = { u: map[pth], path: pth, t: now }; });
  return true;
}
async function loadProfiles(rows) {
  const ids = [...new Set(rows.flatMap(g => (g.match_players || []).map(p => p.user_id)).concat(rows.map(g => g.created_by)))].filter(id => !S.pf[id]);
  if (!ids.length) return;
  const { data } = await sb.from('profiles').select('id,first_name,last_name,level,city,plays_at,deleted_at,guest_of,avatar_path').in('id', ids);
  (data || []).forEach(p => { S.pf[p.id] = p; });
  signAv(ids).then(ch => { if (ch) render(); });
}
async function loadGames(kind) {
  S.ld[kind] = true; render();
  let rows = [], err = null;
  if (kind === 'mine') {
    const a = await sb.from('match_players').select('match_id').eq('user_id', S.uid);
    err = a.error;
    const ids = (a.data || []).map(x => x.match_id);
    if (!err && ids.length) {
      const r = await sb.from('matches').select(GSEL).in('id', ids).neq('status', 'cancelled').order('starts_at', { ascending: true });
      err = r.error; rows = r.data || [];
    }
  } else {
    const r = await sb.from('matches').select(GSEL).eq('is_open', true).eq('status', 'scheduled').gt('starts_at', new Date().toISOString()).order('starts_at', { ascending: true }).limit(50);
    err = r.error; rows = r.data || [];
  }
  let invs = [];
  if (kind === 'mine' && !err) {
    const iv = await sb.from('match_invites').select('match_id').eq('user_id', S.uid);
    const ids2 = (iv.data || []).map(x => x.match_id);
    if (!iv.error && ids2.length) { const r2 = await sb.from('matches').select(GSEL).in('id', ids2).eq('status', 'scheduled').gt('starts_at', new Date().toISOString()).order('starts_at', { ascending: true }); invs = r2.data || []; }
  }
  if (!err) await loadProfiles(rows.concat(invs));
  S.ld[kind] = false;
  if (err) { S.err = 'We could not load the games. Please try again.'; } else { S.err = null; S[kind] = rows; if (kind === 'mine') S.invs = invs; }
  render();
}
async function loadIds(ids) {
  ids = [...new Set(ids)].filter(id => id && !S.pf[id]);
  if (!ids.length) return;
  const { data } = await sb.from('profiles').select('id,first_name,last_name,level,city,plays_at,deleted_at,guest_of,avatar_path').in('id', ids);
  (data || []).forEach(p => { S.pf[p.id] = p; });
  signAv(ids).then(ch => { if (ch) render(); });
}
async function loadOne(id, quiet) {
  const r = await sb.from('matches').select(GSEL).eq('id', id).maybeSingle();
  if (r.error || !r.data) { S.cur = null; S.err = 'This game is not available.'; return render(); }
  const g = r.data; await loadProfiles([g]);
  const mem = members(g).some(x => x.user_id === S.uid);
  const [pr, rs, dl, ms, iv, pf] = await Promise.all([
    sb.from('match_proposals').select('id,type,team,proposed_by,data').eq('match_id', id).eq('status', 'pending').order('id', { ascending: false }),
    sb.from('match_results').select('sets').eq('match_id', id).maybeSingle(),
    sb.from('rating_events').select('old_level,new_level').eq('match_id', id).eq('user_id', S.uid).maybeSingle(),
    mem ? sb.from('match_messages').select('id,user_id,body,created_at').eq('match_id', id).order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [] }),
    sb.from('match_invites').select('user_id,invited_by').eq('match_id', id),
    mem ? sb.from('match_player_prefs').select('alarm_minutes').eq('match_id', id).eq('user_id', S.uid).maybeSingle() : Promise.resolve({ data: null })
  ]);
  S.alarm = pf && pf.data && ALARMS.some(a => a[0] === String(pf.data.alarm_minutes)) ? String(pf.data.alarm_minutes) : '0';
  S.invites = iv.error ? [] : (iv.data || []);
  await loadMedia(id);
  const allp = pr.error ? [] : (pr.data || []);
  S.props = allp.find(x => x.type === 'score') || null; S.pend = allp.filter(x => x.type && x.type !== 'score'); S.result = rs.data || null; S.delta = dl.data || null;
  await loadPendMedia();
  S.msgs = (ms.data || []).slice().reverse();
  await loadIds(S.msgs.map(m => m.user_id).concat(S.props ? [S.props.proposed_by] : [], S.invites.map(i => i.user_id), S.pend.flatMap(p => [p.proposed_by, p.data && p.data.user, p.data && p.data.a, p.data && p.data.b].filter(isUuid))));
  if (g.status === 'completed' && S.delta) { const me = await sb.from('profiles').select('level').eq('id', S.uid).maybeSingle(); if (me.data) S.profile.level = me.data.level; }
  S.cur = g; S.err = quiet ? S.err : null;
  render(); if (mem) { startChat(); markRead(id); }
}
/* chat */
const chatHtml = () => S.msgs.length ? S.msgs.map(m => {
  if (!m.user_id) return `<div class="sys m">${esc(m.body)}</div>`;
  const mine = m.user_id === S.uid;
  return `<div class="msgrow${mine ? ' me' : ''}"><div class="bub"><div class="m">${mine ? 'You' : esc(nm(m.user_id))} · ${esc(fmtTime(m.created_at))}</div><div>${esc(m.body)}</div>${!mine ? (S.repId === m.id ? `<div class="m mt4">Report this player? <button class="lk" data-a="repyes" data-id="${m.id}">Yes</button> <button class="lk" data-a="repno">No</button></div>` : `<button class="lk" data-a="rep" data-id="${m.id}">Report</button>`) : ''}</div></div>`;
}).join('') : '<div class="m center">No messages yet. Say hello.</div>';
function paintChat(stick) {
  const el = document.getElementById('chatlist'); if (!el) return;
  const near = stick || el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = chatHtml(); if (near) el.scrollTop = el.scrollHeight;
}
function stopChat() { if (S.chatTimer) { clearInterval(S.chatTimer); S.chatTimer = null; } }
function startChat() {
  stopChat();
  const el = document.getElementById('chatlist'); if (el) el.scrollTop = el.scrollHeight;
  S.chatTimer = setInterval(pollChat, 6000);
}
async function pollChatNow() { const keep = S.tab; if (keep !== 'game' || !S.cur) return; const r = await sb.from('match_messages').select('id,user_id,body,created_at').eq('match_id', S.cur.id).order('created_at', { ascending: false }).limit(100); if (r.error) return; S.msgs = (r.data || []).slice().reverse(); await loadIds(S.msgs.map(m => m.user_id)); paintChat(true); }
async function pollChat() {
  if (document.hidden || S.tab !== 'game' || !S.cur) return stopChat();
  const r = await sb.from('match_messages').select('id,user_id,body,created_at').eq('match_id', S.cur.id).order('created_at', { ascending: false }).limit(100);
  if (r.error) return;
  const list = (r.data || []).slice().reverse();
  const lastOld = S.msgs.length ? S.msgs[S.msgs.length - 1].id : 0, lastNew = list.length ? list[list.length - 1].id : 0;
  if (lastOld === lastNew && list.length === S.msgs.length) return;
  S.msgs = list; await loadIds(list.map(m => m.user_id)); paintChat(); markRead(S.cur.id);
}
function markRead(id) { sb.from('chat_reads').upsert({ match_id: id, user_id: S.uid, last_read_at: new Date().toISOString() }).then(() => {}); }
/* alerts */
async function loadUnread() {
  if (!S.uid) return;
  const r = await sb.from('notifications').select('id', { count: 'exact', head: true }).eq('read', false);
  if (!r.error && typeof r.count === 'number' && r.count !== S.unread) { S.unread = r.count; if (S.view === 'home') render(); }
}
async function loadNotes() {
  const r = await sb.from('notifications').select('id,body,kind,match_id,read,created_at').order('created_at', { ascending: false }).limit(40);
  if (r.error) { S.err = 'We could not load your alerts.'; } else { S.err = null; S.notes = r.data || []; S.unread = S.notes.filter(n => !n.read).length; }
  render();
}
function startPoll() { if (!S.pollTimer) S.pollTimer = setInterval(() => { if (!document.hidden) loadUnread(); }, 60000); loadUnread(); }
function alertsList() {
  const l = S.notes, h = errEl();
  if (!l) return h + '<p class="m center pad-s">Loading…</p>';
  return h + (l.map(n => `<div class="card${n.read ? '' : ' unread'}"><div class="row sp"><div class="grow">${n.kind === 'action' && !n.read ? '<span class="tag">Action needed</span> ' : ''}${esc(n.body)}<div class="m mt4">${esc(new Date(n.created_at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div></div>
    <div class="col">${n.match_id ? `<button class="b" data-a="notegame" data-id="${esc(n.match_id)}" data-n="${n.id}">Open</button>` : n.kind === 'action' ? `<button class="b" data-a="notefriend" data-n="${n.id}">Open</button>` : ''}<button class="b" data-a="notedel" data-n="${n.id}" aria-label="Dismiss">✕</button></div></div></div>`).join('') || '<div class="card m">No alerts.</div>');
}
function alertsTab() {
  return bk('home') + `<div class="row sp mt8"><div class="t">Alerts</div><button class="b" data-a="readall">Mark all as read</button></div>` + alertsList();
}
function alertsPop() {
  return `<div class="pbk" data-a="alclose"></div><div class="pop" role="dialog" aria-modal="true" aria-label="Alerts"><div class="row sp"><div class="t">Alerts</div><div class="row"><button class="b" data-a="readall">Mark all as read</button><button class="b" data-a="alclose" aria-label="Close">✕</button></div></div><div class="mt8">${alertsList()}</div></div>`;
}
/* result section */
const myTeam = g => { const p = members(g).find(x => x.user_id === S.uid); return p ? p.team : null; };
const setsTxt = s => (s || []).map(x => x[0] + '–' + x[1]).join('  ·  ');
const winnerOf = sets => { const s = sets || [], sa = s.filter(x => x[0] > x[1]).length; return sa > s.length - sa ? 1 : 2; };
function scoreHtml(g) {
  if (g.status !== 'completed' || !S.result) return '';
  const s = S.result.sets || [], w = winnerOf(s);
  const row = t => { const ps = members(g).filter(x => x.team === t); return `<div class="srow${t === w ? ' win' : ''}"><div class="sav">${ps.map(p => `<span class="av">${avIn(p.user_id)}</span>`).join('')}${t === w ? '<span class="wl">Winners</span>' : ''}</div>${s.map(x => `<span class="sc2${x[t - 1] > x[2 - t] ? ' sb' : ''}">${esc(x[t - 1])}</span>`).join('')}</div>`; };
  return `<div class="scorehd m">Score</div>${row(w)}${row(3 - w)}<div class="m center mt8">Team ${w} won.</div>
    <div class="center">${S.delta ? `<div class="mt8">Your level: ${Number(S.delta.old_level).toFixed(2)} → <b>${Number(S.delta.new_level).toFixed(2)}</b> <span class="${S.delta.new_level >= S.delta.old_level ? 'up' : 'down'}">(${S.delta.new_level >= S.delta.old_level ? '+' : ''}${(S.delta.new_level - S.delta.old_level).toFixed(2)})</span></div>` : (g.type === 'competitive' ? '<div class="m mt8">Levels only change in competitive games with four PLAYSELF players.</div>' : '')}</div>`;
}
function resultHtml(g) {
  const mem = isMember(g); if (g.status === 'cancelled') return '';
  if (g.status === 'completed') {
    if (!S.result) return '';
    const s = S.result.sets || [], sa = s.filter(x => x[0] > x[1]).length, w = sa > s.length - sa ? 1 : 2;
    return '';
  }
  if (!mem) return '';
  if (new Date(g.ends_at) > new Date()) return '<div class="card m">You can add the result once the game has ended.</div>';
  const pr = S.props;
  if (pr) {
    const mine = pr.team === myTeam(g);
    return `<div class="card"><b>Result waiting for approval</b><div class="big-score mt8">${esc(setsTxt(pr.data && pr.data.sets))}</div><div class="m mt4">Proposed by ${esc(nm(pr.proposed_by))}.</div>
      ${mine ? '<div class="m mt8">The other team has to approve it.</div>' : `<div class="row mt8"><button class="b chip" aria-pressed="true" data-a="decide" data-id="${pr.id}" data-ok="1">Approve</button><button class="b" data-a="decide" data-id="${pr.id}" data-ok="0">Reject</button></div>`}</div>`;
  }
  const row = n => `<div class="setrow"><span class="m">Set ${n}</span><input id="s${n}a" type="number" min="0" max="7" inputmode="numeric" aria-label="Set ${n} team 1"><span>–</span><input id="s${n}b" type="number" min="0" max="7" inputmode="numeric" aria-label="Set ${n} team 2"></div>`;
  return `<form class="card" data-f="score" novalidate><b>Add the result</b><div class="m mt4">Team 1 on the left, Team 2 on the right. The third set is optional. The other team has to approve it.</div>${row(1)}${row(2)}${row(3)}${msgEl()}<button type="submit" class="big p">Send for approval</button></form>`;
}
function chatCard(g) {
  if (!isMember(g) || g.status === 'cancelled') return '';
  return `<div class="card"><b>Chat</b><div id="chatlist" class="chat">${chatHtml()}</div>
    <form data-f="chat" class="row mt8" novalidate><input id="cmsg" maxlength="300" placeholder="Message" autocomplete="off" aria-label="Message"><button type="submit" class="b">Send</button></form><div id="cmsgerr" class="msg"></div></div>`;
}

function tab(t) {
  S.alOpen = false; S.guesting = false; stopChat(); S.tab = t; S.flash = null; S.err = null; S.leaving = false; S.from = null; S.repId = null; S.mode = null; S.sel = null; S.editing = false; S.cancelAsk = false; S.compEdit = null; S.cmDel = null; S.cdel = false; S.replyId = null;
  render();
  if (t === 'games') loadGames('mine'); else if (t === 'open') loadGames('open'); else if (t === 'alerts') loadNotes(); else if (t === 'chats') loadChats(); else if (t === 'profile') { loadSocial(); loadPriv(); loadHelp(); loadStats(); }
  else if (t === 'media') { S.ytCur = null; loadMyMedia(); loadYt(); } else if (t === 'compete') loadComps(); else if (t === 'new' && !S.comps) loadComps(); else if (t === 'compnew') { if (!S.soc) loadSocial(); } else if (t === 'admin') loadAdmin();
  else if (t === 'home') { loadGames('mine'); loadFeed(); loadChats(); loadUnread(); } else loadUnread();
}

const avatars = g => `<div class="row w">${[1, 2].flatMap(t => ['left', 'right'].map(s => { const p = members(g).find(x => x.team === t && x.side === s); return p ? `<span class="av" title="${esc(nm(p.user_id))}">${avIn(p.user_id)}</span>` : '<span class="av o">+</span>'; })).join('')}</div>`;
function card(g, from) {
  const mine = g.created_by === S.uid, a = avgLv(g), f = spots(g), d = new Date(g.starts_at);
  return `<div class="card click gc${g.type === 'competitive' ? ' cmp' : ''}" role="button" tabindex="0" data-a="game" data-id="${esc(g.id)}" data-from="${from}">
    <div class="datebox" aria-hidden="true"><b>${d.getDate()}</b><span>${esc(d.toLocaleDateString(undefined, { month: 'short' }))}</span></div><div class="gmain">
    <div class="row sp"><div><b>${mine ? 'Your game' : esc(nm(g.created_by)) + '’s game'}</b><div class="m">${esc(fmtDay(g.starts_at))} · ${esc(fmtTime(g.starts_at))}–${esc(fmtTime(g.ends_at))}</div></div>
    <span class="tag">${g.status === 'cancelled' ? 'Cancelled' : f > 0 ? f + ' spot' + (f > 1 ? 's' : '') + ' left' : 'Full'}</span></div>
    <div class="m mt4">${esc(g.location)}${g.court ? ' · ' + esc(g.court) : ''}${g.city ? ' · ' + esc(g.city) : ''}</div>
    <div class="row w mt8"><span class="tag">${esc(TYPE[g.type] || g.type)}</span><span class="tag">${esc(EVT[g.event_type] || g.event_type)}</span><span class="tag">${esc(GEN[g.gender] || g.gender)}</span>${a !== null ? `<span class="tag">Level ${a.toFixed(2)}</span>` : ''}</div>
    <div class="mt8">${avatars(g)}</div></div></div>`;
}
const errEl = () => S.err ? `<div class="card m" role="alert">${esc(S.err)}</div>` : '';

const avRow = g => `<div class="row w">${[1, 2].flatMap(t => ['left', 'right'].map(sd => { const p = members(g).find(x => x.team === t && x.side === sd); return p ? `<span class="av" title="${esc(nm(p.user_id))}">${avIn(p.user_id)}</span>` : '<span class="av o">+</span>'; })).join('')}</div>`;
const homeTab = () => {
  const now = new Date(), ni = (S.invs || []).length, need = (S.mine || []).filter(g => new Date(g.ends_at) < now && g.status === 'scheduled' && members(g).length >= 2).slice(-3).reverse();
  const unreadChats = (S.chats || []).reduce((a, c) => a + Number(c.unread || 0), 0);
  return hdr(`<button class="ib" data-a="tab" data-t="profile" aria-label="My profile" title="My profile">${ico('user')}</button><span class="brandt">PLAYSELF</span>`, ib('chats', 'chat', 'All my chats', unreadChats) + `<button class="ib" data-a="alopen" aria-label="Notifications" title="Notifications">${ico('bell')}${S.unread > 0 ? `<span class="ibb">${S.unread > 9 ? '9+' : S.unread}</span>` : ''}</button>` + ib('faq', 'help', 'Help and FAQ'))
    + errEl() + BANNER
    + (ni ? `<div class="card ok-card"><b>You have ${ni} game invitation${ni > 1 ? 's' : ''}.</b><div class="mt8"><button class="b" data-a="tab" data-t="games">See invitations</button></div></div>` : '')
    + need.map(g => `<article class="card click need" data-a="game" data-id="${esc(g.id)}" data-from="home" role="button" tabindex="0"><span class="m warn">Score needed</span><div class="mt8">${avRow(g)}</div><div class="m mt8">${esc(fmtDay(g.starts_at))} · ${esc(g.location)} · open the game to add the score</div></article>`).join('')
    + feedHtml();
};

function gamesTab() {
  return calHtml();
}
function openTab() {
  const l = S.open, me = Number(S.profile.level);
  let h = bk('games') + `<div class="row sp mt8"><div class="t">Open games</div><button class="b" data-a="tab" data-t="open">Refresh</button></div>
    <div class="row w mt8"><button class="b chip" data-a="flt" data-v="all" aria-pressed="${S.flt === 'all'}">All games</button><button class="b chip" data-a="flt" data-v="near" aria-pressed="${S.flt === 'near'}">Near my level (±0.5)</button></div>${errEl()}`;
  if (S.ld.open && !l) return h + '<p class="m center pad-s">Loading…</p>';
  if (!l) return h;
  const list = l.filter(g => S.flt === 'all' || (avgLv(g) !== null && Math.abs(avgLv(g) - me) <= .5));
  return h + (list.map(g => card(g, 'open')).join('') || '<div class="card m">No open games match right now.</div>');
}
function gameTab() {
  const g = S.cur;
  const back = `<button class="b" data-a="tab" data-t="${S.from || 'games'}">← Back</button>`;
  if (!g) return `<div class="mt12">${back}</div>${errEl() || '<p class="m center pad-s">Loading…</p>'}`;
  const mem = isMember(g), fut = future(g), f = spots(g), link = safeLink(g.event_link);
  const cell = (t, s) => {
    const all = members(g).find(x => x.team === t && x.side === s);
    if (!all) return '<div class="cell"><span class="av o">+</span><span class="m">Open spot</span></div>';
    if (gone(all.user_id)) { const gp = S.pf[all.user_id], can = gp && gp.guest_of && mem && fut && g.status === 'scheduled' && (gp.guest_of === S.uid || g.created_by === S.uid); return `<div class="cell pcell"><span class="av o">${avIn(all.user_id)}</span><b class="nm">${esc(nm(all.user_id))}</b>${can ? `<button class="b" data-a="rmguest" data-id="${esc(all.user_id)}" aria-label="Remove ${esc(nm(all.user_id))}">Remove</button>` : ''}</div>`; }
    if (S.mode && mem && fut && g.status === 'scheduled' && !(S.mode === 'remove' && all.user_id === S.uid)) return `<button class="cell pcell pick${S.sel === all.user_id ? ' on' : ''}" data-a="pick" data-id="${esc(all.user_id)}"><span class="av">${avIn(all.user_id)}</span><b class="nm">${esc(nm(all.user_id))}</b><span class="lvc">${esc(lv(all.user_id))}</span></button>`;
    return `<button class="cell pcell" data-a="player" data-id="${esc(all.user_id)}" title="${esc(nm(all.user_id))}" aria-label="${esc(nm(all.user_id))}, level ${esc(lv(all.user_id))}"><span class="av">${avIn(all.user_id)}</span><span class="lvc">${esc(lv(all.user_id))}</span></button>`;
  };
  let act = '';
  const inv = pending();
  if (g.status === 'cancelled') act = '<div class="m">This game was cancelled.</div>';
  else if (inv && fut) act = `<div class="card ok-card"><b>You are invited to this game.</b><div class="row mt8"><button class="b chip" aria-pressed="true" data-a="respond" data-id="${esc(g.id)}" data-ok="1">Accept</button><button class="b" data-a="respond" data-id="${esc(g.id)}" data-ok="0">Decline</button></div></div>`;
  else if (!mem && g.is_open && fut && f > 0) act = `<button class="big p" data-a="join" data-id="${esc(g.id)}">Join game</button>`;
  else if (!mem && f === 0) act = '<div class="m">This game is full.</div>';
  else if (!mem && !g.is_open) act = '<div class="m">This game is not open to other players.</div>';
  else if (mem && fut) act = S.leaving
    ? `<div class="m">Leave this game?</div><div class="row mt8"><button class="b" data-a="leave" data-id="${esc(g.id)}">Yes, leave</button><button class="b" data-a="leavecancel">Stay</button></div>`
    : `${f > 0 ? inviteHtml(g) + guestHtml(g) : ''}<button class="big" data-a="leaveask">Leave game</button>`;
  const lvls = members(g).filter(p => !gone(p.user_id)).map(p => S.pf[p.user_id] && S.pf[p.user_id].level).filter(x => x !== null && x !== undefined).map(Number), avg = avgLv(g);
  const mins = Math.round((new Date(g.ends_at) - new Date(g.starts_at)) / 60000), dur = mins > 0 ? ' (' + (mins >= 60 ? Math.floor(mins / 60) + 'h' + (mins % 60 ? String(mins % 60).padStart(2, '0') : '') : mins + ' min') + ')' : '';
  const win = g.status === 'completed' && S.result ? winnerOf(S.result.sets) : 0;
  const drow = (k, v) => `<div class="dr"><dt>${k}</dt><dd>${v}</dd></div>`;
  return `<div class="hrow mt12"><div class="row">${back}</div>${g.status !== 'cancelled' ? `<button class="ib" data-a="share" aria-label="Share this game" title="Share this game">${ico('share')}</button>` : ''}</div><div class="t mt8">Game details</div>${errEl()}
    <div class="card"><b>Details</b><div class="dgrid"><dl class="drows">
      ${drow('Host', g.created_by === S.uid ? 'You' : esc(nm(g.created_by)))}${drow('Date', esc(fmtDay(g.starts_at)) + ', ' + esc(fmtTime(g.starts_at)) + '–' + esc(fmtTime(g.ends_at)) + '<span class="m dd">' + esc(dur) + '</span>')}
      ${drow('Place', `${g.court ? esc(g.court) + ' · ' : ''}${esc(g.location)}${g.city ? ' · ' + esc(g.city) : ''}`)}
      ${drow('Event', g.competition_id && isUuid(g.competition_id) ? `<button class="lk" data-a="comp" data-id="${esc(g.competition_id)}">${esc(EVT[g.event_type] || g.event_type)}${g.event_name ? ' · ' + esc(g.event_name) : ''}</button>` : esc(EVT[g.event_type] || g.event_type) + (g.event_name ? ' · ' + esc(g.event_name) : ''))}
      ${drow('Link', link ? `<a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Event page</a>` : 'No link added')}
    </dl><div class="dlvl"><span class="m">Level</span><div class="biglv">${avg !== null ? avg.toFixed(2) : '–'}</div>${avg !== null ? `<span class="m">average</span><span class="m">${Math.min(...lvls).toFixed(2)} – ${Math.max(...lvls).toFixed(2)}</span>` : ''}</div></div>
    <div class="row w mt8"><span class="tag">${esc(TYPE[g.type] || g.type)}</span><span class="tag">${esc(GEN[g.gender] || g.gender)}</span><span class="tag">${g.status === 'cancelled' ? 'Cancelled' : f > 0 ? f + ' spot' + (f > 1 ? 's' : '') + ' left' : 'Full'}</span></div></div>
    <div class="card"><b>Scoreboard</b><div class="m mt4">Each level is the player’s level when the game started. Tap a picture to open the profile.</div>
    <div class="court${win ? ' dn' : ''}"><div class="team${win === 1 ? ' win' : ''}"><div class="m tl">Team 1${win === 1 ? ' · Winner' : ''}</div>${cell(1, 'left')}${cell(1, 'right')}</div><div class="team${win === 2 ? ' win' : ''}"><div class="m tl">Team 2${win === 2 ? ' · Winner' : ''}</div>${cell(2, 'left')}${cell(2, 'right')}</div></div>
    ${scoreHtml(g)}</div>
    ${S.mode ? `<div class="card ok-card" role="status">${S.mode === 'swap' ? 'Tap two players to swap their positions.' : 'Tap the player you want to remove.'} <button class="b" data-a="modeoff">Cancel</button></div>` : ''}
    <div class="mt12">${act}</div>
    ${pendHtml(g)}${S.editing ? editForm(g) : ""}
    ${invitedHtml(g)}
    ${g.type === 'competitive' && g.status === 'scheduled' ? '<div class="m mt12">Competitive games change levels once the result is approved by the other team.</div>' : ''}
    ${resultHtml(g)}${mediaHtml(g)}${S.editing ? "" : toolsHtml(g)}${chatCard(g)}`;
}
function invitedHtml(g) {
  const l = (S.invites || []).filter(i => g.created_by === S.uid || isMember(g) || i.user_id === S.uid);
  if (!l.length || !isMember(g) && g.created_by !== S.uid) return '';
  return `<div class="card"><b>Invited</b><div class="m mt4">Waiting for an answer. An invitation does not take a spot until it is accepted.</div>${l.map(i => `<div class="row sp prow"><span>${esc(nm(i.user_id))}</span><span class="m">Invited</span></div>`).join('')}</div>`;
}
const isOrgOf = c => c.organizer_id === S.uid || (c.competition_players || []).some(p => p.user_id === S.uid && p.role === 'organizer');
const myComps = () => (S.comps || []).filter(isOrgOf);
const compSel = (id, cur) => `<label class="l" for="${id}">Competition in PLAYSELF (optional, organizers only)</label><select id="${id}"><option value="">None (casual, or not in the app)</option>${myComps().map(c => `<option value="${esc(c.id)}"${c.id === cur ? ' selected' : ''}>${esc(CK[c.kind] || c.kind)} · ${esc(c.name)}</option>`).join('')}</select><div class="m mt4">If the league or tournament is not in the app yet, leave this empty and just type its name below.</div>`;
function newTab() {
  const def = new Date(Date.now() + 864e5); def.setMinutes(0, 0, 0); def.setHours(def.getHours() + 1);
  const pad = n => String(n).padStart(2, '0'), dv = `${def.getFullYear()}-${pad(def.getMonth() + 1)}-${pad(def.getDate())}T${pad(def.getHours())}:00`;
  const sel = (id, label, opts, v) => `<label class="l" for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === v ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  return `<form data-f="newgame" novalidate><div class="row sp mt12"><div class="t">New game</div><button type="button" class="b" data-a="tab" data-t="games">Cancel</button></div>
    ${sel('nt', 'Type', [['friendly', 'Friendly'], ['competitive', 'Competitive (changes levels)']], 'friendly')}
    <label class="l" for="nd">Date and time</label><input id="nd" type="datetime-local" value="${dv}">
    ${sel('ndu', 'Duration', [['60', '1 hour'], ['90', '1 hour 30'], ['120', '2 hours']], '90')}
    ${inp('npl', 'Where (club or place)', 'text', `maxlength="80" value="${esc(S.profile.plays_at === 'No club yet' ? '' : S.profile.plays_at)}"`)}
    <div class="two">${inp('nco', 'Court (optional)', 'text', 'maxlength="30"')}${inp('nci', 'City', 'text', `maxlength="40" value="${esc(S.profile.city)}"`)}</div>
    ${sel('net', 'Kind of event', [['casual', 'Casual'], ['tournament', 'Tournament'], ['mix', 'Mix'], ['league', 'League']], 'casual')}
    ${compSel('ncp', '')}
    ${inp('nen', 'Event name (optional)', 'text', 'maxlength="60"')}
    ${inp('nli', 'Event link (optional)', 'url', 'maxlength="200" placeholder="https://"')}
    ${sel('nge', 'Players', [['mixed', 'Mixed'], ['male', 'Men'], ['female', 'Women']], 'mixed')}
    ${sel('npo', 'Your position', [['1-left', 'Team 1 · left'], ['1-right', 'Team 1 · right'], ['2-left', 'Team 2 · left'], ['2-right', 'Team 2 · right']], '1-left')}
    <label class="row mt12"><input id="nop" type="checkbox" class="chk" checked><span>Open to other players</span></label>
    ${msgEl()}<button type="submit" class="big p">Create game</button></form>`;
}


/* ---------- profile, friends, blacklist ---------- */
const isUuid = s => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(s || '');
const NOSOC = () => ({ friends: [], inc: [], out: [], bl: [] });
async function loadSocial() {
  const [f, b] = await Promise.all([sb.from('friendships').select('user_id,friend_id,status'), sb.from('blacklist').select('blocked_id').eq('user_id', S.uid)]);
  if (f.error || b.error) { S.err = 'We could not load your friends.'; S.soc = S.soc || NOSOC(); return render(); }
  const rows = f.data || [];
  const soc = {
    friends: rows.filter(r => r.status === 'accepted' && r.user_id === S.uid).map(r => r.friend_id),
    inc: rows.filter(r => r.status === 'pending' && r.friend_id === S.uid).map(r => r.user_id),
    out: rows.filter(r => r.status === 'pending' && r.user_id === S.uid).map(r => r.friend_id),
    bl: (b.data || []).map(r => r.blocked_id)
  };
  await loadIds([].concat(soc.friends, soc.inc, soc.out, soc.bl));
  S.soc = soc; S.err = null; render();
}
async function loadPriv() { const r = await sb.from('private_profiles').select('gender').eq('id', S.uid).maybeSingle(); if (!r.error) { S.priv = r.data; render(); } }
async function refreshProfile() {
  const r = await sb.from('profiles').select('first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club,age,avatar_path').eq('id', S.uid).maybeSingle();
  if (r.data) { S.profile = r.data; S.pf[S.uid] = Object.assign({}, S.pf[S.uid] || {}, r.data, { id: S.uid }); await signAv([S.uid]); }
}
const rel = id => { const s = S.soc || NOSOC(); return id === S.uid ? 'me' : s.bl.includes(id) ? 'blocked' : s.friends.includes(id) ? 'friend' : s.inc.includes(id) ? 'inc' : s.out.includes(id) ? 'out' : 'none'; };
const prow = (id, extra) => `<div class="row sp prow"><button class="pbtn" data-a="player" data-id="${esc(id)}"><span class="av">${avIn(id)}</span><span class="grow"><b>${esc(nm(id))}</b><span class="m block">Level ${esc(lv(id))}${S.pf[id] && S.pf[id].city ? ' · ' + esc(S.pf[id].city) : ''}</span></span></button>${extra || ''}</div>`;
const relBtn = id => { const r = rel(id); return r === 'none' ? `<button class="b" data-a="addf" data-id="${esc(id)}">Add friend</button>` : r === 'friend' ? '<span class="m">Friend</span>' : r === 'out' ? '<span class="m">Requested</span>' : r === 'inc' ? `<button class="b" data-a="acceptf" data-id="${esc(id)}">Accept</button>` : r === 'blocked' ? '<span class="m">Blocked</span>' : ''; };

function profileTab() {
  const p = S.profile, so = S.soc, pr = S.priv;
  const names = { female: 'Female', male: 'Male', non_binary: 'Non-binary', prefer_not_to_say: 'Prefer not to say' };
  const sel = (id, label, opts, v) => `<div><label class="l" for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === (v || '') ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
  const st = S.stats, pn = S.pp, nf = so ? so.friends.length : 0, nt = (S.troph || []).length;
  const pb = (v, icon, label) => `<button class="ib${pn === v ? ' ink' : ''}" data-a="ppanel" data-v="${v}" aria-label="${label}" title="${label}" aria-pressed="${pn === v}">${ico(icon)}</button>`;
  const bd = (n, l, v) => v ? `<button class="pbd" data-a="ppanel" data-v="${v}" aria-pressed="${pn === v}"><b>${n}</b><span>${l}</span></button>` : `<div class="pbd"><b>${n}</b><span>${l}</span></div>`;
  const cv = S.coach && S.coach.verified, det = (l, v) => `<div><div class="m">${l}</div><b>${v ? esc(v) : '—'}</b></div>`;
  let h = hdr(`<button class="b" data-a="tab" data-t="home">← Back</button><span class="t">Profile</span>`, pb('friends', 'userplus', 'Friends and find players') + pb('fb', 'think', 'Feedback or contact the PLAYSELF team')) + errEl();
  const hero = `<div class="phero"><div class="pg1">${bd(st ? st.played : '…', 'Games')}</div><div class="pg3">${bd(nt, 'Trophies', 'trophies')}</div><div class="pg2"><span class="av pav">${avIn(S.uid)}</span></div><div class="pg4">${bd(Number(p.level).toFixed(2), 'Level')}</div><div class="pg6">${bd(nf, 'Friends', 'friends')}</div></div>`;
  const info = `<div class="center mt12"><div class="t">${esc(p.first_name)} ${esc(p.last_name)}</div><div class="m">${esc(p.plays_at)} · ${esc(p.city)}, ${esc(p.country)} · ${lbl(Number(p.level))}</div>${p.bio ? `<div class="mt8">${esc(p.bio)}</div>` : ''}${cv || S.isAdmin ? `<div class="row c w mt8">${cv ? '<span class="tag">Coach · Verified</span>' : ''}</div>` : ''}</div>
    <div class="card mt12"><div class="row sp"><div><b>Details</b><div class="m mt4">Visible to everyone</div></div>${pb('edit', 'pencil', 'Edit profile')}</div><div class="two mt8">${det('Dominant hand', p.hand ? (p.hand === 'left' ? 'Left' : 'Right') : '')}${det('Preferred side', p.side ? { left: 'Left', right: 'Right', no_preference: 'Either' }[p.side] : '')}${det('City', p.city)}${det('Age', p.age ? String(p.age) : '')}${det('Nationality', p.nationality)}</div>${p.club ? `<div class="m mt8">Club you represent</div><b>${esc(p.club)}</b>` : ''}</div>`;
  const pct = st && st.played ? Math.round(st.won / st.played * 100) : 0, l10 = st ? st.last : [], w10 = l10.filter(Boolean).length;
  const rel = `<div class="card"><b>Reliability</b><div class="row sp mt8"><div class="grow"><div class="row pst"><div><span class="m">Total games</span><b>${st ? st.played : '…'}</b></div><div><span class="m">Total won</span><b>${st ? st.won : '…'}</b></div></div><div class="row pst mt12"><div><span class="m">Last 10 games</span><b>${l10.length}</b></div><div><span class="m">Won in those</span><b>${w10}</b></div></div></div><svg class="ring" viewBox="0 0 64 64" role="img" aria-label="Win rate ${pct} percent"><circle class="rg0" cx="32" cy="32" r="26"/><circle class="rg1" cx="32" cy="32" r="26" stroke-dasharray="${(pct * 1.634).toFixed(1)} 163.4" transform="rotate(-90 32 32)"/><text class="rgt" x="32" y="37" text-anchor="middle">${pct}%</text></svg></div></div>`;
  const top = h; h = `<div class="card"><b>Friends</b>`;
  if (!so) h += '<p class="m">Loading…</p>'; else {
    if (so.inc.length) h += `<div class="m mt8">Requests</div>` + so.inc.map(id => prow(id, `<div class="col"><button class="b" data-a="acceptf" data-id="${esc(id)}">Accept</button><button class="b" data-a="unf" data-id="${esc(id)}">Decline</button></div>`)).join('');
    h += so.friends.length ? `<div class="m mt8">Your friends</div>` + so.friends.map(id => prow(id)).join('') : '<div class="m mt8">No friends yet. Search for players below.</div>';
    if (so.out.length) h += `<div class="m mt8">Waiting for an answer</div>` + so.out.map(id => prow(id, `<button class="b" data-a="unf" data-id="${esc(id)}">Cancel</button>`)).join('');
  }
  h += `<div class="row w mt12">${[['all', 'All players'], ['coach', 'Coaches'], ['org', 'Organizers']].map(x => `<button class="b chip" data-a="prole" data-v="${x[0]}" aria-pressed="${S.prole === x[0]}">${x[1]}</button>`).join('')}</div>
    <form data-f="psearch" class="row mt8" novalidate><input id="pq" maxlength="40" placeholder="Name, city or club" value="${esc(S.qtext)}" aria-label="Search players"><button type="submit" class="b">Search</button></form><div id="pqerr" class="msg"></div>`;
  if (S.sr) h += S.sr.length ? S.sr.map(id => prow(id, relBtn(id))).join('') : '<div class="m mt8">No players found.</div>';
  h += '</div>'; const fr = h; h = `<div class="card"><b>Blacklist</b><div class="m mt4">Players on your blacklist cannot join your games and cannot send you friend requests.</div>`;
  h += so && so.bl.length ? so.bl.map(id => prow(id, `<button class="b" data-a="unblock" data-id="${esc(id)}">Unblock</button>`)).join('') : '<div class="m mt8">Nobody blocked.</div>';
  h += `</div><form class="card" data-f="pedit" novalidate><b>Edit profile</b>
    <label class="l" for="pbio">About you</label><textarea id="pbio" rows="3" maxlength="240">${esc(p.bio || '')}</textarea>
    <div class="two">${sel('phand', 'Hand', [['', '—'], ['right', 'Right'], ['left', 'Left']], p.hand)}${sel('pside', 'Side', [['', '—'], ['left', 'Left'], ['right', 'Right'], ['no_preference', 'Either']], p.side)}</div>
    <div class="two">${pickSel('pnat', 'Nationality', PS_NATIONALITIES, p.nationality || '')}${clubSel('pclub', 'Club you represent', p.club || '')}</div>
    ${clubSel('pplays', 'Where you play', p.plays_at)}
    <div class="two">${inp('pcity', 'City', 'text', `maxlength="40" value="${esc(p.city)}"`)}${pickSel('pcountry', 'Country', PS_COUNTRIES, p.country)}</div>
    <div id="pemsg" class="msg" role="alert"></div><button type="submit" class="big p">Save profile</button></form>
    <div class="card"><b>Account details</b><div class="m mt4">Your first change to each of these is instant. After that, a change has to be approved by the PLAYSELF team.</div>
    <form data-f="pname" class="mt8" novalidate><div class="two">${inp('pfn', 'First name (one word)', 'text', `maxlength="30" value="${esc(p.first_name)}"`)}${inp('pln', 'Last name', 'text', `maxlength="30" value="${esc(p.last_name)}"`)}</div><button type="submit" class="b mt8">Change name</button></form>
    <form data-f="page" class="mt12" novalidate>${inp('pag', 'Age', 'number', `min="13" max="99" inputmode="numeric" value="${esc(p.age || '')}"`)}<button type="submit" class="b mt8">Change age</button></form>
    <form data-f="pgender" class="mt12" novalidate>${sel('pge', 'Gender', [['female', 'Female'], ['male', 'Male'], ['non_binary', 'Non-binary'], ['prefer_not_to_say', 'Prefer not to say']], pr && pr.gender)}<button type="submit" class="b mt8">Change gender</button></form>
    <div id="pamsg" class="msg" role="alert"></div></div>
    <form class="card" data-f="chpw" novalidate><b>Change password</b>${inp('cpw0', 'Current password', 'password', 'autocomplete="current-password" maxlength="128"')}${inp('cpw1', 'New password (8 characters or more)', 'password', 'autocomplete="new-password" maxlength="128"')}${inp('cpw2', 'Repeat the new password', 'password', 'autocomplete="new-password" maxlength="128"')}<div id="pwmsg" class="msg" role="alert"></div><button type="submit" class="b mt8">Change password</button></form>`;
  const ed = `<div class="card"><b>Profile photo</b><div class="row mt8"><span class="av big-av">${avIn(S.uid)}</span><div class="col"><label class="b filebtn${S.avup ? ' dis' : ''}">${S.avup ? 'Uploading…' : 'Change photo'}<input class="vh" type="file" accept="image/jpeg,image/png,image/webp" data-avup></label>${p.avatar_path && !S.avup ? '<button class="b" data-a="avrm">Remove photo</button>' : ''}</div></div><div id="avmsg" class="msg" role="alert"></div><div class="m mt4">JPG, PNG or WebP. Everybody in PLAYSELF can see your photo.</div></div>` + h;
  return top + (pn === 'edit' ? ed : pn === 'friends' ? fr : pn === 'fb' ? helpHtml() : pn === 'trophies' ? (nt ? trophyHtml(S.troph) : '<div class="card"><b>Trophies</b><div class="m mt8">No trophies yet.</div></div>') : '') + hero + info + chartHtml() + rel + historyHtml() + `<button class="big mt12" data-a="logout">${ico('logout')} Log out</button>`;
}
function playerTab() {
  const id = S.pv, d = S.pvd, back = `<button class="b" data-a="tab" data-t="${['games', 'open', 'profile', 'home'].includes(S.prevTab) ? S.prevTab : 'games'}">← Back</button>`;
  if (!d) return `<div class="mt12">${back}</div>${errEl() || '<p class="m center pad-s">Loading…</p>'}`;
  const r = rel(id);
  const btn = r === 'none' ? `<button class="big p" data-a="addf" data-id="${esc(id)}">Add friend</button>` : r === 'friend' ? `<button class="big" data-a="unf" data-id="${esc(id)}">Remove friend</button>` : r === 'out' ? `<div class="m">Friend request sent.</div>` : r === 'inc' ? `<button class="big p" data-a="acceptf" data-id="${esc(id)}">Accept friend request</button>` : '';
  const blk = r === 'me' ? '' : r === 'blocked' ? `<button class="big" data-a="unblock" data-id="${esc(id)}">Unblock</button>` : S.cb === id ? `<div class="m mt12">Block ${esc(nm(id))}? They will not be able to join your games.</div><div class="row mt8"><button class="b" data-a="blockyes" data-id="${esc(id)}">Yes, block</button><button class="b" data-a="blockno">Cancel</button></div>` : `<button class="big" data-a="blockask" data-id="${esc(id)}">Block player</button>`;
  return `<div class="mt12">${back}</div>${errEl()}${S.flash ? '' : ''}<div class="card center"><span class="av big-av">${avIn(d.id)}</span><div class="t mt8">${esc(d.first_name)} ${esc(d.last_name)}</div><div class="m">${esc(d.plays_at)} · ${esc(d.city)}, ${esc(d.country)}</div>
    <div class="level sm">${d.level === null ? '–' : Number(d.level).toFixed(2)}</div><div class="m">${d.level === null ? '' : lbl(Number(d.level))}</div>${d.bio ? `<div class="mt8">${esc(d.bio)}</div>` : ''}
    <div class="row c w mt8">${d.hand ? `<span class="tag">${d.hand === 'left' ? 'Left-handed' : 'Right-handed'}</span>` : ''}${d.side ? `<span class="tag">${{ left: 'Plays left side', right: 'Plays right side', no_preference: 'Either side' }[d.side]}</span>` : ''}${S.pcoach && S.pcoach.verified ? `<span class="tag">Coach · ${esc(S.pcoach.specialties)} · ${esc(Number(S.pcoach.price_per_hour).toFixed(0))} €/h</span>` : ''}${d.club ? `<span class="tag">${esc(d.club)}</span>` : ''}${d.nationality ? `<span class="tag">${esc(d.nationality)}</span>` : ''}</div></div>
    ${trophyHtml(S.ptroph)}<div class="mt12">${btn}</div><div class="mt8">${blk}</div>`;
}
function guestHtml(g) {
  if (g.type !== 'friendly') return '';
  if (!S.guesting) return `<button class="big mt8" data-a="guestopen">Add a guest</button>`;
  const free = [[1, 'left'], [1, 'right'], [2, 'left'], [2, 'right']].filter(x => !members(g).some(p => p.team === x[0] && p.side === x[1]));
  return `<form class="card" data-f="addguest" novalidate><div class="row sp"><b>Add a guest</b><button type="button" class="b" data-a="guestclose">Close</button></div>
    <div class="m mt4">For a player who is not using the app. They take a spot with just their name, so the game is complete.</div>
    <label class="l" for="gname">Name</label><input id="gname" maxlength="30" autocomplete="off">
    <label class="l" for="gspot">Spot</label><select id="gspot">${free.map(x => `<option value="${x[0]}-${x[1]}">Team ${x[0]} · ${x[1]} side</option>`).join('')}</select>
    ${msgEl()}<button type="submit" class="big p mt8">Add guest</button></form>`;
}
function inviteHtml(g) {
  if (!S.soc) { loadSocial(); return ''; }
  if (!S.inviting) return `<button class="big p" data-a="inviteopen">Invite a friend</button>`;
  const here = new Set((g.match_players || []).map(p => p.user_id).concat((S.invites || []).map(i => i.user_id))), cand = S.soc.friends.filter(id => !here.has(id));
  return `<div class="card"><div class="row sp"><b>Invite a friend</b><button class="b" data-a="inviteclose">Close</button></div>${cand.length ? cand.map(id => prow(id, `<button class="b" data-a="invite" data-id="${esc(id)}">Invite</button>`)).join('') : '<div class="m mt8">No friends to invite. Add friends in the Profile tab.</div>'}</div>`;
}
const friendDel = id => sb.from('friendships').delete().or(`and(user_id.eq.${S.uid},friend_id.eq.${id}),and(user_id.eq.${id},friend_id.eq.${S.uid})`);
async function changeField(field, value) {
  const m = document.getElementById('pamsg');
  busy(true); const { data, error } = await sb.rpc('change_profile_field', { p_field: field, p_value: value }); busy(false);
  if (error) { m.className = 'msg'; m.textContent = 'We could not change this. Please check the value and try again.'; return; }
  if (data === 'applied') { await refreshProfile(); await loadPriv(); S.flash = 'Changed.'; render(); }
  else { m.className = 'msg ok'; m.textContent = 'Sent to the PLAYSELF team for approval. You will get an alert with the answer.'; }
}
async function afterSocial(msg) { S.flash = msg || null; await loadSocial(); }


/* ---------- photos and videos ---------- */
const PHOTO_TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }, VIDEO_TYPES = { 'video/mp4': 'mp4', 'video/quicktime': 'mov', 'video/webm': 'webm' };
const SLOTS = [['team1', 'Team 1'], ['team2', 'Team 2'], ['net', 'Everyone at the net']];
async function loadMedia(id) {
  const r = await sb.from('match_media').select('id,kind,slot,storage_path,uploaded_by').eq('match_id', id).order('id', { ascending: true });
  if (r.error) { S.media = []; return; }
  const rows = r.data || [];
  if (rows.length) {
    const s = await sb.storage.from('match-media').createSignedUrls(rows.map(x => x.storage_path), 3600);
    const map = {}; ((s && s.data) || []).forEach(x => { if (x && x.signedUrl) map[x.path] = x.signedUrl; });
    rows.forEach(x => { x.url = map[x.storage_path] || ''; });
  }
  S.media = rows; await loadIds(rows.map(x => x.uploaded_by));
}
const httpsUrl = u => /^https:\/\//i.test(u || '') ? u : '';
function mediaHtml(g) {
  if (g.status === 'cancelled') return '';
  const mem = isMember(g), started = new Date(g.starts_at) <= new Date(), photos = S.media.filter(x => x.kind === 'photo'), vids = S.media.filter(x => x.kind === 'video');
  if (!mem && !S.media.length) return '';
  const can = mem && started;
  const file = (kind, slot, label) => `<label class="b filebtn${S.upl ? ' dis' : ''}">${S.upl ? 'Uploading…' : label}<input class="vh" type="file" accept="${kind === 'photo' ? 'image/jpeg,image/png,image/webp' : 'video/mp4,video/quicktime,video/webm'}" data-up="${kind}"${slot ? ` data-slot="${slot}"` : ''}${S.upl ? ' disabled' : ''}></label>`;
  const tile = x => `<div class="mtile">${x.url ? `<img src="${esc(httpsUrl(x.url))}" alt="Game photo" loading="lazy">` : '<div class="m center pad-s">Photo unavailable</div>'}${x.uploaded_by === S.uid ? `<button class="b mrm" data-a="rmmedia" data-id="${x.id}" aria-label="Remove photo">Remove</button>` : ''}</div>`;
  let h = '<div class="card"><b>Media</b>';
  if (mem && !started) h += '<div class="m mt4">You can add photos and videos once the game starts.</div>';
  h += '<div class="mgrid mt8">' + SLOTS.map(([k, label]) => { const x = photos.find(p => p.slot === k); return `<div><div class="m">${label}</div>${x ? tile(x) : S.pend.some(p => p.type === 'photo' && p.data && p.data.slot === k) ? '<div class="mtile empty m">Waiting for approval</div>' : can ? `<div class="mtile empty">${file('photo', k, 'Add photo')}</div>` : '<div class="mtile empty m">–</div>'}</div>`; }).join('') + '</div>';
  if (can) h += '<div class="m mt8">Every new photo or video needs approval from a player of the other team.</div>';
  h += `<div class="m mt12">Videos (${vids.length} of 3)</div>` + vids.map(x => `<div class="mt8">${x.url ? `<video controls preload="metadata" playsinline src="${esc(httpsUrl(x.url))}"></video>` : '<div class="m">Video unavailable</div>'}<div class="row sp"><span class="m">Added by ${esc(nm(x.uploaded_by))}</span>${x.uploaded_by === S.uid ? `<button class="b" data-a="rmmedia" data-id="${x.id}">Remove</button>` : ''}</div></div>`).join('');
  if (can && vids.length + S.pend.filter(p => p.type === 'video').length < 3) h += `<div class="mt8">${file('video', '', 'Add video')}</div>`;
  return h + '<div id="mediamsg" class="msg" role="alert"></div></div>';
}
async function uploadMedia(input) {
  const f = input.files && input.files[0], kind = input.dataset.up, slot = input.dataset.slot || null, m = document.getElementById('mediamsg'), g = S.cur;
  input.value = ''; if (!f || !g || S.upl) return;
  const types = kind === 'photo' ? PHOTO_TYPES : VIDEO_TYPES, ext = types[f.type], max = kind === 'photo' ? 10 * 1048576 : 50 * 1048576;
  const say2 = s => { if (m) m.textContent = s; };
  if (!['photo', 'video'].includes(kind) || (kind === 'photo' && !SLOTS.some(x => x[0] === slot))) return;
  if (!ext) return say2(kind === 'photo' ? 'Use a JPG, PNG or WebP photo.' : 'Use an MP4, MOV or WebM video.');
  if (f.size > max) return say2(`That file is too big. The limit is ${kind === 'photo' ? '10' : '50'} MB.`);
  S.upl = true; render();
  const path = `${g.id}/${S.uid}/${crypto.randomUUID()}.${ext}`;
  const up = await sb.storage.from('match-media').upload(path, f, { contentType: f.type, upsert: false });
  let err = up.error ? 'The upload failed. Please try again.' : null;
  if (!err) { const r = await sb.rpc('propose_change', { mid: g.id, p_type: kind, p_data: { path, slot } }); if (r.error) { err = rpcErr(r.error); await sb.storage.from('match-media').remove([path]); } }
  S.upl = false; S.err = err; if (!err) S.flash = 'Sent. A player from the other team has to approve it.';
  await loadOne(g.id, !!err);
}

/* ---------- game tools: share, calendar, edit, cancel, swap, remove, approvals ---------- */
const ALARMS = [['0', 'No alarm'], ['15', '15 minutes before'], ['60', '1 hour before'], ['1440', '1 day before']];
function toolsHtml(g) {
  if (g.status === 'cancelled') return '';
  const mem = isMember(g), fut = future(g), mine = g.created_by === S.uid, live = g.status === 'scheduled', n = members(g).length;
  let h = '';
  if (mem) h += `<div class="card"><b>Notifications</b><label class="l" for="alm">Calendar alarm</label><div class="row w alrow"><select id="alm">${ALARMS.map(a => `<option value="${a[0]}"${a[0] === S.alarm ? ' selected' : ''}>${a[1]}</option>`).join('')}</select><button class="b" data-a="ics">Add to calendar</button></div><div id="toolmsg" class="msg" role="alert"></div></div>`;
  if (mem && fut && live) {
    h += '<div class="card"><b>Manage game</b><div class="row w mt8">';
    if (n >= 2) h += '<button class="b" data-a="swapmode">Change positions</button>';
    if (n >= 3) h += '<button class="b" data-a="rmmode">Remove a player</button>';
    if (mine) h += '<button class="b" data-a="editopen">Edit game</button>';
    h += '</div>';
    if (mine) h += S.cancelAsk ? '<div class="m mt12">Cancel this game? All the players get an alert.</div><div class="row mt8"><button class="b" data-a="cancelyes">Yes, cancel the game</button><button class="b" data-a="cancelno">Keep it</button></div>' : '<button class="big mt12" data-a="cancelask">Cancel game</button>';
    if (n >= 2) h += '<div class="m mt8">Other players have to approve position changes and removals.</div>';
    h += '</div>';
  }
  return h + (mem ? '' : '<div id="toolmsg" class="msg" role="alert"></div>');
}
function editForm(g) {
  const pad = n => String(n).padStart(2, '0'), d = new Date(g.starts_at), dv = `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const dur = Math.round((new Date(g.ends_at) - d) / 60000), durs = [60, 90, 120];
  const sel = (id, label, opts, v) => `<div><label class="l" for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${o[0]}"${String(o[0]) === String(v) ? ' selected' : ''}>${o[1]}</option>`).join('')}</select></div>`;
  return `<form class="card" data-f="editgame" novalidate><b>Edit game</b><div class="m mt4">The other players get an alert about the change.</div>
    <label class="l" for="ed">Date and time</label><input id="ed" type="datetime-local" value="${dv}">
    ${sel('edu', 'Duration', (durs.includes(dur) ? durs : durs.concat([dur])).map(x => [x, x === 60 ? '1 hour' : x === 90 ? '1 hour 30' : x === 120 ? '2 hours' : x + ' minutes']), dur)}
    ${inp('epl', 'Where (club or place)', 'text', `maxlength="80" value="${esc(g.location)}"`)}
    <div class="two">${inp('eco', 'Court (optional)', 'text', `maxlength="30" value="${esc(g.court || '')}"`)}${inp('eci', 'City', 'text', `maxlength="40" value="${esc(g.city || '')}"`)}</div>
    ${sel('eet', 'Kind of event', [['casual', 'Casual'], ['tournament', 'Tournament'], ['mix', 'Mix'], ['league', 'League']], g.event_type)}
    ${compSel('ecp', g.competition_id || '')}
    ${inp('een', 'Event name (optional)', 'text', `maxlength="60" value="${esc(g.event_name || '')}"`)}
    ${inp('eli', 'Event link (optional)', 'url', `maxlength="200" placeholder="https://" value="${esc(g.event_link || '')}"`)}
    ${sel('ege', 'Players', [['mixed', 'Mixed'], ['male', 'Men'], ['female', 'Women']], g.gender)}
    <label class="row mt12"><input id="eop" type="checkbox" class="chk"${g.is_open ? ' checked' : ''}><span>Open to other players</span></label>
    ${msgEl()}<div class="row mt8"><button type="submit" class="big p">Save changes</button><button type="button" class="big" data-a="editclose">Close</button></div></form>`;
}
function pendHtml(g) {
  if (!S.pend.length || !isMember(g) && !S.pend.some(p => p.type === 'photo' || p.type === 'video')) return '';
  const mem = isMember(g), t = myTeam(g);
  return '<div class="card"><b>Waiting for approval</b>' + S.pend.map(p => {
    const d = p.data || {};
    const txt = p.type === 'remove' ? `${esc(nm(p.proposed_by))} proposed removing ${esc(nm(d.user))} from the game.` : p.type === 'swap' ? `${esc(nm(p.proposed_by))} proposed swapping ${esc(nm(d.a))} and ${esc(nm(d.b))}.` : `${esc(nm(p.proposed_by))} added a ${p.type}.`;
    const prev = p.type === 'photo' && p.url ? `<div class="mtile mt8"><img src="${esc(httpsUrl(p.url))}" alt="Photo waiting for approval" loading="lazy"></div>` : p.type === 'video' && p.url ? `<video class="mt8" controls preload="metadata" playsinline src="${esc(httpsUrl(p.url))}"></video>` : '';
    const can = mem && (p.type === 'remove' ? S.uid !== p.proposed_by && S.uid !== d.user : t !== null && t !== p.team);
    return `<div class="prow"><div>${txt}</div>${prev}${can ? `<div class="row mt8"><button class="b chip" aria-pressed="true" data-a="decide" data-id="${p.id}" data-ok="1" data-ty="${esc(p.type)}">Approve</button><button class="b" data-a="decide" data-id="${p.id}" data-ok="0" data-ty="${esc(p.type)}">Reject</button></div>` : `<div class="m mt4">${p.proposed_by === S.uid ? 'Sent. ' : ''}Waiting for another player.</div>`}</div>`;
  }).join('') + '</div>';
}
async function loadPendMedia() {
  const mp = S.pend.filter(x => (x.type === 'photo' || x.type === 'video') && x.data && typeof x.data.path === 'string');
  if (!mp.length) return;
  const r = await sb.storage.from('match-media').createSignedUrls(mp.map(x => x.data.path), 3600), map = {};
  ((r && r.data) || []).forEach(x => { if (x && x.signedUrl) map[x.path] = x.signedUrl; });
  mp.forEach(x => { x.url = map[x.data.path] || ''; });
}
const icsEsc = t => String(t ?? '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/[,;]/g, m => '\\' + m);
const icsDate = d => new Date(d).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const gameLink = g => here() + '#g=' + g.id;
function downloadIcs(g, alarm) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//PLAYSELF//EN', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT', 'UID:' + g.id + '@playself', 'DTSTAMP:' + icsDate(Date.now()), 'DTSTART:' + icsDate(g.starts_at), 'DTEND:' + icsDate(g.ends_at),
    'SUMMARY:' + icsEsc('Padel game' + (g.event_name ? ' · ' + g.event_name : '')), 'LOCATION:' + icsEsc([g.location, g.court, g.city].filter(Boolean).join(', ')), 'DESCRIPTION:' + icsEsc('PLAYSELF game ' + gameLink(g))];
  const mins = Number(alarm); if (mins > 0) L.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Padel game', 'TRIGGER:-PT' + mins + 'M', 'END:VALARM');
  L.push('END:VEVENT', 'END:VCALENDAR');
  const url = URL.createObjectURL(new Blob([L.join('\r\n') + '\r\n'], { type: 'text/calendar' })), a = document.createElement('a');
  a.href = url; a.download = 'playself-game.ics'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 2000);
}
function openHash() {
  const m = /^#g=([0-9a-f-]{36})$/i.exec(location.hash || '');
  if (!m || !isUuid(m[1]) || !S.uid) return;
  history.replaceState(null, '', location.pathname + location.search);
  actions.game({ id: m[1], from: 'games' });
}
async function saveAlarm(v, cal) {
  const g = S.cur; if (!g || !isMember(g) || !ALARMS.some(a => a[0] === v)) return;
  S.alarm = v;
  const row = { match_id: g.id, user_id: S.uid, alarm_minutes: Number(v) }; if (cal) row.add_to_calendar = true;
  const r = await sb.from('match_player_prefs').upsert(row, { onConflict: 'match_id,user_id' });
  toolMsg(r.error ? 'Could not save the alarm.' : (cal ? 'Calendar file downloaded.' : 'Alarm saved.'));
}
function toolMsg(t) { const e = document.getElementById('toolmsg'); if (e) e.textContent = t; }

/* ---------- home feed, chats, calendar, level chart, trophies ---------- */
async function loadFeed() {
  if (!S.soc) await loadSocial();
  const r = await sb.from('matches').select(GSEL + ',match_results(sets),match_likes(user_id)').eq('status', 'completed').order('starts_at', { ascending: false }).limit(30);
  if (r.error) { S.feed = []; return render(); }
  const fr = (S.soc && S.soc.friends) || [];
  const rows = (r.data || []).filter(g => members(g).some(p => p.user_id === S.uid || fr.includes(p.user_id))).slice(0, 6);
  await loadProfiles(rows);
  const dl = rows.length ? await sb.from('rating_events').select('match_id,delta').in('match_id', rows.map(g => g.id)) : { data: [] }; S.fdelta = {}; (dl.data || []).forEach(x => { S.fdelta[x.match_id] = x.delta; });
  S.feed = rows; render();
}
const oneRow = x => Array.isArray(x) ? x[0] : x;
function feedHtml() {
  if (!S.feed) return '<p class="m center pad-s">Loading…</p>';
  if (!S.feed.length) return '<article class="card nogames"><span class="m">No games to display from your community</span></article>';
  return S.feed.map(g => {
    const res = oneRow(g.match_results), sets = res ? res.sets || [] : [], sa = wonSets(sets), w = sa > sets.length - sa ? 1 : 2, likes = (g.match_likes || []).length, liked = (g.match_likes || []).some(l => l.user_id === S.uid), dl = (S.fdelta || {})[g.id];
    const row = t => { const win = w === t, ps = members(g).filter(p => p.team === t); return `<div class="fr n${sets.length}${win ? ' win' : ''}"><div class="frp">${ps.map(p => `<span class="av">${avIn(p.user_id)}</span>`).join('')}${win ? '<span class="wl">Winners</span>' : ''}</div>${sets.map(x => `<div class="fsc${x[t - 1] > x[2 - t] ? ' fw' : ''}">${esc(x[t - 1])}</div>`).join('')}</div>`; };
    return `<article class="card click" data-a="game" data-id="${esc(g.id)}" data-from="home" role="button" tabindex="0"><div class="row sp"><div class="m">${esc(fmtDay(g.starts_at))} · ${esc(fmtTime(g.starts_at))}–${esc(fmtTime(g.ends_at))} · ${esc(g.location)}</div><span class="tag evt">${g.event_type === 'league' ? `<span title="League" aria-label="League">${ico('podium')}</span>` : g.event_type === 'tournament' || g.event_type === 'mix' ? `<span title="${g.event_type === 'mix' ? 'Mixed event' : 'Tournament'}" aria-label="${g.event_type === 'mix' ? 'Mixed event' : 'Tournament'}">${ico('cup')}</span>` : ''}${g.type === 'competitive' ? 'Competitive' : 'Friendly'}</span></div>
      <div class="ftbl">${row(1)}${row(2)}</div>${dl !== undefined ? `<div class="m mt8 ${Number(dl) >= 0 ? 'up' : 'down'}">Your level ${Number(dl) >= 0 ? '+' : ''}${Number(dl).toFixed(3)}</div>` : ''}
      <div class="mt8"><button class="b likeb${liked ? ' on' : ''}" data-a="like" data-id="${esc(g.id)}" aria-pressed="${liked}" aria-label="${liked ? 'Remove your like' : 'Like this game'}" title="${liked ? 'Remove your like' : 'Like this game'}">${ico('thumb')}${likes ? '<span>' + likes + '</span>' : ''}</button></div></article>`;
  }).join('');
}
async function loadChats() {
  const r = await sb.rpc('my_chats');
  if (r.error) { S.chats = []; return render(); }
  S.chats = r.data || []; await loadIds(S.chats.map(c => c.last_user)); render();
}

const FAQ = [
  ['Getting started', [
    ['What is PLAYSELF?', '<p>PLAYSELF helps you <b>find, organise and play padel games</b> with people of your own level. You can also see how you are improving, chat with the players of a game, share photos and follow leagues and tournaments.</p><p><b>Build your community.</b> PLAYSELF works best when the people you play with are in it too: your friends, your regular partners and the players of your club. Invite them to join and add them as friends. The more of your community is here, the easier it is to organise games, and the more you see what your community is playing.</p>'],
    ['How do I start?', '<ol><li><b>Create your account</b> with your email and a password.</li><li><b>Answer a few questions</b> about how you play. They give you a starting level.</li><li><b>Look around.</b> The three buttons at the bottom are your main places (see below).</li><li><b>Join a game</b> or <b>create your own</b>. That is all you need.</li></ol>'],
    ['What are the buttons on the screen?', '<p><b>At the bottom:</b></p><ul><li><b>Media</b> – videos and your game photos.</li><li><b>Home</b> – your news: games that need a score, invitations and what your community played.</li><li><b>Calendar</b> – all your games, finding new games and creating one.</li></ul><p><b>At the top of Home:</b></p><ul><li>The <b>person</b> icon opens your profile.</li><li>The <b>speech bubble</b> opens all your chats.</li><li>The <b>bell</b> shows your alerts. A small number means something new.</li><li>The <b>question mark</b> is this help page.</li></ul>']
  ]],
  ['Playing games', [
    ['How do I create a game?', '<p>Go to <b>Calendar</b> and tap the <b>+</b> button. Choose the day, the time, the club, and whether it is a friendly or competitive game. Then save. You are added to the game, and you can invite friends or leave spots open for other players.</p><p><b>Important:</b> PLAYSELF does <b>not</b> book the court. Book it with your club as you always do (clubs have their own apps for that). PLAYSELF is for organising who plays and for keeping track of your games and your progress.</p>'],
    ['How do I find and join a game?', '<p>Go to <b>Calendar</b> and tap the <b>magnifying glass</b>. You will see games that are open to everyone. Tap <b>Near my level</b> to see only games close to yours. Open a game and tap <b>Join game</b>. If the game is full or closed, the button does not appear.</p>'],
    ['What is the difference between friendly and competitive?', '<p><b>Friendly</b> games are just for fun. Your level does not change.</p><p><b>Competitive</b> games change your level after the result is approved. They need four PLAYSELF players.</p>'],
    ['Can I invite a friend or someone who does not have the app?', '<p>Yes. In a game, tap <b>Invite a friend</b> to send an invitation to a friend. They get an alert and can accept or decline. If the person does not use the app, tap <b>Add a guest</b> and type their name. A guest takes a spot but has no level, so it is best for friendly games.</p>'],
    ['How do I leave a game or change it?', '<p>Open the game and tap <b>Leave game</b> at the bottom. The person who created the game can also <b>Edit game</b> or <b>Cancel game</b> in the <b>Manage game</b> card. Everybody gets an alert when a game is cancelled.</p>'],
    ['What are the players’ levels?', '<p>The level is a number from <b>0 to 7</b>. Higher means stronger. You start with the level from your questions, and the app adjusts it as you play competitive games. Next to each player you see their level when the game started, and at the top of the game you see the average of all the players.</p>']
  ]],
  ['After the game', [
    ['How do I add the result?', '<p>When the game has ended, open it and write the games won by each team in each set (the third set is optional). Tap <b>Send for approval</b>. The <b>other team</b> then opens the game and taps <b>Approve</b> (or <b>Reject</b> if it is wrong). Home shows a “Score needed” card until the result is in.</p>'],
    ['When does my level change?', '<p>Only in <b>competitive</b> games, right after the other team approves the result. The game page shows your old and new level.</p>'],
    ['How do I share photos and videos?', '<p>Once the game has started, open it and use the <b>Media</b> card to add photos or a video. A player of the other team needs to approve each new photo or video. Everything you add also appears in the <b>Media</b> tab.</p>'],
    ['How does the chat work?', '<p>Every game has its own chat for the players. You can find all your chats with the <b>speech bubble</b> at the top of Home. If someone writes something that is not OK, tap <b>Report</b> under the message.</p>']
  ]],
  ['Friends and community', [
    ['How do I add friends?', '<p>Open a player’s profile (tap their picture) and tap <b>Add friend</b>. When they accept, you are friends. Your requests and friends are in your <b>Profile</b>, under the friends icon.</p>'],
    ['What are leagues and tournaments?', '<p>In <b>Calendar</b>, tap the <b>trophy</b>. There you can see every league, tournament and mixed event, also the ones organised by other people, or create your own. Tap a match to see its details, and tap the event name there to go back to the competition. Only the organisers can add players, create games and enter the results. The person who creates a competition can make other players organisers too. Winners get a trophy in their profile.</p>'],
    ['What can I see in my profile?', '<p>Your level, games played, trophies, friends, your progress chart and how reliable you are. Tap the <b>pencil</b> to change your details and to add or change your <b>profile photo</b>. Everybody in PLAYSELF can see it.</p>']
  ]],
  ['Reminders and safety', [
    ['How do I get a reminder for a game?', '<p>Open the game. In the <b>Notifications</b> card choose when you want the alarm (for example 1 hour before) and tap <b>Add to calendar</b>. The game goes into your phone’s calendar with that alarm.</p>'],
    ['How do I share a game with someone?', '<p>Open the game and tap the <b>share</b> icon at the top right. Choose how to send it (WhatsApp, message, email). The person taps the link and lands on the game.</p>'],
    ['Someone is bothering me. What can I do?', '<p>Go to <b>Profile</b>, then the <b>pencil</b>, and add the person to your <b>blacklist</b>. You can also report chat messages, or tell us through the feedback button.</p>'],
    ['How do I get help, give feedback or delete my account?', '<p>In your <b>Profile</b>, tap the <b>thought cloud</b>. Choose what you need: <b>Feedback</b>, <b>Report a problem</b>, <b>Ask a question</b>, <b>Request coach access</b> or <b>Delete my account</b>. You can attach photos or a PDF to help us understand. If you delete your account, your personal details are removed, but the games you played stay with just your name.</p>']
  ]]
];
function faqTab() {
  let h = hdr('<button class="b" data-a="tab" data-t="home">← Back</button>', '') + '<div class="t mt8">How PLAYSELF works</div>'
    + '<div class="card mt8"><b>Welcome!</b><div class="mt8">' + BANNER + '</div><p>PLAYSELF is made for padel players of every age. You do not need to know apps like this. Read the short answers below, one at a time. Tap a question to open it.</p><p class="m mt8">Tip: if you are stuck, tap the <b>Home</b> button at the bottom. It always brings you back to the start.</p></div>';
  FAQ.forEach((sec, si) => {
    h += `<div class="t2 mt12">${esc(sec[0])}</div>` + sec[1].map((q, qi) => `<details class="card faq"${si === 0 && qi === 0 ? ' open' : ''}><summary>${esc(q[0])}</summary><div class="fa">${q[1]}</div></details>`).join('');
  });
  return h + '<div class="card m mt12">Did not find your answer? Open your <b>Profile</b>, tap the thought cloud and choose <b>Ask a question</b>.</div>';
}
function chatsTab() {
  let h = hdr(`<button class="b" data-a="tab" data-t="home">← Back</button>`, '') + '<div class="t mt8">All my chats</div>' + errEl();
  if (!S.chats) return h + '<p class="m center pad-s">Loading…</p>';
  if (!S.chats.length) return h + '<div class="card m mt12">No chats yet. A chat opens with every game you join.</div>';
  return h + S.chats.map(c => `<div class="card click" role="button" tabindex="0" data-a="chatopen" data-id="${esc(c.match_id)}"><div class="row sp"><div class="grow"><b>${esc(fmtDay(c.starts_at))} · ${esc(c.location)}</b><div class="m mt4">${c.last_body ? esc((c.last_user ? nm(c.last_user) + ': ' : '') + String(c.last_body).slice(0, 80)) : 'No messages yet'}</div></div>${Number(c.unread) > 0 ? `<span class="cnt">${Number(c.unread)}</span>` : ''}</div></div>`).join('');
}
const dayKey = d => { const x = new Date(d); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
function calHtml() {
  const now = new Date(), m = S.calM || (S.calM = new Date(now.getFullYear(), now.getMonth(), 1)), l = S.mine || [], by = {};
  if (!S.calD) S.calD = dayKey(now);
  l.forEach(g => { (by[dayKey(g.starts_at)] = by[dayKey(g.starts_at)] || []).push(g); });
  const lead = (m.getDay() + 6) % 7, days = new Date(m.getFullYear(), m.getMonth() + 1, 0).getDate(), today = dayKey(now);
  let cells = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(x => `<span class="m">${x}</span>`).join(''); for (let i = 0; i < lead; i++) cells += '<span></span>';
  for (let d = 1; d <= days; d++) {
    const k = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    cells += `<button class="cd${k === today ? ' td' : ''}" data-a="calday" data-k="${k}" aria-pressed="${k === S.calD}" aria-label="${d} ${esc(m.toLocaleDateString(undefined, { month: 'long' }))}${by[k] ? ', ' + by[k].length + ' game' + (by[k].length > 1 ? 's' : '') : ''}">${d}${by[k] ? '<i class="cdot"></i>' : ''}</button>`;
  }
  const day = (by[S.calD] || []).slice().sort((a, b) => new Date(a.starts_at) - new Date(b.starts_at)), st = g => new Date(g.ends_at) < now ? (g.status === 'completed' ? 'Played' : 'Score needed') : g.is_open ? 'Open game' : 'Upcoming';
  const dl = new Date(S.calD + 'T00:00');
  let h = hdr('<span class="t">Calendar</span>', ib('compete', 'cup', 'Competitions') + ib('open', 'search', 'Find a game') + ib('new', 'plus', 'Schedule a game', 0, 'ink')) + errEl();
  if ((S.invs || []).length) h += '<div class="m mt8">Invitations</div>' + S.invs.map(g => card(g, 'games')).join('');
  if (S.ld.mine && !S.mine) return h + '<p class="m center pad-s">Loading…</p>';
  h += `<div class="card"><div class="row sp"><button class="b" data-a="calprev" aria-label="Previous month">‹</button><b>${esc(m.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }))}</b><button class="b" data-a="calnext" aria-label="Next month">›</button></div><div class="calg mt8">${cells}</div></div>`;
  h += `<div class="card"><b>${esc(dl.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }))}</b><div class="m mt4">${day.length ? day.length + ' game' + (day.length > 1 ? 's' : '') : 'No games scheduled this day.'}</div>` + day.map(g => `<div class="dgame" data-a="game" data-id="${esc(g.id)}" data-from="games" role="button" tabindex="0"><div class="m">${esc(fmtTime(g.starts_at))}–${esc(fmtTime(g.ends_at))} · ${esc(g.location)}${g.court ? ' · ' + esc(g.court) : ''} · ${st(g)}</div><div class="mt8">${avRow(g)}</div>${g.event_name ? `<div class="m mt4">${esc(EVT[g.event_type] || g.event_type)} · ${esc(g.event_name)}</div>` : ''}</div>`).join('') + '</div>';
  return h;
}
async function loadStats() {
  const a = await sb.from('match_players').select('match_id').eq('user_id', S.uid), ids = (a.data || []).map(x => x.match_id);
  const [re, gm, tr] = await Promise.all([
    sb.from('rating_events').select('new_level,matches(starts_at)').eq('user_id', S.uid).order('id', { ascending: true }),
    ids.length ? sb.from('matches').select('id,starts_at,location,type,event_type,event_name,match_players(user_id,team,invite),match_results(sets)').in('id', ids).eq('status', 'completed').order('starts_at', { ascending: false }).limit(1000) : Promise.resolve({ data: [] }),
    sb.from('trophies').select('id,text').eq('user_id', S.uid).order('id', { ascending: false })
  ]);
  const pts = (re.data || []).map(x => ({ t: new Date((oneRow(x.matches) || {}).starts_at).getTime(), v: Number(x.new_level) })).filter(x => !isNaN(x.t) && !isNaN(x.v)).sort((p, q) => p.t - q.t);
  let won = 0, played = 0; const last = [], hist = [];
  (gm.data || []).forEach(g => {
    const res = oneRow(g.match_results), me = (g.match_players || []).find(p => p.user_id === S.uid && p.invite === 'accepted'); if (!res || !me) return;
    const sets = res.sets || [], sa = wonSets(sets), w = sa > sets.length - sa ? 1 : 2; played++; const win = me.team === w; if (win) won++; if (last.length < 10) last.push(win);
    hist.push({ id: g.id, at: g.starts_at, loc: g.location, type: g.type, ev: g.event_type, name: g.event_name, win, team: me.team, sets, w, ps: (g.match_players || []).filter(p => p.invite === 'accepted') });
  });
  await loadIds(hist.slice(0, 10).flatMap(g => g.ps.map(p => p.user_id)));
  S.stats = { pts, played, won, last, hist }; S.troph = tr.error ? [] : (tr.data || []); render();
}
const RANGES = [['all', 'All'], ['year', 'Year'], ['6m', '6 months'], ['month', 'Month'], ['10d', '10 days']];
function historyHtml() {
  const st = S.stats; if (!st) return '';
  const n = S.gshow || 10, list = (st.hist || []).slice(0, n);
  const evIco = g => g.ev === 'league' ? `<span title="League">${ico('podium')}</span>` : g.ev === 'tournament' || g.ev === 'mix' ? `<span title="${g.ev === 'mix' ? 'Mixed event' : 'Tournament'}">${ico('cup')}</span>` : '';
  let h = `<div class="card"><div class="row sp"><b>Games played</b><span class="m">${st.hist.length}</span></div>`;
  if (!list.length) return h + '<div class="m mt8">No finished games yet.</div></div>';
  h += list.map(g => { const row = t => { const win = g.w === t, mine = g.team === t; return `<div class="fr n${g.sets.length}${mine ? (g.win ? ' mw' : ' ml') : ''}"><div class="frp">${g.ps.filter(p => p.team === t).map(p => `<span class="av">${avIn(p.user_id)}</span>`).join('')}${win ? '<span class="wl">Winners</span>' : ''}</div>${g.sets.map(x => `<div class="fsc${x[t - 1] > x[2 - t] ? ' fw' : ''}">${esc(x[t - 1])}</div>`).join('')}</div>`; };
    return `<div class="hcard" data-a="game" data-id="${esc(g.id)}" data-from="profile" role="button" tabindex="0"><div class="row sp"><div class="m">${esc(fmtDay(g.at))} · ${esc(g.loc)}${g.name ? ' · ' + esc(g.name) : ''}</div><span class="tag evt">${evIco(g)}${g.type === 'competitive' ? 'Competitive' : 'Friendly'}</span></div><div class="ftbl">${row(1)}${row(2)}</div></div>`; }).join('');
  if (st.hist.length > n) h += '<button class="b mt8" data-a="gmore">Show more</button>';
  return h + '</div>';
}
function chartHtml() {
  const st = S.stats; if (!st) return '<div class="card"><b>Performance</b><p class="m">Loading…</p></div>';
  const DAY = 864e5, span = { all: Infinity, year: 365 * DAY, '6m': 183 * DAY, month: 30 * DAY, '10d': 10 * DAY }[S.crange] || Infinity, now = Date.now();
  const pts = st.pts.filter(p => now - p.t <= span);
  let svg = '<p class="m mt8">Not enough competitive games in this period yet.</p>';
  if (pts.length >= 2) {
    const W = 320, H = 130, pad = 26, lo = Math.min(...pts.map(p => p.v)), hi = Math.max(...pts.map(p => p.v)), r = hi - lo || 1, t0 = pts[0].t, t1 = pts[pts.length - 1].t, tr = t1 - t0 || 1;
    const X = p => (pad + (p.t - t0) / tr * (W - pad - 8)).toFixed(1), Y = p => (H - 18 - (p.v - lo) / r * (H - 34)).toFixed(1);
    svg = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="Level from ${lo.toFixed(2)} to ${hi.toFixed(2)}"><polyline fill="none" stroke="currentColor" stroke-width="2" points="${pts.map(p => X(p) + ',' + Y(p)).join(' ')}"/>${pts.map(p => `<circle cx="${X(p)}" cy="${Y(p)}" r="3" fill="currentColor"/>`).join('')}<text x="2" y="12" font-size="10" fill="currentColor">${hi.toFixed(2)}</text><text x="2" y="${H - 6}" font-size="10" fill="currentColor">${lo.toFixed(2)}</text></svg>`;
  }
  return `<div class="card"><b>Performance</b><div class="m mt4">Level after each game</div><div class="row w mt8">${RANGES.map(x => `<button class="b chip" data-a="crange" data-v="${x[0]}" aria-pressed="${S.crange === x[0]}">${x[1]}</button>`).join('')}</div>${svg}</div>
`;
}
const trophyHtml = l => l && l.length ? `<div class="card"><b>Trophies</b>${l.map(x => `<div class="mt8">🏆 ${esc(x.text)}</div>`).join('')}</div>` : '';

/* ---------- media tab ---------- */
const YTID = /^[A-Za-z0-9_-]{11}$/;
async function loadMyMedia() {
  const a = await sb.from('match_players').select('match_id').eq('user_id', S.uid), ids = (a.data || []).map(x => x.match_id).filter(isUuid);
  if (a.error || !ids.length) { S.mm = []; return render(); }
  const r = await sb.from('match_media').select('id,kind,slot,storage_path,match_id,matches(starts_at,location,status)').in('match_id', ids).order('id', { ascending: false }).limit(40);
  if (r.error) { S.mm = []; return render(); }
  const rows = (r.data || []).filter(x => !x.matches || oneRow(x.matches).status !== 'cancelled');
  if (rows.length) {
    const sg = await sb.storage.from('match-media').createSignedUrls(rows.map(x => x.storage_path), 3600), map = {};
    ((sg && sg.data) || []).forEach(x => { if (x && x.signedUrl) map[x.path] = x.signedUrl; });
    rows.forEach(x => { x.url = httpsUrl(map[x.storage_path] || ''); });
  }
  S.mm = rows.filter(x => x.url); render();
}
async function loadYt() {
  const r = await sb.from('media_videos').select('video_id,title,published_at,embeddable,is_short,media_sources(title)').order('published_at', { ascending: false }).limit(60);
  S.yt = r.error ? [] : (r.data || []).filter(x => YTID.test(x.video_id)); render();
  if (S.ytAsked) return; S.ytAsked = true;
  const f = await sb.functions.invoke('media-refresh', { body: {} });
  if (!f.error && f.data && f.data.refreshed) { const r2 = await sb.from('media_videos').select('video_id,title,published_at,embeddable,is_short,media_sources(title)').order('published_at', { ascending: false }).limit(60); if (!r2.error) { S.yt = (r2.data || []).filter(x => YTID.test(x.video_id)); render(); } }
}
function ytCard(v) {
  const src = oneRow(v.media_sources) || {}, meta = `${esc(src.title || 'YouTube')} · ${esc(fmtDay(v.published_at))}`;
  if (v.is_short) return `<button class="vc ytc sh" data-a="ytplay" data-v="${esc(v.video_id)}"><div class="tl">${ico('play')}<b>${esc(v.title)}</b></div><span class="m">${meta}</span></button>`;
  return `<button class="vc ytc wide" data-a="ytplay" data-v="${esc(v.video_id)}"><div class="tl">${ico('play')}</div><b>${esc(v.title)}</b><span class="m">${meta}</span></button>`;
}
function mediaTab() {
  let h = hdr('<span class="t">Media</span>', '');
  const list = S.yt, ok = (list || []).filter(v => v.embeddable), off = (list || []).filter(v => !v.embeddable), cur = S.ytCur && ok.find(v => v.video_id === S.ytCur);
  const reels = ok.filter(v => v.is_short), vids = ok.filter(v => !v.is_short), ytUrl = v => (v.is_short ? 'https://www.youtube.com/shorts/' : 'https://www.youtube.com/watch?v=') + encodeURIComponent(v.video_id);
  if (cur) h += `<div class="card mt12"><b>${esc(cur.title)}</b><div class="ytwrap${cur.is_short ? ' sh' : ''} mt8"><iframe src="https://www.youtube-nocookie.com/embed/${esc(cur.video_id)}?rel=0&amp;modestbranding=1&amp;playsinline=1" title="${esc(cur.title)}" allow="fullscreen; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-same-origin allow-presentation allow-popups"></iframe></div>
    <div class="m mt8">Playing this video loads content from YouTube.</div><div class="row mt8"><button class="b" data-a="ytclose">Close player</button><a class="b" href="${esc(ytUrl(cur))}" target="_blank" rel="noopener noreferrer">Open on YouTube</a></div></div>`;
  const none = k => `<div class="hs"><div class="vc ${k}"><div class="tl nocont">No Content</div></div></div>`, row = (t, l, k) => `<div class="h2">${t}</div>` + (!list ? '<p class="m pad-s">Loading…</p>' : l.length ? `<div class="hs">${l.map(ytCard).join('')}</div>` : none(k));
  h += row('Reels', reels, 'sh') + row('Match videos', vids, 'wide');
  if (off.length) h += `<div class="h2">Only on YouTube</div><div class="m">The owners of these videos do not allow playing them in other apps.</div>${off.map(v => `<a class="card ytl" href="${esc(ytUrl(v))}" target="_blank" rel="noopener noreferrer"><b>${esc(v.title)}</b><span class="m block">${esc((oneRow(v.media_sources) || {}).title || 'YouTube')} · ${esc(fmtDay(v.published_at))} · Opens YouTube</span></a>`).join('')}`;
  h += '<div class="h2">My media</div>';
  if (!S.mm) return h + '<p class="m pad-s">Loading…</p>';
  if (!S.mm.length) return h + none('wide');
  return h + `<div class="hs mt8">${S.mm.map(x => { const mt = oneRow(x.matches) || {}; return `<div class="vc wide">${x.kind === 'video' ? `<video controls preload="metadata" playsinline src="${esc(x.url)}"></video>` : `<img src="${esc(x.url)}" alt="Game photo" loading="lazy">`}<b>${esc(mt.starts_at ? fmtDay(mt.starts_at) : '')}</b><span class="m">${esc(mt.location || '')}</span></div>`; }).join('')}</div>`;
}

/* ---------- competitions ---------- */
const CK = { league: 'League', tournament: 'Tournament', mix: 'Mix', free: 'Free' };
const CDESC = { league: 'Played in pairs over several rounds, and the partners change. Each player has an individual score: both players of the winning pair get the points.', tournament: 'Knockout rounds. Teams go through until the final.', mix: 'Partners change every round. A table ranks each player.', free: 'Add matches whenever you like and keep a table.' };
const STAGE = { league: 'round', tournament: 'knockout', mix: 'round', free: 'free' };
const KO = ['Round of 16', 'Quarterfinal', 'Semifinal', 'Final'];
async function loadComps() {
  const r = await sb.from('competitions').select('id,organizer_id,kind,name,created_at,competition_players(user_id,role)').order('created_at', { ascending: false });
  if (r.error) { S.err = 'We could not load your competitions.'; S.comps = S.comps || []; return render(); }
  S.comps = r.data || []; await loadIds(S.comps.map(c => c.organizer_id)); S.err = null; render();
}
async function loadComp(id) {
  const [c, p, m, gm] = await Promise.all([
    sb.from('competitions').select('id,organizer_id,kind,name,layout,created_at').eq('id', id).maybeSingle(),
    sb.from('competition_players').select('user_id,role').eq('competition_id', id),
    sb.from('competition_matches').select('id,stage,round_name,team_a,team_b,sets,position').eq('competition_id', id).order('position', { ascending: true }),
    sb.from('matches').select('id,starts_at,location,type,status,competition_round,competition_pos,match_players(team,user_id,invite),match_results(sets)').eq('competition_id', id).neq('status', 'cancelled').order('starts_at', { ascending: true }).limit(100)
  ]);
  if (c.error || !c.data) { S.comp = null; S.err = 'This competition is not available.'; return render(); }
  const players = (p.data || []).map(x => x.user_id), roles = {}; (p.data || []).forEach(x => { roles[x.user_id] = x.role; }); const games = gm.error ? [] : (gm.data || []); await loadIds(players.concat(c.data.organizer_id, games.flatMap(g => (g.match_players || []).map(x => x.user_id))));
  S.comp = { c: c.data, players, roles, matches: m.data || [], games }; S.err = null; render();
}
const teamTxt = ids => (ids || []).map(nm).join(' & ');
const wonSets = s => (s || []).filter(x => x[0] > x[1]).length;
function standings(cp) {
  const T = {}; cp.players.forEach(id => { T[id] = { id, p: 0, w: 0, l: 0, sf: 0, sa: 0, gf: 0, ga: 0 }; });
  cp.matches.concat((cp.games || []).map(gameAsMatch)).forEach(m => {
    if (!m.sets) return;
    const a = wonSets(m.sets), b = m.sets.length - a, ga = m.sets.reduce((x, s) => x + s[0], 0), gb = m.sets.reduce((x, s) => x + s[1], 0);
    const upd = (ids, won, sf, sa, gf, gg) => (ids || []).forEach(id => { const r = T[id]; if (!r) return; r.p++; if (won) r.w++; else r.l++; r.sf += sf; r.sa += sa; r.gf += gf; r.ga += gg; });
    upd(m.team_a, a > b, a, b, ga, gb); upd(m.team_b, b > a, b, a, gb, ga);
  });
  return Object.values(T).map(r => Object.assign(r, { pts: r.w * 3 })).sort((x, y) => y.pts - x.pts || nm(x.id).localeCompare(nm(y.id))).map((r, i, a) => Object.assign(r, { pos: i > 0 && a[i - 1].pts === r.pts ? a[i - 1].pos : i + 1 }));
}
function compListTab() {
  let h = bk('games') + `<div class="row sp mt8"><div class="t">Competitions</div><button class="b" data-a="tab" data-t="compnew">New competition</button></div>${errEl()}`;
  if (!S.comps) return h + '<p class="m center pad-s">Loading…</p>';
  const f = S.cflt || 'all', mineC = c => c.organizer_id === S.uid || (c.competition_players || []).some(p => p.user_id === S.uid);
  h += `<div class="row w mt8"><button class="b chip" data-a="cflt" data-v="all" aria-pressed="${f === 'all'}">All competitions</button><button class="b chip" data-a="cflt" data-v="mine" aria-pressed="${f === 'mine'}">Mine</button></div>`;
  return h + (S.comps.filter(c => f === 'all' || mineC(c)).map(c => `<div class="card click" role="button" tabindex="0" data-a="comp" data-id="${esc(c.id)}"><div class="row sp"><b>${esc(c.name)}</b><span class="tag">${esc(CK[c.kind] || c.kind)}</span></div>
    <div class="m mt4">${isOrgOf(c) ? 'You organize this' : 'Organized by ' + esc(nm(c.organizer_id))} · ${(c.competition_players || []).length} players</div></div>`).join('') || '<div class="card m mt12">No competitions to show. Create one with your friends.</div>');
}
function compNewTab() {
  const fr = S.soc ? S.soc.friends : null;
  return `<form data-f="compnew" novalidate><div class="row sp mt12"><div class="t">New competition</div><button type="button" class="b" data-a="tab" data-t="compete">Cancel</button></div>
    ${inp('cn', 'Name', 'text', 'maxlength="40"')}
    <label class="l" for="ck">Type</label><select id="ck">${Object.keys(CK).map(k => `<option value="${k}">${CK[k]}</option>`).join('')}</select>
    <div class="m mt4">${Object.keys(CK).map(k => CK[k] + ': ' + CDESC[k]).join(' ')}</div>
    <div class="card"><b>Players</b><div class="m mt4">You are in automatically. Choose at least 3 friends.</div>
    ${fr === null ? '<p class="m">Loading…</p>' : fr.length ? fr.map(id => `<label class="row prow"><input type="checkbox" class="chk cf" id="cf-${esc(id)}" data-id="${esc(id)}"><span class="av">${avIn(id)}</span><span class="grow"><b>${esc(nm(id))}</b><span class="m block">Level ${esc(lv(id))}</span></span></label>`).join('') : '<div class="m mt8">You have no friends yet. Add friends in the Profile tab first.</div>'}</div>
    ${msgEl()}<button type="submit" class="big p">Create competition</button></form>`;
}
function cmatchTab() {
  const cp = S.comp, m = cp && cp.matches.find(x => x.id === S.cmid);
  if (!cp || !m) return bk('compete') + (errEl() || '<p class="m center pad-s">Loading…</p>');
  const c = cp.c, back = `<button class="b" data-a="comp" data-id="${esc(c.id)}">← Back</button>`;
  const sets = m.sets || [], a = wonSets(sets), win = !sets.length ? 0 : a > sets.length - a ? 1 : 2;
  const ids = (m.team_a || []).concat(m.team_b || []), lvls = ids.filter(id => !gone(id)).map(id => S.pf[id] && S.pf[id].level).filter(x => x !== null && x !== undefined).map(Number);
  const cell = id => `<div class="cell pcell"><span class="av${gone(id) ? ' o' : ''}" title="${esc(nm(id))}">${avIn(id)}</span>${gone(id) ? `<b class="nm">${esc(nm(id))}</b>` : `<span class="lvc">${esc(lv(id))}</span>`}</div>`;
  const team = (ids, t, label) => `<div class="team${win === t ? ' win' : ''}"><div class="m tl">${label}${win === t ? ' · Winner' : ''}</div>${(ids || []).map(cell).join('')}</div>`;
  const row = (t, team) => `<div class="srow${win === t + 1 ? ' win' : ''}"><div class="sav">${(team || []).map(id => `<span class="av">${avIn(id)}</span>`).join('')}${win === t + 1 ? '<span class="wl">Winners</span>' : ''}</div>${sets.map(x => `<span class="sc2${x[t] > x[1 - t] ? ' sb' : ''}">${esc(x[t])}</span>`).join('')}</div>`;
  const drow = (k, v) => `<div class="dr"><dt>${k}</dt><dd>${v}</dd></div>`;
  return `<div class="hrow mt12"><div class="row">${back}</div></div><div class="t mt8">Game details</div>${errEl()}
    <div class="card"><b>Details</b><div class="dgrid"><dl class="drows">
      ${drow('Event', `<button class="lk" data-a="comp" data-id="${esc(c.id)}">${esc(CK[c.kind] || c.kind)} · ${esc(c.name)}</button>`)}${drow('Round', esc(m.round_name || 'Match'))}${drow('Organizer', esc(nm(c.organizer_id)))}
    </dl><div class="dlvl"><span class="m">Level</span><div class="biglv">${lvls.length ? (lvls.reduce((x, y) => x + y, 0) / lvls.length).toFixed(2) : '–'}</div>${lvls.length ? `<span class="m">average</span><span class="m">${Math.min(...lvls).toFixed(2)} – ${Math.max(...lvls).toFixed(2)}</span>` : ''}</div></div>
    <div class="row w mt8"><span class="tag">${esc(CK[c.kind] || c.kind)}</span></div></div>
    <div class="card"><b>Scoreboard</b><div class="m mt4">Each level is the player’s current level.</div>
    <div class="court${win ? ' dn' : ''}">${team(m.team_a, 1, 'Team A')}${team(m.team_b, 2, 'Team B')}</div>
    ${sets.length ? `<div class="scorehd m">Score</div>${row(0, m.team_a)}${row(1, m.team_b)}<div class="m center mt8">Team ${win === 1 ? 'A' : 'B'} won.</div>` : '<div class="m center mt12">No result yet.</div>'}</div>`;
}
const roundNum = r => { const m = /(\d+)/.exec(r || ''); return m ? parseInt(m[1], 10) : 1e6; };
const isListLayout = c => c.kind !== 'tournament' && c.layout === 'list';
function compItems(cp) {
  const its = cp.matches.map(m => ({ k: 'm', id: m.id, r: m.round_name || '', pos: m.position, m })).concat((cp.games || []).map(g => ({ k: 'g', id: g.id, r: g.competition_round || '', pos: g.competition_pos === null || g.competition_pos === undefined ? 1e6 : g.competition_pos, g })));
  return its.sort((a, b) => a.pos - b.pos);
}
function compGroups(c, its) {
  if (isListLayout(c)) return [{ r: '', items: its }];
  const map = new Map(); its.forEach(it => { const r = it.r || 'Matches'; if (!map.has(r)) map.set(r, []); map.get(r).push(it); });
  const gs = [...map].map(([r, items]) => ({ r, items }));
  gs.sort(c.kind === 'tournament' ? (a, b) => (KO.indexOf(a.r) + 1 || 99) - (KO.indexOf(b.r) + 1 || 99) : (a, b) => roundNum(a.r) - roundNum(b.r));
  return gs;
}
const gameAsMatch = g => { const res = oneRow(g.match_results), acc = (g.match_players || []).filter(x => x.invite === 'accepted'); return { team_a: acc.filter(x => x.team === 1).map(x => x.user_id), team_b: acc.filter(x => x.team === 2).map(x => x.user_id), sets: res && res.sets && res.sets.length ? res.sets : null }; };
async function saveOrder(flat) {
  const c = S.comp && S.comp.c; if (!c) return;
  busy(true); const { error } = await sb.rpc('set_competition_order', { p_cid: c.id, p_items: flat.map(x => ({ k: x.k, id: x.id, r: x.r || '' })) }); busy(false);
  if (error) { S.err = rpcErr(error); return render(); }
  S.flash = 'Order saved.'; await loadComp(c.id);
}
function compView() {
  const back = `<button class="b" data-a="tab" data-t="compete">← Back</button>`, cp = S.comp;
  if (!cp) return `<div class="mt12">${back}</div>${errEl() || '<p class="m center pad-s">Loading…</p>'}`;
  const c = cp.c, creator = c.organizer_id === S.uid, org = creator || (cp.roles || {})[S.uid] === 'organizer';
  const opts = cp.players.map(id => `<option value="${esc(id)}">${esc(nm(id))}</option>`).join('');
  const sets3 = n => `<div class="setrow"><span class="m">Set ${n}</span><input id="s${n}a" type="number" min="0" max="7" inputmode="numeric" aria-label="Set ${n} team A"><span>–</span><input id="s${n}b" type="number" min="0" max="7" inputmode="numeric" aria-label="Set ${n} team B"></div>`;
  const mrow = (m, extra) => {
    const wa = m.sets && wonSets(m.sets) > m.sets.length - wonSets(m.sets), wb = m.sets && m.sets.length - wonSets(m.sets) > wonSets(m.sets);
    let ctl = '';
    if (org) {
      if (S.compEdit === m.id) ctl = `<form data-f="cscore" class="mt8" novalidate><div class="m">Team A on the left, Team B on the right.</div>${sets3(1)}${sets3(2)}${sets3(3)}${msgEl()}<div class="row mt8"><button type="submit" class="b chip" aria-pressed="true">Save result</button><button type="button" class="b" data-a="ceditno">Cancel</button></div></form>`;
      else if (S.cmDel === m.id) ctl = `<div class="m mt8">Remove this match?</div><div class="row mt8"><button class="b" data-a="cmdelyes" data-id="${esc(m.id)}">Yes, remove</button><button class="b" data-a="cmdelno">No</button></div>`;
      else ctl = `<div class="row mt8"><button class="b" data-a="cedit" data-id="${esc(m.id)}">${m.sets ? 'Change result' : 'Add result'}</button><button class="b" data-a="cmdel" data-id="${esc(m.id)}">Remove</button></div>`;
    }
    const sets = m.sets || [], row = (t, team, win) => `<div class="fr n${sets.length}${win ? ' win' : ''}"><div class="frp">${(team || []).map(id => `<span class="av" title="${esc(nm(id))}">${avIn(id)}</span>`).join('')}${win ? '<span class="wl">Winners</span>' : ''}</div>${sets.map(x => `<div class="fsc${x[t] > x[1 - t] ? ' fw' : ''}">${esc(x[t])}</div>`).join('')}</div>`;
    return `<div class="card cmc"><div class="cmopen" data-a="cmatch" data-id="${esc(m.id)}" role="button" tabindex="0"><div class="ftbl">${row(0, m.team_a, wa)}${row(1, m.team_b, wb)}</div><div class="m mt8">${esc(teamTxt(m.team_a))} vs ${esc(teamTxt(m.team_b))}${m.sets ? '' : ' · No result yet.'}</div></div>${ctl}${extra || ''}</div>`;
  };
  const listHtml = () => {
    const groups = compGroups(c, compItems(cp)), flat = groups.flatMap(g => g.items), rounds = isListLayout(c) ? [] : c.kind === 'tournament' ? KO.slice() : (() => { const ex = [...new Set(flat.map(x => x.r).filter(Boolean))]; const mx = Math.min(30, Math.max(0, ...ex.map(roundNum).filter(n => n < 1e6)) + 1); if (!ex.includes('Round ' + mx)) ex.push('Round ' + mx); return ex.sort((a, b) => roundNum(a) - roundNum(b)); })();
    const mv = it => { if (!org || (it.k === 'm' && (S.compEdit === it.id || S.cmDel === it.id))) return ''; const at = `data-k="${it.k}" data-id="${esc(it.id)}"`; return `<div class="row w mt8"><button class="b" data-a="cmove" ${at} data-d="-1" aria-label="Move up" title="Move up">↑</button><button class="b" data-a="cmove" ${at} data-d="1" aria-label="Move down" title="Move down">↓</button>${rounds.length ? `<select class="cmr" data-cmr ${at} aria-label="Round">${(rounds.includes(it.r) ? rounds : rounds.concat(it.r ? [it.r] : [])).map(r => `<option value="${esc(r)}"${r === it.r ? ' selected' : ''}>${esc(r)}</option>`).join('')}</select>` : ''}</div>`; };
    const gcard = it => { const g = it.g, gm = gameAsMatch(g), sets = gm.sets || [], w = sets.length ? winnerOf(sets) : 0, acc = (g.match_players || []).filter(x => x.invite === 'accepted');
      const row = t => `<div class="fr n${sets.length}${w === t ? ' win' : ''}"><div class="frp">${acc.filter(x => x.team === t).map(x => `<span class="av">${avIn(x.user_id)}</span>`).join('')}${w === t ? '<span class="wl">Winners</span>' : ''}</div>${sets.map(x => `<div class="fsc${x[t - 1] > x[2 - t] ? ' fw' : ''}">${esc(x[t - 1])}</div>`).join('')}</div>`;
      return `<div class="card cmc"><div class="cmopen" data-a="game" data-id="${esc(g.id)}" data-from="games" role="button" tabindex="0"><div class="row sp"><div class="m">${esc(fmtDay(g.starts_at))} · ${esc(g.location)}</div><span class="tag">${g.type === 'competitive' ? 'Competitive' : 'Friendly'}</span></div><div class="ftbl">${row(1)}${row(2)}</div>${sets.length ? '' : '<div class="m mt8">No result yet.</div>'}</div>${mv(it)}</div>`; };
    const one = it => it.k === 'm' ? mrow(it.m, mv(it)) : gcard(it);
    if (!flat.length) return '<div class="card m mt12">No matches yet.</div>';
    return groups.map(gr => (gr.r ? `<div class="m mt14">${esc(gr.r)}</div>` : '<div class="mt12"></div>') + gr.items.map(one).join('')).join('');
  };
  let h = `<div class="mt12">${back}</div>${errEl()}<div class="card"><div class="row sp"><div class="t">${esc(c.name)}</div><span class="tag">${esc(CK[c.kind] || c.kind)}</span></div>
    <div class="m mt4">${org ? 'You organize this competition.' : 'Organized by ' + esc(nm(c.organizer_id)) + '.'} ${cp.players.length} players.</div><div class="m mt4">${esc(CDESC[c.kind] || '')}</div></div>`;
  if (c.kind === 'tournament') {
    const fin = cp.matches.find(m => m.round_name === 'Final' && m.sets && wonSets(m.sets) !== m.sets.length - wonSets(m.sets));
    if (fin) h += `<div class="card ok-card"><b>Champions: ${esc(teamTxt(wonSets(fin.sets) > fin.sets.length - wonSets(fin.sets) ? fin.team_a : fin.team_b))}</b></div>`;
    h += listHtml();
  } else {
    const st = standings(cp);
    h += `<div class="card"><b>Table</b><div class="m mt4">Matches are played in pairs, but points are individual: each player of the winning pair gets 3 points. Players with the same points share the same position.</div><div class="tbl mt8"><div class="tr th"><span>#</span><span class="nmc">Player</span><span>P</span><span>W</span><span>L</span><span>Pts</span></div>
      ${st.map((r, i) => `<div class="tr"><span>${r.pos}</span><span class="nmc">${esc(nm(r.id))}</span><span>${r.p}</span><span>${r.w}</span><span>${r.l}</span><b>${r.pts}</b></div>`).join('')}</div></div>`;
    h += listHtml();
  }
  if (org) {
    h += `<form class="card" data-f="compedit" novalidate><b>Edit competition</b><label class="l" for="cen">Name</label><input id="cen" maxlength="40" value="${esc(c.name)}">${c.kind === 'tournament' ? '' : `<label class="l" for="cel">How the games are shown</label><select id="cel"><option value="rounds"${c.layout !== 'list' ? ' selected' : ''}>In rounds</option><option value="list"${c.layout === 'list' ? ' selected' : ''}>Just a list of games</option></select><div class="m mt4">With rounds you can group the games and move them between rounds. A list shows the games one after the other. You can rearrange them with the arrows either way.</div>`}<div id="cemsg" class="msg" role="alert"></div><button type="submit" class="big p">Save</button></form>`;
  }
  if (org) {
    const sel = (id, label, opt) => `<div><label class="l" for="${id}">${label}</label><select id="${id}"><option value="">${opt ? '—' : 'Choose'}</option>${opts}</select></div>`;
    const nextRound = Math.min(30, Math.max(1, ...cp.matches.map(m => parseInt((m.round_name || '').replace(/\D/g, ''), 10) || 1)));
    h += `<form class="card" data-f="cadd" novalidate><b>Add a match</b>
      ${isListLayout(c) ? '' : c.kind === 'tournament' ? `<label class="l" for="cr">Round</label><select id="cr">${KO.map(r => `<option>${r}</option>`).join('')}</select>` : `<label class="l" for="cr">Round number</label><input id="cr" type="number" min="1" max="30" inputmode="numeric" value="${nextRound}">`}
      <div class="m mt8">Team A</div><div class="two">${sel('ca1', 'Player 1', false)}${sel('ca2', 'Player 2 (optional)', true)}</div>
      <div class="m mt8">Team B</div><div class="two">${sel('cb1', 'Player 1', false)}${sel('cb2', 'Player 2 (optional)', true)}</div>
      <div id="camsg" class="msg" role="alert"></div><button type="submit" class="big p">Add match</button></form>`;
    h += !creator ? '' : S.cdel ? `<div class="card"><div class="m">Delete this competition and all its matches?</div><div class="row mt8"><button class="b" data-a="cdelyes">Yes, delete</button><button class="b" data-a="cdelno">No</button></div></div>` : `<button class="big mt12" data-a="cdelask">Delete competition</button>`;
  }
  if (org) {
    const fr = ((S.soc && S.soc.friends) || []).filter(id => !cp.players.includes(id));
    h += `<form class="card" data-f="cpadd" novalidate><b>Add a player</b><div class="m mt4">Only organizers can add players, create games and enter results.</div>${fr.length ? `<label class="l" for="cpp">Friend</label><select id="cpp"><option value="">Choose</option>${fr.map(id => `<option value="${esc(id)}">${esc(nm(id))}</option>`).join('')}</select><div id="cpmsg" class="msg" role="alert"></div><button type="submit" class="big p">Add player</button>` : '<div class="m mt8">All your friends are already in. Add more friends in your profile to invite more people.</div>'}</form>`;
  }
  h += `<div class="card"><b>Players</b>${org ? '' : '<div class="m mt4">Only organizers can add players, create games and enter results.</div>'}${cp.players.map(id => { const isO = id === c.organizer_id || cp.roles[id] === 'organizer'; return `<div class="row sp prow"><span>${esc(nm(id))}${isO ? ' <span class="tag">Organizer</span>' : ''}</span><span class="row"><span class="m">Level ${esc(lv(id))}</span>${creator && id !== c.organizer_id ? `<button class="b" data-a="corg" data-id="${esc(id)}" data-on="${isO ? '0' : '1'}">${isO ? 'Remove organizer' : 'Make organizer'}</button>` : ''}</span></div>`; }).join('')}</div>`;
  return h;
}

/* ---------- help, coach request, admin ---------- */
const FBT = ['Feedback', 'Report a problem', 'Ask a question'], STTXT = { new: 'Sent', answered: 'Answered', closed: 'Closed' };
async function loadHelp() {
  const [f, cr, cp] = await Promise.all([
    sb.from('feedback_messages').select('id,type,body,status,reply,attachments,created_at').eq('user_id', S.uid).order('created_at', { ascending: false }).limit(10),
    sb.from('change_requests').select('id,field,status').eq('user_id', S.uid).eq('field', 'coach').order('created_at', { ascending: false }).limit(5),
    sb.from('coach_profiles').select('specialties,languages,price_per_hour,verified').eq('user_id', S.uid).maybeSingle()
  ]);
  S.fb = f.data || []; S.myreq = cr.data || []; S.coach = cp.data || null; render();
}
const DELT = 'Delete my account', COACHT = 'Request coach access', FBF_EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp', 'application/pdf': 'pdf' };
function delForm() {
  return `<div class="card dwarn mt8"><b>This cannot be undone</b>
      <div class="m mt4">Your login and your personal data are erased: profile details, level history, friends, blacklist, alerts, chat messages, trophies and messages to the team.</div>
      <div class="m mt4">Games that were already played stay, so other players keep their history. You will appear in them as a name only, with no picture, level or profile link.</div>
      <div class="m mt4">Games coming up that you created are cancelled, and you leave the ones you joined.</div></div>
    <label class="l" for="dconf">Type DELETE to confirm</label><input id="dconf" maxlength="10" autocomplete="off" autocapitalize="characters">
    <div id="fbmsg" class="msg" role="alert"></div><button type="submit" class="big dng">Delete my account</button></form>` + (S.isAdmin ? `<button class="big mt12" data-a="tab" data-t="admin">Open the admin console</button>` : '');
}
function helpHtml() {
  const c = S.coach, rq = S.myreq || [], pend = rq.find(r => r.status === 'pending'), rej = rq[0] && rq[0].status === 'rejected', verified = !!(c && c.verified);
  const types = (verified || pend ? FBT : FBT.concat([COACHT])).concat([DELT]), ty = types.includes(S.fbt) ? S.fbt : FBT[0], isC = ty === COACHT, isD = ty === DELT, files = S.fbfiles || [];
  let h = '';
  if (verified) h += `<div class="card"><div class="row sp"><b>Coach</b><span class="tag">Verified</span></div><div class="mt8">${esc(c.specialties)}</div><div class="m">${c.languages ? esc(c.languages) + ' · ' : ''}${esc(Number(c.price_per_hour).toFixed(0))} € per hour</div></div>`;
  else if (pend) h += `<div class="card"><b>Coach request</b><div class="m mt4">Sent to the PLAYSELF team. You will get an alert with the answer.</div></div>`;
  h += `<form class="card" data-f="fb" novalidate><b>Contact the PLAYSELF team</b><div class="m mt4">Send feedback, report a problem, ask a question${verified || pend ? '' : ' or ask to be verified as a coach'}. Replies arrive in your alerts.</div>
    <label class="l" for="fbt">Type</label><select id="fbt">${types.map(x => `<option${x === ty ? ' selected' : ''}>${x}</option>`).join('')}</select>`;
  if (isC) h += `<div class="m mt8">Other players will see you as a coach on your profile once the team approves.${rej ? ' Your last request was not approved. You can send a new one.' : ''}</div>
    ${inp('csp', 'Specialties', 'text', 'maxlength="80" placeholder="For example: beginners, smash, juniors"')}${inp('clg', 'Languages (optional)', 'text', 'maxlength="60"')}${inp('cpr', 'Price per hour (€)', 'number', 'min="0" max="500" inputmode="decimal"')}`;
  if (isD) return h + delForm();
  h += `<label class="l" for="fbb">${isC ? 'Message (optional)' : 'Message'}</label><textarea id="fbb" rows="3" maxlength="500"></textarea>
    <div class="m mt8">Attachments (optional, up to 3): ${isC ? 'a coaching certificate or licence helps the team verify you. ' : 'a screenshot or document helps the team. '}JPG, PNG, WebP or PDF, 10 MB each. Only you and the PLAYSELF team can open them.</div>
    ${files.map((f, k) => `<div class="row sp prow"><span class="grow">📎 ${esc(f.name)}</span><button type="button" class="b" data-a="fbfrm" data-k="${k}">Remove</button></div>`).join('')}
    ${files.length < 3 ? `<label class="b filebtn mt8${S.fbup ? ' dis' : ''}">${S.fbup ? 'Uploading…' : 'Attach a file'}<input class="vh" type="file" accept="image/jpeg,image/png,image/webp,application/pdf" data-fbup="1"${S.fbup ? ' disabled' : ''}></label>` : ''}
    <div id="fbmsg" class="msg" role="alert"></div><button type="submit" class="big p">${isC ? 'Send coach request' : 'Send message'}</button>`;
  if (S.fb && S.fb.length) h += `<div class="m mt12">Your messages</div>` + S.fb.map(f => `<div class="prow"><div class="row sp"><span class="tag">${esc(f.type)}</span><span class="m">${esc(STTXT[f.status] || f.status)}</span></div><div class="mt4">${esc(f.body)}</div>${Array.isArray(f.attachments) && f.attachments.length ? `<div class="m mt4">📎 ${f.attachments.length} attached</div>` : ''}${f.reply ? `<div class="reply mt4"><b>PLAYSELF team:</b> ${esc(f.reply)}</div>` : ''}</div>`).join('');
  h += '</form>';
  if (S.isAdmin) h += `<button class="big mt12" data-a="tab" data-t="admin">Open the admin console</button>`;
  return h;
}
const FLD = { name: 'Name', age: 'Age', gender: 'Gender', birth_date: 'Birth date', coach: 'Coach verification' };
async function loadAdmin() {
  const [rq, fb, ms] = await Promise.all([
    sb.from('change_requests').select('id,user_id,field,old_value,new_value,extra,created_at').eq('status', 'pending').order('created_at', { ascending: true }).limit(50),
    sb.from('feedback_messages').select('id,user_id,type,body,status,reply,attachments,created_at').neq('status', 'closed').order('created_at', { ascending: false }).limit(50),
    sb.from('media_sources').select('id,handle,channel_id,title').order('id', { ascending: true })
  ]);
  if (rq.error || fb.error) { S.err = 'We could not load the admin console.'; S.adm = S.adm || { rq: [], fb: [] }; return render(); }
  const paths = []; (rq.data || []).forEach(r => ((r.extra && r.extra.files) || []).forEach(x => paths.push(x.path))); (fb.data || []).forEach(f => (Array.isArray(f.attachments) ? f.attachments : []).forEach(x => paths.push(x.path)));
  const urls = {}; if (paths.length) { const sg = await sb.storage.from('feedback-files').createSignedUrls(paths, 3600); (sg.data || []).forEach(x => { if (x.signedUrl && /^https:\/\//.test(x.signedUrl)) urls[x.path] = x.signedUrl; }); }
  S.adm = { rq: rq.data || [], fb: fb.data || [], urls, ms: ms.error ? [] : (ms.data || []) }; await loadIds(S.adm.rq.map(r => r.user_id).concat(S.adm.fb.map(f => f.user_id))); S.err = null; render();
}
function adminTab() {
  const back = `<button class="b" data-a="tab" data-t="profile">← Back</button>`, a = S.adm;
  if (!S.isAdmin) return `<div class="mt12">${back}</div><div class="card m">You do not have access to this page.</div>`;
  if (!a) return `<div class="mt12">${back}</div>${errEl() || '<p class="m center pad-s">Loading…</p>'}`;
  const val2 = r => r.field === 'coach' ? `${esc((r.extra && r.extra.specialties) || '')} · ${esc((r.extra && r.extra.languages) || '')} · ${esc((r.extra && r.extra.price) ?? '')} €/h` : `${esc(r.old_value || '–')} → <b>${esc(r.new_value)}</b>`;
  const fl = l => (Array.isArray(l) ? l : []).map(x => a.urls && a.urls[x.path] ? `<div class="mt4"><a class="flk" href="${esc(a.urls[x.path])}" target="_blank" rel="noopener noreferrer">📎 ${esc(x.name || 'file')}</a></div>` : `<div class="m mt4">📎 ${esc(x.name || 'file')} (not available)</div>`).join('');
  let h = `<div class="row sp mt12"><div class="t">Admin console</div>${back}</div>${errEl()}<div class="m mt14">Approvals waiting (${a.rq.length})</div>`;
  h += a.rq.map(r => `<div class="card"><div class="row sp"><b>${esc(nm(r.user_id))}</b><span class="tag">${esc(FLD[r.field] || r.field)}</span></div><div class="mt8">${val2(r)}</div>${r.extra && r.extra.note ? `<div class="mt4">${esc(r.extra.note)}</div>` : ''}${fl(r.extra && r.extra.files)}
    <div class="row mt8"><button class="b chip" aria-pressed="true" data-a="cdecide" data-id="${r.id}" data-ok="1">Approve</button><button class="b" data-a="cdecide" data-id="${r.id}" data-ok="0">Reject</button></div></div>`).join('') || '<div class="card m">Nothing waiting.</div>';
  h += `<div class="m mt14">Messages from players (${a.fb.length})</div>`;
  h += a.fb.map(f => `<div class="card"><div class="row sp"><b>${esc(nm(f.user_id))}</b><span class="tag">${esc(f.type)}</span></div><div class="mt8">${esc(f.body)}</div>${fl(f.attachments)}${f.reply ? `<div class="reply mt8"><b>Reply:</b> ${esc(f.reply)}</div>` : ''}
    ${S.replyId === f.id ? `<form data-f="fbreply" class="mt8" novalidate><textarea id="rtext" rows="3" maxlength="500" aria-label="Reply"></textarea>${msgEl()}<div class="row mt8"><button type="submit" class="b chip" aria-pressed="true">Send reply</button><button type="button" class="b" data-a="freplyno">Cancel</button></div></form>`
      : `<div class="row mt8"><button class="b" data-a="freply" data-id="${f.id}">Reply</button><button class="b" data-a="fclose" data-id="${f.id}">Close</button></div>`}</div>`).join('') || '<div class="card m">No open messages.</div>';
  const cl = S.clubs || [];
  h += `<div class="m mt14">Clubs list (${cl.length})</div><div class="m">Players choose their club from this list. They can also type another one.</div>` + cl.map(x => `<div class="card"><div class="row sp"><b class="grow">${esc(x.name)}</b><button class="b" data-a="clubrm" data-id="${x.id}">Remove</button></div></div>`).join('') +
    `<form data-f="clubadd" class="card" novalidate><label class="l" for="cbn">Add a club</label><input id="cbn" maxlength="60" autocomplete="off">${msgEl()}<button type="submit" class="b chip mt8" aria-pressed="true">Add club</button></form>`;
  h += `<div class="m mt14">Video channels (${a.ms.length})</div>` + a.ms.map(x => `<div class="card"><div class="row sp"><div class="grow"><b>${esc(x.title || (x.handle ? '@' + x.handle : 'Channel'))}</b><div class="m">${esc(x.handle ? '@' + x.handle : x.channel_id)}${x.channel_id ? '' : ' · not loaded yet'}</div></div><button class="b" data-a="mrm" data-id="${x.id}">Remove</button></div></div>`).join('') +
    `<form data-f="msrc" class="card" novalidate><label class="l" for="msi">Add a YouTube channel</label><input id="msi" maxlength="120" placeholder="youtube.com/@name" autocomplete="off">${msgEl()}<div class="row mt8"><button type="submit" class="b chip" aria-pressed="true">Add channel</button><button type="button" class="b" data-a="mrefresh">Refresh videos</button></div></form>`;
  return h;
}
/* ---------- auth flow ---------- */
function friendly(err) {
  const m = (err && err.message || '').toLowerCase();
  if (m.includes('invalid login')) return 'Email or password is incorrect.';
  if (m.includes('not confirmed')) return 'Please confirm your email first. Check your inbox.';
  if (m.includes('rate limit') || m.includes('too many')) return 'Too many attempts. Please wait a minute and try again.';
  if (m.includes('already registered')) return 'An account with this email already exists. Try logging in.';
  if (m.includes('password')) return 'That password is not accepted. Use at least 8 characters.';
  if (m.includes('failed to fetch') || m.includes('network')) return 'No connection. Please check your internet and try again.';
  return 'Something went wrong. Please try again.';
}
const okEmail = e => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 80;

async function loadProfile() {
  const { data: u } = await sb.auth.getUser();
  if (!u || !u.user) return go('entry', noteOnce());
  S.uid = u.user.id;
  const { data, error } = await sb.from('profiles').select('first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club,age,avatar_path').eq('id', S.uid).maybeSingle();
  if (error || !data) return go('error', { t: 'We could not load your profile.' });
  S.profile = data; signAv([S.uid]).then(ch => { if (ch) render(); });
  if (data.level === null) { S.ans = {}; S.step = 'q'; return go('level'); }
  const ad = await sb.rpc('is_admin'); S.isAdmin = ad.data === true;
  go('home'); startPoll(); loadGames('mine'); loadFeed(); loadChats(); openHash();
}

async function onAuth(ev, session) {
  if (ev === 'PASSWORD_RECOVERY') return go('recover');
  if (ev === 'TOKEN_REFRESHED' || ev === 'USER_UPDATED') return;
  if (session && session.user) {
    if (S.view === 'recover') return;
    if (S.uid === session.user.id && ['home', 'level'].includes(S.view)) return;
    return loadProfile();
  }
  S.uid = null; S.profile = null;
  if (['loading', 'home', 'level', 'error'].includes(S.view)) go('entry', noteOnce());
}
async function loadClubs() { const r = await sb.from('clubs').select('id,name').order('name', { ascending: true }).limit(2000); if (!r.error) { S.clubs = r.data || []; render(); } }
loadClubs();
sb.auth.onAuthStateChange((ev, session) => { setTimeout(() => onAuth(ev, session), 0); });  // never await supabase calls inside this callback

/* ---------- actions ---------- */
const actions = {
  toentry: () => go('entry'), tosignup: () => go('signup'), toforgot: () => go('forgot'),
  social: () => say(C.SOCIAL_LOGIN ? 'Redirecting…' : 'Google and Apple sign-in are not switched on yet. Please use your email for now.'),
  logout: async () => { stopChat(); if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = null; } S.pp = null; S.alOpen = false; S.unread = 0; S.notes = null; S.soc = null; S.sr = null; S.priv = null; S.pvd = null; S.isAdmin = false; S.adm = null; S.comps = null; S.comp = null; S.fb = null; S.coach = null; S.myreq = null; S.invs = []; S.invites = []; S.feed = null; S.chats = null; S.stats = null; S.troph = null; S.ptroph = null; S.pend = []; S.calD = null; await sb.auth.signOut(); S.uid = null; S.profile = null; S.tab = 'home'; S.mine = S.open = S.cur = null; S.pf = {}; S.flash = null; go('entry'); },
  tab: d => tab(d.t),
  alopen: () => { S.alOpen = true; loadNotes(); },
  alclose: () => { S.alOpen = false; render(); },
  corg: async d => {
    const c = S.comp && S.comp.c; if (!c || !isUuid(d.id)) return;
    busy(true); const { error } = await sb.rpc('set_competition_organizer', { p_cid: c.id, p_user: d.id, p_on: d.on === '1' }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = d.on === '1' ? 'Organizer added.' : 'Organizer removed.'; await loadComp(c.id);
  },
  cmove: async d => {
    const c = S.comp && S.comp.c; if (!c || !isUuid(d.id) || !['m', 'g'].includes(d.k)) return;
    const flat = compGroups(c, compItems(S.comp)).flatMap(g => g.items), i = flat.findIndex(x => x.k === d.k && x.id === d.id), j = i + Number(d.d);
    if (i < 0 || j < 0 || j >= flat.length || (!isListLayout(c) && flat[j].r !== flat[i].r)) return;
    [flat[i], flat[j]] = [flat[j], flat[i]]; await saveOrder(flat);
  },
  cflt: d => { if (d.v === 'all' || d.v === 'mine') { S.cflt = d.v; render(); } },
  cmatch: d => { if (!isUuid(d.id) || !S.comp) return; S.tab = 'cmatch'; S.cmid = d.id; S.err = null; S.flash = null; render(); window.scrollTo(0, 0); },
  flt: d => { if (d.v === 'all' || d.v === 'near') { S.flt = d.v; render(); } },
  avrm: async () => {
    if (S.avup) return; busy(true); const r = await sb.rpc('set_avatar', { p_path: null }); busy(false);
    if (r.error) { const m = document.getElementById('avmsg'); if (m) m.textContent = 'We could not remove the photo.'; return; }
    if (r.data) await sb.storage.from('avatars').remove([r.data]);
    S.profile.avatar_path = null; if (S.pf[S.uid]) S.pf[S.uid].avatar_path = null; if (S.avu) delete S.avu[S.uid]; S.flash = 'Photo removed.'; render();
  },
  gmore: async () => { S.gshow = (S.gshow || 10) + 10; const st = S.stats; if (st) await loadIds(st.hist.slice(0, S.gshow).flatMap(g => g.ps.map(p => p.user_id))); render(); },
  game: d => { stopChat(); S.guesting = false; S.tab = 'game'; S.from = d.from === 'open' ? 'open' : d.from === 'home' ? 'home' : d.from === 'profile' ? 'profile' : 'games'; S.cur = null; S.err = null; S.leaving = false; S.flash = null; S.repId = null; S.draft = ''; S.inviting = false; S.mode = null; S.sel = null; S.editing = false; S.cancelAsk = false; S.pend = []; render(); loadOne(d.id); },
  leaveask: () => { S.leaving = true; render(); },
  player: async d => {
    if (!isUuid(d.id)) return;
    stopChat(); if (S.tab !== 'player') S.prevTab = S.tab === 'game' ? (S.from || 'games') : S.tab;
    S.tab = 'player'; S.pv = d.id; S.pvd = null; S.pcoach = null; S.ptroph = null; S.err = null; S.flash = null; S.cb = null; render();
    sb.from('trophies').select('id,text').eq('user_id', d.id).order('id', { ascending: false }).then(t => { if (!t.error && S.pv === d.id) { S.ptroph = t.data || []; render(); } });
    if (!S.soc) loadSocial();
    const r = await sb.from('profiles').select('id,first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club,avatar_path').eq('id', d.id).maybeSingle();
    if (r.error || !r.data) { S.err = 'This player is not available.'; return render(); }
    S.pvd = r.data; S.pf[d.id] = Object.assign({}, S.pf[d.id] || {}, r.data); render(); signAv([d.id]).then(ch => { if (ch) render(); });
    const cpr = await sb.from('coach_profiles').select('specialties,price_per_hour,verified').eq('user_id', d.id).maybeSingle();
    if (!cpr.error && cpr.data && S.pv === d.id) { S.pcoach = cpr.data; render(); }
  },
  addf: async d => {
    if (!isUuid(d.id)) return; busy(true); const { error } = await sb.rpc('request_friend', { p_user: d.id }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    await afterSocial('Friend request sent.');
  },
  acceptf: async d => {
    if (!isUuid(d.id)) return; busy(true); const { error } = await sb.rpc('accept_friend', { requester: d.id }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    await afterSocial('You are now friends.');
  },
  unf: async d => { if (!isUuid(d.id)) return; await friendDel(d.id); await afterSocial(); },
  blockask: d => { S.cb = d.id; render(); },
  blockno: () => { S.cb = null; render(); },
  blockyes: async d => {
    if (!isUuid(d.id)) return; S.cb = null;
    const { error } = await sb.from('blacklist').insert({ user_id: S.uid, blocked_id: d.id });
    if (error && error.code !== '23505') { S.err = 'We could not block this player.'; return render(); }
    await friendDel(d.id); await afterSocial('Player blocked.');
  },
  unblock: async d => { if (!isUuid(d.id)) return; await sb.from('blacklist').delete().eq('user_id', S.uid).eq('blocked_id', d.id); await afterSocial('Player unblocked.'); },
  rmmedia: async d => {
    const r = await sb.rpc('remove_match_media', { p_id: Number(d.id) });
    if (r.error) { S.err = rpcErr(r.error); return render(); }
    if (typeof r.data === 'string') await sb.storage.from('match-media').remove([r.data]);
    S.flash = 'Removed.'; await loadOne(S.cur.id);
  },
  ytplay: d => { if (YTID.test(d.v || '')) { S.ytCur = d.v; render(); window.scrollTo(0, 0); } },
  ytclose: () => { S.ytCur = null; render(); },
  clubrm: async d => {
    const id = Number(d.id); if (!Number.isInteger(id)) return;
    busy(true); const { error } = await sb.rpc('admin_remove_club', { p_id: id }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    await loadClubs();
  },
  mrm: async d => {
    busy(true); const { error } = await sb.rpc('admin_remove_media_source', { p_id: Number(d.id) }); busy(false);
    if (error) { S.err = 'We could not remove this channel.'; return render(); }
    S.flash = 'Channel removed.'; S.ytAsked = false; await loadAdmin();
  },
  mrefresh: async () => {
    busy(true); const f = await sb.functions.invoke('media-refresh', { body: { force: true } }); busy(false);
    S.flash = f.error ? 'The refresh did not work. Try again later.' : f.data && f.data.refreshed ? `Refreshed. ${f.data.added} new video${f.data.added === 1 ? '' : 's'}${f.data.failed ? ', ' + f.data.failed + ' channel(s) could not be read' : ''}.` : 'Nothing to refresh.';
    await loadAdmin();
  },
  share: async () => {
    const g = S.cur; if (!g) return; const url = gameLink(g);
    if (navigator.share) { try { await navigator.share({ title: 'PLAYSELF game', text: 'Join my padel game on PLAYSELF', url }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(url); S.flash = 'Link copied.'; } catch (e) { S.flash = url; }
    render();
  },
  ics: () => { if (S.cur) { const v = ALARMS.some(a => a[0] === val('alm')) ? val('alm') : '0'; downloadIcs(S.cur, v); saveAlarm(v, true); } },
  swapmode: () => { S.mode = 'swap'; S.sel = null; render(); },
  rmmode: () => { S.mode = 'remove'; S.sel = null; render(); },
  modeoff: () => { S.mode = null; S.sel = null; render(); },
  pick: async d => {
    if (!isUuid(d.id) || !S.cur) return;
    if (S.mode === 'remove') {
      busy(true); const { error } = await sb.rpc('propose_change', { mid: S.cur.id, p_type: 'remove', p_data: { user: d.id } }); busy(false);
      S.mode = null; S.sel = null; if (error) { S.err = rpcErr(error); return render(); }
      S.flash = 'Sent. The other players have to approve the removal.'; return loadOne(S.cur.id);
    }
    if (S.mode === 'swap') {
      if (!S.sel) { S.sel = d.id; return render(); }
      if (S.sel === d.id) { S.sel = null; return render(); }
      const a = S.sel; busy(true); const { error } = await sb.rpc('propose_change', { mid: S.cur.id, p_type: 'swap', p_data: { a, b: d.id } }); busy(false);
      S.mode = null; S.sel = null; if (error) { S.err = rpcErr(error); return render(); }
      S.flash = 'Sent. The other team has to approve the change.'; await loadOne(S.cur.id);
    }
  },
  editopen: () => { S.editing = true; S.cancelAsk = false; render(); },
  editclose: () => { S.editing = false; render(); },
  cancelask: () => { S.cancelAsk = true; render(); },
  cancelno: () => { S.cancelAsk = false; render(); },
  cancelyes: async () => {
    busy(true); const { error } = await sb.rpc('cancel_match', { mid: S.cur.id }); busy(false); S.cancelAsk = false;
    if (error) { S.err = rpcErr(error); return render(); }
    S.mine = null; S.open = null; S.flash = 'Game cancelled. The players were told.'; await loadOne(S.cur.id);
  },
  chatopen: d => { if (!isUuid(d.id)) return; stopChat(); S.tab = 'game'; S.from = 'games'; S.cur = null; S.err = null; S.flash = null; S.mode = null; render(); loadOne(d.id); },
  like: async d => {
    if (!isUuid(d.id)) return; const g = (S.feed || []).find(x => x.id === d.id); if (!g) return;
    const has = (g.match_likes || []).some(l => l.user_id === S.uid);
    const r = has ? await sb.from('match_likes').delete().eq('match_id', d.id).eq('user_id', S.uid) : await sb.from('match_likes').insert({ match_id: d.id, user_id: S.uid });
    if (r.error && r.error.code !== '23505') { S.err = 'We could not save your like.'; return render(); }
    g.match_likes = has ? g.match_likes.filter(l => l.user_id !== S.uid) : (g.match_likes || []).concat([{ user_id: S.uid }]); render();
  },
  calprev: () => { const m = S.calM || new Date(); S.calM = new Date(m.getFullYear(), m.getMonth() - 1, 1); render(); },
  calnext: () => { const m = S.calM || new Date(); S.calM = new Date(m.getFullYear(), m.getMonth() + 1, 1); render(); },
  calday: d => { if (/^\d{4}-\d{2}-\d{2}$/.test(d.k || '')) { S.calD = d.k; render(); } },
  crange: d => { if (RANGES.some(x => x[0] === d.v)) { S.crange = d.v; render(); } },
  ppanel: d => { if (['edit', 'friends', 'fb', 'trophies'].includes(d.v)) { S.pp = S.pp === d.v ? null : d.v; render(); } },
  prole: d => { if (['all', 'coach', 'org'].includes(d.v)) { S.prole = d.v; S.sr = null; render(); } },
  comp: d => { if (!isUuid(d.id)) return; stopChat(); S.tab = 'comp'; S.comp = null; S.compEdit = null; S.cmDel = null; S.cdel = false; S.err = null; S.flash = null; render(); loadComp(d.id); if (!S.soc) loadSocial(); },
  cedit: d => { S.compEdit = d.id; S.cmDel = null; render(); },
  ceditno: () => { S.compEdit = null; render(); },
  cmdel: d => { S.cmDel = d.id; S.compEdit = null; render(); },
  cmdelno: () => { S.cmDel = null; render(); },
  cmdelyes: async d => {
    if (!isUuid(d.id)) return; busy(true); const { error } = await sb.rpc('remove_competition_match', { cmid: d.id }); busy(false); S.cmDel = null;
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = 'Match removed.'; await loadComp(S.comp.c.id);
  },
  cdelask: () => { S.cdel = true; render(); },
  cdelno: () => { S.cdel = false; render(); },
  cdelyes: async () => {
    busy(true); const { error } = await sb.rpc('delete_competition', { cid: S.comp.c.id }); busy(false); S.cdel = false;
    if (error) { S.err = rpcErr(error); return render(); }
    S.comps = null; tab('compete'); S.flash = 'Competition deleted.'; render();
  },
  cdecide: async d => {
    busy(true); const { error } = await sb.rpc('decide_change_request', { rid: Number(d.id), p_ok: d.ok === '1' }); busy(false);
    if (error) { S.err = 'We could not save the decision. It may already be decided.'; await loadAdmin(); return; }
    S.flash = d.ok === '1' ? 'Approved.' : 'Rejected.'; await loadAdmin();
  },
  freply: d => { S.replyId = Number(d.id); render(); },
  freplyno: () => { S.replyId = null; render(); },
  fclose: async d => {
    busy(true); const { error } = await sb.rpc('admin_feedback', { fid: Number(d.id), p_reply: null, p_status: 'closed' }); busy(false);
    if (error) { S.err = 'We could not close this message.'; return render(); }
    S.flash = 'Closed.'; await loadAdmin();
  },
  guestopen: () => { S.guesting = true; render(); },
  guestclose: () => { S.guesting = false; render(); },
  rmguest: async d => {
    if (!isUuid(d.id) || !S.cur) return; busy(true); const { error } = await sb.rpc('remove_guest', { mid: S.cur.id, gid: d.id }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = 'Guest removed.'; await loadOne(S.cur.id);
  },
  inviteopen: () => { S.inviting = true; render(); },
  inviteclose: () => { S.inviting = false; render(); },
  invite: async d => {
    if (!isUuid(d.id)) return; busy(true); const { error } = await sb.rpc('invite_to_match', { mid: S.cur.id, p_user: d.id }); busy(false);
    S.inviting = false;
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = 'Invitation sent.'; await loadOne(S.cur.id);
  },
  respond: async d => {
    busy(true); const { error } = await sb.rpc('respond_invite', { mid: d.id, p_ok: d.ok === '1' }); busy(false);
    if (error) { S.err = rpcErr(error); await loadOne(d.id, true); return; }
    if (d.ok === '1') { S.flash = 'You joined the game.'; S.mine = null; await loadOne(d.id); } else { S.mine = null; tab('games'); S.flash = 'Invitation declined.'; render(); }
  },
  notefriend: async d => { await sb.from('notifications').update({ read: true }).eq('id', Number(d.n)); tab('profile'); },
  decide: async d => {
    busy(true); const { error } = await sb.rpc('decide_proposal', { pid: Number(d.id), p_ok: d.ok === '1' }); busy(false);
    if (error) { S.err = rpcErr(error); await loadOne(S.cur.id, true); return; }
    S.flash = !d.ty || d.ty === 'score' ? (d.ok === '1' ? 'Result approved.' : 'Result rejected.') : (d.ok === '1' ? 'Approved.' : 'Rejected.'); S.mine = null; await loadOne(S.cur.id);
  },
  rep: d => { S.repId = Number(d.id); paintChat(); },
  repno: () => { S.repId = null; paintChat(); },
  repyes: async d => {
    const { error } = await sb.rpc('report_message', { mid: Number(d.id) }); S.repId = null;
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = 'Player reported. They can no longer write in this chat.'; await loadOne(S.cur.id);
  },
  readall: async () => { await sb.from('notifications').update({ read: true }).eq('read', false); loadNotes(); },
  notedel: async d => { await sb.from('notifications').delete().eq('id', Number(d.n)); loadNotes(); },
  notegame: async d => { await sb.from('notifications').update({ read: true }).eq('id', Number(d.n)); S.alOpen = false; S.tab = 'game'; S.from = 'games'; S.cur = null; S.err = null; S.flash = null; render(); loadOne(d.id); },
  leavecancel: () => { S.leaving = false; render(); },
  join: async d => {
    busy(true); const { error } = await sb.rpc('join_open_match', { mid: d.id }); busy(false);
    if (error) { S.err = rpcErr(error); return render(); }
    S.flash = 'You joined the game.'; S.mine = null; await loadOne(d.id);
  },
  leave: async d => {
    busy(true); const { error } = await sb.rpc('leave_match', { mid: d.id }); busy(false);
    S.leaving = false;
    if (error) { S.err = rpcErr(error); return render(); }
    S.mine = null; S.open = null; tab('games'); S.flash = 'You left the game.'; render();
  },
  ans: d => { keepText(); if (['played', 'classes', 'pro', 'club', 'tour'].includes(d.k)) S.ans[d.k] = d.v; render(); },
  calc: () => { keepText(); if (!['played', 'classes', 'pro', 'club', 'tour'].every(k => S.ans[k])) return say('Answer every question to continue.'); S.step = 'result'; render(); },
  lvback: () => { S.step = 'q'; render(); },
  lvok: async () => {
    busy(true);
    const a = { ...S.ans };
    const payload = { played: a.played, classes: a.classes, pro: a.pro, club: a.club, tour: a.tour };
    if (a.cw) payload.cw = String(a.cw).slice(0, 60);
    if (a.cn) payload.cn = String(a.cn).slice(0, 60);
    const { error } = await sb.rpc('submit_level_answers', { a: payload });
    busy(false);
    if (error && !String(error.message).includes('level already set')) return say('We could not save your level. Please try again.');
    S.step = 'q'; loadProfile();
  }
};
function keepText() { ['cw', 'cn'].forEach(k => { const e = document.getElementById(k); if (e) S.ans[k] = e.value.trim().slice(0, 60); }); }

const forms = {
  clubadd: async () => {
    const n = val('cbn'); if (n.length < 2 || n.length > 60) return say('Write the club name (2 to 60 characters).');
    busy(true); const { error } = await sb.rpc('admin_add_club', { p_name: n }); busy(false);
    if (error) return say(rpcErr(error));
    say('Club added.', true); await loadClubs();
  },
  msrc: async () => {
    const t = val('msi'); let handle = null, channel = null;
    try {
      let x = t;
      if (/^https?:\/\//i.test(x)) { const u = new URL(x); if (!/^(www\.|m\.)?youtube\.com$/i.test(u.hostname)) return say('Use a youtube.com channel link.'); x = u.pathname; }
      const c = /(?:^|\/channel\/)(UC[A-Za-z0-9_-]{22})(?:$|\/)/.exec(x), h = /@([A-Za-z0-9._-]{3,30})/.exec(x) || (/^[A-Za-z0-9._-]{3,30}$/.test(x) && !c ? [null, x] : null);
      if (c) channel = c[1]; else if (h) handle = h[1]; else return say('Paste a channel link such as youtube.com/@name.');
    } catch (e) { return say('Paste a channel link such as youtube.com/@name.'); }
    busy(true); const { error } = await sb.rpc('admin_add_media_source', { p_handle: handle, p_channel: channel }); busy(false);
    if (error) return say(/already/.test(error.message) ? 'This channel is already in the list.' : /too many/.test(error.message) ? 'The list is full (30 channels).' : 'We could not add this channel.');
    S.flash = 'Channel added. Use Refresh videos to load its videos.'; await loadAdmin();
  },
  editgame: async () => {
    const g = S.cur; if (!g) return;
    const start = new Date(document.getElementById('ed').value), dur = parseInt(val('edu'), 10), pl = val('epl'), co = val('eco'), ci = val('eci'), en = val('een'), li = val('eli');
    if (isNaN(start)) return say('Choose the date and time.');
    if (start <= new Date()) return say('The game must start in the future.');
    if (!pl || pl.length > 80) return say('Enter where you play.');
    if (co.length > 30 || ci.length > 40 || en.length > 60) return say('One of the fields is too long.');
    if (li && !/^https?:\/\//i.test(li)) return say('The link must start with http:// or https://');
    if (!Number.isInteger(dur) || dur < 30 || dur > 240) return say('Check the duration.');
    busy(true);
    const { error } = await sb.rpc('edit_match', { mid: g.id, p_starts: start.toISOString(), p_ends: new Date(start.getTime() + dur * 60000).toISOString(), p_location: pl, p_link: li, p_open: document.getElementById('eop').checked, p_event_type: val('eet'), p_event_name: en, p_gender: val('ege'), p_court: co, p_city: ci });
    if (!error) { const cp = val('ecp'); if ((cp || '') !== (g.competition_id || '')) await sb.rpc('set_match_competition', { p_match: g.id, p_comp: isUuid(cp) ? cp : null }); }
    busy(false);
    if (error) return say(rpcErr(error));
    S.editing = false; S.mine = null; S.open = null; S.flash = 'Game updated. The players were told.'; await loadOne(g.id);
  },
  chpw: async () => {
    const e = document.getElementById('pwmsg'), set = (t, ok) => { if (e) { e.textContent = t; e.className = 'msg' + (ok ? ' ok' : ''); } };
    const a = document.getElementById('cpw0').value, b = document.getElementById('cpw1').value, c = document.getElementById('cpw2').value;
    if (!a || !b) return set('Fill in all the fields.');
    if (b.length < 8) return set('Password must have at least 8 characters.');
    if (b !== c) return set('The new passwords do not match.');
    if (b === a) return set('Choose a different password from the current one.');
    busy(true);
    const u = await sb.auth.getUser(), email = u.data && u.data.user && u.data.user.email;
    const re = email ? await sb.auth.signInWithPassword({ email, password: a }) : { error: true };
    if (re.error) { busy(false); return set('The current password is not right.'); }
    const up = await sb.auth.updateUser({ password: b }); busy(false);
    if (up.error) return set(friendly(up.error));
    ['cpw0', 'cpw1', 'cpw2'].forEach(id => { const x = document.getElementById(id); if (x) x.value = ''; });
    set('Password changed.', true);
  },
  psearch: async () => {
    const raw = val('pq'), q = raw.replace(/[^\p{L}\p{N} '-]/gu, '').trim(), e = document.getElementById('pqerr');
    S.qtext = raw; if (S.prole === 'all' && q.length < 2) { e.textContent = 'Type at least 2 letters.'; return; }
    e.textContent = '';
    let ids = null;
    if (S.prole === 'coach') { const c = await sb.from('coach_profiles').select('user_id').eq('verified', true).limit(200); if (c.error) { e.textContent = 'Search failed. Please try again.'; return; } ids = (c.data || []).map(x => x.user_id).filter(isUuid); }
    if (S.prole === 'org') { const o = await sb.from('organizer_stats').select('user_id').gt('events_count', 0).limit(200); if (o.error) { e.textContent = 'Search failed. Please try again.'; return; } ids = (o.data || []).map(x => x.user_id).filter(isUuid); }
    if (ids && !ids.length) { S.sr = []; return render(); }
    let qb = sb.from('profiles').select('id,first_name,last_name,level,city,plays_at').neq('id', S.uid).is('deleted_at', null).is('guest_of', null).limit(20);
    if (ids) qb = qb.in('id', ids);
    if (q.length >= 2) qb = qb.or(`first_name.ilike.*${q}*,last_name.ilike.*${q}*,city.ilike.*${q}*,plays_at.ilike.*${q}*,club.ilike.*${q}*`);
    const r = await qb;
    if (r.error) { e.textContent = 'Search failed. Please try again.'; return; }
    (r.data || []).forEach(x => { S.pf[x.id] = Object.assign({}, S.pf[x.id] || {}, x); }); S.sr = (r.data || []).map(x => x.id); render();
  },
  pedit: async () => {
    const v = { bio: val('pbio'), hand: val('phand') || null, side: val('pside') || null, nationality: val('pnat'), club: clubVal('pclub'), plays_at: clubVal('pplays'), city: val('pcity'), country: val('pcountry') };
    const e = document.getElementById('pemsg'); e.className = 'msg';
    if (v.bio.length > 240 || v.nationality.length > 30 || v.club.length > 60) { e.textContent = 'One of the fields is too long.'; return; }
    if (!v.plays_at || v.plays_at.length > 60 || !v.city || v.city.length > 40 || v.country.length < 2 || v.country.length > 40) { e.textContent = 'Fill in where you play, your city and your country.'; return; }
    busy(true); const { error } = await sb.from('profiles').update(v).eq('id', S.uid); busy(false);
    if (error) { e.textContent = 'We could not save your profile. Please try again.'; return; }
    await refreshProfile(); S.oth = {}; S.flash = 'Profile saved.'; render();
  },
  pname: async () => {
    const f = val('pfn'), l = val('pln'), m = document.getElementById('pamsg'); m.className = 'msg';
    if (!f || /\s/.test(f) || f.length > 30 || !l || l.length > 30) { m.textContent = 'Enter a one-word first name and a last name.'; return; }
    if (f === S.profile.first_name && l === S.profile.last_name) { m.textContent = 'That is already your name.'; return; }
    await changeField('name', f + ' ' + l);
  },
  page: async () => {
    const a = parseInt(val('pag'), 10), m = document.getElementById('pamsg'); m.className = 'msg';
    if (!(a >= 13 && a <= 99)) { m.textContent = 'Age must be between 13 and 99.'; return; }
    if (a === S.profile.age) { m.textContent = 'That is already your age.'; return; }
    await changeField('age', String(a));
  },
  pgender: async () => { const g = val('pge'); if (!['female', 'male', 'non_binary', 'prefer_not_to_say'].includes(g)) return; await changeField('gender', g); },
  compnew: async () => {
    const name = val('cn'), kind = val('ck'), ids = [...document.querySelectorAll('input.cf:checked')].map(e => e.dataset.id).filter(isUuid), total = ids.length + 1;
    if (!name || name.length > 40) return say('Enter a name of up to 40 characters.');
    if (!CK[kind]) return say('Choose the type.');
    if (total < 4) return say('Choose at least 3 friends. With you, that makes 4 players.');
    if (total > 32) return say('A competition can have up to 32 players.');
    if (kind === 'tournament' && total % 2) return say('Tournaments need an even number of players, counting you.');
    busy(true); const { data, error } = await sb.rpc('create_competition', { p_kind: kind, p_format: kind, p_name: name, p_players: ids }); busy(false);
    if (error) return say(rpcErr(error));
    S.comps = null; S.tab = 'comp'; S.comp = null; S.flash = 'Competition created.'; render(); loadComp(data);
  },
  cadd: async () => {
    const e = document.getElementById('camsg'), c = S.comp.c, a = [val('ca1'), val('ca2')].filter(Boolean), b = [val('cb1'), val('cb2')].filter(Boolean);
    let round;
    if (isListLayout(c)) round = 'Match';
    else if (c.kind === 'tournament') { round = val('cr'); if (!KO.includes(round)) return void (e.textContent = 'Choose the round.'); }
    else { const n = parseInt(val('cr'), 10); if (!(n >= 1 && n <= 30)) return void (e.textContent = 'Round number from 1 to 30.'); round = 'Round ' + n; }
    if (!a.length || a.length !== b.length) { e.textContent = 'Each team needs the same number of players, one or two.'; return; }
    if (new Set(a.concat(b)).size !== a.length * 2 || !a.concat(b).every(isUuid)) { e.textContent = 'A player cannot be in both teams or twice in one team.'; return; }
    busy(true); const { error } = await sb.rpc('add_competition_match', { cid: c.id, p_stage: STAGE[c.kind], p_round: round, a, b }); busy(false);
    if (error) { e.textContent = rpcErr(error); return; }
    S.flash = 'Match added.'; await loadComp(c.id);
  },
  compedit: async () => {
    const e = document.getElementById('cemsg'), c = S.comp && S.comp.c; if (!c || !e) return;
    const name = val('cen'), lay = c.kind === 'tournament' ? 'rounds' : val('cel');
    if (!name || name.length > 40) { e.textContent = 'The name must have 1 to 40 characters.'; return; }
    if (!['rounds', 'list'].includes(lay)) { e.textContent = 'Choose how the games are shown.'; return; }
    busy(true); const { error } = await sb.rpc('edit_competition', { p_cid: c.id, p_name: name, p_layout: lay }); busy(false);
    if (error) { e.textContent = rpcErr(error); return; }
    S.flash = 'Competition saved.'; await loadComp(c.id);
  },
  cpadd: async () => {
    const e = document.getElementById('cpmsg'), c = S.comp && S.comp.c, id = val('cpp'); if (!c || !e) return;
    if (!isUuid(id)) { e.textContent = 'Choose a friend.'; return; }
    busy(true); const { error } = await sb.rpc('add_competition_player', { p_cid: c.id, p_user: id }); busy(false);
    if (error) { e.textContent = rpcErr(error); return; }
    S.flash = 'Player added.'; await loadComp(c.id);
  },
  cscore: async () => {
    const sets = [];
    for (const n of [1, 2, 3]) {
      const a = document.getElementById('s' + n + 'a').value.trim(), b = document.getElementById('s' + n + 'b').value.trim();
      if (!a && !b) continue;
      const x = Number(a), y = Number(b);
      if (a === '' || b === '' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > 7 || y < 0 || y > 7 || x === y) return say(`Check set ${n}: scores from 0 to 7, and a set cannot be tied.`);
      sets.push([x, y]);
    }
    if (!sets.length) return say('Enter the result.');
    if (sets.filter(s => s[0] > s[1]).length * 2 === sets.length) return say('The sets cannot be level. One team must win more sets.');
    busy(true); const { error } = await sb.rpc('set_competition_result', { cmid: S.compEdit, p_sets: sets }); busy(false);
    if (error) return say(rpcErr(error));
    S.compEdit = null; S.flash = 'Result saved.'; await loadComp(S.comp.c.id);
  },
  fb: async () => {
    if (val('fbt') === DELT) {
      const e2 = document.getElementById('fbmsg'); if (val('dconf') !== 'DELETE') { e2.textContent = 'Type DELETE in capital letters to confirm.'; return; }
      busy(true); const r = await sb.functions.invoke('delete-account', { body: { confirm: 'DELETE' } }); busy(false);
      if (r.error || !r.data || !r.data.ok) {
        let code = ''; try { const j = r.error && r.error.context && await r.error.context.json(); code = j && j.error || ''; } catch (x) { /* ignore */ }
        e2.textContent = code === 'admin' ? 'Admin accounts cannot be deleted here.' : 'We could not delete your account. Please try again.'; return;
      }
      await actions.logout(); go('entry', { t: 'Your account was deleted. Thank you for playing.', ok: true }); return;
    }
    const e = document.getElementById('fbmsg'), ty = val('fbt'), body = val('fbb'), files = (S.fbfiles || []).map(f => ({ path: f.path, name: f.name }));
    if (S.fbup) { e.textContent = 'Wait for the file to finish uploading.'; return; }
    if (body.length > 500) { e.textContent = 'Messages can have up to 500 characters.'; return; }
    if (ty === COACHT) {
      const sp = val('csp'), lg = val('clg'), pr = Number(val('cpr'));
      if (!sp || sp.length > 80) { e.textContent = 'Write your specialties in up to 80 characters.'; return; }
      if (lg.length > 60) { e.textContent = 'The languages are too long.'; return; }
      if (val('cpr') === '' || !(pr >= 0 && pr <= 500)) { e.textContent = 'The price must be between 0 and 500.'; return; }
      busy(true); const { error } = await sb.rpc('request_coach', { p_spec: sp, p_lang: lg, p_price: pr, p_note: body, p_files: files }); busy(false);
      if (error) { e.textContent = rpcErr(error); return; }
      S.fbfiles = []; S.fbt = null; S.flash = 'Request sent to the PLAYSELF team.'; await loadHelp(); return;
    }
    if (!FBT.includes(ty) || !body) { e.textContent = 'Write your message first.'; return; }
    busy(true); const { error } = await sb.rpc('send_feedback', { p_type: ty, p_body: body, p_files: files }); busy(false);
    if (error) { e.textContent = rpcErr(error); return; }
    S.fbfiles = []; S.flash = 'Message sent. Thank you.'; await loadHelp();
  },
  fbfrm: async d => {
    const k = Number(d.k), f = (S.fbfiles || [])[k]; if (!f) return;
    S.fbfiles.splice(k, 1); render(); sb.storage.from('feedback-files').remove([f.path]);
  },
  addguest: async () => {
    const name = val('gname').replace(/\s+/g, ' ').trim(), spot = val('gspot').split('-');
    if (!name) return say('Write the guest’s name.'); if (name.length > 30) return say('The name can have up to 30 characters.');
    if (spot.length !== 2 || !['1', '2'].includes(spot[0]) || !['left', 'right'].includes(spot[1])) return say('Choose a spot.');
    busy(true); const { error } = await sb.rpc('add_guest', { mid: S.cur.id, p_name: name, p_team: Number(spot[0]), p_side: spot[1] }); busy(false);
    if (error) return say(rpcErr(error));
    S.guesting = false; S.flash = 'Guest added.'; await loadOne(S.cur.id);
  },
  fbreply: async () => {
    const text = val('rtext'); if (!text) return say('Write a reply.'); if (text.length > 500) return say('Replies can have up to 500 characters.');
    busy(true); const { error } = await sb.rpc('admin_feedback', { fid: S.replyId, p_reply: text, p_status: 'answered' }); busy(false);
    if (error) return say('We could not send the reply.');
    S.replyId = null; S.flash = 'Reply sent.'; await loadAdmin();
  },
  score: async () => {
    const sets = [];
    for (const n of [1, 2, 3]) {
      const a = document.getElementById('s' + n + 'a').value.trim(), b = document.getElementById('s' + n + 'b').value.trim();
      if (!a && !b) continue;
      const x = Number(a), y = Number(b);
      if (a === '' || b === '' || !Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x > 7 || y < 0 || y > 7 || x === y) return say(`Check set ${n}: scores from 0 to 7, and a set cannot be tied.`);
      sets.push([x, y]);
    }
    if (!sets.length) return say('Enter the result.');
    const w1 = sets.filter(s => s[0] > s[1]).length; if (w1 * 2 === sets.length) return say('The sets cannot be level. One team must win more sets.');
    busy(true); const { error } = await sb.rpc('propose_change', { mid: S.cur.id, p_type: 'score', p_data: { sets } }); busy(false);
    if (error) return say(rpcErr(error));
    S.flash = 'Result sent. The other team has to approve it.'; await loadOne(S.cur.id);
  },
  chat: async () => {
    const i = document.getElementById('cmsg'), body = i.value.trim(), e = document.getElementById('cmsgerr');
    if (!body) return;
    if (body.length > 300) { e.textContent = 'Messages can have up to 300 characters.'; return; }
    e.textContent = ''; i.disabled = true;
    const { error } = await sb.from('match_messages').insert({ match_id: S.cur.id, user_id: S.uid, body });
    i.disabled = false;
    if (error) { e.textContent = 'You cannot send messages in this chat.'; return; }
    i.value = ''; S.draft = ''; i.focus(); await pollChatNow();
  },
  newgame: async () => {
    const d = document.getElementById('nd').value, dur = parseInt(val('ndu'), 10), start = new Date(d);
    const pl = val('npl'), co = val('nco'), ci = val('nci'), en = val('nen'), li = val('nli'), pos = val('npo').split('-');
    if (!d || isNaN(start)) return say('Choose the date and time.');
    if (start <= new Date()) return say('The game must start in the future.');
    if (!pl || pl.length > 80) return say('Enter where you play.');
    if (co.length > 30 || ci.length > 40 || en.length > 60) return say('One of the fields is too long.');
    if (li && !/^https?:\/\//i.test(li)) return say('The link must start with http:// or https://');
    if (!['friendly', 'competitive'].includes(val('nt')) || ![60, 90, 120].includes(dur)) return say('Check the game type and duration.');
    busy(true);
    const { data: newId, error } = await sb.rpc('create_match', {
      p_type: val('nt'), p_starts: start.toISOString(), p_ends: new Date(start.getTime() + dur * 60000).toISOString(),
      p_location: pl, p_link: li, p_open: document.getElementById('nop').checked,
      p_slots: [{ user_id: S.uid, team: Number(pos[0]), side: pos[1] }],
      p_event_type: val('net'), p_event_name: en, p_gender: val('nge'), p_court: co, p_city: ci
    });
    if (!error && isUuid(val('ncp')) && isUuid(newId)) await sb.rpc('set_match_competition', { p_match: newId, p_comp: val('ncp') });
    busy(false);
    if (error) return say(rpcErr(error));
    S.mine = null; S.open = null; tab('games'); S.flash = 'Game created.'; render();
  },
  login: async () => {
    const email = val('em'), pw = document.getElementById('pw').value;
    if (!okEmail(email) || !pw) return say('Enter your email and password.');
    busy(true);
    const { error } = await sb.auth.signInWithPassword({ email, password: pw });
    busy(false);
    if (error) say(friendly(error));            // on success the auth listener moves on
  },
  signup: async () => {
    const f = val('f'), l = val('l'), ag = parseInt(val('ag'), 10), ge = val('ge'), e = val('e'), ph = val('ph'), co = val('co'), ci = val('ci'), cl = clubVal('cl');
    const pw = document.getElementById('p1').value;
    if (!f || f.length > 30 || !l || l.length > 30) return say('Enter your first and last name.');
    if (!(ag >= 13 && ag <= 99)) return say('Age must be between 13 and 99.');
    if (!ge) return say('Select your gender.');
    if (!okEmail(e)) return say('Enter a valid email.');
    if (!/^\+?[0-9 ()-]{6,20}$/.test(ph)) return say('Enter a valid phone number, for example +351 912 345 678.');
    if (co.length < 2 || ci.length < 1) return say('Enter your country and city.');
    if (pw.length < 8) return say('Password must have at least 8 characters.');
    busy(true);
    const { data, error } = await sb.auth.signUp({
      email: e, password: pw,
      options: { emailRedirectTo: here(), data: { first_name: f, last_name: l, age: String(ag), gender: ge, phone: ph, country: co, city: ci, plays_at: cl || 'No club yet' } }
    });
    busy(false);
    if (error) return say(friendly(error));
    if (!data.session) go('entry', { t: 'Account created. Check your email to confirm it, then log in.', ok: true });
  },
  forgot: async () => {
    const email = val('em');
    if (!okEmail(email)) return say('Enter a valid email.');
    busy(true);
    await sb.auth.resetPasswordForEmail(email, { redirectTo: here() });
    busy(false);
    say('If that email has an account, a reset link is on its way.', true);
  },
  recover: async () => {
    const a = document.getElementById('p1').value, b = document.getElementById('p2').value;
    if (a.length < 8) return say('Password must have at least 8 characters.');
    if (a !== b) return say('The two passwords are not the same.');
    busy(true);
    const { error } = await sb.auth.updateUser({ password: a });
    busy(false);
    if (error) return say(friendly(error));
    history.replaceState(null, '', here());
    loadProfile();
  }
};

document.addEventListener('click', e => {
  const t = e.target.closest('[data-a]');
  if (!t || S.busy) return;
  const fn = actions[t.dataset.a];
  if (fn) fn(t.dataset);
});
async function moveToRound(sel) {
  const c = S.comp && S.comp.c, id = sel.dataset.id, k = sel.dataset.k, r = sel.value; if (!c || !isUuid(id) || !['m', 'g'].includes(k) || !r || r.length > 30) return;
  const flat = compGroups(c, compItems(S.comp)).flatMap(g => g.items), i = flat.findIndex(x => x.k === k && x.id === id); if (i < 0 || flat[i].r === r) return;
  const it = flat.splice(i, 1)[0]; it.r = r;
  let last = -1; flat.forEach((x, n) => { if (x.r === r) last = n; });
  flat.splice(last < 0 ? flat.length : last + 1, 0, it); await saveOrder(flat);
}
async function uploadAvatar(input) {
  const f = input.files && input.files[0]; input.value = ''; if (!f || S.avup) return;
  const m = document.getElementById('avmsg'), say2 = t => { if (m) m.textContent = t; };
  const ext = AV_EXT[f.type]; if (!ext) return say2('Use a JPG, PNG or WebP picture.');
  if (f.size > 10 * 1048576) return say2('That picture is too big. The limit is 10 MB.');
  S.avup = true; render();
  try {
    const bmp = await createImageBitmap(f), side = Math.min(bmp.width, bmp.height), cv = document.createElement('canvas'); cv.width = cv.height = 320;
    cv.getContext('2d').drawImage(bmp, (bmp.width - side) / 2, (bmp.height - side) / 2, side, side, 0, 0, 320, 320);
    const blob = await new Promise(res => cv.toBlob(res, 'image/jpeg', 0.85)); if (!blob) throw new Error('encode');
    const path = `${S.uid}/${crypto.randomUUID()}.jpg`, up = await sb.storage.from('avatars').upload(path, blob, { contentType: 'image/jpeg', upsert: false });
    if (up.error) throw up.error;
    const r = await sb.rpc('set_avatar', { p_path: path });
    if (r.error) { await sb.storage.from('avatars').remove([path]); throw r.error; }
    if (r.data && r.data !== path) await sb.storage.from('avatars').remove([r.data]);
    S.profile.avatar_path = path; if (S.pf[S.uid]) S.pf[S.uid].avatar_path = path; if (S.avu) delete S.avu[S.uid];
    await signAv([S.uid]); S.avup = false; S.flash = 'Photo updated.'; render();
  } catch (e) { S.avup = false; render(); const m2 = document.getElementById('avmsg'); if (m2) m2.textContent = 'We could not use that picture. Please try another one.'; }
}
async function uploadFb(input) {
  const f = input.files && input.files[0]; input.value = ''; if (!f || S.fbup) return;
  const ext = FBF_EXT[f.type], m = document.getElementById('fbmsg'), say2 = t => { if (m) m.textContent = t; };
  if (!ext) return say2('Use a JPG, PNG, WebP or PDF file.');
  if (f.size > 10 * 1048576) return say2('That file is too big. The limit is 10 MB.');
  if ((S.fbfiles || []).length >= 3) return say2('You can attach up to 3 files.');
  S.fbup = true; render();
  const path = `${S.uid}/${crypto.randomUUID()}.${ext}`, up = await sb.storage.from('feedback-files').upload(path, f, { contentType: f.type, upsert: false });
  S.fbup = false;
  if (!up.error) { S.fbfiles = (S.fbfiles || []).concat([{ path, name: String(f.name || 'file').replace(/[^A-Za-z0-9 ._-]/g, '').slice(0, 60) || 'file' }]); render(); } else { render(); say2('The upload failed. Please try again.'); }
}
document.addEventListener('change', e => {
  const t = e.target; if (!t.matches) return;
  if (t.matches('input[type=file][data-up]')) uploadMedia(t);
  else if (t.matches('input[type=file][data-fbup]')) uploadFb(t);
  else if (t.matches('input[type=file][data-avup]')) uploadAvatar(t);
  else if (t.matches('select[data-cmr]')) moveToRound(t);
  else if (t.matches('select[data-oth]')) { S.oth = S.oth || {}; S.oth[t.id] = t.value === '__other'; render(); }
  else if (t.id === 'alm') saveAlarm(t.value);
  else if (t.id === 'fbt' && (FBT.includes(t.value) || t.value === COACHT || t.value === DELT)) { S.fbt = t.value; render(); }
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && S.alOpen) { S.alOpen = false; render(); return; }
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('.card.click[data-a]')) { e.preventDefault(); e.target.click(); }
});
document.addEventListener('submit', e => {
  e.preventDefault();
  const fn = forms[e.target.dataset.f];
  if (fn && !S.busy) fn();
});

// Idle sign-out: after 2 hours without use, sign out, clear this app's saved data and reload (which also fetches the newest version).
async function idleCheck() {
  if (!G.expired()) return;
  try { await sb.auth.signOut(); } catch (e) { /* offline: the local data is cleared anyway */ }
  G.wipe(); G.setNote('You were signed out after 2 hours without using PLAYSELF. Please log in again.');
  location.reload();
}
setInterval(idleCheck, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') idleCheck(); });
window.addEventListener('hashchange', openHash);
window.PSG_BUSY = () => ['level', 'signup', 'forgot', 'recover'].includes(S.view) || S.tab === 'new' || S.tab === 'compnew' || S.editing || S.busy;

render();
// If there is no auth event at all (no saved session), fall back to the entry screen.
sb.auth.getSession().then(({ data }) => { if (!data.session && S.view === 'loading') go('entry', noteOnce()); });
})();
