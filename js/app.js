(() => {
'use strict';
const C = window.PLAYSELF;
const sb = window.supabase.createClient(C.SUPABASE_URL, C.SUPABASE_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
});
const $app = document.getElementById('app');

/* ---------- helpers ---------- */
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const val = id => { const e = document.getElementById(id); return e ? e.value.trim() : ''; };
const lbl = l => l < 1.5 ? 'Beginner' : l < 3 ? 'Improver' : l < 4.5 ? 'Intermediate' : l < 6 ? 'Advanced' : 'Expert';
// same formula as the database function submit_level_answers (the database is the one that counts)
const calc = a => {
  let l = { few: 1, learn: 2, comp: 3 }[a.played] || 1;
  if (a.classes === 'yes') l += .25;
  if (a.club === 'yes') l += .5;
  l += { none: 0, beg: 0, low: .5, up: 1, adv: 1.75 }[a.tour] || 0;
  if (a.pro === 'yes') l = Math.max(l + 1, 4.5);
  return Math.round(Math.min(5.5, Math.max(.5, l)) * 4) / 4;
};
const here = () => location.origin + location.pathname;

const S = { view: 'loading', profile: null, uid: null, ans: {}, step: 'q', note: null, busy: false };

function go(view, note) { S.view = view; S.note = note || null; render(); }
function say(t, ok) {            // update the message line without re-rendering (keeps what was typed)
  S.note = t ? { t, ok: !!ok } : null;
  const m = document.getElementById('msg');
  if (m) { m.textContent = t || ''; m.className = 'msg' + (ok ? ' ok' : ''); }
}
function busy(on) { S.busy = on; document.querySelectorAll('button[data-a],button[type=submit]').forEach(b => b.disabled = on); }

/* ---------- views ---------- */
const msgEl = () => `<div id="msg" class="msg${S.note && S.note.ok ? ' ok' : ''}" role="alert">${esc(S.note ? S.note.t : '')}</div>`;
const inp = (id, label, type, attrs = '') => `<label class="l" for="${id}">${label}</label><input id="${id}" type="${type}" ${attrs}>`;
const logo = sub => `<div class="mb20 center"><div class="brand"><span class="dot"></span><b>PLAYSELF</b></div>${sub ? `<div class="mt4 m">${sub}</div>` : ''}</div>`;

const views = {
  loading: () => `<p class="m center pad">Loading…</p>`,

  entry: () => `<form class="pad" data-f="login" novalidate>${logo('Schedule games and find players at your level.')}
    ${inp('em', 'Email', 'email', 'autocomplete="email" maxlength="80"')}
    ${inp('pw', 'Password', 'password', 'autocomplete="current-password" maxlength="128"')}
    ${msgEl()}
    <button type="submit" class="big p">Log in</button>
    <div class="mt8 center"><button type="button" class="lk" data-a="toforgot">Forgot password?</button></div>
    <div class="mt10">
      <button type="button" class="big" data-a="social" data-p="google">Continue with Google</button>
      <button type="button" class="big" data-a="social" data-p="apple">Continue with Apple</button>
    </div>
    <div class="rule"></div>
    <div class="m center">New to PLAYSELF?</div>
    <button type="button" class="big" data-a="tosignup">Create an account</button>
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
    <div class="two">${inp('co', 'Country', 'text', 'maxlength="40"')}${inp('ci', 'City', 'text', 'maxlength="40"')}</div>
    ${inp('cl', 'Club (optional)', 'text', 'maxlength="60" placeholder="Club where you play"')}
    ${inp('p1', 'Password', 'password', 'maxlength="128" autocomplete="new-password"')}
    <div class="mt4 m">At least 8 characters.</div>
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
      <label class="l">At social padel tournaments, what level do you play?</label>${q('tour', [['none', 'I don’t play them'], ['beg', 'Beginners'], ['low', 'Lower intermediate'], ['up', 'Upper intermediate'], ['adv', 'Advanced']])}
      ${msgEl()}
      <button type="button" class="big p" data-a="calc">Calculate my level</button></div>`;
  },

  home: () => {
    const p = S.profile;
    const initials = ((p.first_name || '?')[0] + (p.last_name || '')[0]).toUpperCase();
    return `<div class="pad-s"><div class="row sp"><div class="row"><span class="av">${esc(initials)}</span><div><b>${esc(p.first_name)} ${esc(p.last_name)}</b><div class="m">${esc(p.plays_at)} · ${esc(p.city)}, ${esc(p.country)}</div></div></div><button class="b" data-a="logout">Log out</button></div>
      <div class="card center"><div class="m">Your level</div><div class="level">${Number(p.level).toFixed(2)}</div><div class="m">${lbl(Number(p.level))}</div></div>
      <div class="card"><b>You are signed in.</b><div class="mt4 m">Games, open games, score approvals and chat are coming in the next steps.</div></div></div>`;
  },

  error: () => `<div class="pad center"><div class="t">Something went wrong</div><div class="my8-14 m">${esc(S.note ? S.note.t : 'Please try again.')}</div><button class="b" data-a="logout">Log out</button></div>`
};

function render() { $app.innerHTML = (views[S.view] || views.loading)(); }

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
  if (!u || !u.user) return go('entry');
  S.uid = u.user.id;
  const { data, error } = await sb.from('profiles').select('first_name,last_name,plays_at,city,country,level').eq('id', S.uid).maybeSingle();
  if (error || !data) return go('error', { t: 'We could not load your profile.' });
  S.profile = data;
  if (data.level === null) { S.ans = {}; S.step = 'q'; return go('level'); }
  go('home');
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
  if (['loading', 'home', 'level', 'error'].includes(S.view)) go('entry');
}
sb.auth.onAuthStateChange((ev, session) => { setTimeout(() => onAuth(ev, session), 0); });  // never await supabase calls inside this callback

/* ---------- actions ---------- */
const actions = {
  toentry: () => go('entry'), tosignup: () => go('signup'), toforgot: () => go('forgot'),
  social: () => say(C.SOCIAL_LOGIN ? 'Redirecting…' : 'Google and Apple sign-in are not switched on yet. Please use your email for now.'),
  logout: async () => { await sb.auth.signOut(); S.uid = null; S.profile = null; go('entry'); },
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
  login: async () => {
    const email = val('em'), pw = document.getElementById('pw').value;
    if (!okEmail(email) || !pw) return say('Enter your email and password.');
    busy(true);
    const { error } = await sb.auth.signInWithPassword({ email, password: pw });
    busy(false);
    if (error) say(friendly(error));            // on success the auth listener moves on
  },
  signup: async () => {
    const f = val('f'), l = val('l'), ag = parseInt(val('ag'), 10), ge = val('ge'), e = val('e'), ph = val('ph'), co = val('co'), ci = val('ci'), cl = val('cl');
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
document.addEventListener('submit', e => {
  e.preventDefault();
  const fn = forms[e.target.dataset.f];
  if (fn && !S.busy) fn();
});

render();
// If there is no auth event at all (no saved session), fall back to the entry screen.
sb.auth.getSession().then(({ data }) => { if (!data.session && S.view === 'loading') go('entry'); });
})();
