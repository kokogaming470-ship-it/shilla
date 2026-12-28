/* ================= الشلة — chat ================= */

/* ---------- servers ---------- */
function renderServers() {
  const box = $('#serverList');
  box.innerHTML = '';
  S.servers.forEach(s => {
    const b = el('button', 'srv' + (S.server && S.server.id === s.id ? ' active' : ''));
    b.title = s.name;
    b.innerHTML = s.icon_url ? `<img src="${esc(s.icon_url)}" alt="">` : esc((s.name || '؟').trim().charAt(0));
    b.onclick = () => openServer(s.id);
    box.append(b);
  });
}
async function openServer(id) {
  const srv = S.servers.find(s => s.id === id);
  if (!srv) return;
  S.server = srv;
  S.room = null;
  if (S.voiceRoom) leaveVoice();
  renderServers();
  $('#srvName').textContent = srv.name;
  $('#srvSub').textContent = 'سيرفر';
  await loadRooms(id);
  renderRooms();
  const first = S.rooms.find(r => r.kind === 'text') || S.rooms[0];
  if (first) openRoom(first.id);
}

function renderRooms() {
  const box = $('#roomList');
  box.innerHTML = '';
  const groups = [{ k: 'text', t: 'رومات الكتابة' }, { k: 'voice', t: 'الرومات الصوتية' }];
  groups.forEach(g => {
    const list = S.rooms.filter(r => r.kind === g.k);
    if (!list.length) return;
    box.append(el('div', 'room-group', esc(g.t)));
    list.forEach(r => {
      const inVoice = Object.values(S.presence).filter(p => p.room_id === r.id).length;
      const b = el('button', 'room' + (S.room && S.room.id === r.id ? ' active' : '') + (inVoice ? ' live' : ''));
      b.innerHTML = (g.k === 'text'
        ? '<svg viewBox="0 0 24 24" class="ic"><path d="M5 6h14M5 12h14M5 18h9"/></svg>'
        : '<svg viewBox="0 0 24 24" class="ic"><path d="M12 4v10M12 14a4 4 0 0 1-4-4M12 14a4 4 0 0 0 4-4M8 20h8"/></svg>')
        + `<span>${esc(r.name)}</span>` + (inVoice ? `<span class="dotlive" title="${inVoice} في الروم"></span>` : '');
      b.onclick = () => { if (g.k === 'voice') { openRoom(r.id); } else openRoom(r.id); };
      box.append(b);
    });
  });
  if (!S.server) {
    const box2 = $('#msgs');
    if (box2) box2.innerHTML = '<div class="empty">مفيش سيرفر مفتوح.<br>من الشمال: ادخل سيرفر بكود دعوة، أو ابدأ سيرفر لنفسك.</div>';
    const rn = $('#roomName'); if (rn) rn.textContent = 'الشلة';
  }
  if (!S.rooms.length) {
    if (!S.server) {
      const j = el('button', 'room', '<span>⇥</span><span>ادخل سيرفر بكود</span>');
      j.onclick = joinByCodeSheet;
      const n = el('button', 'room', '<span>✳</span><span>سيرفر جديد</span>');
      n.onclick = newServerSheet;
      box.append(el('div', 'room-group', 'ابدأ'), j, n);
    } else {
      box.append(el('div', 'room-group', 'مفيش رومات — اعمل واحد من ⋯'));
    }
  }
}

/* ---------- room ---------- */
async function openRoom(id) {
  const room = S.rooms.find(r => r.id === id);
  if (!room) return;
  if (S.room && S.room.id !== id && S.voiceRoom && S.voiceRoom !== id) leaveVoice();
  S.room = room;
  renderRooms();
  $('#roomName').textContent = (room.kind === 'voice' ? '◉ ' : '# ') + room.name;
  $('#roomSub').textContent = room.topic || (room.kind === 'voice' ? 'روم صوتي' : '');
  $('#chatWrap').classList.toggle('hidden', room.kind === 'voice');
  $('#voiceWrap').classList.toggle('hidden', room.kind !== 'voice');
  $('#composer').classList.toggle('hidden', room.kind === 'voice');
  $('#btnMembers').classList.remove('on');
  if (room.kind === 'voice') { renderVoice(); }
  else {
    await loadMessages(room.id);
    subscribeRoom(room.id);
    markRead(room.id);
  }
  renderMembers();
}

function unsubscribeRoom() {
  S.subs.forEach(c => { try { sb.removeChannel(c); } catch (_) {} });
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
      renderMessages();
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
  } catch (_) {}
}

/* ---------- messages ---------- */
async function loadMessages(roomId) {
  const box0 = $('#msgs');
  if (box0 && !S.msgs.length) box0.innerHTML = '<div class="skel"></div><div class="skel"></div><div class="skel"></div>';
  const { data, error } = await sb.from('room_messages').select('*').eq('room_id', roomId).order('id', { ascending: false }).limit(60);
  if (error) { toast(errText(error)); return; }
  S.msgs = (data || []).reverse().map(m => Object.assign({}, m, { author: userById(m.author_id) }));
  renderMessages();
}
function renderMessages() {
  const box = $('#msgs');
  const atBottom = box.scrollHeight - box.scrollTop - box.clientHeight < 120;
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
    node.innerHTML = avatarHTML(m.author)
      + `<div class="msg-body">`
      + (cont ? '' : `<div class="msg-head"><b style="${m.author && m.author.accent ? 'color:' + esc(m.author.accent) : ''}">${esc((m.author && (m.author.display_name || m.author.username)) || 'مستخدم')}</b><time>${fmtTime(m.created_at)}</time></div>`)
      + bodyHTML(m) + `</div>`;
    if (m.author_id === S.me.id || S.me.is_admin) {
      const del = el('button', 'del', 'حذف');
      del.onclick = async () => {
        await sb.from('room_messages').delete().eq('id', m.id);
        S.msgs = S.msgs.filter(x => x.id !== m.id);
        renderMessages();
      };
      node.append(del);
    }
    box.append(node);
  });
  if (atBottom) box.scrollTop = box.scrollHeight;
}
function bodyHTML(m) {
  if (m.kind === 'text') return `<div class="msg-text">${esc(m.body || '')}</div>`;
  const url = fileUrl(m.file_path);
  if (m.kind === 'image') return `<img class="msg-img" src="${esc(url)}" alt="" loading="lazy">`;
  if (m.kind === 'video') return `<video class="msg-vid" src="${esc(url)}" controls preload="metadata"></video>`;
  if (m.kind === 'audio') return `<div class="voice-note" data-src="${esc(url)}"><button title="تشغيل">▶</button><span class="wave">${Array.from({ length: 22 }, (_, i) => `<i style="height:${4 + (i * 37 % 14)}px"></i>`).join('')}</span><small>صوتية</small></div>`;
  return `<a class="file-card" href="${esc(url)}" target="_blank" rel="noopener"><span class="fi">⤓</span><span><b>${esc(m.file_name || 'ملف')}</b><small>${fmtSize(m.file_size)}</small></span></a>`;
}
function fileUrl(path) {
  if (!path) return '';
  const { data } = sb.storage.from('shilla').getPublicUrl(path);
  return data.publicUrl;
}
async function signedFileUrl(path) {
  const { data, error } = await sb.storage.from('shilla').createSignedUrl(path, 60 * 60 * 6);
  if (error) return '';
  return data.signedUrl;
}

/* voice note playback */
document.addEventListener('click', async e => {
  const btn = e.target.closest('.voice-note button');
  if (!btn) return;
  const wrap = btn.closest('.voice-note');
  const a = wrap._audio || (wrap._audio = new Audio(wrap.dataset.src));
  if (a.paused) { a.play(); btn.textContent = '❚❚'; a.onended = () => btn.textContent = '▶'; }
  else { a.pause(); btn.textContent = '▶'; }
});

/* ---------- sending ---------- */
async function sendText() {
  const input = $('#input');
  const text = input.value.trim();
  if (!text || !S.room || S.room.kind !== 'text') return;
  input.value = '';
  input.style.height = 'auto';
  const { error } = await sb.from('room_messages').insert({ room_id: S.room.id, author_id: S.me.id, kind: 'text', body: text });
  if (error) { toast(errText(error)); input.value = text; }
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
  // TUS resumable للملفات الكبيرة
  const { data: { session } } = await sb.auth.getSession();
  const token = session.access_token;
  const md = [['bucketName', 'shilla'], ['objectName', path], ['contentType', file.type || 'application/octet-stream'], ['cacheControl', '3600']]
    .map(([k, v]) => `${k} ${b64(v)}`).join(',');
  const base = CFG.SUPABASE_URL + '/storage/v1/upload/resumable';
  const init = await fetch(base, {
    method: 'POST',
    headers: {
      authorization: 'Bearer ' + token, apikey: CFG.SUPABASE_ANON_KEY, 'tus-resumable': '1.0.0',
      'upload-length': String(file.size), 'upload-metadata': md, 'x-upsert': 'false'
    }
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
    if (file.size > CFG.MAX_UPLOAD) { toast('«' + (file.name || 'الملف') + '» أكبر من ١٠٠ ميجا — أقصى حجم للملف ١٠٠ ميجا، اختار ملف أصغر.', 5000); continue; }
    const t = toast('بنرفع ' + (file.name || 'ملف') + '… 0%', 600000);
    try {
      const path = await uploadFile(file, p => { t.textContent = `بنرفع ${file.name}… ${p}%`; });
      const type = file.type || '';
      const kind = type.startsWith('image/') ? 'image' : type.startsWith('video/') ? 'video' : type.startsWith('audio/') ? 'audio' : 'file';
      const { error } = await sb.from('room_messages').insert({
        room_id: S.room.id, author_id: S.me.id, kind,
        body: null, file_path: path, file_name: file.name, file_size: file.size, mime: type
      });
      if (error) throw error;
      t.remove();
      toast('اتبعت');
    } catch (e) { t.remove(); toast(errText(e), 4000); }
  }
}

/* ---------- voice recording ---------- */
let rec = null, recChunks = [], recStart = 0;
async function toggleRecord() {
  const btn = $('#btnMic');
  if (rec) {
    rec.stop();
    return;
  }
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
        await sb.from('room_messages').insert({
          room_id: S.room.id, author_id: S.me.id, kind: 'audio',
          file_path: path, file_name: file.name, file_size: file.size, mime: 'audio/webm'
        });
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
    }).subscribe();
}

/* ---------- members ---------- */
async function renderMembers() {
  const col = $('#membersCol');
  if (!S.server) return;
  const mem = await loadServerMembers(S.server.id);
  const ids = new Set(mem.map(m => m.user_id));
  const list = S.users.filter(u => ids.has(u.id)).sort((a, b) => (isOnline(b.id) ? 1 : 0) - (isOnline(a.id) ? 1 : 0));
  $('#memCount').textContent = list.length ? `(${list.length})` : '';
  const box = $('#memberList');
  box.innerHTML = '';
  list.forEach(u => {
    const b = el('button', 'member');
    const sub = (u.now_playing && !u.hide_activity) ? activityLine(u) : (isOnline(u.id) ? 'متصل دلوقتي' : (u.last_seen_at ? 'آخر ظهور ' + fmtDay(u.last_seen_at) : ''));
    b.innerHTML = avatarHTML(u) + `<div class="mi"><b>${esc(u.display_name)}</b><small>${sub}</small></div><span class="pdot ${isOnline(u.id) ? 'on' : ''}" data-uid="${u.id}"></span>`;
    b.onclick = () => openProfile(u);
    box.append(b);
  });
  if (!list.length) box.append(el('div', 'room-group', 'مفيش أعضاء'));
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
  const pct = nxt ? Math.min(100, Math.round(((u.activity_seconds || 0) / 3600 - tier.h) / (nxt.h - tier.h) * 100)) : 100;
  modal(card => {
    card.innerHTML = `
      <div class="profile-banner" style="background-image:url('${esc(u.banner_url || '')}')">
        <div class="pb-fallback"></div>
      </div>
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
        <div class="badge-box">${badgeSVG(tier, 40)}<div><b>${tier.name}</b><small>${fmtHours(u.activity_seconds)} إجمالي</small></div></div>
        <div class="badge-progress">
          <div class="bp-bar"><i style="width:${pct}%"></i></div>
          <small>${nxt ? `فاضل ${Math.max(0, nxt.h - Math.floor((u.activity_seconds || 0) / 3600))} ساعة على «${nxt.name}»` : 'وصلت أعلى مرحلة'}</small>
        </div>
      </div>
      ${games.length ? `<h4 class="sec-title">أكتر حاجة بيلعبها</h4><div class="games">${games.map(g => `<div class="game"><span class="gk ${g.kind}">${g.kind === 'game' ? 'G' : 'A'}</span><b>${esc(g.name)}</b><small>${fmtHours(g.seconds)}</small></div>`).join('')}</div>` : ''}
      <div class="row" style="margin-top:16px">
        <button class="btn sec" id="pRing">رن عليه</button>
        <button class="btn sec" data-close>تمام</button>
      </div>`;
    const ring = card.querySelector('#pRing');
    if (ring) ring.onclick = () => {
      const vr = S.rooms.find(r => r.kind === 'voice');
      if (!vr) return toast('مفيش روم صوتي في السيرفر');
      closeModal();
      ringUsers([u.id], vr.id);
    };
  });
}

/* ---------- server / room management ---------- */
function serverMenu() {
  if (!S.server) {
    modal(card => {
      card.innerHTML = `<h3>ابدأ من هنا</h3><p>ادخل سيرفر بكود من صاحبك، أو اعمل سيرفر لنفسك.</p>
        <div class="pick"><button data-act="join"><span>⇥</span><span>ادخل سيرفر بكود</span></button>
        <button data-act="new"><span>✳</span><span>سيرفر جديد</span></button></div>`;
      card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        closeModal();
        if (b.dataset.act === 'join') joinByCodeSheet(); else newServerSheet();
      });
    });
    return;
  }
  const owner = S.server.owner_id === S.me.id || S.me.is_admin;
  modal(card => {
    card.innerHTML = `<h3>${esc(S.server.name)}</h3><p>كود الدعوة: <b style="direction:ltr;display:inline-block">${esc(S.server.invite_code)}</b></p>
      <div class="pick">
        <button data-act="copy"><span>⧉</span><span>انسخ كود الدعوة</span></button>
        ${owner ? '<button data-act="room"><span>＋</span><span>روم جديد<small>كتابة أو صوت</small></span></button>' : ''}
        <button data-act="join"><span>⇥</span><span>ادخل سيرفر بكود</span></button>
        <button data-act="new"><span>✳</span><span>سيرفر جديد</span></button>
        ${owner ? '<button data-act="del"><span>⌫</span><span>امسح السيرفر</span></button>' : '<button data-act="leave"><span>⤺</span><span>اسيب السيرفر</span></button>'}
      </div>`;
    card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
      const a = b.dataset.act;
      closeModal();
      if (a === 'copy') { navigator.clipboard.writeText(S.server.invite_code); toast('اتنسخ الكود'); }
      if (a === 'room') newRoomSheet();
      if (a === 'join') joinByCodeSheet();
      if (a === 'new') newServerSheet();
      if (a === 'del') deleteServer();
      if (a === 'leave') leaveServer();
    });
  });
}
function newServerSheet() {
  modal(card => {
    card.innerHTML = `<h3>سيرفر جديد</h3><p>السيرفر فيه رومات للناس تتكلم فيها.</p>
      <div class="field"><label>اسم السيرفر</label><input id="nsName" maxlength="40" placeholder="مثلاً: صحاب المدرسة"></div>
      <div class="row"><button class="btn sec" data-close>إلغاء</button><button class="btn primary" id="nsGo">اعمله</button></div>`;
    card.querySelector('#nsGo').onclick = async () => {
      const name = card.querySelector('#nsName').value.trim();
      if (!name) return;
      const { data, error } = await sb.from('servers').insert({ name, owner_id: S.me.id }).select().single();
      if (error) return toast(errText(error));
      await sb.from('server_members').insert({ server_id: data.id, user_id: S.me.id, role: 'owner' });
      await sb.from('rooms').insert([
        { server_id: data.id, name: 'العامة', kind: 'text', position: 0 },
        { server_id: data.id, name: 'الروم الصوتي', kind: 'voice', position: 1 }
      ]);
      closeModal();
      await loadServers();
      await openServer(data.id);
      toast('السيرفر اتعمل');
    };
  });
}
function newRoomSheet() {
  modal(card => {
    card.innerHTML = `<h3>روم جديد</h3>
      <div class="field"><label>الاسم</label><input id="nrName" maxlength="40" placeholder="مثلاً: ماتش"></div>
      <div class="field"><label>النوع</label><select id="nrKind"><option value="text">كتابة</option><option value="voice">صوت</option></select></div>
      <div class="row"><button class="btn sec" data-close>إلغاء</button><button class="btn primary" id="nrGo">اعمله</button></div>`;
    card.querySelector('#nrGo').onclick = async () => {
      const name = card.querySelector('#nrName').value.trim();
      const kind = card.querySelector('#nrKind').value;
      if (!name) return;
      const { error } = await sb.from('rooms').insert({ server_id: S.server.id, name, kind, position: S.rooms.length });
      if (error) return toast(errText(error));
      closeModal();
      await loadRooms(S.server.id);
      renderRooms();
      toast('الروم اتعمل');
    };
  });
}
function joinByCodeSheet() {
  modal(card => {
    card.innerHTML = `<h3>ادخل سيرفر</h3><p>هات كود الدعوة من صاحب السيرفر.</p>
      <div class="field"><label>الكود</label><input id="jcCode" style="direction:ltr" placeholder="a1b2c3d4"></div>
      <div class="row"><button class="btn sec" data-close>إلغاء</button><button class="btn primary" id="jcGo">ادخل</button></div>`;
    card.querySelector('#jcGo').onclick = async () => {
      const code = card.querySelector('#jcCode').value.trim();
      const { data, error } = await sb.from('servers').select('*').eq('invite_code', code).maybeSingle();
      if (error || !data) return toast('الكود غلط');
      const { error: e2 } = await sb.from('server_members').insert({ server_id: data.id, user_id: S.me.id });
      if (e2 && !String(e2.message).includes('duplicate')) return toast(errText(e2));
      closeModal();
      await loadServers();
      await openServer(data.id);
      toast('دخلت ' + data.name);
    };
  });
}
async function deleteServer() {
  if (!confirm('متأكد تمسح السيرفر وكل روماته؟')) return;
  await sb.from('servers').delete().eq('id', S.server.id);
  S.server = null; S.room = null;
  await loadServers();
  if (S.servers.length) openServer(S.servers[0].id); else { renderServers(); renderRooms(); }
}
async function leaveServer() {
  await sb.from('server_members').delete().eq('server_id', S.server.id).eq('user_id', S.me.id);
  await loadServers();
  if (S.servers.length) openServer(S.servers[0].id); else { S.server = null; renderServers(); renderRooms(); }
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
    card.querySelector('#stOut').onclick = async () => {
      await sb.auth.signOut();
      location.reload();
    };
  });
}
