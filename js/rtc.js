/* ================= الشلة — voice / calls ================= */
const V = {
  roomId: null, ch: null, local: null, pcs: new Map(), peers: new Map(),
  micOn: true, camOn: false, sharing: false, shareAudio: false,
  camTrack: null, shareStream: null, loop: null, ring: null, ringCh: null
};
const SHARE_PRESETS = [
  { id: '480p30', label: '480p · 30', w: 854, h: 480, fps: 30 },
  { id: '720p30', label: '720p · 30', w: 1280, h: 720, fps: 30 },
  { id: '720p60', label: '720p · 60', w: 1280, h: 720, fps: 60 },
  { id: '1080p60', label: '1080p · 60', w: 1920, h: 1080, fps: 60 }
];
const canShare = () => !!(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia);

/* ---------- ring channel ---------- */
function startUserChannel() {
  if (V.ringCh) return;
  V.ringCh = sb.channel('ring:' + S.me.id, { config: { broadcast: { self: false } } });
  V.ringCh.on('broadcast', { event: 'sig' }, p => onRingSignal(p.payload));
  V.ringCh.subscribe();
}
function ringSend(to, kind, extra) {
  const ch = sb.channel('ring:' + to);
  ch.subscribe(st => {
    if (st !== 'SUBSCRIBED') return;
    ch.send({ type: 'broadcast', event: 'sig', payload: Object.assign({ kind, from: S.me.id, fromName: S.me.display_name }, extra || {}) });
    setTimeout(() => sb.removeChannel(ch), 1200);
  });
}
async function ringUsers(ids, room) {
  if (!room || !room.id) return;
  const roomId = room.id;
  const payload = { roomId, roomName: room.name, serverName: S.server ? S.server.name : '' };
  ids.filter(id => id !== S.me.id).forEach(id => ringSend(id, 'ring', payload));
  toast('بيرن على ' + ids.length + '…');
  V.outRings = V.outRings || {};
  ids.forEach(id => V.outRings[id] = { roomId, at: Date.now() });
}
function onRingSignal(p) {
  if (!p || p.from === S.me.id) return;
  if (p.kind === 'ring') {
    showIncoming(p);
  } else if (p.kind === 'decline') {
    toast((p.fromName || 'حد') + ' رفض المكالمة');
    delete (V.outRings || {})[p.from];
  } else if (p.kind === 'cancel') {
    hideIncoming();
    toast('المكالمة اتلغت');
  } else if (p.kind === 'accept') {
    toast((p.fromName || 'حد') + ' رد');
  }
}
function showIncoming(p) {
  const box = $('#incoming');
  const caller = userById(p.from) || { display_name: p.fromName || 'حد' };
  if (window.shillaDesktop && window.shillaDesktop.notifyCall) {
    try { window.shillaDesktop.notifyCall({ from: caller.display_name, text: 'بيرن عليك في «' + (p.roomName || 'مكالمة') + '»' }); } catch (_) {}
  }
  box.innerHTML = `
    <div class="inc-card">
      ${avatarHTML(caller)}
      <h3>${esc(caller.display_name)}</h3>
      <p>بيرن عليك تدخل «${esc(p.roomName || 'روم صوتي')}»${p.serverName ? ' في ' + esc(p.serverName) : ''}</p>
      <div class="inc-actions">
        <button class="no" id="incNo">رفض</button>
        <button class="yes" id="incYes">دخول</button>
      </div>
    </div>`;
  box.classList.remove('hidden');
  startRingSound();
  V.incoming = p;
  box.querySelector('#incYes').onclick = async () => {
    stopRingSound(); box.classList.add('hidden');
    ringSend(p.from, 'accept');
    if (p.serverName && S.convs.length) {
      const c = S.convs.find(x => x.server.name === p.serverName);
      if (c && (!S.server || S.server.id !== c.server.id)) await openConversation(c.server.id);
    }
    const rq = await sb.from('rooms').select('*').eq('id', p.roomId).maybeSingle();
    const room = rq.data;
    if (room) { await openVoice(room.id); await joinVoice(room.id); }
    else toast('المكالمة خلصت');
  };
  box.querySelector('#incNo').onclick = () => {
    stopRingSound(); box.classList.add('hidden');
    ringSend(p.from, 'decline');
    V.incoming = null;
  };
  clearTimeout(V.incTimer);
  V.incTimer = setTimeout(() => { stopRingSound(); box.classList.add('hidden'); V.incoming = null; }, 45000);
}
function hideIncoming() {
  stopRingSound();
  $('#incoming').classList.add('hidden');
  V.incoming = null;
  if (window.shillaDesktop && window.shillaDesktop.clearCall) { try { window.shillaDesktop.clearCall(); } catch (_) {} }
}

/* ringtone */
let ringCtx = null, ringTimer = null;
function startRingSound() {
  try {
    ringCtx = ringCtx || new (window.AudioContext || window.webkitAudioContext)();
    const beep = () => {
      const t = ringCtx.currentTime;
      [0, .28, .56].forEach(w => {
        const o = ringCtx.createOscillator(), g = ringCtx.createGain();
        o.type = 'sine'; o.frequency.value = 880;
        o.connect(g); g.connect(ringCtx.destination);
        g.gain.setValueAtTime(0, t + w);
        g.gain.linearRampToValueAtTime(.12, t + w + .02);
        g.gain.exponentialRampToValueAtTime(.001, t + w + .22);
        o.start(t + w); o.stop(t + w + .25);
      });
    };
    beep();
    ringTimer = setInterval(beep, 2200);
  } catch (_) {}
}
function stopRingSound() { clearInterval(ringTimer); ringTimer = null; }

/* ---------- voice room ---------- */
function renderVoice() {
  const box = $('#voiceWrap');
  const room = S.room;
  const inHere = V.roomId === room.id;
  const people = Object.entries(S.presence).filter(([uid, p]) => p.room_id === room.id).length;
  box.innerHTML = `
    <div class="voice-head">
      <h3><span class="dotlive" style="margin:0 6px 0 0"></span>${esc(room.name)} ${people ? `<span class="pill">${people} موجودين</span>` : ''}</h3>
      ${inHere ? '' : '<button class="btn primary" id="vJoin">ادخل الروم</button>'}
    </div>
    <div class="tiles" id="tiles"></div>
    <div class="voice-bar" id="vBar"></div>`;
  if (!inHere) box.querySelector('#vJoin').onclick = () => joinVoice(room.id);
  paintTiles();
  paintVoiceBar();
}

function paintVoiceBar() {
  const bar = $('#vBar');
  if (!bar) return;
  if (V.roomId !== S.room.id) { bar.innerHTML = ''; return; }
  bar.innerHTML = `
    <button class="vbtn ${V.micOn ? 'on' : 'off'}" id="vMic">
      <svg viewBox="0 0 24 24" class="ic"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 12a6.5 6.5 0 0 0 13 0M12 18.5V21"/></svg>
      ${V.micOn ? 'المايك شغال' : 'مايك مقفول'}</button>
    <button class="vbtn ${V.camOn ? 'on' : ''}" id="vCam">
      <svg viewBox="0 0 24 24" class="ic"><rect x="3" y="6.5" width="12" height="11" rx="2.5"/><path d="M15 11l5-3v8l-5-3"/></svg>
      ${V.camOn ? 'الكاميرا شغالة' : 'الكاميرا'}</button>
    <button class="vbtn ${V.sharing ? 'on' : ''}" id="vShare">
      <svg viewBox="0 0 24 24" class="ic"><rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M8 20h8"/></svg>
      ${V.sharing ? 'وقف الشير' : 'شير الشاشة'}</button>
    <button class="vbtn" id="vRing">
      <svg viewBox="0 0 24 24" class="ic"><path d="M6.6 3.5 9 4.2c.5.2.8.7.7 1.2l-.5 2.4c-.1.5-.5.8-1 .9l-1.6.2a12 12 0 0 0 6.8 6.8l.2-1.6c.1-.5.4-.9.9-1l2.4-.5c.5-.1 1 .2 1.2.7l.7 2.4c.2.6-.2 1.2-.8 1.3-6.9 1.4-13-4.7-11.6-11.6.1-.6.7-1 1.3-.8z"/></svg>
      رن على حد</button>
    <button class="vbtn leave" id="vLeave">اقفل</button>`;
  bar.querySelector('#vMic').onclick = () => {
    V.micOn = !V.micOn;
    V.local && V.local.getAudioTracks().forEach(t => t.enabled = V.micOn);
    paintVoiceBar(); broadcastState();
  };
  bar.querySelector('#vCam').onclick = toggleCamera;
  bar.querySelector('#vShare').onclick = () => V.sharing ? stopShare() : shareSheet();
  bar.querySelector('#vRing').onclick = ringSheet;
  bar.querySelector('#vLeave').onclick = () => { leaveVoice(); renderVoice(); };
}

function paintTiles() {
  const box = $('#tiles');
  if (!box) return;
  box.innerHTML = '';
  const people = new Map();
  // me
  if (V.roomId === S.room.id) people.set(S.me.id, { user: S.me, stream: V.local, cam: V.camOn, share: V.sharing, mic: V.micOn });
  V.peers.forEach((p, id) => {
    people.set(id, { user: userById(id) || { display_name: p.name || 'حد' }, stream: p.stream, cam: p.state && p.state.cam, share: p.state && p.state.share, mic: !(p.state && p.state.mic === false) });
  });
  if (!people.size) {
    box.innerHTML = '<div class="tile" style="grid-column:1/-1;aspect-ratio:auto;padding:40px 0;color:var(--mut2)">مفيش حد في الروم — ادخل وابدأ الكلام</div>';
    return;
  }
  people.forEach((p, id) => {
    const t = el('div', 'tile' + (p.share ? ' share' : ''));
    t.dataset.uid = id;
    const hasVideo = p.stream && p.stream.getVideoTracks().length && (p.cam || p.share);
    if (hasVideo) {
      const v = el('video');
      v.autoplay = true; v.playsInline = true; v.srcObject = p.stream;
      if (id === S.me.id) v.muted = true;
      t.append(v);
    } else {
      t.innerHTML = avatarHTML(p.user);
      if (p.stream && id !== S.me.id) {
        const a = el('audio'); a.autoplay = true; a.srcObject = p.stream; a.style.display = 'none';
        t.append(a);
      }
    }
    t.append(el('div', 'nm', `${p.share ? 'بيشارك الشاشة · ' : ''}${esc(p.user.display_name || 'حد')} ${p.mic === false ? '<span class="muted">✕</span>' : ''}`));
    box.append(t);
  });
  startSpeakingLoop();
}

function startSpeakingLoop() {
  clearInterval(V.loop);
  V.loop = setInterval(() => {
    $$('#tiles .tile').forEach(t => {
      const id = t.dataset.uid;
      const p = id === S.me.id ? { stream: V.local } : V.peers.get(id);
      if (!p || !p.stream) return;
      const lvl = levelOf(id, p.stream);
      t.classList.toggle('speaking', lvl > 0.06);
    });
  }, 220);
}
const audioCtxMap = new Map();
function levelOf(id, stream) {
  const track = stream.getAudioTracks()[0];
  if (!track) return 0;
  let ctx = audioCtxMap.get(id);
  if (!ctx) {
    try {
      const ac = new (window.AudioContext || window.webkitAudioContext)();
      const src = ac.createMediaStreamSource(new MediaStream([track]));
      const an = ac.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      ctx = { ac, an, buf: new Uint8Array(an.frequencyBinCount) };
      audioCtxMap.set(id, ctx);
    } catch (_) { return 0; }
  }
  try {
    ctx.an.getByteFrequencyData(ctx.buf);
    let sum = 0;
    for (let i = 0; i < ctx.buf.length; i++) sum += ctx.buf[i];
    return sum / ctx.buf.length / 255;
  } catch (_) { return 0; }
}

async function joinVoice(roomId) {
  if (V.roomId === roomId) return;
  if (V.roomId) leaveVoice();
  try {
    V.local = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, video: false });
  } catch (e) {
    toast('مش قادر أوصل للمايك — اسمح للمتصفح');
    return;
  }
  V.micOn = true; V.camOn = false; V.sharing = false;
  V.roomId = roomId;
  S.voiceRoom = roomId;
  trackPresence();
  V.ch = sb.channel('rtc:' + roomId, { config: { presence: { key: S.me.id }, broadcast: { self: false } } });
  V.ch.on('presence', { event: 'sync' }, () => negotiate(roomId));
  V.ch.on('presence', { event: 'leave' }, ({ leftPresences }) => {
    (leftPresences || []).forEach(p => dropPeer(p.user_id || p.key));
  });
  V.ch.on('broadcast', { event: 'sig' }, ({ payload }) => onSig(payload));
  V.ch.subscribe(async st => {
    if (st === 'SUBSCRIBED') {
      await V.ch.track({ user_id: S.me.id, at: nowISO() });
      negotiate(roomId);
    }
  });
  paintTiles(); paintVoiceBar(); renderVoice();
  toast('دخلت الروم');
}

function negotiate(roomId) {
  if (!V.ch) return;
  const st = V.ch.presenceState();
  const ids = [];
  for (const k in st) for (const p of st[k]) { const id = p.user_id || k; if (id && id !== S.me.id) ids.push(id); }
  ids.forEach(id => { if (!V.pcs.has(id)) newPeer(id); });
}

function newPeer(id) {
  const pc = new RTCPeerConnection(CFG.ICE);
  const entry = { pc, stream: new MediaStream(), state: {}, ice: [], makingOffer: false, polite: String(S.me.id) < String(id) };
  V.peers.set(id, entry);
  V.pcs.set(id, pc);
  if (V.local) V.local.getTracks().forEach(t => pc.addTrack(t, V.local));
  pc.onicecandidate = e => { if (e.candidate) sig(id, 'ice', { candidate: e.candidate }); };
  pc.ontrack = e => {
    if (!entry.stream.getTracks().includes(e.track)) entry.stream.addTrack(e.track);
    e.track.onunmute = () => paintTiles();
    paintTiles();
  };
  pc.onnegotiationneeded = async () => {
    try {
      entry.makingOffer = true;
      await pc.setLocalDescription();
      sig(id, 'offer', { sdp: pc.localDescription });
    } catch (_) {} finally { entry.makingOffer = false; }
  };
  pc.onconnectionstatechange = () => {
    if (pc.connectionState === 'failed' || pc.connectionState === 'closed') dropPeer(id);
  };
  return entry;
}

async function onSig(p) {
  if (!p || p.to !== S.me.id) return;
  const id = p.from;
  let e = V.peers.get(id);
  if (p.kind === 'offer') {
    if (!e) e = newPeer(id);
    const collision = e.makingOffer || e.pc.signalingState !== 'stable';
    if (collision && !e.polite) return;
    if (collision) { try { await e.pc.setLocalDescription({ type: 'rollback' }); } catch (_) {} }
    await e.pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
    for (const c of e.ice) { try { await e.pc.addIceCandidate(c); } catch (_) {} }
    e.ice = [];
    await e.pc.setLocalDescription();
    sig(id, 'answer', { sdp: e.pc.localDescription });
  } else if (p.kind === 'answer') {
    if (!e) return;
    if (e.pc.signalingState !== 'have-local-offer') return;
    await e.pc.setRemoteDescription(new RTCSessionDescription(p.sdp));
    for (const c of e.ice) { try { await e.pc.addIceCandidate(c); } catch (_) {} }
    e.ice = [];
  } else if (p.kind === 'ice') {
    if (!e) return;
    if (e.pc.remoteDescription) { try { await e.pc.addIceCandidate(p.candidate); } catch (_) {} }
    else e.ice.push(p.candidate);
  } else if (p.kind === 'state') {
    if (e) { e.state = p.state || {}; e.name = p.name; paintTiles(); }
  } else if (p.kind === 'bye') {
    dropPeer(id);
  }
}
function sig(to, kind, extra) {
  if (!V.ch) return;
  V.ch.send({ type: 'broadcast', event: 'sig', payload: Object.assign({ kind, from: S.me.id, to }, extra || {}) });
}
function broadcastState() {
  if (!V.ch) return;
  const st = { mic: V.micOn, cam: V.camOn, share: V.sharing };
  V.peers.forEach((_, id) => sig(id, 'state', { state: st, name: S.me.display_name }));
}
function dropPeer(id) {
  const e = V.peers.get(id);
  if (e) { try { e.pc.close(); } catch (_) {} }
  V.peers.delete(id); V.pcs.delete(id);
  audioCtxMap.delete(id);
  paintTiles();
}
function leaveVoice() {
  V.peers.forEach((_, id) => sig(id, 'bye'));
  V.peers.forEach((e, id) => { try { e.pc.close(); } catch (_) {} });
  V.peers.clear(); V.pcs.clear(); audioCtxMap.clear();
  clearInterval(V.loop);
  if (V.local) V.local.getTracks().forEach(t => t.stop());
  if (V.shareStream) V.shareStream.getTracks().forEach(t => t.stop());
  V.local = null; V.camTrack = null; V.shareStream = null;
  if (V.ch) { try { sb.removeChannel(V.ch); } catch (_) {} }
  V.ch = null; V.roomId = null; S.voiceRoom = null;
  V.micOn = true; V.camOn = false; V.sharing = false;
  trackPresence();
}

/* ---------- camera & screen ---------- */

function setVideoTrackForAll(track) {
  V.peers.forEach(e => {
    e.pc.getSenders().filter(s => s.track && s.track.kind === 'video').forEach(s => {
      try { e.pc.removeTrack(s); } catch (_) {}
    });
    if (track) {
      try { e.pc.addTrack(track, V.local || new MediaStream([track])); } catch (_) {}
    }
  });
  broadcastState();
}
function setShareAudioForAll(track) {
  V.peers.forEach(e => {
    e.pc.getSenders().filter(s => s.track && s.track.kind === 'audio' && s.track !== (V.local && V.local.getAudioTracks()[0])).forEach(s => {
      try { e.pc.removeTrack(s); } catch (_) {}
    });
    if (track) { try { e.pc.addTrack(track, V.shareStream); } catch (_) {} }
  });
}

async function toggleCamera() {
  if (!V.local) return;
  if (V.camOn) {
    if (V.camTrack) { V.camTrack.stop(); V.camTrack = null; }
    V.camOn = false;
    setVideoTrackForAll(V.sharing && V.shareStream ? V.shareStream.getVideoTracks()[0] : null);
    paintTiles(); paintVoiceBar();
    return;
  }
  try {
    const st = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } }, audio: false });
    V.camTrack = st.getVideoTracks()[0];
    V.local.addTrack(V.camTrack);
    V.camOn = true;
    setVideoTrackForAll(V.camTrack);
    paintTiles(); paintVoiceBar();
  } catch (e) { toast('مش قادر أشغّل الكاميرا'); }
}

function shareSheet() {
  if (!canShare()) return toast('الشير مش مدعوم على المتصفح ده');
  modal(card => {
    card.innerHTML = `<h3>شير الشاشة</h3><p>اختار الجودة، وصوت الشير لو عايز.</p>
      <div class="pick">${SHARE_PRESETS.map(p => `<button data-q="${p.id}"><span>🖥</span><span>${p.label}</span></button>`).join('')}</div>
      <label style="display:flex;gap:8px;align-items:center;margin-top:14px;font-size:13px;color:var(--mut)">
        <input type="checkbox" id="shAudio"> مشاركة الصوت مع الشاشة</label>`;
    card.querySelectorAll('[data-q]').forEach(b => b.onclick = () => {
      const preset = SHARE_PRESETS.find(p => p.id === b.dataset.q);
      const withAudio = card.querySelector('#shAudio').checked;
      closeModal();
      startShare(preset, withAudio);
    });
  });
}
async function startShare(preset, withAudio) {
  try {
    V.shareStream = await navigator.mediaDevices.getDisplayMedia({
      video: { width: { ideal: preset.w }, height: { ideal: preset.h }, frameRate: { ideal: preset.fps } },
      audio: !!withAudio
    });
  } catch (e) { return; }
  const vt = V.shareStream.getVideoTracks()[0];
  V.sharing = true;
  V.shareAudio = withAudio && V.shareStream.getAudioTracks().length > 0;
  vt.onended = () => stopShare();
  setVideoTrackForAll(vt);
  // صوت الشير: بنبعته كتراك صوت إضافي لو المستخدم طلبه
  if (V.shareAudio) setShareAudioForAll(V.shareStream.getAudioTracks()[0]);
  paintTiles(); paintVoiceBar();
}

function stopShare() {
  if (V.shareStream) V.shareStream.getTracks().forEach(t => t.stop());
  V.shareStream = null; V.sharing = false; V.shareAudio = false;
  setShareAudioForAll(null);
  setVideoTrackForAll(V.camOn ? V.camTrack : null);
  paintTiles(); paintVoiceBar();
}

/* ---------- ring sheet ---------- */
async function ringSheet() {
  const mem = await loadServerMembers(S.server.id);
  const others = S.users.filter(u => mem.some(m => m.user_id === u.id) && u.id !== S.me.id);
  modal(card => {
    card.innerHTML = `<h3>رن على مين؟</h3><p>هيوصله إشعار مكالمة ويقدر يقبل أو يرفض.</p>
      <div class="pick">${others.map(u => `<button data-u="${u.id}">${avatarHTML(u)}<span>${esc(u.display_name)}<small>${isOnline(u.id) ? 'متصل' : 'مش متصل'}</small></span></button>`).join('') || '<p>مفيش حد تاني في السيرفر</p>'}</div>`;
    card.querySelectorAll('[data-u]').forEach(b => b.onclick = async () => {
      closeModal();
      const vid = await ensureVoiceRoom();
      if (!vid) return;
      if (V.roomId !== vid) joinVoice(vid);
      ringUsers([b.dataset.u], { id: vid, name: 'مكالمة' });
    });
  });
}
