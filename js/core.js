/* ================= الشلة — core ================= */
const CFG = window.SHILLA;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false }
});
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const el = (t, cls, html) => { const n = document.createElement(t); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; };
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const nowISO = () => new Date().toISOString();

const S = {
  me: null,
  users: [],           // app_users rows
  servers: [],
  server: null,
  rooms: [],
  room: null,
  msgs: [],
  presence: {},        // user_id -> {room_id, at}
  voiceRoom: null,
  settings: null,
  subs: [],
  heartbeatTimer: null,
  callStartedAt: 0,
  unread: {}
};

/* ---------- small ui ---------- */
function toast(text, ms) {
  const t = el('div', 'toast', esc(text));
  $('#toasts').append(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(() => t.remove(), 320); }, ms || 2600);
}
function avatarHTML(user, cls) {
  const u = user || {};
  const initial = (u.display_name || u.username || '؟').trim().charAt(0).toUpperCase();
  const style = u.accent ? `background:linear-gradient(135deg,${u.accent},#3AC6A8)` : '';
  if (u.avatar_url) return `<span class="av ${cls || ''}" style="${style}"><img src="${esc(u.avatar_url)}" alt=""></span>`;
  return `<span class="av ${cls || ''}" style="${style}">${esc(initial)}</span>`;
}
function userById(id) { return S.users.find(u => u.id === id) || null; }
function fmtTime(ts) {
  const d = new Date(ts);
  return d.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' });
}
function fmtDay(ts) {
  const d = new Date(ts), t = new Date();
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(d, t)) return 'النهاردة';
  const y = new Date(t); y.setDate(t.getDate() - 1);
  if (same(d, y)) return 'امبارح';
  return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
}
function fmtDur(sec) {
  sec = Math.max(0, Math.round(sec || 0));
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = sec % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}
function fmtSize(b) {
  if (!b) return '';
  if (b > 1048576) return (b / 1048576).toFixed(1) + ' ميجا';
  if (b > 1024) return Math.round(b / 1024) + ' كيلو';
  return b + ' بايت';
}
function modal(build) {
  const card = $('#modalCard');
  card.innerHTML = '';
  build(card);
  $('#modal').classList.remove('hidden');
  const close = e => { if (e.target.id === 'modal' || e.target.closest('[data-close]')) { $('#modal').classList.add('hidden'); } };
  $('#modal').onclick = close;
  return card;
}
function closeModal() { $('#modal').classList.add('hidden'); }

/* ---------- settings / maintenance ---------- */
async function loadSettings() {
  const { data } = await sb.from('app_settings').select('*').eq('id', 1).maybeSingle();
  S.settings = data || { maintenance: false };
  return S.settings;
}
function watchSettings() {
  sb.channel('settings-watch')
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_settings' }, p => {
      S.settings = p.new;
      applyMaintenance();
    }).subscribe();
}
function applyMaintenance() {
  const on = !!(S.settings && S.settings.maintenance);
  const isAdmin = !!(S.me && S.me.is_admin);
  if (on && !isAdmin) {
    $('#maintTitle').textContent = S.settings.maintenance_title || 'الشلة في صيانة';
    $('#maintMsg').textContent = S.settings.maintenance_message || 'بنظبط حاجة صغيرة ونرجع في دقايق.';
    $('#maint').classList.remove('hidden');
    $('#app').classList.add('hidden');
    $('#auth').classList.add('hidden');
  } else {
    $('#maint').classList.add('hidden');
  }
}

/* ---------- auth ---------- */
function showAuth() {
  $('#auth').classList.remove('hidden');
  $('#app').classList.add('hidden');
  applyMaintenance();
}
function authError(msg) {
  const n = $('#authErr');
  n.textContent = msg;
  n.classList.remove('hidden');
  setTimeout(() => n.classList.add('hidden'), 6000);
}
const AUTH_ERR = {
  'Invalid login credentials': 'الاسم أو كلمة السر غلط.',
  'Email not confirmed': 'الإيميل مش متأكد.',
  'User already registered': 'الإيميل ده معمول بيه حساب قبل كده.',
  'Password should be at least 6 characters': 'كلمة السر لازم ٦ حروف على الأقل.',
  'bad_username': 'اسم المستخدم لازم حروف إنجليزي وأرقام و _ بس، من ٣ لـ ٢٠.',
  'bad_display_name': 'اكتب اسمك اللي هيظهر.',
  'duplicate key value violates unique constraint "app_users_username_lower"': 'اسم المستخدم ده محجوز، اختار غيره.',
  'not_signed_in': 'جرب تاني.'
};
function errText(e) {
  const raw = (e && (e.message || e.error_description || e.msg)) || String(e || 'حصلت مشكلة');
  for (const k in AUTH_ERR) if (raw.includes(k)) return AUTH_ERR[k];
  return raw;
}
async function signIn(who, pass) {
  let email = who.trim();
  if (!email.includes('@')) {
    const { data, error } = await sb.rpc('email_for_username', { p_username: email });
    if (error) throw new Error('مش لاقي الحساب ده.');
    if (!data) throw new Error('مش لاقي اسم المستخدم ده.');
    email = data;
  }
  const { error } = await sb.auth.signInWithPassword({ email, password: pass });
  if (error) throw error;
}
async function signUp(display, username, email, pass) {
  const { data, error } = await sb.auth.signUp({ email: email.trim(), password: pass, options: { data: { username, display_name: display } } });
  if (error) throw error;
  if (!data.session) {
    const { error: e2 } = await sb.auth.signInWithPassword({ email: email.trim(), password: pass });
    if (e2) throw e2;
  }
  const { error: e3 } = await sb.rpc('register_me', { p_username: username.trim(), p_display_name: display.trim() });
  if (e3) throw e3;
}

/* ---------- data ---------- */
async function loadMe() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) return null;
  const { data, error } = await sb.from('app_users').select('*').eq('id', user.id).maybeSingle();
  if (error) throw error;
  S.me = data || null;
  return S.me;
}
async function ensureDefaultServer() {
  const { error } = await sb.rpc('ensure_default_server');
  if (error) console.warn('ensure_default_server failed:', error.message);
}
async function loadUsers() {
  const { data, error } = await sb.from('app_users').select('*').order('created_at');
  if (error) throw error;
  S.users = data || [];
}
async function loadServers() {
  const { data: mem } = await sb.from('server_members').select('server_id').eq('user_id', S.me.id);
  const ids = (mem || []).map(m => m.server_id);
  if (!ids.length) { S.servers = []; return; }
  const { data, error } = await sb.from('servers').select('*').in('id', ids).order('created_at');
  if (error) throw error;
  S.servers = data || [];
}
async function loadRooms(serverId) {
  const { data, error } = await sb.from('rooms').select('*').eq('server_id', serverId).order('position').order('created_at');
  if (error) throw error;
  S.rooms = data || [];
}
async function loadServerMembers(serverId) {
  const { data } = await sb.from('server_members').select('user_id,role').eq('server_id', serverId);
  return data || [];
}

/* ---------- presence ---------- */
let presenceCh = null;
function startPresence() {
  if (presenceCh) return;
  presenceCh = sb.channel('shilla:presence', { config: { presence: { key: S.me.id } } });
  presenceCh.on('presence', { event: 'sync' }, () => {
    const st = presenceCh.presenceState();
    const map = {};
    for (const k in st) for (const p of st[k]) map[p.user_id || k] = { room_id: p.room_id || null, at: p.at };
    S.presence = map;
    renderPresence();
  });
  presenceCh.subscribe(async status => {
    if (status === 'SUBSCRIBED') await trackPresence();
  });
}
async function trackPresence() {
  if (!presenceCh) return;
  try { await presenceCh.track({ user_id: S.me.id, room_id: S.voiceRoom || null, at: nowISO() }); } catch (_) {}
}
function isOnline(id) { return !!S.presence[id]; }
function renderPresence() {
  if (S.room) renderMembers();
  $$('.pdot[data-uid]').forEach(d => d.classList.toggle('on', isOnline(d.dataset.uid)));
  renderRooms();
}

/* ---------- heartbeat ---------- */
function startHeartbeat() {
  clearInterval(S.heartbeatTimer);
  const beat = async () => {
    if (!S.me) return;
    try { await sb.rpc('heartbeat', { p_online: 30, p_call: S.voiceRoom ? 30 : 0 }); } catch (_) {}
    trackPresence();
  };
  S.heartbeatTimer = setInterval(beat, 30000);
  beat();
}

/* ---------- boot ---------- */
async function boot() {
  $('#ver').textContent = CFG.VERSION;
  setTimeout(() => $('#intro').classList.add('out'), 1750);
  $('#intro').onclick = () => $('#intro').classList.add('out');

  await loadSettings();
  applyMaintenance();
  watchSettings();

  const { data: { session } } = await sb.auth.getSession();
  if (!session) { showAuth(); return; }
  await enterApp();
  applyMaintenance();
}

async function enterApp() {
  try {
    await loadMe();
  } catch (e) { console.error(e); }
  if (!S.me) {
    // حساب موجود من غير صف في app_users
    const { data: { user } } = await sb.auth.getUser();
    const meta = (user && user.user_metadata) || {};
    const uname = (meta.username || ('u' + (user.id || '').slice(0, 6))).replace(/[^A-Za-z0-9_]/g, '') || 'user' + Date.now().toString().slice(-4);
    const { error } = await sb.rpc('register_me', { p_username: uname, p_display_name: meta.display_name || uname });
    if (error) { showAuth(); authError(errText(error)); return; }
    await loadMe();
  }
  if (!S.me) { showAuth(); return; }
  if (S.me.is_banned) {
    showAuth();
    authError('الحساب ده موقوف. كلم مالك الشلة.');
    await sb.auth.signOut();
    return;
  }
  const step = async (name, fn) => { try { await fn(); } catch (e) { console.error('STEP FAIL', name, (e && e.message) || e); } };
  await step('ensure', async () => { if (S.me.is_admin) await ensureDefaultServer(); });
  await step('users', loadUsers);
  await step('servers', loadServers);
  await step('ensure2', async () => { if (!S.servers.length && S.me.is_admin) { await ensureDefaultServer(); await loadServers(); } });
  $('#auth').classList.add('hidden');
  $('#app').classList.remove('hidden');
  await step('maint', async () => applyMaintenance());
  await step('paint', async () => paintMe());
  await step('presence', async () => startPresence());
  await step('heartbeat', async () => startHeartbeat());
  await step('watchUsers', async () => { if (typeof watchUsers === 'function') watchUsers(); });
  await step('openServer', async () => { if (S.servers.length) await openServer(S.servers[0].id); else renderServers(); });
  await step('claim', async () => maybeOfferOwnerClaim());
}

async function maybeOfferOwnerClaim() {
  if (S.me && S.me.is_admin) return;
  try {
    const { data } = await sb.rpc('owner_status');
    if (!data || data.has_owner || !data.claim_open) return;
    ownerClaimSheet();
  } catch (_) {}
}

function ownerClaimSheet() {
  modal(card => {
    card.innerHTML = `<h3>كود المالك</h3><p>لو معاك كود المالك، اكتبه هنا وتصبح مدير الشلة ولوحة التحكم. لو مش معاك، اقفل وكمّل عادي.</p>
      <div class="field"><label>الكود</label><input id="ocCode" style="direction:ltr" placeholder="SHILLA-..." autocomplete="off"></div>
      <p id="ocErr" class="hint"></p>
      <div class="row"><button class="btn sec" data-close>بعدين</button><button class="btn primary" id="ocGo">تأكيد</button></div>`;
    card.querySelector('#ocGo').onclick = async () => {
      const code = card.querySelector('#ocCode').value.trim();
      if (!code) return;
      const { data, error } = await sb.rpc('claim_owner', { p_code: code });
      if (error) { card.querySelector('#ocErr').textContent = 'حصلت مشكلة، جرب تاني.'; return; }
      if (!data) { card.querySelector('#ocErr').textContent = 'الكود غلط، أو حد تاني بقى المالك.'; return; }
      closeModal();
      await loadMe(); paintMe();
      try {
        await ensureDefaultServer();
        await loadServers();
        if (S.servers.length) await openServer(S.servers[0].id);
      } catch (_) {}
      toast('إنت مالك الشلة دلوقتي — من الإعدادات تقدر تفتح لوحة التحكم', 5000);
    };
  });
}

function paintMe() {
  $('#meName').textContent = S.me.display_name;
  $('#meUser').textContent = '@' + S.me.username;
  $('#meAv').innerHTML = avatarHTML(S.me).replace(/^<span[^>]*>|<\/span>$/g, '');
  $('#meAv2').innerHTML = avatarHTML(S.me).replace(/^<span[^>]*>|<\/span>$/g, '');
  $('#meAv').style.background = S.me.avatar_url ? 'none' : '';
}
