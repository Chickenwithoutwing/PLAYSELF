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

const S = { view: 'loading', profile: null, uid: null, ans: {}, step: 'q', note: null, busy: false, tab: 'home', pf: {}, mine: null, open: null, ld: {}, flt: 'all', cur: null, err: null, flash: null, from: null, leaving: false, props: null, result: null, delta: null, msgs: [], notes: null, unread: 0, repId: null, chatTimer: null, pollTimer: null, draft: '', soc: null, sr: null, qtext: '', pv: null, pvd: null, priv: null, prevTab: 'profile', cb: null, inviting: false, media: [], upl: false };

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
      <label class="l">At social padel tournaments, what level do you play?</label>${q('tour', [['none', 'I don’t play them'], ['beg', 'Beginners'], ['mid', 'Intermediate'], ['adv', 'Advanced'], ['pro', 'Pro']])}
      ${msgEl()}
      <button type="button" class="big p" data-a="calc">Calculate my level</button></div>`;
  },

  home: () => {
    const p = S.profile, t = S.tab;
    const body = t === 'games' ? gamesTab() : t === 'open' ? openTab() : t === 'alerts' ? alertsTab() : t === 'profile' ? profileTab() : t === 'player' ? playerTab() : t === 'new' ? newTab() : t === 'game' ? gameTab() : homeTab();
    const tabs = [['home', 'Home'], ['games', 'My games'], ['open', 'Open'], ['alerts', 'Alerts'], ['profile', 'Profile']];
    const active = t === 'new' || t === 'game' ? (S.from || 'games') : t === 'player' ? (S.prevTab === 'games' || S.prevTab === 'open' ? S.prevTab : 'profile') : t;
    return `<div class="shell"><div class="pad-s">
      <div class="row sp"><div class="row"><span class="av">${esc(initialsOf(p))}</span><div><b>${esc(p.first_name)} ${esc(p.last_name)}</b><div class="m">${esc(p.plays_at)} · ${esc(p.city)}, ${esc(p.country)}</div></div></div><button class="b" data-a="logout">Log out</button></div>
      ${S.flash ? `<div class="card ok-card" role="status">${esc(S.flash)}</div>` : ''}
      ${body}</div>
      <nav class="tabs" aria-label="Main">${tabs.map(x => `<button data-a="tab" data-t="${x[0]}" aria-current="${active === x[0]}">${x[1]}${x[0] === 'alerts' && S.unread > 0 ? `<span class="badge">${S.unread > 9 ? '9+' : S.unread}</span>` : ''}</button>`).join('')}</nav></div>`;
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
const nm = id => { const p = S.pf[id]; return p ? `${p.first_name} ${p.last_name}` : 'Player'; };
const ini = id => S.pf[id] ? initialsOf(S.pf[id]) : '?';
const lv = id => S.pf[id] && S.pf[id].level !== null ? Number(S.pf[id].level).toFixed(2) : '–';
const members = g => (g.match_players || []).filter(p => p.invite === 'accepted');
const isMember = g => members(g).some(p => p.user_id === S.uid);
const future = g => new Date(g.starts_at) > new Date();
const spots = g => 4 - (g.match_players || []).length;
const pending = g => (g.match_players || []).find(p => p.invite === 'pending' && p.user_id === S.uid);
const avgLv = g => { const a = members(g).map(p => S.pf[p.user_id] && S.pf[p.user_id].level).filter(x => x !== null && x !== undefined).map(Number); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
const TYPE = { friendly: 'Friendly', competitive: 'Competitive' }, EVT = { casual: 'Casual', tournament: 'Tournament', mix: 'Mix', league: 'League' }, GEN = { mixed: 'Mixed', male: 'Men', female: 'Women' };
const RPC_MSG = {
  'you have another game at that time': 'You already have a game at that time.',
  'game is full': 'This game is already full.', 'game not available': 'This game is no longer available.',
  'you cannot join this game': 'You cannot join this game.', 'already in this game': 'You are already in this game.',
  'start time must be in the future': 'The game must start in the future.', 'start time is too far away': 'Choose a date within the next year.',
  'invalid duration': 'Choose a duration between 30 minutes and 4 hours.', 'place is too long': 'The place name is too long.',
  'set your level first': 'Answer the level questions first.',
  'you cannot decide this': 'Only the other team can approve this result.', 'proposal not found': 'This result was already decided.',
  'match has not ended': 'You can add the result once the game has ended.', 'a result is already waiting for approval': 'A result is already waiting for approval.',
  'result already recorded': 'The result of this game is already recorded.', 'sets are level': 'The sets cannot be level. One team must win more sets.',
  'invalid set': 'Check the set scores: 0 to 7, and a set cannot be tied.', 'invalid sets': 'Enter between 1 and 3 sets.',
  'not enough players': 'At least two players are needed to record a result.', 'only players can propose': 'Only players of this game can do this.',
  'cannot report': 'You cannot report this message.',
  'you can only invite friends': 'You can only invite your friends.', 'this player has not set a level yet': 'This player has not set a level yet.',
  'you cannot invite this player': 'You cannot invite this player.', 'only players can invite': 'Only players of this game can invite.',
  'no invitation': 'This invitation is no longer available.', 'you blocked this player': 'You blocked this player. Unblock them first.',
  'already requested or friends': 'You already sent a request or are friends.', 'player not found': 'Player not found.', 'no pending request': 'This request is no longer available.',
  'cannot add yourself': 'You cannot add yourself.',
  'max 3 videos': 'A game can have up to 3 videos.', 'not in this game': 'Only players of this game can add photos and videos.', 'cannot remove': 'You can only remove your own uploads.'
};
const rpcErr = e => RPC_MSG[(e && e.message) || ''] || 'Something went wrong. Please try again.';
const safeLink = u => /^https?:\/\//i.test(u || '') ? u : '';

const GSEL = 'id,created_by,type,starts_at,ends_at,location,is_open,status,event_type,event_name,gender,court,city,event_link,match_players(team,side,user_id,invite)';
async function loadProfiles(rows) {
  const ids = [...new Set(rows.flatMap(g => (g.match_players || []).map(p => p.user_id)).concat(rows.map(g => g.created_by)))].filter(id => !S.pf[id]);
  if (!ids.length) return;
  const { data } = await sb.from('profiles').select('id,first_name,last_name,level,city,plays_at').in('id', ids);
  (data || []).forEach(p => { S.pf[p.id] = p; });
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
  if (!err) await loadProfiles(rows);
  S.ld[kind] = false;
  if (err) { S.err = 'We could not load the games. Please try again.'; } else { S.err = null; S[kind] = rows; }
  render();
}
async function loadIds(ids) {
  ids = [...new Set(ids)].filter(id => id && !S.pf[id]);
  if (!ids.length) return;
  const { data } = await sb.from('profiles').select('id,first_name,last_name,level,city,plays_at').in('id', ids);
  (data || []).forEach(p => { S.pf[p.id] = p; });
}
async function loadOne(id, quiet) {
  const r = await sb.from('matches').select(GSEL).eq('id', id).maybeSingle();
  if (r.error || !r.data) { S.cur = null; S.err = 'This game is not available.'; return render(); }
  const g = r.data; await loadProfiles([g]);
  const mem = members(g).some(x => x.user_id === S.uid);
  const [pr, rs, dl, ms] = await Promise.all([
    sb.from('match_proposals').select('id,team,proposed_by,data').eq('match_id', id).eq('type', 'score').eq('status', 'pending').order('id', { ascending: false }).limit(1),
    sb.from('match_results').select('sets').eq('match_id', id).maybeSingle(),
    sb.from('rating_events').select('old_level,new_level').eq('match_id', id).eq('user_id', S.uid).maybeSingle(),
    mem ? sb.from('match_messages').select('id,user_id,body,created_at').eq('match_id', id).order('created_at', { ascending: false }).limit(100) : Promise.resolve({ data: [] })
  ]);
  await loadMedia(id);
  S.props = (pr.data || [])[0] || null; S.result = rs.data || null; S.delta = dl.data || null;
  S.msgs = (ms.data || []).slice().reverse();
  await loadIds(S.msgs.map(m => m.user_id).concat(S.props ? [S.props.proposed_by] : []));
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
function alertsTab() {
  const l = S.notes;
  let h = `<div class="row sp mt12"><div class="t">Alerts</div><button class="b" data-a="readall">Mark all as read</button></div>${errEl()}`;
  if (!l) return h + '<p class="m center pad-s">Loading…</p>';
  return h + (l.map(n => `<div class="card${n.read ? '' : ' unread'}"><div class="row sp"><div class="grow">${n.kind === 'action' && !n.read ? '<span class="tag">Action needed</span> ' : ''}${esc(n.body)}<div class="m mt4">${esc(new Date(n.created_at).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }))}</div></div>
    <div class="col">${n.match_id ? `<button class="b" data-a="notegame" data-id="${esc(n.match_id)}" data-n="${n.id}">Open</button>` : n.kind === 'action' ? `<button class="b" data-a="notefriend" data-n="${n.id}">Open</button>` : ''}<button class="b" data-a="notedel" data-n="${n.id}" aria-label="Dismiss">✕</button></div></div></div>`).join('') || '<div class="card m">No alerts.</div>');
}
/* result section */
const myTeam = g => { const p = members(g).find(x => x.user_id === S.uid); return p ? p.team : null; };
const setsTxt = s => (s || []).map(x => x[0] + '–' + x[1]).join('  ·  ');
function resultHtml(g) {
  const mem = isMember(g); if (g.status === 'cancelled') return '';
  if (g.status === 'completed') {
    if (!S.result) return '';
    const s = S.result.sets || [], sa = s.filter(x => x[0] > x[1]).length, w = sa > s.length - sa ? 1 : 2;
    return `<div class="card"><b>Result</b><div class="big-score mt8">${esc(setsTxt(s))}</div><div class="m mt4">Team ${w} won.</div>
      ${S.delta ? `<div class="mt8">Your level: ${Number(S.delta.old_level).toFixed(2)} → <b>${Number(S.delta.new_level).toFixed(2)}</b> <span class="${S.delta.new_level >= S.delta.old_level ? 'up' : 'down'}">(${S.delta.new_level >= S.delta.old_level ? '+' : ''}${(S.delta.new_level - S.delta.old_level).toFixed(2)})</span></div>` : (g.type === 'competitive' ? '<div class="m mt8">Levels only change in competitive games with four PLAYSELF players.</div>' : '')}</div>`;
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
  stopChat(); S.tab = t; S.flash = null; S.err = null; S.leaving = false; S.from = null; S.repId = null;
  render();
  if (t === 'games') loadGames('mine'); else if (t === 'open') loadGames('open'); else if (t === 'alerts') loadNotes(); else if (t === 'profile') { loadSocial(); loadPriv(); } else loadUnread();
}

const avatars = g => `<div class="row w">${[1, 2].flatMap(t => ['left', 'right'].map(s => { const p = members(g).find(x => x.team === t && x.side === s); return p ? `<span class="av" title="${esc(nm(p.user_id))}">${esc(ini(p.user_id))}</span>` : '<span class="av o">+</span>'; })).join('')}</div>`;
function card(g, from) {
  const mine = g.created_by === S.uid, a = avgLv(g), f = spots(g);
  return `<div class="card click" role="button" tabindex="0" data-a="game" data-id="${esc(g.id)}" data-from="${from}">
    <div class="row sp"><div><b>${mine ? 'Your game' : esc(nm(g.created_by)) + '’s game'}</b><div class="m">${esc(fmtDay(g.starts_at))} · ${esc(fmtTime(g.starts_at))}–${esc(fmtTime(g.ends_at))}</div></div>
    <span class="tag">${g.status === 'cancelled' ? 'Cancelled' : f > 0 ? f + ' spot' + (f > 1 ? 's' : '') + ' left' : 'Full'}</span></div>
    <div class="m mt4">${esc(g.location)}${g.court ? ' · ' + esc(g.court) : ''}${g.city ? ' · ' + esc(g.city) : ''}</div>
    <div class="row w mt8"><span class="tag">${esc(TYPE[g.type] || g.type)}</span><span class="tag">${esc(EVT[g.event_type] || g.event_type)}</span><span class="tag">${esc(GEN[g.gender] || g.gender)}</span>${a !== null ? `<span class="tag">Level ${a.toFixed(2)}</span>` : ''}</div>
    <div class="mt8">${avatars(g)}</div></div>`;
}
const errEl = () => S.err ? `<div class="card m" role="alert">${esc(S.err)}</div>` : '';

const homeTab = () => { const p = S.profile; return `<div class="card center"><div class="m">Your level</div><div class="level">${Number(p.level).toFixed(2)}</div><div class="m">${lbl(Number(p.level))}</div></div>
  <div class="row mt12"><button class="big p" data-a="tab" data-t="new">Create a game</button></div>
  <div class="card"><b>Step 2 of the build.</b><div class="m mt4">You can create games, see open games and join them. Score approvals and chat come next.</div></div>`; };

function gamesTab() {
  const now = new Date(), l = S.mine;
  let h = `<div class="row sp mt12"><div class="t">My games</div><button class="b" data-a="tab" data-t="new">New game</button></div>${errEl()}`;
  if (S.ld.mine && !l) return h + '<p class="m center pad-s">Loading…</p>';
  if (!l) return h;
  const up = l.filter(g => new Date(g.ends_at) >= now), past = l.filter(g => new Date(g.ends_at) < now).reverse();
  h += up.length ? up.map(g => card(g, 'games')).join('') : '<div class="card m">No upcoming games. Create one or join an open game.</div>';
  if (past.length) h += `<div class="m mt14">Past games</div>` + past.map(g => card(g, 'games')).join('');
  return h;
}
function openTab() {
  const l = S.open, me = Number(S.profile.level);
  let h = `<div class="row sp mt12"><div class="t">Open games</div><button class="b" data-a="tab" data-t="open">Refresh</button></div>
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
    const all = (g.match_players || []).find(x => x.team === t && x.side === s);
    if (!all) return '<div class="cell"><span class="av o">+</span><span class="m">Open spot</span></div>';
    const inv = all.invite === 'pending';
    return `<button class="cell pcell" data-a="player" data-id="${esc(all.user_id)}"><span class="av${inv ? ' o' : ''}">${esc(ini(all.user_id))}</span><b class="nm">${esc(nm(all.user_id))}</b><span class="m">${inv ? 'Invited' : 'Level ' + esc(lv(all.user_id))}</span></button>`;
  };
  let act = '';
  const inv = pending(g);
  if (g.status === 'cancelled') act = '<div class="m">This game was cancelled.</div>';
  else if (inv && fut) act = `<div class="card ok-card"><b>You are invited to this game.</b><div class="row mt8"><button class="b chip" aria-pressed="true" data-a="respond" data-id="${esc(g.id)}" data-ok="1">Accept</button><button class="b" data-a="respond" data-id="${esc(g.id)}" data-ok="0">Decline</button></div></div>`;
  else if (!mem && g.is_open && fut && f > 0) act = `<button class="big p" data-a="join" data-id="${esc(g.id)}">Join game</button>`;
  else if (!mem && f === 0) act = '<div class="m">This game is full.</div>';
  else if (!mem && !g.is_open) act = '<div class="m">This game is not open to other players.</div>';
  else if (mem && fut) act = S.leaving
    ? `<div class="m">Leave this game?</div><div class="row mt8"><button class="b" data-a="leave" data-id="${esc(g.id)}">Yes, leave</button><button class="b" data-a="leavecancel">Stay</button></div>`
    : `${f > 0 ? inviteHtml(g) : ''}<button class="big" data-a="leaveask">Leave game</button>`;
  return `<div class="mt12">${back}</div>${errEl()}
    <div class="card"><div class="row sp"><div><b>${g.created_by === S.uid ? 'Your game' : esc(nm(g.created_by)) + '’s game'}</b><div class="m">${esc(fmtDay(g.starts_at))} · ${esc(fmtTime(g.starts_at))}–${esc(fmtTime(g.ends_at))}</div></div><span class="tag">${f > 0 ? f + ' spot' + (f > 1 ? 's' : '') + ' left' : 'Full'}</span></div>
    <div class="m mt4">${esc(g.location)}${g.court ? ' · ' + esc(g.court) : ''}${g.city ? ' · ' + esc(g.city) : ''}</div>
    <div class="row w mt8"><span class="tag">${esc(TYPE[g.type] || g.type)}</span><span class="tag">${esc(EVT[g.event_type] || g.event_type)}</span><span class="tag">${esc(GEN[g.gender] || g.gender)}</span></div>
    ${g.event_name ? `<div class="mt8">${esc(g.event_name)}</div>` : ''}${link ? `<div class="mt8"><a href="${esc(link)}" target="_blank" rel="noopener noreferrer">Event page</a></div>` : ''}</div>
    <div class="court"><div class="team"><div class="m tl">Team 1</div>${cell(1, 'left')}${cell(1, 'right')}</div><div class="team"><div class="m tl">Team 2</div>${cell(2, 'left')}${cell(2, 'right')}</div></div>
    <div class="mt12">${act}</div>
    ${g.type === 'competitive' && g.status === 'scheduled' ? '<div class="m mt12">Competitive games change levels once the result is approved by the other team.</div>' : ''}
    ${resultHtml(g)}${mediaHtml(g)}${chatCard(g)}`;
}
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
  const r = await sb.from('profiles').select('first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club,age').eq('id', S.uid).maybeSingle();
  if (r.data) { S.profile = r.data; S.pf[S.uid] = Object.assign({}, S.pf[S.uid] || {}, r.data, { id: S.uid }); }
}
const rel = id => { const s = S.soc || NOSOC(); return id === S.uid ? 'me' : s.bl.includes(id) ? 'blocked' : s.friends.includes(id) ? 'friend' : s.inc.includes(id) ? 'inc' : s.out.includes(id) ? 'out' : 'none'; };
const prow = (id, extra) => `<div class="row sp prow"><button class="pbtn" data-a="player" data-id="${esc(id)}"><span class="av">${esc(ini(id))}</span><span class="grow"><b>${esc(nm(id))}</b><span class="m block">Level ${esc(lv(id))}${S.pf[id] && S.pf[id].city ? ' · ' + esc(S.pf[id].city) : ''}</span></span></button>${extra || ''}</div>`;
const relBtn = id => { const r = rel(id); return r === 'none' ? `<button class="b" data-a="addf" data-id="${esc(id)}">Add friend</button>` : r === 'friend' ? '<span class="m">Friend</span>' : r === 'out' ? '<span class="m">Requested</span>' : r === 'inc' ? `<button class="b" data-a="acceptf" data-id="${esc(id)}">Accept</button>` : r === 'blocked' ? '<span class="m">Blocked</span>' : ''; };

function profileTab() {
  const p = S.profile, so = S.soc, pr = S.priv;
  const names = { female: 'Female', male: 'Male', non_binary: 'Non-binary', prefer_not_to_say: 'Prefer not to say' };
  const sel = (id, label, opts, v) => `<label class="l" for="${id}">${label}</label><select id="${id}">${opts.map(o => `<option value="${o[0]}"${o[0] === (v || '') ? ' selected' : ''}>${o[1]}</option>`).join('')}</select>`;
  let h = `<div class="card center mt12"><span class="av big-av">${esc(initialsOf(p))}</span><div class="t mt8">${esc(p.first_name)} ${esc(p.last_name)}</div><div class="m">${esc(p.plays_at)} · ${esc(p.city)}, ${esc(p.country)}</div>
    <div class="level sm">${Number(p.level).toFixed(2)}</div><div class="m">${lbl(Number(p.level))}</div>${p.bio ? `<div class="mt8">${esc(p.bio)}</div>` : ''}
    <div class="row c w mt8">${p.hand ? `<span class="tag">${p.hand === 'left' ? 'Left-handed' : 'Right-handed'}</span>` : ''}${p.side ? `<span class="tag">${{ left: 'Plays left side', right: 'Plays right side', no_preference: 'Either side' }[p.side]}</span>` : ''}${p.nationality ? `<span class="tag">${esc(p.nationality)}</span>` : ''}</div></div>${errEl()}`;
  h += `<div class="card"><b>Friends</b>`;
  if (!so) h += '<p class="m">Loading…</p>'; else {
    if (so.inc.length) h += `<div class="m mt8">Requests</div>` + so.inc.map(id => prow(id, `<div class="col"><button class="b" data-a="acceptf" data-id="${esc(id)}">Accept</button><button class="b" data-a="unf" data-id="${esc(id)}">Decline</button></div>`)).join('');
    h += so.friends.length ? `<div class="m mt8">Your friends</div>` + so.friends.map(id => prow(id)).join('') : '<div class="m mt8">No friends yet. Search for players below.</div>';
    if (so.out.length) h += `<div class="m mt8">Waiting for an answer</div>` + so.out.map(id => prow(id, `<button class="b" data-a="unf" data-id="${esc(id)}">Cancel</button>`)).join('');
  }
  h += `<form data-f="psearch" class="row mt12" novalidate><input id="pq" maxlength="40" placeholder="Search players by name" value="${esc(S.qtext)}" aria-label="Search players"><button type="submit" class="b">Search</button></form><div id="pqerr" class="msg"></div>`;
  if (S.sr) h += S.sr.length ? S.sr.map(id => prow(id, relBtn(id))).join('') : '<div class="m mt8">No players found.</div>';
  h += `</div><div class="card"><b>Blacklist</b><div class="m mt4">Players on your blacklist cannot join your games and cannot send you friend requests.</div>`;
  h += so && so.bl.length ? so.bl.map(id => prow(id, `<button class="b" data-a="unblock" data-id="${esc(id)}">Unblock</button>`)).join('') : '<div class="m mt8">Nobody blocked.</div>';
  h += `</div><form class="card" data-f="pedit" novalidate><b>Edit profile</b>
    <label class="l" for="pbio">About you</label><textarea id="pbio" rows="3" maxlength="240">${esc(p.bio || '')}</textarea>
    <div class="two">${sel('phand', 'Hand', [['', '—'], ['right', 'Right'], ['left', 'Left']], p.hand)}${sel('pside', 'Side', [['', '—'], ['left', 'Left'], ['right', 'Right'], ['no_preference', 'Either']], p.side)}</div>
    <div class="two">${inp('pnat', 'Nationality', 'text', `maxlength="30" value="${esc(p.nationality || '')}"`)}${inp('pclub', 'Club you represent', 'text', `maxlength="60" value="${esc(p.club || '')}"`)}</div>
    ${inp('pplays', 'Where you play', 'text', `maxlength="60" value="${esc(p.plays_at)}"`)}
    <div class="two">${inp('pcity', 'City', 'text', `maxlength="40" value="${esc(p.city)}"`)}${inp('pcountry', 'Country', 'text', `maxlength="40" value="${esc(p.country)}"`)}</div>
    <div id="pemsg" class="msg" role="alert"></div><button type="submit" class="big p">Save profile</button></form>
    <div class="card"><b>Account details</b><div class="m mt4">Your first change to each of these is instant. After that, a change has to be approved by the PLAYSELF team.</div>
    <form data-f="pname" class="mt8" novalidate><div class="two">${inp('pfn', 'First name (one word)', 'text', `maxlength="30" value="${esc(p.first_name)}"`)}${inp('pln', 'Last name', 'text', `maxlength="30" value="${esc(p.last_name)}"`)}</div><button type="submit" class="b mt8">Change name</button></form>
    <form data-f="page" class="mt12" novalidate>${inp('pag', 'Age', 'number', `min="13" max="99" inputmode="numeric" value="${esc(p.age || '')}"`)}<button type="submit" class="b mt8">Change age</button></form>
    <form data-f="pgender" class="mt12" novalidate>${sel('pge', 'Gender', [['female', 'Female'], ['male', 'Male'], ['non_binary', 'Non-binary'], ['prefer_not_to_say', 'Prefer not to say']], pr && pr.gender)}<button type="submit" class="b mt8">Change gender</button></form>
    <div id="pamsg" class="msg" role="alert"></div></div>
    <button class="big mt12" data-a="logout">Log out</button>`;
  return h;
}
function playerTab() {
  const id = S.pv, d = S.pvd, back = `<button class="b" data-a="tab" data-t="${['games', 'open', 'profile'].includes(S.prevTab) ? S.prevTab : 'games'}">← Back</button>`;
  if (!d) return `<div class="mt12">${back}</div>${errEl() || '<p class="m center pad-s">Loading…</p>'}`;
  const r = rel(id);
  const btn = r === 'none' ? `<button class="big p" data-a="addf" data-id="${esc(id)}">Add friend</button>` : r === 'friend' ? `<button class="big" data-a="unf" data-id="${esc(id)}">Remove friend</button>` : r === 'out' ? `<div class="m">Friend request sent.</div>` : r === 'inc' ? `<button class="big p" data-a="acceptf" data-id="${esc(id)}">Accept friend request</button>` : '';
  const blk = r === 'me' ? '' : r === 'blocked' ? `<button class="big" data-a="unblock" data-id="${esc(id)}">Unblock</button>` : S.cb === id ? `<div class="m mt12">Block ${esc(nm(id))}? They will not be able to join your games.</div><div class="row mt8"><button class="b" data-a="blockyes" data-id="${esc(id)}">Yes, block</button><button class="b" data-a="blockno">Cancel</button></div>` : `<button class="big" data-a="blockask" data-id="${esc(id)}">Block player</button>`;
  return `<div class="mt12">${back}</div>${errEl()}${S.flash ? '' : ''}<div class="card center"><span class="av big-av">${esc(initialsOf(d))}</span><div class="t mt8">${esc(d.first_name)} ${esc(d.last_name)}</div><div class="m">${esc(d.plays_at)} · ${esc(d.city)}, ${esc(d.country)}</div>
    <div class="level sm">${d.level === null ? '–' : Number(d.level).toFixed(2)}</div><div class="m">${d.level === null ? '' : lbl(Number(d.level))}</div>${d.bio ? `<div class="mt8">${esc(d.bio)}</div>` : ''}
    <div class="row c w mt8">${d.hand ? `<span class="tag">${d.hand === 'left' ? 'Left-handed' : 'Right-handed'}</span>` : ''}${d.side ? `<span class="tag">${{ left: 'Plays left side', right: 'Plays right side', no_preference: 'Either side' }[d.side]}</span>` : ''}${d.club ? `<span class="tag">${esc(d.club)}</span>` : ''}${d.nationality ? `<span class="tag">${esc(d.nationality)}</span>` : ''}</div></div>
    <div class="mt12">${btn}</div><div class="mt8">${blk}</div>`;
}
function inviteHtml(g) {
  if (!S.soc) { loadSocial(); return ''; }
  if (!S.inviting) return `<button class="big p" data-a="inviteopen">Invite a friend</button>`;
  const here = new Set((g.match_players || []).map(p => p.user_id)), cand = S.soc.friends.filter(id => !here.has(id));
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
  let h = '<div class="card"><b>Photos and videos</b>';
  if (mem && !started) h += '<div class="m mt4">You can add photos and videos once the game starts.</div>';
  h += '<div class="mgrid mt8">' + SLOTS.map(([k, label]) => { const x = photos.find(p => p.slot === k); return `<div><div class="m">${label}</div>${x ? tile(x) : can ? `<div class="mtile empty">${file('photo', k, 'Add photo')}</div>` : '<div class="mtile empty m">–</div>'}</div>`; }).join('') + '</div>';
  h += `<div class="m mt12">Videos (${vids.length} of 3)</div>` + vids.map(x => `<div class="mt8">${x.url ? `<video controls preload="metadata" playsinline src="${esc(httpsUrl(x.url))}"></video>` : '<div class="m">Video unavailable</div>'}<div class="row sp"><span class="m">Added by ${esc(nm(x.uploaded_by))}</span>${x.uploaded_by === S.uid ? `<button class="b" data-a="rmmedia" data-id="${x.id}">Remove</button>` : ''}</div></div>`).join('');
  if (can && vids.length < 3) h += `<div class="mt8">${file('video', '', 'Add video')}</div>`;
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
  if (!err) { const r = await sb.rpc('add_match_media', { mid: g.id, k: kind, s: slot, path }); if (r.error) { err = rpcErr(r.error); await sb.storage.from('match-media').remove([path]); } }
  S.upl = false; S.err = err; if (!err) S.flash = kind === 'photo' ? 'Photo added.' : 'Video added.';
  await loadOne(g.id, !!err);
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
  const { data, error } = await sb.from('profiles').select('first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club,age').eq('id', S.uid).maybeSingle();
  if (error || !data) return go('error', { t: 'We could not load your profile.' });
  S.profile = data;
  if (data.level === null) { S.ans = {}; S.step = 'q'; return go('level'); }
  go('home'); startPoll();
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
sb.auth.onAuthStateChange((ev, session) => { setTimeout(() => onAuth(ev, session), 0); });  // never await supabase calls inside this callback

/* ---------- actions ---------- */
const actions = {
  toentry: () => go('entry'), tosignup: () => go('signup'), toforgot: () => go('forgot'),
  social: () => say(C.SOCIAL_LOGIN ? 'Redirecting…' : 'Google and Apple sign-in are not switched on yet. Please use your email for now.'),
  logout: async () => { stopChat(); if (S.pollTimer) { clearInterval(S.pollTimer); S.pollTimer = null; } S.unread = 0; S.notes = null; S.soc = null; S.sr = null; S.priv = null; S.pvd = null; await sb.auth.signOut(); S.uid = null; S.profile = null; S.tab = 'home'; S.mine = S.open = S.cur = null; S.pf = {}; S.flash = null; go('entry'); },
  tab: d => tab(d.t),
  flt: d => { if (d.v === 'all' || d.v === 'near') { S.flt = d.v; render(); } },
  game: d => { stopChat(); S.tab = 'game'; S.from = d.from === 'open' ? 'open' : 'games'; S.cur = null; S.err = null; S.leaving = false; S.flash = null; S.repId = null; S.draft = ''; S.inviting = false; render(); loadOne(d.id); },
  leaveask: () => { S.leaving = true; render(); },
  player: async d => {
    if (!isUuid(d.id)) return;
    stopChat(); if (S.tab !== 'player') S.prevTab = S.tab === 'game' ? (S.from || 'games') : S.tab;
    S.tab = 'player'; S.pv = d.id; S.pvd = null; S.err = null; S.flash = null; S.cb = null; render();
    if (!S.soc) loadSocial();
    const r = await sb.from('profiles').select('id,first_name,last_name,plays_at,city,country,level,bio,hand,side,nationality,club').eq('id', d.id).maybeSingle();
    if (r.error || !r.data) { S.err = 'This player is not available.'; return render(); }
    S.pvd = r.data; S.pf[d.id] = Object.assign({}, S.pf[d.id] || {}, r.data); render();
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
    S.flash = d.ok === '1' ? 'Result approved.' : 'Result rejected.'; await loadOne(S.cur.id);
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
  notegame: async d => { await sb.from('notifications').update({ read: true }).eq('id', Number(d.n)); S.tab = 'game'; S.from = 'games'; S.cur = null; S.err = null; S.flash = null; render(); loadOne(d.id); },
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
  psearch: async () => {
    const raw = val('pq'), q = raw.replace(/[^\p{L}\p{N} '-]/gu, '').trim(), e = document.getElementById('pqerr');
    S.qtext = raw; if (q.length < 2) { e.textContent = 'Type at least 2 letters.'; return; }
    e.textContent = '';
    const r = await sb.from('profiles').select('id,first_name,last_name,level,city,plays_at').or(`first_name.ilike.*${q}*,last_name.ilike.*${q}*`).neq('id', S.uid).limit(20);
    if (r.error) { e.textContent = 'Search failed. Please try again.'; return; }
    (r.data || []).forEach(x => { S.pf[x.id] = Object.assign({}, S.pf[x.id] || {}, x); }); S.sr = (r.data || []).map(x => x.id); render();
  },
  pedit: async () => {
    const v = { bio: val('pbio'), hand: val('phand') || null, side: val('pside') || null, nationality: val('pnat'), club: val('pclub'), plays_at: val('pplays'), city: val('pcity'), country: val('pcountry') };
    const e = document.getElementById('pemsg'); e.className = 'msg';
    if (v.bio.length > 240 || v.nationality.length > 30 || v.club.length > 60) { e.textContent = 'One of the fields is too long.'; return; }
    if (!v.plays_at || v.plays_at.length > 60 || !v.city || v.city.length > 40 || v.country.length < 2 || v.country.length > 40) { e.textContent = 'Fill in where you play, your city and your country.'; return; }
    busy(true); const { error } = await sb.from('profiles').update(v).eq('id', S.uid); busy(false);
    if (error) { e.textContent = 'We could not save your profile. Please try again.'; return; }
    await refreshProfile(); S.flash = 'Profile saved.'; render();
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
    const { error } = await sb.rpc('create_match', {
      p_type: val('nt'), p_starts: start.toISOString(), p_ends: new Date(start.getTime() + dur * 60000).toISOString(),
      p_location: pl, p_link: li, p_open: document.getElementById('nop').checked,
      p_slots: [{ user_id: S.uid, team: Number(pos[0]), side: pos[1] }],
      p_event_type: val('net'), p_event_name: en, p_gender: val('nge'), p_court: co, p_city: ci
    });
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
document.addEventListener('change', e => { if (e.target.matches && e.target.matches('input[type=file][data-up]')) uploadMedia(e.target); });
document.addEventListener('keydown', e => {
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
window.PSG_BUSY = () => ['level', 'signup', 'forgot', 'recover'].includes(S.view) || S.tab === 'new' || S.busy;

render();
// If there is no auth event at all (no saved session), fall back to the entry screen.
sb.auth.getSession().then(({ data }) => { if (!data.session && S.view === 'loading') go('entry', noteOnce()); });
})();
