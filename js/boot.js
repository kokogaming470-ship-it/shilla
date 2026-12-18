/* ================= الشلة — wiring ================= */
(function () {
  /* tabs */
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
    try {
      await signIn(f.who.value, f.pass.value);
      await enterApp();
    } catch (err) { authError(errText(err)); }
    btn.disabled = false;
  };

  $('#formUp').onsubmit = async e => {
    e.preventDefault();
    const f = e.target, btn = f.querySelector('button');
    btn.disabled = true;
    try {
      await signUp(f.display.value, f.username.value, f.email.value, f.pass.value);
      await enterApp();
    } catch (err) { authError(errText(err)); }
    btn.disabled = false;
  };

  /* composer */
  const input = $('#input');
  input.addEventListener('input', () => {
    input.style.height = 'auto';
    input.style.height = Math.min(140, input.scrollHeight) + 'px';
  });
  input.addEventListener('keydown', e => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendText(); }
  });
  $('#btnSend').onclick = sendText;
  $('#btnMic').onclick = toggleRecord;
  $('#btnAttach').onclick = () => $('#filePick').click();
  $('#filePick').onchange = e => { sendFiles(e.target.files); e.target.value = ''; };

  /* drag & drop */
  let dragDepth = 0;
  window.addEventListener('dragenter', e => { e.preventDefault(); dragDepth++; $('#drag').classList.remove('hidden'); });
  window.addEventListener('dragover', e => e.preventDefault());
  window.addEventListener('dragleave', e => { e.preventDefault(); if (--dragDepth <= 0) { dragDepth = 0; $('#drag').classList.add('hidden'); } });
  window.addEventListener('drop', e => {
    e.preventDefault(); dragDepth = 0; $('#drag').classList.add('hidden');
    if (e.dataTransfer.files.length) sendFiles(e.dataTransfer.files);
  });

  /* chrome */
  $('#btnAddServer').onclick = newServerSheet;
  $('#btnSrvMenu').onclick = serverMenu;
  $('#btnSettings').onclick = settingsSheet;
  $('#btnMe').onclick = settingsSheet;
  $('#btnMembers').onclick = toggleMembers;
  $('#btnCall').onclick = async () => {
    const vr = S.rooms.find(r => r.kind === 'voice');
    if (!vr) return toast('مفيش روم صوتي في السيرفر — اعمل واحد من ⋯');
    await openRoom(vr.id);
    await joinVoice(vr.id);
  };
  $('#btnHome').onclick = () => {
    $('#app').classList.toggle('rail-open');
    $('#app').classList.toggle('rooms-open');
  };
  $('#btnRooms').onclick = () => $('#app').classList.toggle('rooms-open');

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') { closeModal(); hideIncoming(); }
  });

  boot().catch(err => { console.error(err); showAuth(); authError(errText(err)); });
})();
