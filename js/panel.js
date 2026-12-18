/* ================= الشلة — panel logic ================= */
const CFG = window.SHILLA;
const sb = window.supabase.createClient(CFG.SUPABASE_URL, CFG.SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let ME = null, USERS = [], STATS = {};

function toast(t) {
  const n = document.createElement('div');
  n.className = 'toast'; n.textContent = t;
  $('#toasts').append(n);
  setTimeout(() => n.remove(), 2800);
}
const fmtH = s => {
  s = Math.round(s || 0);
  const h = Math.floor(s / 3600), m = Math.round((s % 3600) / 60);
  return h ? `${h} س ${m} د` : `${m} د`;
};
const fmtWhen = t => t ? new Date(t).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '—';
function av(u) {
  const initial = (u.display_name || u.username || '؟').charAt(0).toUpperCase();
  const style = u.accent ? `background:linear-gradient(135deg,${u.accent},#3AC6A8)` : '';
  return u.avatar_url
    ? `<span class="av" style="${style}"><img src="${esc(u.avatar_url)}" alt=""></span>`
    : `<span class="av" style="${style}">${esc(initial)}</span>`;
}

/* ---------- gate ---------- */
$('#gateForm').onsubmit = async e => {
  e.preventDefault();
  const f = e.target;
  $('#gateErr').classList.add('hidden');
  const { error } = await sb.auth.signInWithPassword({ email: f.email.value.trim(), password: f.pass.value });
  if (error) { $('#gateErr').textContent = 'الإيميل أو كلمة السر غلط'; $('#gateErr').classList.remove('hidden'); return; }
  await start();
};
$('#btnOut').onclick = async () => { await sb.auth.signOut(); location.reload(); };

async function start() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { $('#gate').classList.remove('hidden'); $('#dash').classList.add('hidden'); return; }
  const { data: me } = await sb.from('app_users').select('*').eq('id', user.id).maybeSingle();
  if (!me || !me.is_admin) {
    $('#gateErr').textContent = 'الحساب ده مش مدير.';
    $('#gateErr').classList.remove('hidden');
    await sb.auth.signOut();
    return;
  }
  ME = me;
  $('#gate').classList.add('hidden');
  $('#dash').classList.remove('hidden');
  await refresh();
  watch();
  setInterval(refresh, 20000);
}

/* ---------- data ---------- */
async function refresh() {
  const [st, us, set] = await Promise.all([
    sb.rpc('admin_stats'),
    sb.rpc('admin_users'),
    sb.from('app_settings').select('*').eq('id', 1).maybeSingle()
  ]);
  if (st.error) toast(st.error.message);
  STATS = st.data || {};
  USERS = us.data || [];
  renderStats();
  renderUsers();
  if (set.data) {
    $('#maintOn').checked = !!set.data.maintenance;
    $('#maintTitle').value = set.data.maintenance_title || '';
    $('#maintMsg').value = set.data.maintenance_message || '';
    $('#maintTag').textContent = set.data.maintenance ? 'شغال' : 'مقفول';
    $('#maintTag').className = 'tag' + (set.data.maintenance ? ' on' : '');
  }
  loadFeed();
}

function renderStats() {
  const cards = [
    ['الناس', STATS.users || 0, 'حساب مسجل'],
    ['متصل دلوقتي', STATS.online_now || 0, 'آخر دقيقتين'],
    ['رسايل النهاردة', STATS.messages_today || 0, `من ${STATS.messages || 0} إجمالي`],
    ['إجمالي القعدة', fmtH(STATS.online_seconds), 'كل الناس'],
    ['إجمالي المكالمات', fmtH(STATS.call_seconds), 'وقت الكلام'],
    ['سيرفرات / رومات', `${STATS.servers || 0} / ${STATS.rooms || 0}`, 'اللي موجود']
  ];
  $('#stats').innerHTML = cards.map(([t, v, s], i) =>
    `<div class="stat${i === 1 ? ' accent' : ''}"><b>${esc(String(v))}</b><small>${esc(t)} · ${esc(s)}</small></div>`).join('');
}

function renderUsers() {
  const q = $('#q').value.trim().toLowerCase();
  const sort = $('#sort').value;
  let list = USERS.filter(u => !q || (u.display_name || '').toLowerCase().includes(q) || (u.username || '').toLowerCase().includes(q));
  const cmp = {
    online: (a, b) => b.online_seconds - a.online_seconds,
    messages: (a, b) => b.message_count - a.message_count,
    calls: (a, b) => b.call_seconds - a.call_seconds,
    recent: (a, b) => new Date(b.last_seen_at || 0) - new Date(a.last_seen_at || 0),
    new: (a, b) => new Date(b.created_at) - new Date(a.created_at)
  }[sort];
  list = list.slice().sort(cmp);
  const now = Date.now();
  $('#usersTbl').querySelector('tbody').innerHTML = list.map(u => {
    const online = u.last_seen_at && (now - new Date(u.last_seen_at)) < 120000;
    return `<tr data-id="${u.id}">
      <td><div class="u">${av(u)}<span>${esc(u.display_name)}</span>${u.is_admin ? '<span class="tag admin">مدير</span>' : ''}</div></td>
      <td style="direction:ltr">@${esc(u.username)}</td>
      <td>${u.is_banned ? '<span class="tag ban">موقوف</span>' : online ? '<span class="tag on">متصل</span>' : '<span class="tag">مش متصل</span>'}</td>
      <td>${fmtH(u.online_seconds)}</td>
      <td>${fmtH(u.call_seconds)}</td>
      <td>${u.message_count || 0}</td>
      <td>${fmtWhen(u.last_seen_at)}</td>
    </tr>`;
  }).join('') || '<tr><td colspan="7" style="text-align:center;color:var(--mut2);padding:24px">مفيش نتايج</td></tr>';
  $$('#usersTbl tbody tr').forEach(tr => tr.onclick = () => openUser(tr.dataset.id));
}
$('#q').oninput = renderUsers;
$('#sort').onchange = renderUsers;

async function loadFeed() {
  const { data } = await sb.from('room_messages').select('id,body,kind,created_at,author_id,rooms(name)').order('id', { ascending: false }).limit(30);
  const box = $('#feed');
  box.innerHTML = (data || []).map(m => {
    const u = USERS.find(x => x.id === m.author_id) || { display_name: 'حد' };
    const text = m.kind === 'text' ? (m.body || '') : `[${m.kind}]`;
    return `<div class="feed-item"><b>${esc(u.display_name)}</b><small>#${esc(m.rooms ? m.rooms.name : '')} · ${fmtWhen(m.created_at)}</small><p>${esc(text)}</p></div>`;
  }).join('') || '<div class="feed-item" style="color:var(--mut2)">مفيش رسايل لسه</div>';
}

/* ---------- maintenance ---------- */
$('#maintSave').onclick = async () => {
  const on = $('#maintOn').checked;
  const { error } = await sb.rpc('admin_maintenance', { p_on: on, p_title: $('#maintTitle').value || null, p_msg: $('#maintMsg').value || null });
  if (error) return toast(error.message);
  toast(on ? 'الصيانة شغالة — الناس هتشوف الشاشة' : 'الصيانة اتقفلت');
  refresh();
};
$('#maintOn').onchange = () => { $('#maintSave').classList.add('primary'); };

/* ---------- user drawer ---------- */
async function openUser(id) {
  const { data, error } = await sb.rpc('admin_user_detail', { p_id: id });
  if (error) return toast(error.message);
  const u = data.user;
  const days = (data.days || []).slice().reverse();
  const max = Math.max(1, ...days.map(d => d.online_seconds || 0));
  $('#drawerCard').innerHTML = `
    <div class="drawer-head">${av(u)}<div><h3>${esc(u.display_name)}</h3><div class="muted">@${esc(u.username)}</div></div>
      <button class="btn sec" style="margin-inline-start:auto" id="dClose">اقفل</button></div>
    <div class="kv">
      <div><b>${fmtH(u.online_seconds)}</b><small>قعدة كلها</small></div>
      <div><b>${fmtH(u.call_seconds)}</b><small>مكالمات</small></div>
      <div><b>${u.message_count || 0}</b><small>رسايل</small></div>
      <div><b>${fmtWhen(u.created_at)}</b><small>انضم</small></div>
    </div>
    <div class="field"><label>اسم المستخدم</label><input id="dUser" value="${esc(u.username)}" style="direction:ltr"></div>
    <div class="field"><label>الاسم اللي بيظهر</label><input id="dName" value="${esc(u.display_name)}"></div>
    <div class="row" style="display:flex;gap:8px;flex-wrap:wrap">
      <button class="btn primary" id="dSave">حفظ</button>
      <button class="btn sec" id="dBan">${u.is_banned ? 'رجّعه' : 'وقفه'}</button>
      <button class="btn sec" id="dAdmin">${u.is_admin ? 'شيل الإدارة' : 'خليه مدير'}</button>
    </div>
    <h3 style="margin:20px 0 6px;font-size:13px">آخر ١٤ يوم</h3>
    <div class="bars">${days.map(d => `<i style="height:${Math.max(4, (d.online_seconds || 0) / max * 60)}px" title="${d.day}: ${fmtH(d.online_seconds)}"></i>`).join('') || '<small style="color:var(--mut2)">مفيش بيانات</small>'}</div>
    <h3 style="margin:18px 0 6px;font-size:13px">آخر رسايله</h3>
    <div class="recent">${(data.recent || []).map(m => `<div><b>#${esc(m.room || '')}</b> <small>${fmtWhen(m.created_at)}</small><div>${esc(m.kind === 'text' ? (m.body || '') : '[' + m.kind + '] ' + (m.file_name || ''))}</div></div>`).join('') || '<div style="color:var(--mut2)">مفيش</div>'}</div>`;
  $('#drawer').classList.remove('hidden');
  $('#drawer').onclick = e => { if (e.target.id === 'drawer') $('#drawer').classList.add('hidden'); };
  $('#dClose').onclick = () => $('#drawer').classList.add('hidden');
  $('#dSave').onclick = async () => {
    const un = $('#dUser').value.trim(), dn = $('#dName').value.trim();
    let err = null;
    if (un && un !== u.username) { const r = await sb.rpc('admin_set_username', { p_id: id, p_username: un }); if (r.error) err = 'اسم المستخدم مش صالح أو محجوز'; }
    if (dn && dn !== u.display_name) { const r = await sb.rpc('admin_set_display', { p_id: id, p_display_name: dn }); if (r.error) err = r.error.message; }
    if (err) return toast(err);
    toast('اتحفظ');
    refresh(); openUser(id);
  };
  $('#dBan').onclick = async () => {
    const r = await sb.rpc('admin_set_flags', { p_id: id, p_banned: !u.is_banned });
    if (r.error) return toast(r.error.message);
    toast(u.is_banned ? 'اتفتح' : 'اتوقف');
    refresh(); openUser(id);
  };
  $('#dAdmin').onclick = async () => {
    const r = await sb.rpc('admin_set_flags', { p_id: id, p_admin: !u.is_admin });
    if (r.error) return toast(r.error.message);
    toast('اتغير');
    refresh(); openUser(id);
  };
}

/* ---------- realtime ---------- */
function watch() {
  sb.channel('panel-watch')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, () => refresh())
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages' }, () => loadFeed())
    .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'app_settings' }, () => refresh())
    .subscribe();
}

start().catch(e => { console.error(e); $('#gate').classList.remove('hidden'); });
