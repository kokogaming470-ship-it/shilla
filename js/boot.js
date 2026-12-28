/* ================= الشلة 4 — wiring ================= */
(function () {
  /* auth tabs */
  $$('.tab').forEach(t => t.onclick = () => {
    $$('.tab').forEach(x => x.classList.toggle('active', x === t));
    const up = t.dataset.tab === 'up';
    $('#formIn').classList.toggle('hidden', up);
    $('#formUp').classList.toggle('hidden', !up);
    $('#authErr').classList.add('hidden');
  });

  $('#formIn').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button');
    btn.disabled = true;
    try { await signIn(f.who.value, f.pass.value); await enterApp(); }
    catch (err) { authError(errText(err)); }
    btn.disabled = false;
  };
  $('#formUp').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button');
    btn.disabled = true;
    try { await signUp(f.display.value, f.username.value, f.pass.value); await enterApp(); }
    catch (err) { authError(errText(err)); }
    btn.disabled = false;
  };

  /* composer */
  const input = $('#input');
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(132, input.scrollHeight) + 'px';
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
  });
  $('#btnSend').onclick = sendText;
  $('#btnMic').onclick = toggleRecord;
  $('#btnAttach').onclick = () => $('#filePick').click();
  $('#filePick').onchange = e => { sendFiles(e.target.files); e.target.value = ''; };
  $('#btnSticker').onclick = stickerSheet;
  $('#btnTheme').onclick = themeSheet;

  /* drag & drop */
  let depth = 0;
  window.addEventListener('dragenter', e => { e.preventDefault(); depth++; $('#drag').classList.remove('hidden'); });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('dragleave', e => { e.preventDefault(); if (--depth <= 0) { depth = 0; $('#drag').classList.add('hidden'); } });
  window.addEventListener('drop', e => {
    e.preventDefault(); depth = 0; $('#drag').classList.add('hidden');
    if (e.dataTransfer.files.length) sendFiles(e.dataTransfer.files);
  });

  /* chrome */
  $('#btnNew').onclick = () => {
    modal(card => {
      card.innerHTML = `<h3>ابدأ حاجة جديدة</h3><p>محادثة في سيرفر جديد، أو ادخل بكود من صاحبك.</p>
        <div class="pick">
          <button data-act="new"><span>✳</span><span>سيرفر جديد<small>اعمل شلتك</small></span></button>
          <button data-act="join"><span>⇥</span><span>ادخل بكود دعوة</span></button>
          ${S.server ? '<button data-act="room"><span>＋</span><span>روم جديد<small>كتابة أو صوت</small></span></button>' : ''}
        </div>`;
      card.querySelectorAll('[data-act]').forEach(b => b.onclick = () => {
        closeModal();
        const a = b.dataset.act;
        if (a === 'new') newServerSheet();
        if (a === 'join') joinByCodeSheet();
        if (a === 'room') newRoomSheet();
      });
    });
  };
  $('#search').oninput = renderChatList;
  $('#btnSettings').onclick = settingsSheet;
  $('#btnMe').onclick = () => openProfile(S.me);
  $('#btnMembers').onclick = toggleMembers;
  $('#btnBack').onclick = () => $('#app').classList.remove('list-open');
  $('#lbClose').onclick = () => $('#lightbox').classList.add('hidden');
  $('#lightbox').onclick = e => { if (e.target.id === 'lightbox') $('#lightbox').classList.add('hidden'); };

  $('#btnCall').onclick = async () => {
    const vr = S.rooms.find(r => r.kind === 'voice');
    if (!vr) return toast('مفيش روم صوتي في السيرفر — اعمل واحد من +');
    await openRoom(vr.id);
    if (V.roomId !== vr.id) await joinVoice(vr.id);
  };
  $('#btnVideo').onclick = async () => {
    const vr = S.rooms.find(r => r.kind === 'voice');
    if (!vr) return toast('مفيش روم صوتي في السيرفر');
    await openRoom(vr.id);
    if (V.roomId !== vr.id) await joinVoice(vr.id);
    if (!V.camOn) toggleCamera();
  };

  /* mobile: خلي الشاشة تسمع الكيبورد ومتقطعش حاجة */
  const vv = window.visualViewport;
  if (vv) {
    const sync = () => {
      const gap = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
      document.documentElement.style.setProperty('--kb', gap + 'px');
      if (gap > 120 && S.room) { const t = $('#thread'); if (t) t.scrollTop = t.scrollHeight; }
    };
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    sync();
  }

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); hideIncoming(); $('#lightbox').classList.add('hidden'); }
  });

  window.addEventListener('load', () => { if (window.innerWidth <= 820) $('#app').classList.add('list-open'); });
  boot().catch(err => { console.error(err); showAuth(); authError(errText(err)); });
})();
