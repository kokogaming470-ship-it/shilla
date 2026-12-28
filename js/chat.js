/* ================= الشلة 4 — chat ================= */

/* ---------- decorations ---------- */
const THEMES = [
  { id: 'classic', name: 'الشلة', own: 'linear-gradient(135deg,#5B6CFF,#8B5CF6)', bg: 'radial-gradient(46% 40% at 80% 0%,rgba(91,124,255,.13),transparent 70%),radial-gradient(42% 36% at 10% 100%,rgba(196,107,255,.10),transparent 70%)' },
  { id: 'sunset', name: 'غروب', own: 'linear-gradient(135deg,#FF7A59,#F0417E)', bg: 'radial-gradient(48% 42% at 85% 0%,rgba(255,122,89,.18),transparent 70%),radial-gradient(44% 38% at 5% 100%,rgba(240,65,126,.14),transparent 70%)' },
  { id: 'ocean', name: 'بحر', own: 'linear-gradient(135deg,#12B5C9,#2E7CF6)', bg: 'radial-gradient(48% 42% at 80% 0%,rgba(18,181,201,.18),transparent 70%),radial-gradient(44% 38% at 10% 100%,rgba(46,124,246,.16),transparent 70%)' },
  { id: 'forest', name: 'شجر', own: 'linear-gradient(135deg,#2FA76B,#7AC74F)', bg: 'radial-gradient(48% 42% at 82% 0%,rgba(47,167,107,.18),transparent 70%),radial-gradient(44% 38% at 8% 100%,rgba(122,199,79,.13),transparent 70%)' },
  { id: 'candy', name: 'سكري', own: 'linear-gradient(135deg,#FF5FA2,#B06BFF)', bg: 'radial-gradient(48% 42% at 84% 0%,rgba(255,95,162,.18),transparent 70%),radial-gradient(44% 38% at 6% 100%,rgba(176,107,255,.16),transparent 70%)' },
  { id: 'gold', name: 'دهبي', own: 'linear-gradient(135deg,#C99B3A,#E4C77E)', bg: 'radial-gradient(48% 42% at 80% 0%,rgba(228,199,126,.15),transparent 70%),radial-gradient(44% 38% at 10% 100%,rgba(201,155,58,.12),transparent 70%)' },
  { id: 'midnight', name: 'ليل', own: 'linear-gradient(135deg,#3B3F63,#6C5CE7)', bg: 'radial-gradient(48% 42% at 80% 0%,rgba(108,92,231,.16),transparent 70%),radial-gradient(44% 38% at 10% 100%,rgba(59,63,99,.2),transparent 70%)' },
  { id: 'rose', name: 'ورد', own: 'linear-gradient(135deg,#E2557B,#8E2D5A)', bg: 'radial-gradient(48% 42% at 82% 0%,rgba(226,85,123,.17),transparent 70%),radial-gradient(44% 38% at 8% 100%,rgba(142,45,90,.15),transparent 70%)' }
];
function themeId(roomId) { return localStorage.getItem('shilla:theme:' + (roomId || 'd')) || 'classic'; }
function applyTheme(roomId) {
  const t = THEMES.find(x => x.id === themeId(roomId)) || THEMES[0];
  document.documentElement.style.setProperty('--bubble-own', t.own);
  const pane = $('#chatPane');
  if (pane) pane.style.setProperty('--thread-bg', t.bg);
  const th = $('#thread');
  if (th) th.style.backgroundImage = t.bg;
}

const STICKERS = {
  heart: '<svg viewBox="0 0 100 100"><defs><linearGradient id="s1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF6B8B"/><stop offset="1" stop-color="#C42B57"/></linearGradient></defs><path d="M50 84S14 62 14 38a19 19 0 0 1 36-9 19 19 0 0 1 36 9c0 24-36 46-36 46z" fill="url(#s1)"/><ellipse cx="36" cy="34" rx="7" ry="5" fill="#fff" opacity=".45"/></svg>',
  fire: '<svg viewBox="0 0 100 100"><defs><linearGradient id="s2" x1="0" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#FF9A3C"/><stop offset=".6" stop-color="#FF5A3C"/><stop offset="1" stop-color="#FFD166"/></linearGradient></defs><path d="M50 88c-16 0-28-11-28-26 0-12 8-19 13-26 4 8 9 10 9 10s-2-16 8-28c2 10 8 15 13 21 6 7 13 12 13 23 0 15-12 26-28 26z" fill="url(#s2)"/><path d="M50 78c-7 0-12-5-12-12 0-6 5-9 7-13 3 5 5 5 5 5s0-6 4-11c1 5 8 8 8 19 0 7-5 12-12 12z" fill="#FFE29A"/></svg>',
  crown: '<svg viewBox="0 0 100 100"><defs><linearGradient id="s3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFE59A"/><stop offset="1" stop-color="#C99B3A"/></linearGradient></defs><path d="M16 72 22 30l18 14 10-24 10 24 18-14 6 42z" fill="url(#s3)"/><rect x="16" y="74" width="68" height="10" rx="5" fill="#C99B3A"/><circle cx="50" cy="44" r="4" fill="#fff" opacity=".7"/></svg>',
  party: '<svg viewBox="0 0 100 100"><path d="M20 80 40 26l34 34z" fill="#7B5CFF"/><path d="M20 80 40 26l12 12z" fill="#C46BFF"/><circle cx="70" cy="30" r="5" fill="#FFD166"/><circle cx="82" cy="46" r="4" fill="#FF6B8B"/><circle cx="62" cy="16" r="3.5" fill="#5FD3A6"/><circle cx="88" cy="22" r="3" fill="#4FA8FF"/></svg>',
  laugh: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="36" fill="#FFD166"/><circle cx="38" cy="42" r="5" fill="#3A2A0A"/><circle cx="62" cy="42" r="5" fill="#3A2A0A"/><path d="M32 56c5 12 31 12 36 0z" fill="#3A2A0A"/><path d="M42 62c4 4 12 4 16 0" stroke="#FF8FA3" stroke-width="4" fill="none"/></svg>',
  cool: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="36" fill="#5FD3A6"/><rect x="22" y="40" width="24" height="14" rx="7" fill="#111"/><rect x="54" y="40" width="24" height="14" rx="7" fill="#111"/><rect x="46" y="44" width="8" height="4" fill="#111"/><path d="M36 66c8 6 20 6 28 0" stroke="#0A2A22" stroke-width="4" fill="none" stroke-linecap="round"/></svg>',
  star: '<svg viewBox="0 0 100 100"><defs><linearGradient id="s4" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFE59A"/><stop offset="1" stop-color="#FF9A3C"/></linearGradient></defs><path d="M50 12l11 23 25 3-18 18 5 25-23-13-23 13 5-25-18-18 25-3z" fill="url(#s4)"/></svg>',
  thumbs: '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="36" fill="#4FA8FF"/><path d="M40 72V46l8-16c1-4 7-4 8 1l-2 12h12c5 0 8 4 6 9l-6 20z" fill="#fff"/><rect x="26" y="46" width="9" height="26" rx="3" fill="#fff"/></svg>'
};
const FX_SHAPES = [
  '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.1-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.9-8 11-8 11z" fill="#FF6B8B"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 2l2.6 6.3 6.8.5-5.2 4.4 1.6 6.6L12 16.9 6.2 19.8l1.6-6.6L2.6 8.8l6.8-.5z" fill="#FFD166"/></svg>',
  '<svg viewBox="0 0 24 24"><path d="M12 2l2 7 7 3-7 3-2 7-2-7-7-3 7-3z" fill="#A98BFF"/></svg>',
  '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" fill="#5FD3A6"/></svg>',
  '<svg viewBox="0 0 24 24"><rect x="4" y="4" width="8" height="8" rx="2" fill="#4FA8FF" transform="rotate(18 8 8)"/></svg>'
];
function burstFx(n) {
  const fx = $('#fx'); if (!fx) return;
  const count = n || 14;
  for (let i = 0; i < count; i++) {
    const s = document.createElement('i');
    s.innerHTML = FX_SHAPES[Math.floor(Math.random() * FX_SHAPES.length)];
    s.style.left = (10 + Math.random() * 80) + 'vw';
    s.style.bottom = (10 + Math.random() * 20) + 'vh';
    s.style.animationDelay = (Math.random() * 260) + 'ms';
    s.style.width = s.style.height = (14 + Math.random() * 16) + 'px';
    fx.append(s);
    setTimeout(() => s.remove(), 1900);
  }
}
function stickerHTML(id) { return `<div class="bubble sticker">${STICKERS[id] || STICKERS.heart}</div>`; }

/* ---------- محادثات (موديل واتساب) ---------- */
S.convs = [];

async function loadConversations() {
  await loadServers();
  S.convs = [];
  const ids = S.servers.map(s => s.id);
  if (!ids.length) return;
  const { data: rooms } = await sb.from('rooms').select('*').in('server_id', ids).order('position');
  const { data: mem } = await sb.from('server_members').select('server_id,user_id,role').in('server_id', ids);
  const textRooms = (rooms || []).filter(r => r.kind === 'text');
  const voiceRooms = (rooms || []).filter(r => r.kind === 'voice');
  let msgs = [], reads = [];
  if (textRooms.length) {
    const r = await sb.from('room_messages').select('id,room_id,author_id,kind,body,file_name,created_at').in('room_id', textRooms.map(x => x.id)).order('id', { ascending: false }).limit(200);
    msgs = r.data || [];
  }
  const rd = await sb.from('room_reads').select('room_id,last_read_at').eq('user_id', S.me.id);
  reads = rd.data || [];
  const lastByRoom = {}, readByRoom = {};
  msgs.forEach(m => { if (!lastByRoom[m.room_id]) lastByRoom[m.room_id] = m; });
  reads.forEach(r => { readByRoom[r.room_id] = r.last_read_at; });
  S.servers.forEach(s => {
    const tr = textRooms.find(r => r.server_id === s.id);
    const vr = voiceRooms.find(r => r.server_id === s.id) || null;
    const members = (mem || []).filter(m => m.server_id === s.id).map(m => m.user_id);
    const last = tr ? lastByRoom[tr.id] : null;
    const rdAt = tr ? readByRoom[tr.id] : null;
    const unread = !!(last && last.author_id !== S.me.id && (!rdAt || new Date(last.created_at) > new Date(rdAt)));
    const others = members.filter(id => id !== S.me.id);
    const otherUser = others.length === 1 ? userById(others[0]) : null;
    const isDM = members.length <= 2 && others.length === 1 && !!otherUser && (s.name === (otherUser.display_name || ''));
    const title = isDM ? (otherUser.display_name || 'محادثة') : s.name;
    S.convs.push({ server: s, room: tr, voiceRoom: vr, members, others, isDM, title, last, unread });
  });
  S.convs.sort((a, b) => {
    const ta = a.last ? new Date(a.last.created_at).getTime() : 0;
    const tb = b.last ? new Date(b.last.created_at).getTime() : 0;
    return tb - ta;
  });
}

function previewText(m) {
  if (!m) return 'ابدأ الكلام';
  if (m.kind === 'image') return 'صورة';
  if (m.kind === 'video') return 'فيديو';
  if (m.kind === 'audio') return 'رسالة صوتية';
  if (m.kind === 'file') return (m.file_name || 'ملف');
  const b = String(m.body || '');
  if (b.startsWith('[[sticker:')) return 'ستيكر';
  return b;
}

function convRow(c) {
  const b = el('button', 'conv' + (S.conv && S.conv.server.id === c.server.id ? ' active' : ''));
  const who = c.last ? userById(c.last.author_id) : null;
  const u = c.isDM ? (userById(c.others[0]) || null) : null;
  const avHTML = (u && u.avatar_url) ? `<span class="av"><img src="${esc(u.avatar_url)}" alt=""></span>`
    : c.isDM ? `<span class="av">${esc((c.title || '؟').trim().charAt(0))}</span>`
      : `<span class="av" style="background:linear-gradient(135deg,#3AC6A8,#2E7CF6)"><svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="#08251F" stroke-width="2" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="10" r="2.4"/><path d="M15.6 14.4c2.6-.3 5 1.5 5 4.2"/></svg></span>`;
  b.innerHTML = avHTML
    + `<span class="conv-txt"><span class="conv-top"><b>${esc(c.title)}</b>${c.last ? `<time>${fmtTime(c.last.created_at)}</time>` : ''}</span>`
    + `<span class="conv-bot"><span>${esc(who && who.id !== S.me.id && !c.isDM ? who.display_name + ': ' : '')}${esc(previewText(c.last))}</span>${c.unread ? '<span class="unread">جديد</span>' : ''}</span></span>`;
  b.onclick = () => openConversation(c.server.id);
  return b;
}

function renderChatList() {
  const box = $('#chatList');
  if (!box) return;
  box.innerHTML = '';
  const q = (($('#search') && $('#search').value) || '').trim().toLowerCase();
  let list = S.convs;
  if (q) list = list.filter(c => (c.title || '').toLowerCase().includes(q));
  if (!list.length) {
    box.append(el('div', 'sect', `<span>${q ? 'مفيش نتايج' : 'مفيش محادثات'}</span>`));
  }
  list.forEach(c => box.append(convRow(c)));
  if (!q) {
    const add = el('button', 'conv');
    add.innerHTML = `<span class="av" style="background:rgba(255,255,255,.08)"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="#D9CCFF" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg></span>
      <span class="conv-txt"><span class="conv-top"><b>محادثة جديدة</b></span><span class="conv-bot"><span>كلّم حد أو اعمل جروب</span></span></span>`;
    add.onclick = newChatSheet;
    box.append(add);
  }
}

async function openConversation(serverId) {
  const c = S.convs.find(x => x.server.id === serverId);
  if (!c) return;
  if (S.conv && S.conv.server.id !== serverId && S.voiceRoom) leaveVoice();
  S.conv = c; S.server = c.server; S.room = c.room;
  renderChatList();
  $('#app').classList.remove('list-open');
  $('#headName').textContent = c.title;
  const other = c.isDM ? userById(c.others[0]) : null;
  $('#headSub').textContent = c.isDM
    ? (other && isOnline(other.id) ? 'متصل دلوقتي' : 'آخر ظهور قريب')
    : `${c.members.length} أعضاء`;
  $('#thread').classList.remove('hidden');
  $('#voiceWrap').classList.add('hidden');
  $('#composer').classList.remove('hidden');
  applyTheme(c.room ? c.room.id : c.server.id);
  const av = (other && other.avatar_url) ? `<span class="av head-av" id="headAv"><img src="${esc(other.avatar_url)}" alt=""></span>`
    : c.isDM ? `<span class="av head-av" id="headAv">${esc((c.title || '؟').charAt(0))}</span>`
      : `<span class="av head-av" id="headAv" style="background:linear-gradient(135deg,#3AC6A8,#2E7CF6)"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="#08251F" stroke-width="2" stroke-linejoin="round"><circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/></svg></span>`;
  const old = $('#headAv'); if (old) old.outerHTML = av;
  await loadMessages(c.room.id);
  subscribeRoom(c.room.id);
  markRead(c.room.id);
  renderMembers();
}

function unsubscribeRoom() {
  S.subs.forEach(ch => { try { sb.removeChannel(ch); } catch (_) {} });
  S.subs = [];
}
function subscribeRoom(roomId) {
  unsubscribeRoom();
  const ch = sb.channel('room:' + roomId)
    .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'room_messages', filter: `room_id=eq.${roomId}` }, async p => {
      if (S.msgs.some(m => m.id === p.new.id)) return;
      let author = userById(p.new.author_id);
      if (!author) { await loadUsers(); author = userById(p.new.author_id); }
      S.msgs.push(Object.assign({}, p.new, { author }));
      renderMessages(true);
      if (S.conv) { S.conv.last = p.new; renderChatList(); }
      if (p.new.author_id !== S.me.id) markRead(roomId);
    })
    .on('postgres_changes', { event: 'DELETE', schema: 'public', table: 'room_messages' }, p => {
      S.msgs = S.msgs.filter(m => m.id !== p.old.id);
      renderMessages();
    })
    .subscribe();
  S.subs.push(ch);
}
async function markRead(roomId) {
  try {
    await sb.from('room_reads').upsert({ room_id: roomId, user_id: S.me.id, last_read_at: nowISO() }, { onConflict: 'room_id,user_id' });
    if (S.conv && S.conv.room && S.conv.room.id === roomId) S.conv.unread = false;
  } catch (_) {}
}

/* ---------- محادثة جديدة / جروب ---------- */
function pickPeople(opts, done) {
  const chosen = new Set();
  modal(card => {
    card.innerHTML = `<h3>${esc(opts.title)}</h3>
      ${opts.withName ? `<div class="field"><label>${esc(opts.nameLabel || 'الاسم')}</label><input id="pkName" maxlength="40"></div>` : ''}
      <div class="search-wrap" style="margin:0 0 10px"><svg viewBox="0 0 24 24" class="ic"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4 4"/></svg><input id="pkSearch" placeholder="بحث"></div>
      <div class="pick" id="pkList" style="max-height:46vh;overflow:auto"></div>
      <div class="row"><button class="btn sec" data-close>إلغاء</button><button class="btn primary" id="pkGo">${esc(opts.goLabel || 'تمام')}</button></div>`;
    const list = card.querySelector('#pkList');
    const draw = () => {
      const q = (card.querySelector('#pkSearch').value || '').trim().toLowerCase();
      list.innerHTML = '';
      S.users.filter(u => u.id !== S.me.id && (!q || (u.display_name || '').toLowerCase().includes(q) || (u.username || '').toLowerCase().includes(q)))
        .forEach(u => {
          const b = el('button', chosen.has(u.id) ? 'on' : '');
          b.style.cssText = chosen.has(u.id) ? 'background:rgba(123,92,255,.2);border-color:rgba(123,92,255,.5)' : '';
          b.innerHTML = avatarHTML(u) + `<span style="flex:1;text-align:start"><b style="font-size:13px">${esc(u.display_name)}</b><br><small style="direction:ltr">@${esc(u.username)}</small></span>${chosen.has(u.id) ? '<span style="color:#A98BFF">✓</span>' : ''}`;
          b.onclick = () => { chosen.has(u.id) ? chosen.delete(u.id) : chosen.add(u.id); draw(); };
          list.append(b);
        });
      if (!list.children.length) list.append(el('div', 'sect', '<span>مفيش حد بالاسم ده</span>'));
    };
    card.querySelector('#pkSearch').oninput = draw;
    draw();
    card.querySelector('#pkGo').onclick = async () => {
      const name = opts.withName ? (card.querySelector('#pkName').value || '').trim() : '';
      if (opts.withName && !name) return toast('اكتب اسم الجروب');
      if (!chosen.size) return toast('اختار حد على الأقل');
      closeModal();
      await done(name, Array.from(chosen));
    };
  });
}

function newChatSheet() {
  modal(card => {
    card.innerHTML = `<h3>محادثة جديدة</h3><p>كلّم حد لوحده، أو اعمل جروب مع صحابك.</p>
      <div class="pick">
        <button data-act="dm"><svg viewBox="0 0 24 24" class="ic"><path d="M4 6.5h16v9H12l-5 4v-4H4z"/></svg><span>محادثة مع حد</span></button>
        <button data-act="group"><svg viewBox="0 0 24 24" class="ic"><circle cx="9" cy="9" r="3"/><path d="M3.5 19c0-3 2.5-5 5.5-5s5.5 2 5.5 5"/><circle cx="17" cy="10" r="2.4"/><path d="M15.6 14.4c2.6-.3 5 1.5 5 4.2"/></svg><span>جروب جديد</span></button>
      </div>`;
    card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      closeModal();
      if (b.dataset.act === 'dm') {
        pickPeople({ title: 'كلّم مين؟', goLabel: 'ابدأ' }, async (name, ids) => {
          const other = userById(ids[0]);
          const srv = await createConversation((other && other.display_name) || 'محادثة', ids);
          if (srv) { await refreshConvs(); await openConversation(srv); }
        });
      } else {
        pickPeople({ title: 'جروب جديد', withName: true, nameLabel: 'اسم الجروب', goLabel: 'اعمله' }, async (name, ids) => {
          const srv = await createConversation(name, ids);
          if (srv) { await refreshConvs(); await openConversation(srv); toast('الجروب اتعمل'); }
        });
      }
    });
  });
}

async function createConversation(name, userIds) {
  const { data, error } = await sb.from('servers').insert({ name: name, owner_id: S.me.id }).select().single();
  if (error) { toast(errText(error)); return null; }
  await sb.from('server_members').insert({ server_id: data.id, user_id: S.me.id, role: 'owner' });
  for (const uid of userIds) {
    const r = await sb.from('server_members').insert({ server_id: data.id, user_id: uid, role: 'member' });
    if (r.error) console.warn('add member failed', r.error.message);
  }
  const r2 = await sb.from('rooms').insert({ server_id: data.id, name: name, kind: 'text', position: 0 });
  if (r2.error) { toast(errText(r2.error)); }
  return data.id;
}

async function refreshConvs() {
  await loadUsers();
  await loadConversations();
  renderChatList();
}

function addMembersSheet() {
  if (!S.conv) return;
  const have = new Set(S.conv.members);
  pickPeople({ title: 'إضافة أعضاء', goLabel: 'ضيفهم' }, async (name, ids) => {
    for (const uid of ids) {
      if (have.has(uid)) continue;
      const { error } = await sb.from('server_members').insert({ server_id: S.conv.server.id, user_id: uid, role: 'member' });
      if (error) toast(errText(error));
    }
    await refreshConvs();
    const c = S.convs.find(x => x.server.id === S.conv.server.id);
    if (c) { S.conv = c; $('#headSub').textContent = c.isDM ? $('#headSub').textContent : `${c.members.length} أعضاء`; renderMembers(); }
    toast('اتضافوا');
  });
}

function chatMenu() {
  if (!S.conv) return;
  const c = S.conv;
  const owner = c.server.owner_id === S.me.id || S.me.is_admin;
  modal(card => {
    card.innerHTML = `<h3>${esc(c.title)}</h3><p>${c.isDM ? 'محادثة فردية' : c.members.length + ' أعضاء'}</p>
      <div class="pick">
        <button data-act="add"><svg viewBox="0 0 24 24" class="ic"><path d="M12 5v14M5 12h14"/></svg><span>إضافة أعضاء</span></button>
        <button data-act="theme"><svg viewBox="0 0 24 24" class="ic"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5v17"/></svg><span>ديكور المحادثة</span></button>
        ${owner ? '<button data-act="del"><svg viewBox="0 0 24 24" class="ic"><path d="M4 7h16M9 7V4.5h6V7M6.5 7l1 13h9l1-13"/></svg><span>مسح المحادثة</span></button>' : '<button data-act="leave"><svg viewBox="0 0 24 24" class="ic"><path d="M14 5l-7 7 7 7"/><path d="M20 5v14"/></svg><span>أطلع من المحادثة</span></button>'}
      </div>`;
    card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act; closeModal();
      if (a === 'add') addMembersSheet();
      if (a === 'theme') themeSheet();
      if (a === 'del') deleteConversation();
      if (a === 'leave') leaveConversation();
    });
  });
}

async function deleteConversation() {
  if (!confirm('متأكد تمسح المحادثة كلها؟')) return;
  await sb.from('servers').delete().eq('id', S.conv.server.id);
  S.conv = null; S.server = null; S.room = null; S.msgs = [];
  await refreshConvs();
  $('#thread').innerHTML = '';
  $('#headName').textContent = 'الشلة';
  $('#headSub').textContent = 'اختار محادثة';
}
async function leaveConversation() {
  await sb.from('server_members').delete().eq('server_id', S.conv.server.id).eq('user_id', S.me.id);
  S.conv = null; S.server = null; S.room = null; S.msgs = [];
  await refreshConvs();
  $('#thread').innerHTML = '';
  $('#headName').textContent = 'الشلة';
  $('#headSub').textContent = 'اختار محادثة';
}

async function ensureVoiceRoom() {
  if (!S.conv) return null;
  if (S.conv.voiceRoom) return S.conv.voiceRoom.id;
  const { data, error } = await sb.from('rooms').insert({ server_id: S.conv.server.id, name: 'مكالمة', kind: 'voice', position: 1 }).select().single();
  if (error) { toast(errText(error)); return null; }
  S.conv.voiceRoom = data;
  return data.id;
}

async function openVoice(roomId) {
  const { data } = await sb.from('rooms').select('*').eq('id', roomId).single();
  if (!data) return;
  S.room = data;
  $('#thread').classList.add('hidden');
  $('#voiceWrap').classList.remove('hidden');
  $('#composer').classList.add('hidden');
  renderVoice();
}

/* ---------- messages ---------- */
async function loadMessages(roomId) {
  const box0 = $('#thread');
  S.msgs = [];
  if (box0) box0.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  const { data, error } = await sb.from('room_messages').select('*').eq('room_id', roomId).order('id', { ascending: false }).limit(60);
  if (error) { toast(errText(error)); return; }
  S.msgs = (data || []).reverse().map(m => Object.assign({}, m, { author: userById(m.author_id) }));
  renderMessages();
}
function renderMessages(force) {
  const box = $('#thread');
  if (!box || !S.room || S.room.kind === 'voice') return;
  const atBottom = force || box.scrollHeight - box.scrollTop - box.clientHeight < 140;
  box.innerHTML = '';
  if (!S.msgs.length) {
    box.append(el('div', 'empty', 'لسه مفيش كلام هنا.<br>اكتب أول رسالة.'));
    return;
  }
  let lastDay = '', lastAuthor = null, lastTs = 0;
  S.msgs.forEach(m => {
    const d = new Date(m.created_at);
    const day = d.toDateString();
    if (day !== lastDay) {
      box.append(el('div', 'daysep', esc(fmtDay(m.created_at))));
      lastDay = day; lastAuthor = null;
    }
    const cont = lastAuthor === m.author_id && (d - lastTs) < 5 * 60000;
    const own = m.author_id === S.me.id;
    const node = el('div', 'msg' + (cont ? ' cont' : '') + (own ? ' own' : ''));
    node.dataset.id = m.id;
    const nm = m.author && (m.author.display_name || m.author.username) || 'مستخدم';
    node.innerHTML = avatarHTML(m.author)
      + '<div class="col">'
      + (!cont ? `<div class="who" style="${own ? 'display:none' : ''}">${esc(nm)}</div>` : '')
      + bodyHTML(m)
      + `<time>${fmtTime(m.created_at)}</time>`
      + '</div>';
    if (m.author_id === S.me.id || S.me.is_admin) {
      const del = el('button', 'del', 'حذف');
      del.onclick = async () => {
        await sb.from('room_messages').delete().eq('id', m.id);
        S.msgs = S.msgs.filter(x => x.id !== m.id);
        renderMessages();
      };
      node.querySelector('.col').append(del);
    }
    box.append(node);
    lastAuthor = m.author_id; lastTs = d;
  });
  if (atBottom) box.scrollTop = box.scrollHeight;
}
function bodyHTML(m) {
  if (m.kind === 'text') {
    const b = String(m.body || '');
    const st = b.match(/^\[\[sticker:([a-z]+)\]\]$/);
    if (st) return stickerHTML(st[1]);
    return `<div class="bubble">${linkify(esc(b))}</div>`;
  }
  const url = fileUrl(m.file_path);
  if (m.kind === 'image') return `<div class="bubble" style="padding:4px"><img src="${esc(url)}" alt="" loading="lazy" data-full="${esc(url)}"></div>`;
  if (m.kind === 'video') return `<div class="bubble" style="padding:4px"><video src="${esc(url)}" controls preload="metadata"></video></div>`;
  if (m.kind === 'audio') return `<div class="bubble"><div class="voice-note" data-src="${esc(url)}"><button title="تشغيل"><svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg></button><span class="bars">${Array.from({ length: 24 }, (_, i) => `<i style="height:${5 + (i * 37 % 15)}px"></i>`).join('')}</span></div></div>`;
  return `<div class="bubble"><a class="file" href="${esc(url)}" target="_blank" rel="noopener"><span class="fi"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 4v12M7 11l5 5 5-5M5 20h14"/></svg></span><span><b>${esc(m.file_name || 'ملف')}</b><small>${fmtSize(m.file_size)}</small></span></a></div>`;
}
function linkify(html) {
  return html.replace(/((https?:\/\/|www\.)[^\s<]+)/g, u => `<a href="${u.startsWith('http') ? u : 'https://' + u}" target="_blank" rel="noopener" style="color:inherit;text-decoration:underline">${u}</a>`);
}
function fileUrl(path) {
  if (!path) return '';
  const { data } = sb.storage.from('shilla').getPublicUrl(path);
  return data.publicUrl;
}

/* lightbox + voice notes */
document.addEventListener('click', async e => {
  const img = e.target.closest('.bubble img[data-full]');
  if (img) { $('#lightboxImg').src = img.dataset.full; $('#lightbox').classList.remove('hidden'); return; }
  const btn = e.target.closest('.voice-note button');
  if (!btn) return;
  const wrap = btn.closest('.voice-note');
  const a = wrap._audio || (wrap._audio = new Audio(wrap.dataset.src));
  if (a.paused) { a.play(); btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>'; a.onended = () => btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
  else { a.pause(); btn.innerHTML = '<svg viewBox="0 0 24 24" width="14" height="14" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>'; }
});

/* ---------- sending ---------- */
async function sendText() {
  const input = $('#input');
  const text = input.value.trim();
  if (!text || !S.room || S.room.kind !== 'text') return;
  input.value = '';
  input.style.height = 'auto';
  const { error } = await sb.from('room_messages').insert({ room_id: S.room.id, author_id: S.me.id, kind: 'text', body: text });
  if (error) { toast(errText(error)); input.value = text; return; }
  burstFx(text.length < 4 ? 8 : 14);
}
async function sendSticker(id) {
  if (!S.room || S.room.kind !== 'text') return toast('افتح روم كتابة الأول');
  await sb.from('room_messages').insert({ room_id: S.room.id, author_id: S.me.id, kind: 'text', body: '[[sticker:' + id + ']]' });
  burstFx(16);
}

function b64(s) { return btoa(unescape(encodeURIComponent(s))); }
async function uploadFile(file, onProgress) {
  if (file.size > CFG.MAX_UPLOAD) throw new Error('الملف أكبر من ١٠٠ ميجا — أقصى حجم للملف ١٠٠ ميجا.');
  const ext = ((file.name || '').match(/\.[A-Za-z0-9]{1,8}$/) || [''])[0];
  const path = `${S.room.id}/${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}${ext}`;
  const big = file.size > 5 * 1024 * 1024;
  if (!big) {
    const { error } = await sb.storage.from('shilla').upload(path, file, { contentType: file.type || 'application/octet-stream', upsert: false });
    if (error) throw error;
    onProgress && onProgress(100);
    return path;
  }
  const { data: { session } } = await sb.auth.getSession();
  const token = session.access_token;
  const md = [['bucketName', 'shilla'], ['objectName', path], ['contentType', file.type || 'application/octet-stream'], ['cacheControl', '3600']]
    .map(([k, v]) => `${k} ${b64(v)}`).join(',');
  const base = CFG.SUPABASE_URL + '/storage/v1/upload/resumable';
  const init = await fetch(base, {
    method: 'POST',
    headers: { authorization: 'Bearer ' + token, apikey: CFG.SUPABASE_ANON_KEY, 'tus-resumable': '1.0.0', 'upload-length': String(file.size), 'upload-metadata': md, 'x-upsert': 'false' }
  });
  if (!init.ok) throw new Error('الرفع مشتغلش (' + init.status + ')');
  const loc = init.headers.get('location');
  if (!loc) throw new Error('الرفع مشتغلش');
  const url = /^https?:/i.test(loc) ? loc : new URL(loc, CFG.SUPABASE_URL).toString();
  const CHUNK = 6 * 1024 * 1024;
  let off = 0;
  while (off < file.size) {
    const chunk = file.slice(off, Math.min(off + CHUNK, file.size));
    const start = off;
    off = await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      xhr.open('PATCH', url, true);
      xhr.setRequestHeader('authorization', 'Bearer ' + token);
      xhr.setRequestHeader('apikey', CFG.SUPABASE_ANON_KEY);
      xhr.setRequestHeader('tus-resumable', '1.0.0');
      xhr.setRequestHeader('upload-offset', String(start));
      xhr.setRequestHeader('content-type', 'application/octet-stream');
      xhr.upload.onprogress = ev => onProgress && onProgress(Math.round((start + ev.loaded) / file.size * 100));
      xhr.onload = () => {
        const o = Number(xhr.getResponseHeader('upload-offset'));
        if (xhr.status >= 200 && xhr.status < 300 && !isNaN(o)) resolve(o); else reject(new Error('الرفع وقف (' + xhr.status + ')'));
      };
      xhr.onerror = () => reject(new Error('النت قطع أثناء الرفع'));
      xhr.send(chunk);
    });
    onProgress && onProgress(Math.round(off / file.size * 100));
  }
  return path;
}

async function sendFiles(files) {
  if (!S.room || S.room.kind !== 'text') { toast('افتح روم كتابة الأول عشان تبعت ملف'); return; }
  for (const file of Array.from(files)) {
    if (file.size > CFG.MAX_UPLOAD) { toast('«' + (file.name || 'الملف') + '» أكبر من ١٠٠ ميجا — اختار ملف أصغر.', 5000); continue; }
    const t = toast('بنرفع ' + (file.name || 'ملف') + '… 0%', 600000);
    try {
      const path = await uploadFile(file, p => { t.textContent = `بنرفع ${file.name}… ${p}%`; });
      const type = file.type || '';
      const kind = type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : type.startsWith('audio/') ? 'audio' : 'file';
      const { error } = await sb.from('room_messages').insert({ room_id: S.room.id, author_id: S.me.id, kind, body: null, file_path: path, file_name: file.name, file_size: file.size, mime: type });
      if (error) throw error;
      t.remove();
      if (kind === 'image') burstFx(10);
    } catch (e) { t.remove(); toast(errText(e), 4000); }
  }
}

/* ---------- voice recording ---------- */
let rec = null, recChunks = [], recStart = 0;
async function toggleRecord() {
  const btn = $('#btnMic');
  if (rec) { rec.stop(); return; }
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    recChunks = [];
    rec = new MediaRecorder(stream, { mimeType: MediaRecorder.isTypeSupported('audio/webm') ? 'audio/webm' : '' });
    recStart = Date.now();
    rec.ondataavailable = e => e.data.size && recChunks.push(e.data);
    rec.onstop = async () => {
      btn.classList.remove('recording');
      const secs = (Date.now() - recStart) / 1000;
      stream.getTracks().forEach(t => t.stop());
      const blob = new Blob(recChunks, { type: 'audio/webm' });
      rec = null;
      if (secs < 0.6) return;
      const file = new File([blob], `voice-${Date.now()}.webm`, { type: 'audio/webm' });
      const t = toast('بنرفع الرسالة الصوتية… 0%', 600000);
      try {
        const path = await uploadFile(file, p => t.textContent = `بنرفع الرسالة الصوتية… ${p}%`);
        await sb.from('room_messages').insert({ room_id: S.room.id, author_id: S.me.id, kind: 'audio', file_path: path, file_name: file.name, file_size: file.size, mime: 'audio/webm' });
        t.remove();
      } catch (e) { t.remove(); toast(errText(e), 4000); }
    };
    rec.start();
    btn.classList.add('recording');
    toast('بنسجل… دوس تاني عشان تبعت');
  } catch (e) { toast('مش قادر أوصل للمايك'); }
}

/* ---------- live users ---------- */
function watchUsers() {
  sb.channel('users-watch')
    .on('postgres_changes', { event: '*', schema: 'public', table: 'app_users' }, async () => {
      await loadUsers();
      S.msgs.forEach(m => { m.author = userById(m.author_id); });
      if (S.room && S.room.kind === 'text') renderMessages();
      renderMembers();
      renderChatList();
    }).subscribe();
}

/* ---------- members ---------- */
async function renderMembers() {
  if (!S.server) return;
  const mem = await loadServerMembers(S.server.id);
  const ids = new Set(mem.map(m => m.user_id));
  const list = S.users.filter(u => ids.has(u.id)).sort((a, b) => (isOnline(b.id) ? 1 : 0) - (isOnline(a.id) ? 1 : 0));
  const c = $('#memCount'); if (c) c.textContent = list.length ? `(${list.length})` : '';
  const box = $('#memberList');
  if (!box) return;
  box.innerHTML = '';
  list.forEach(u => {
    const b = el('button', 'member');
    const sub = (u.now_playing && !u.hide_activity) ? activityLine(u) : (isOnline(u.id) ? 'متصل دلوقتي' : (u.last_seen_at ? 'آخر ظهور ' + fmtDay(u.last_seen_at) : ''));
    b.innerHTML = avatarHTML(u) + `<div class="mi"><b>${esc(u.display_name)}</b><small>${sub}</small></div><span class="pdot ${isOnline(u.id) ? 'on' : ''}" data-uid="${u.id}"></span>`;
    b.onclick = () => openProfile(u);
    box.append(b);
  });
  if (!list.length) box.append(el('div', 'sect', '<span>مفيش أعضاء</span>'));
}
function toggleMembers() {
  const c = $('#membersCol');
  const on = c.classList.contains('hidden');
  c.classList.toggle('hidden', !on);
  $('#btnMembers').classList.toggle('on', on);
  if (on) renderMembers();
}

async function openProfile(u) {
  const tier = badgeFor(u.activity_seconds);
  const nxt = nextTier(u.activity_seconds);
  let games = [];
  try {
    const { data } = await sb.from('playtime').select('kind,name,seconds').eq('user_id', u.id).order('seconds', { ascending: false }).limit(6);
    games = data || [];
  } catch (_) {}
  const hours = (u.activity_seconds || 0) / 3600;
  const pct = nxt ? Math.min(100, Math.round((hours - tier.h) / (nxt.h - tier.h) * 100)) : 100;
  modal(card => {
    card.innerHTML = `
      <div class="profile-banner" style="${u.banner_url ? `background-image:url('${esc(u.banner_url)}')` : ''}"></div>
      <div class="profile-head">
        ${avatarHTML(u, 'big')}
        <div class="ph-txt">
          <h3>${esc(u.display_name)} ${badgeSVG(tier, 22)}</h3>
          <p style="direction:ltr">@${esc(u.username)}</p>
          ${u.bio ? `<p class="bio">${esc(u.bio)}</p>` : ''}
          <p class="np-line">${activityLine(u) || (isOnline(u.id) ? 'متصل دلوقتي' : 'مش متصل')}</p>
        </div>
      </div>
      <div class="badge-row">
        <div class="badge-box">${badgeSVG(tier, 40)}<div><b>${tier.name}</b><small>${fmtHours(u.activity_seconds)}</small></div></div>
        <div class="badge-progress">
          <div class="bp-bar"><i style="width:${pct}%"></i></div>
          <small>${nxt ? `فاضل ${Math.max(0, nxt.h - Math.floor(hours))} ساعة على «${nxt.name}»` : 'وصلت أعلى مرحلة'}</small>
        </div>
      </div>
      ${games.length ? `<h4 class="sec-title">أكتر حاجة بيلعبها</h4><div class="games">${games.map(g => `<div class="game"><span class="gk ${g.kind}">${g.kind === 'game' ? 'G' : 'A'}</span><b>${esc(g.name)}</b><small>${fmtHours(g.seconds)}</small></div>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:16px">
        <button class="btn sec" id="pRing">رن عليه</button>
        <button class="btn sec" data-close>تمام</button>
      </div>`;
    const ring = card.querySelector('#pRing');
    if (ring) ring.onclick = async () => {
      closeModal();
      const vid = await ensureVoiceRoom();
      if (!vid) return;
      ringUsers([u.id], { id: vid, name: 'مكالمة' });
    };
  });
}

/* ---------- themes & stickers ---------- */
function themeSheet() {
  modal(card => {
    const cur = themeId(S.room && S.room.id);
    card.innerHTML = `<h3>ديكور المحادثة</h3><p>اختار شكل الرسايل والخلفية.</p>
      <div class="themes">${THEMES.map(t => `<button class="theme-swatch ${t.id === cur ? 'sel' : ''}" data-t="${t.id}" style="background:${t.bg},#0B0C14"><span style="position:absolute;inset:auto 8px 8px auto;width:46px;height:16px;border-radius:9px;background:${t.own}"></span></button>`).join('')}</div>
      <div class="row"><button class="btn sec" data-close>تمام</button></div>`;
    card.querySelectorAll('[data-t]').forEach(b => b.onclick = () => {
      localStorage.setItem('shilla:theme:' + (S.room ? S.room.id : 'd'), b.dataset.t);
      card.querySelectorAll('[data-t]').forEach(x => x.classList.toggle('sel', x === b));
      applyTheme(S.room && S.room.id);
      toast('الديكور اتغير');
    });
  });
}
function stickerSheet() {
  modal(card => {
    card.innerHTML = `<h3>ستيكرز</h3><p>دوس على أي واحدة تتبعت على طول.</p>
      <div class="stickers">${Object.keys(STICKERS).map(k => `<button data-s="${k}">${STICKERS[k]}</button>`).join('')}</div>
      <div class="row"><button class="btn sec" data-close>قفل</button></div>`;
    card.querySelectorAll('[data-s]').forEach(b => b.onclick = () => { closeModal(); sendSticker(b.dataset.s); });
  });
}

/* ---------- my settings ---------- */
function settingsSheet() {
  modal(card => {
    card.innerHTML = `<h3>حسابي</h3>
      <div style="display:flex;gap:14px;align-items:center;margin-bottom:14px">
        ${avatarHTML(S.me)}<div><b>${esc(S.me.display_name)}</b><p style="margin:0;color:var(--mut2);direction:ltr">@${esc(S.me.username)}</p></div>
      </div>
      <div class="field"><label>الاسم اللي هيظهر</label><input id="stName" maxlength="40" value="${esc(S.me.display_name)}"></div>
      <div class="field"><label>نبذة عنك</label><input id="stBio" maxlength="120" value="${esc(S.me.bio || '')}" placeholder="سطر عنك"></div>
      <div class="field"><label>صورة الحساب</label><input id="stAv" type="file" accept="image/*"></div>
      <div class="field"><label>بانر البروفايل</label><input id="stBanner" type="file" accept="image/*"></div>
      <label style="display:flex;gap:8px;align-items:center;font-size:13px;color:var(--mut);margin-bottom:10px">
        <input type="checkbox" id="stHide" ${S.me.hide_activity ? 'checked' : ''}> أخفي اللي بفتحه عن الناس</label>
      <p class="hint">اسم المستخدم بيتغيّر من لوحة التحكم بس.</p>
      ${S.me.is_admin ? '<a class="btn sec" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" href="panel.html">لوحة التحكم</a>' : ''}
      <a class="btn sec" style="display:block;text-align:center;text-decoration:none;margin-bottom:8px" href="shilla-android.apk" download>نزّل تطبيق الأندرويد</a>
      <a class="btn sec" style="display:block;text-align:center;text-decoration:none;margin-bottom:10px" href="https://github.com/kokogaming470-ship-it/shilla/releases/download/v3.2/Shilla-3.2-win.zip" target="_blank" rel="noopener">نزّل تطبيق الكمبيوتر (ويندوز)</a>
      <div class="row"><button class="btn sec" id="stOut">اطلع من الحساب</button><button class="btn primary" id="stSave">حفظ</button></div>`;
    card.querySelector('#stSave').onclick = async () => {
      const name = card.querySelector('#stName').value.trim();
      const bio = card.querySelector('#stBio').value.trim();
      const f = card.querySelector('#stAv').files[0];
      const bf = card.querySelector('#stBanner').files[0];
      const hide = card.querySelector('#stHide').checked;
      const patch = {};
      if (hide !== !!S.me.hide_activity) patch.hide_activity = hide;
      if (bio !== (S.me.bio || '')) patch.bio = bio;
      if (name && name !== S.me.display_name) patch.display_name = name;
      if (bf) {
        try {
          const ext = (bf.name.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0];
          const path = `${S.me.id}/banner${ext}`;
          const { error } = await sb.storage.from('avatars').upload(path, bf, { upsert: true, contentType: bf.type });
          if (error) throw error;
          const { data } = sb.storage.from('avatars').getPublicUrl(path);
          patch.banner_url = data.publicUrl + '?v=' + Date.now();
        } catch (e) { toast(errText(e)); }
      }
      if (f) {
        try {
          const ext = (f.name.match(/\.[a-z0-9]+$/i) || ['.jpg'])[0];
          const path = `${S.me.id}/avatar${ext}`;
          const { error } = await sb.storage.from('avatars').upload(path, f, { upsert: true, contentType: f.type });
          if (error) throw error;
          const { data } = sb.storage.from('avatars').getPublicUrl(path);
          patch.avatar_url = data.publicUrl + '?v=' + Date.now();
        } catch (e) { toast(errText(e)); }
      }
      if (Object.keys(patch).length) {
        const { error } = await sb.from('app_users').update(patch).eq('id', S.me.id);
        if (error) return toast(errText(error));
        await loadMe(); paintMe(); await loadUsers(); renderMembers();
      }
      closeModal();
      toast('اتحفظ');
    };
    card.querySelector('#stOut').onclick = async () => { await sb.auth.signOut(); location.reload(); };
  });
}
