function openVideoDB() {
  return new Promise(function(resolve, reject) {
    const req = indexedDB.open('sportprog_videos_v7', 1);
    req.onupgradeneeded = function(e) { e.target.result.createObjectStore('videos'); };
    req.onsuccess = function(e) { resolve(e.target.result); };
    req.onerror = function(e) { reject(e); };
  });
}

async function saveVideoBlob(id, file) {
  const db = await openVideoDB();
  return new Promise(function(resolve, reject) {
    const tx = db.transaction('videos', 'readwrite'); tx.objectStore('videos').put(file, id);
    tx.oncomplete = function() { resolve(); }; tx.onerror = function(e) { reject(e); };
  });
}

async function getVideoUrl(id) {
  const db = await openVideoDB();
  return new Promise(function(resolve) {
    const tx = db.transaction('videos', 'readonly'); const req = tx.objectStore('videos').get(id);
    req.onsuccess = function() { resolve(req.result ? URL.createObjectURL(req.result) : ''); };
    req.onerror = function() { resolve(''); };
  });
}

function convertYouTubeUrl(url) {
  if (url.indexOf('watch?v=') !== -1) return 'https://youtube.com' + url.split('watch?v=')[1].split('&')[0];
  if (url.indexOf('youtu.be/') !== -1) return 'https://youtube.com' + url.split('youtu.be/')[1].split('?')[0];
  return url;
}

function getRankTitle(count) {
  if (count >= 25) return 'Гроссмейстер';
  if (count >= 15) return 'Эксперт';
  if (count >= 8) return 'Специалист';
  if (count >= 3) return 'Ученик';
  return 'Новичок';
}

function renderNews() {
  const isAdmin = currentUser && currentUser.role === 'admin';
  const socBox = document.getElementById('social-links-container'); socBox.innerHTML = '';
  appState.socials.forEach(function(s) {
    const wrap = document.createElement('div'); wrap.className = 'action-row';
    const a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.className = 'btn btn-outline'; a.textContent = s.name;
    wrap.appendChild(a);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
      del.addEventListener('click', async function() { appState.socials = appState.socials.filter(function(x) { return x !== s; }); await saveState(); renderNews(); });
      wrap.appendChild(del);
    }
    socBox.appendChild(wrap);
  });

  const feed = document.getElementById('news-feed-container'); feed.innerHTML = '';
  appState.news.forEach(function(item) {
    const card = document.createElement('div'); card.className = 'glass-card news-card';
    const topRow = document.createElement('div'); topRow.className = 'topic-header';
    const dateEl = document.createElement('small'); dateEl.textContent = item.date; topRow.appendChild(dateEl);
    if (isAdmin) {
      const btns = document.createElement('div'); btns.className = 'action-row';
      const editBtn = document.createElement('button'); editBtn.className = 'btn btn-outline btn-sm'; editBtn.textContent = '✏️ Изменить';
      editBtn.addEventListener('click', function() {
        document.getElementById('adm-edit-news-id').value = item.id; document.getElementById('adm-news-title').value = item.title;
        document.getElementById('adm-news-text').value = item.text; document.getElementById('adm-news-link').value = item.link || '';
        document.getElementById('adm-news-img-url').value = item.image || ''; document.getElementById('admin-nav-btn').click();
      });
      const delBtn = document.createElement('button'); delBtn.className = 'btn btn-danger btn-sm'; delBtn.textContent = '🗑️ Удалить';
      delBtn.addEventListener('click', async function() { appState.news = appState.news.filter(function(n) { return n.id !== item.id; }); await saveState(); renderNews(); });
      btns.appendChild(editBtn); btns.appendChild(delBtn); topRow.appendChild(btns);
    }
    const h3 = document.createElement('h3'); h3.textContent = item.title;
    const p = document.createElement('p'); p.className = 'statement-text'; p.textContent = item.text;
    card.appendChild(topRow); card.appendChild(h3); card.appendChild(p);
    if (item.image) { const img = document.createElement('img'); img.src = item.image; img.className = 'news-img'; card.appendChild(img); }
    if (item.link) { const btn = document.createElement('a'); btn.href = item.link; btn.target = '_blank'; btn.className = 'btn btn-primary'; btn.textContent = 'Перейти по ссылке'; card.appendChild(btn); }
    feed.appendChild(card);
  });
}
async function renderStreamsAndPres() {
  const isAdmin = currentUser && currentUser.role === 'admin';
  const sBox = document.getElementById('streams-container'); sBox.innerHTML = '';
  for (let i = 0; i < appState.streams.length; i++) {
    const st = appState.streams[i]; const card = document.createElement('div'); card.className = 'glass-card';
    if (st.videoId) { const blobUrl = await getVideoUrl(st.videoId); const video = document.createElement('video'); video.src = blobUrl; video.controls = true; video.className = 'video-frame'; card.appendChild(video); }
    else if (st.url) { const iframe = document.createElement('iframe'); iframe.src = convertYouTubeUrl(st.url); iframe.className = 'video-frame'; iframe.allowFullscreen = true; card.appendChild(iframe); }
    const h3 = document.createElement('h3'); h3.textContent = st.title;
    const p = document.createElement('p'); p.className = 'mb-12'; p.textContent = st.desc;
    card.appendChild(h3); card.appendChild(p);
    if (isAdmin) {
      const row = document.createElement('div'); row.className = 'action-row';
      const editBtn = document.createElement('button'); editBtn.className = 'btn btn-outline btn-sm'; editBtn.textContent = '✏️ Изменить';
      editBtn.addEventListener('click', function() { document.getElementById('adm-edit-stream-id').value = st.id; document.getElementById('adm-stream-title').value = st.title; document.getElementById('adm-stream-desc').value = st.desc; document.getElementById('adm-stream-url').value = st.url || ''; document.getElementById('admin-nav-btn').click(); });
      const delBtn = document.createElement('button'); delBtn.className = 'btn btn-danger btn-sm'; delBtn.textContent = '🗑️ Удалить';
      delBtn.addEventListener('click', async function() { appState.streams = appState.streams.filter(function(x) { return x.id !== st.id; }); await saveState(); renderStreamsAndPres(); });
      row.appendChild(editBtn); row.appendChild(delBtn); card.appendChild(row);
    }
    sBox.appendChild(card);
  }

  const pBox = document.getElementById('presentations-container'); pBox.innerHTML = '';
  appState.presentations.forEach(function(pr) {
    const card = document.createElement('div'); card.className = 'glass-card';
    const h3 = document.createElement('h3'); h3.textContent = pr.title;
    const p = document.createElement('p'); p.className = 'mb-12'; p.textContent = pr.desc;
    const row = document.createElement('div'); row.className = 'action-row';
    const a = document.createElement('a'); a.href = pr.fileData; a.download = pr.fileName || (pr.title + '.pdf'); a.target = '_blank'; a.className = 'btn btn-primary'; a.textContent = 'Скачать / Открыть';
    row.appendChild(a);
    if (isAdmin) {
      const editBtn = document.createElement('button'); editBtn.className = 'btn btn-outline btn-sm'; editBtn.textContent = '✏️';
      editBtn.addEventListener('click', function() { document.getElementById('adm-edit-pres-id').value = pr.id; document.getElementById('adm-pres-title').value = pr.title; document.getElementById('adm-pres-desc').value = pr.desc; document.getElementById('admin-nav-btn').click(); });
      const delBtn = document.createElement('button'); delBtn.className = 'btn btn-danger btn-sm'; delBtn.textContent = '🗑️';
      delBtn.addEventListener('click', async function() { appState.presentations = appState.presentations.filter(function(x) { return x.id !== pr.id; }); await saveState(); renderStreamsAndPres(); });
      row.appendChild(editBtn); row.appendChild(delBtn);
    }
    card.appendChild(h3); card.appendChild(p); card.appendChild(row); pBox.appendChild(card);
  });
}

function renderRating() {
  const tbody = document.getElementById('rating-tbody'); tbody.innerHTML = '';
  const list = Object.values(appState.users); list.sort(function(a, b) { return b.solved.length - a.solved.length; });
  list.forEach(function(u, idx) {
    const tr = document.createElement('tr'); const medals = new Array('🥇', '🥈', '🥉');
    const tdPlace = document.createElement('td'); tdPlace.textContent = idx < 3 ? medals[idx] + ' ' + (idx + 1) : String(idx + 1);
    const tdName = document.createElement('td'); tdName.textContent = u.name;
    const tdRank = document.createElement('td'); tdRank.textContent = getRankTitle(u.solved.length);
    const tdScore = document.createElement('td'); tdScore.textContent = String(u.solved.length);
    tr.appendChild(tdPlace); tr.appendChild(tdName); tr.appendChild(tdRank); tr.appendChild(tdScore); tbody.appendChild(tr);
  });
}

document.getElementById('support-open-btn').addEventListener('click', async function() {
  document.getElementById('support-modal').classList.remove('hidden'); await syncFromCloud(); renderUserTickets();
});
document.getElementById('support-close-btn').addEventListener('click', function() { document.getElementById('support-modal').classList.add('hidden'); });
document.getElementById('support-send-btn').addEventListener('click', async function() {
  const txt = document.getElementById('support-msg-input').value.trim();
  if (!txt || !currentUser) return;
  appState.tickets.unshift({ id: 't_' + Date.now(), user: currentUser.name, question: txt, reply: '', time: new Date().toLocaleString('ru-RU') });
  await saveState(); document.getElementById('support-msg-input').value = ''; renderUserTickets();
});

function renderUserTickets() {
  const box = document.getElementById('user-tickets-history'); box.innerHTML = '';
  const myTickets = appState.tickets.filter(function(t) { return t.user === currentUser.name; });
  if (myTickets.length === 0) { box.textContent = 'У вас пока нет обращений в поддержку.'; return; }
  myTickets.forEach(function(t) {
    const div = document.createElement('div'); div.className = 'ticket-item';
    const q = document.createElement('p'); q.textContent = '[' + (t.time || '') + '] Вопрос: ' + t.question;
    const r = document.createElement('p'); r.style.color = t.reply ? '#86efac' : '#94a3b8';
    r.textContent = t.reply ? 'Ответ админа: ' + t.reply : 'Статус: Ожидает ответа';
    div.appendChild(q); div.appendChild(r); box.appendChild(div);
  });
}
function addTestInputRow(inVal, outVal) {
  const box = document.getElementById('adm-tests-container');
  const row = document.createElement('div'); row.className = 'sample-box mb-12 adm-test-row';
  const inArea = document.createElement('textarea'); inArea.placeholder = 'Ввод теста'; inArea.className = 'adm-test-in'; inArea.value = inVal || '';
  const outArea = document.createElement('textarea'); outArea.placeholder = 'Ожидаемый вывод'; outArea.className = 'adm-test-out'; outArea.value = outVal || '';
  row.appendChild(inArea); row.appendChild(outArea); box.appendChild(row);
}
document.getElementById('adm-more-test-btn').addEventListener('click', function() { addTestInputRow('', ''); });
addTestInputRow('', '');

function loadProblemToAdmin(topicId, prob) {
  document.getElementById('adm-edit-prob-id').value = prob.id; document.getElementById('adm-prob-topic').value = topicId;
  document.getElementById('adm-prob-title').value = prob.title; document.getElementById('adm-prob-desc').value = prob.statement;
  document.getElementById('adm-tests-container').innerHTML = ''; prob.tests.forEach(function(t) { addTestInputRow(t.input, t.output); });
  document.getElementById('admin-nav-btn').click();
}

document.getElementById('adm-add-topic-btn').addEventListener('click', async function() {
  const editId = document.getElementById('adm-edit-topic-id').value; const title = document.getElementById('adm-topic-title').value.trim(); const desc = document.getElementById('adm-topic-desc').value.trim();
  if (!title) return;
  if (editId) { const t = appState.topics.find(function(x) { return x.id === editId; }); if (t) { t.title = title; t.description = desc; } document.getElementById('adm-edit-topic-id').value = ''; }
  else { appState.topics.push({ id: 'topic_' + Date.now(), title: title, description: desc, problems: new Array() }); }
  await saveState(); document.getElementById('adm-topic-title').value = ''; document.getElementById('adm-topic-desc').value = ''; renderAll(); alert('Тема сохранена!');
});

document.getElementById('adm-add-prob-btn').addEventListener('click', async function() {
  const editId = document.getElementById('adm-edit-prob-id').value; const topicId = document.getElementById('adm-prob-topic').value;
  const title = document.getElementById('adm-prob-title').value.trim(); const statement = document.getElementById('adm-prob-desc').value.trim();
  if (!topicId || !title) return;
  const tests = new Array(); document.querySelectorAll('.adm-test-row').forEach(function(row) { const inp = row.querySelector('.adm-test-in').value; const out = row.querySelector('.adm-test-out').value; if (inp || out) tests.push({ input: inp, output: out }); });
  if (editId) { appState.topics.forEach(function(t) { t.problems = t.problems.filter(function(p) { return p.id !== editId; }); }); document.getElementById('adm-edit-prob-id').value = ''; }
  const topic = appState.topics.find(function(t) { return t.id === topicId; });
  if (topic) { topic.problems.push({ id: editId || ('prob_' + Date.now()), title: title, statement: statement, tests: tests }); await saveState(); document.getElementById('adm-prob-title').value = ''; document.getElementById('adm-prob-desc').value = ''; document.getElementById('adm-tests-container').innerHTML = ''; addTestInputRow('', ''); renderAll(); alert('Задача сохранена!'); }
});

document.getElementById('adm-add-news-btn').addEventListener('click', function() {
  const editId = document.getElementById('adm-edit-news-id').value; const title = document.getElementById('adm-news-title').value.trim();
  const text = document.getElementById('adm-news-text').value.trim(); const link = document.getElementById('adm-news-link').value.trim();
  const imgUrl = document.getElementById('adm-news-img-url').value.trim(); const fileInput = document.getElementById('adm-news-img-file');
  if (!title) return;
  const finishNews = async function(finalImg) {
    if (editId) { const item = appState.news.find(function(n) { return n.id === editId; }); if (item) { item.title = title; item.text = text; item.link = link; if (finalImg) item.image = finalImg; } document.getElementById('adm-edit-news-id').value = ''; }
    else { appState.news.unshift({ id: 'news_' + Date.now(), date: new Date().toLocaleDateString('ru-RU'), title: title, text: text, link: link, image: finalImg }); }
    await saveState(); document.getElementById('adm-news-title').value = ''; document.getElementById('adm-news-text').value = ''; document.getElementById('adm-news-link').value = ''; document.getElementById('adm-news-img-url').value = ''; fileInput.value = ''; renderAll(); alert('Новость сохранена!');
  };
  const f = fileInput.files ? fileInput.files.item(0) : null;
  if (f) { const reader = new FileReader(); reader.onload = function(e) { finishNews(e.target.result); }; reader.readAsDataURL(f); } else { finishNews(imgUrl); }
});

document.getElementById('adm-add-stream-btn').addEventListener('click', async function() {
  const editId = document.getElementById('adm-edit-stream-id').value; const title = document.getElementById('adm-stream-title').value.trim();
  const desc = document.getElementById('adm-stream-desc').value.trim(); const url = document.getElementById('adm-stream-url').value.trim();
  const fileInput = document.getElementById('adm-stream-file'); if (!title) return;
  let videoId = ''; const f = fileInput.files ? fileInput.files.item(0) : null;
  if (f) { videoId = 'vid_' + Date.now(); await saveVideoBlob(videoId, f); }
  if (editId) { const st = appState.streams.find(function(x) { return x.id === editId; }); if (st) { st.title = title; st.desc = desc; if (videoId) { st.videoId = videoId; st.url = ''; } else if (url) { st.url = url; st.videoId = ''; } } document.getElementById('adm-edit-stream-id').value = ''; }
  else { appState.streams.unshift({ id: 'st_' + Date.now(), title: title, desc: desc, videoId: videoId, url: url }); }
  await saveState(); document.getElementById('adm-stream-title').value = ''; document.getElementById('adm-stream-desc').value = ''; document.getElementById('adm-stream-url').value = ''; fileInput.value = ''; renderAll(); alert('Видео сохранено!');
});

document.getElementById('adm-add-pres-btn').addEventListener('click', function() {
  const editId = document.getElementById('adm-edit-pres-id').value; const title = document.getElementById('adm-pres-title').value.trim();
  const desc = document.getElementById('adm-pres-desc').value.trim(); const url = document.getElementById('adm-pres-url').value.trim();
  const fileInput = document.getElementById('adm-pres-file'); if (!title) return;
  const finishPres = async function(dataUrl, fName) {
    if (editId) { const pr = appState.presentations.find(function(x) { return x.id === editId; }); if (pr) { pr.title = title; pr.desc = desc; if (dataUrl) { pr.fileData = dataUrl; pr.fileName = fName; } } document.getElementById('adm-edit-pres-id').value = ''; }
    else { appState.presentations.unshift({ id: 'pr_' + Date.now(), title: title, desc: desc, fileData: dataUrl, fileName: fName }); }
    await saveState(); document.getElementById('adm-pres-title').value = ''; document.getElementById('adm-pres-desc').value = ''; fileInput.value = ''; renderAll(); alert('Презентация сохранена!');
  };
  const f = fileInput.files ? fileInput.files.item(0) : null;
  if (f) { const reader = new FileReader(); reader.onload = function(e) { finishPres(e.target.result, f.name); }; reader.readAsDataURL(f); } else { finishPres(url, ''); }
});
document.getElementById('adm-add-soc-btn').addEventListener('click', async function() {
  const name = document.getElementById('adm-soc-name').value.trim(); const url = document.getElementById('adm-soc-url').value.trim();
  if (!name || !url) return; appState.socials.push({ id: 'soc_' + Date.now(), name: name, url: url });
  await saveState(); document.getElementById('adm-soc-name').value = ''; document.getElementById('adm-soc-url').value = ''; renderAll(); alert('Кнопка добавлена!');
});

document.getElementById('adm-export-btn').addEventListener('click', function() {
  const blob = new Blob([JSON.stringify(appState, null, 2)], { type: 'application/json' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'sportprog_backup.json'; a.click();
});

function renderAdminSection() {
  const select = document.getElementById('adm-prob-topic'); const prevVal = select.value; select.innerHTML = '';
  appState.topics.forEach(function(t) { const opt = document.createElement('option'); opt.value = t.id; opt.textContent = t.title; select.appendChild(opt); });
  if (prevVal) select.value = prevVal;

  const uList = document.getElementById('adm-users-list'); uList.innerHTML = '';
  Object.values(appState.users).forEach(function(u) {
    const row = document.createElement('div'); row.className = 'ticket-item topic-header';
    const info = document.createElement('span'); const isBanned = checkBanStatus(u);
    info.textContent = u.name + ' (' + u.role + ') | Решено: ' + u.solved.length + (isBanned ? ' [ЗАБАНЕН]' : '');
    const controls = document.createElement('div'); controls.className = 'action-row';
    if (u.role !== 'admin') {
      const ban1h = document.createElement('button'); ban1h.className = 'btn btn-outline btn-sm'; ban1h.textContent = 'Бан 1ч';
      ban1h.addEventListener('click', async function() { u.banUntil = Date.now() + 3600000; u.banReason = prompt('Причина:', 'Нарушение правил') || ''; await saveState(); renderAdminSection(); });
      const ban24h = document.createElement('button'); ban24h.className = 'btn btn-outline btn-sm'; ban24h.textContent = 'Бан 24ч';
      ban24h.addEventListener('click', async function() { u.banUntil = Date.now() + 86400000; u.banReason = prompt('Причина:', 'Нарушение правил') || ''; await saveState(); renderAdminSection(); });
      const banPerm = document.createElement('button'); banPerm.className = 'btn btn-danger btn-sm'; banPerm.textContent = 'Бан навсегда';
      banPerm.addEventListener('click', async function() { u.banUntil = 'forever'; u.banReason = prompt('Причина:', 'Перманентный бан') || ''; await saveState(); renderAdminSection(); });
      const unban = document.createElement('button'); unban.className = 'btn btn-primary btn-sm'; unban.textContent = 'Разбанить';
      unban.addEventListener('click', async function() { u.banUntil = null; u.banReason = ''; await saveState(); renderAdminSection(); });
      controls.appendChild(ban1h); controls.appendChild(ban24h); controls.appendChild(banPerm); controls.appendChild(unban);
    }
    row.appendChild(info); row.appendChild(controls); uList.appendChild(row);
  });

  const tList = document.getElementById('adm-tickets-list'); tList.innerHTML = '';
  appState.tickets.forEach(function(t) {
    const card = document.createElement('div'); card.className = 'ticket-item';
    const head = document.createElement('strong'); head.textContent = 'От: ' + t.user + ' (' + (t.time || '') + ')';
    const msg = document.createElement('p'); msg.textContent = t.question;
    const inp = document.createElement('input'); inp.value = t.reply; inp.placeholder = 'Введите ответ ученику...';
    const row = document.createElement('div'); row.className = 'action-row';
    const btn = document.createElement('button'); btn.className = 'btn btn-primary btn-sm'; btn.textContent = 'Ответить';
    btn.addEventListener('click', async function() { t.reply = inp.value.trim(); await saveState(); renderAdminSection(); });
    const delBtn = document.createElement('button'); delBtn.className = 'btn btn-danger btn-sm'; delBtn.textContent = 'Удалить';
    delBtn.addEventListener('click', async function() { appState.tickets = appState.tickets.filter(function(x) { return x.id !== t.id; }); await saveState(); renderAdminSection(); });
    row.appendChild(btn); row.appendChild(delBtn); card.appendChild(head); card.appendChild(msg); card.appendChild(inp); card.appendChild(row); tList.appendChild(card);
  });
}

function renderAll() { renderTopics(); renderNews(); renderStreamsAndPres(); renderRating(); renderAdminSection(); }

startSnow();
setInterval(syncFromCloud, 8000);
syncFromCloud().then(function() {
  const savedKey = localStorage.getItem(SESSION_KEY);
  if (savedKey && appState.users[savedKey]) { currentUser = appState.users[savedKey]; enterPlatform(); }
});