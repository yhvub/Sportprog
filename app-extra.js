function renderAll() {
  renderTopics();
  renderContest();
  renderNews();
  renderStreams();
  renderPresentations();
  renderSocials();
  renderRating();
  renderProfile();
  renderChat();
  renderTickets();
  if (currentUser && currentUser.role === 'admin') {
    populateAdminSelects();
    renderAdminUsers();
    renderAdminSubmissions();
  }
}

function renderContest() {
  const box = document.getElementById('contest-banner');
  const c = appState.contest || { title: '', date: '' };
  box.textContent = c.title ? ('🏆 Ближайший контест: ' + c.title + (c.date ? ' (' + c.date + ')' : '')) : '🏆 Ближайший контест пока не назначен.';
}

function renderNews() {
  const box = document.getElementById('news-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.news.length === 0) { box.textContent = 'Новостей пока нет.'; return; }
  appState.news.forEach(function(item) {
    const card = document.createElement('div'); card.className = 'glass-card';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h = document.createElement('h3'); h.textContent = item.title; top.appendChild(h);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '🗑️';
      del.addEventListener('click', async function() { appState.news = appState.news.filter(function(x) { return x.id !== item.id; }); await saveState(); renderNews(); });
      top.appendChild(del);
    }
    const p = document.createElement('p'); p.textContent = item.text;
    const small = document.createElement('small'); small.textContent = item.date;
    card.appendChild(top); card.appendChild(p); card.appendChild(small); box.appendChild(card);
  });
}
function extractYouTubeId(url) {
  const m = String(url || '').match(/(?:youtu\.be\/|v=|embed\/|shorts\/)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : null;
}

function renderStreams() {
  const box = document.getElementById('streams-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.streams.length === 0) { box.textContent = 'Эфиров и записей пока нет.'; return; }
  appState.streams.forEach(function(st) {
    const card = document.createElement('div'); card.className = 'glass-card';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h = document.createElement('h3'); h.textContent = st.title; top.appendChild(h);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '🗑️';
      del.addEventListener('click', async function() { appState.streams = appState.streams.filter(function(x) { return x.id !== st.id; }); await saveState(); renderStreams(); });
      top.appendChild(del);
    }
    card.appendChild(top);
    const ytId = extractYouTubeId(st.url);
    if (ytId) {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://youtube.com' + ytId;
      iframe.className = 'embed-frame'; iframe.allowFullscreen = true; card.appendChild(iframe);
    } else {
      const a = document.createElement('a'); a.href = st.url; a.target = '_blank'; a.className = 'btn btn-outline'; a.textContent = 'Открыть трансляцию'; card.appendChild(a);
    }
    box.appendChild(card);
  });
}

function renderPresentations() {
  const box = document.getElementById('presentations-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.presentations.length === 0) { box.textContent = 'Презентаций пока нет.'; return; }
  appState.presentations.forEach(function(pr) {
    const card = document.createElement('div'); card.className = 'glass-card';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h = document.createElement('h3'); h.textContent = pr.title; top.appendChild(h);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '🗑️';
      del.addEventListener('click', async function() { appState.presentations = appState.presentations.filter(function(x) { return x.id !== pr.id; }); await saveState(); renderPresentations(); });
      top.appendChild(del);
    }
    card.appendChild(top);
    const a = document.createElement('a'); a.href = pr.url; a.target = '_blank'; a.className = 'btn btn-primary'; a.textContent = 'Открыть презентацию';
    card.appendChild(a); box.appendChild(card);
  });
}

function renderSocials() {
  const box = document.getElementById('socials-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.socials.length === 0) { box.textContent = 'Ссылок пока нет.'; return; }
  appState.socials.forEach(function(sc) {
    const row = document.createElement('div'); row.className = 'problem-item';
    const a = document.createElement('a'); a.href = sc.url; a.target = '_blank'; a.textContent = '🔗 ' + sc.name; row.appendChild(a);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '🗑️';
      del.addEventListener('click', async function() { appState.socials = appState.socials.filter(function(x) { return x.id !== sc.id; }); await saveState(); renderSocials(); });
      row.appendChild(del);
    }
    box.appendChild(row);
  });
}
function renderRating() {
  const tbody = document.getElementById('rating-tbody'); tbody.innerHTML = '';
  const users = Object.values(appState.users).filter(function(u) { return u.role !== 'admin'; });
  users.sort(function(a, b) { return (b.solved ? b.solved.length : 0) - (a.solved ? a.solved.length : 0); });
  users.forEach(function(u, idx) {
    const tr = document.createElement('tr');
    const c1 = document.createElement('td'); c1.textContent = String(idx + 1);
    const c2 = document.createElement('td'); c2.textContent = u.name;
    const c3 = document.createElement('td'); c3.textContent = String(u.solved ? u.solved.length : 0);
    const c4 = document.createElement('td'); c4.textContent = (u.langsUsed && u.langsUsed.length) ? u.langsUsed.join(', ') : '—';
    tr.appendChild(c1); tr.appendChild(c2); tr.appendChild(c3); tr.appendChild(c4); tbody.appendChild(tr);
  });
}

function renderProfile() {
  if (!currentUser) return;
  let totalProbs = 0; appState.topics.forEach(function(t) { totalProbs += t.problems.length; });
  const solvedCount = currentUser.solved ? currentUser.solved.length : 0;
  document.getElementById('profile-name').textContent = currentUser.name;
  document.getElementById('profile-role').textContent = 'Роль: ' + (currentUser.role === 'admin' ? 'Администратор' : 'Участник') + ' | В клубе с ' + (currentUser.joinedAt || '—');
  document.getElementById('profile-solved-count').textContent = solvedCount + ' / ' + totalProbs;
  document.getElementById('profile-langs').textContent = (currentUser.langsUsed && currentUser.langsUsed.length) ? currentUser.langsUsed.join(', ') : 'Пока нет';
  const mySubs = appState.submissions.filter(function(s) { return s.user === currentUser.name; });
  document.getElementById('profile-subs-count').textContent = String(mySubs.length);
  const list = document.getElementById('profile-submissions-list'); list.innerHTML = '';
  if (mySubs.length === 0) { list.textContent = 'Посылок пока нет.'; return; }
  mySubs.slice(0, 15).forEach(function(s) {
    const row = document.createElement('div'); row.className = 'ticket-item';
    row.textContent = s.time + ' | ' + s.lang + ' | ' + s.verdict; list.appendChild(row);
  });
}

function renderChat() {
  const box = document.getElementById('chat-messages'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.chat.length === 0) { box.textContent = 'Сообщений пока нет. Напишите первым!'; return; }
  appState.chat.forEach(function(m) {
    const div = document.createElement('div'); div.className = 'chat-msg';
    const head = document.createElement('div'); head.className = 'chat-msg-header';
    const author = document.createElement('span'); author.textContent = m.user + (m.role === 'admin' ? ' [ADMIN]' : '') + ' • ' + m.time;
    head.appendChild(author);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '🗑️';
      del.addEventListener('click', async function() { appState.chat = appState.chat.filter(function(x) { return x.id !== m.id; }); await saveState(); renderChat(); });
      head.appendChild(del);
    }
    const text = document.createElement('div'); text.textContent = m.text;
    div.appendChild(head); div.appendChild(text); box.appendChild(div);
  });
  box.scrollTop = box.scrollHeight;
}

document.getElementById('chat-send-btn').addEventListener('click', sendChatMessage);
document.getElementById('chat-input').addEventListener('keydown', function(e) { if (e.key === 'Enter') sendChatMessage(); });

async function sendChatMessage() {
  const inp = document.getElementById('chat-input');
  const text = inp.value.trim();
  if (!text || !currentUser) return;
  appState.chat.push({ id: 'msg_' + Date.now(), user: currentUser.name, role: currentUser.role, text: text, time: new Date().toLocaleTimeString('ru-RU') });
  if (appState.chat.length > 120) appState.chat = appState.chat.slice(-120);
  inp.value = ''; await saveState(); renderChat();
}

document.getElementById('support-open-btn').addEventListener('click', function() { document.getElementById('support-modal').classList.remove('hidden'); renderTickets(); });
document.getElementById('support-close-btn').addEventListener('click', function() { document.getElementById('support-modal').classList.add('hidden'); });

document.getElementById('ticket-send-btn').addEventListener('click', async function() {
  const inp = document.getElementById('ticket-input');
  const text = inp.value.trim();
  if (!text || !currentUser) return;
  appState.tickets.unshift({ id: 'tkt_' + Date.now(), user: currentUser.name, text: text, reply: '', status: 'open', time: new Date().toLocaleString('ru-RU') });
  inp.value = ''; await saveState(); renderTickets();
});

function renderTickets() {
  const box = document.getElementById('tickets-list'); if (!box || !currentUser) return;
  box.innerHTML = '';
  const isAdmin = currentUser.role === 'admin';
  const list = isAdmin ? appState.tickets : appState.tickets.filter(function(t) { return t.user === currentUser.name; });
  if (list.length === 0) { box.textContent = 'Обращений пока нет.'; return; }
  list.forEach(function(t) {
    const div = document.createElement('div'); div.className = 'ticket-item';
    const p1 = document.createElement('div'); p1.textContent = '[' + t.time + '] ' + t.user + ': ' + t.text; div.appendChild(p1);
    if (t.reply) { const p2 = document.createElement('div'); p2.style.color = '#38bdf8'; p2.style.marginTop = '4px'; p2.textContent = 'Ответ админа: ' + t.reply; div.appendChild(p2); }
    if (isAdmin) {
      const row = document.createElement('div'); row.className = 'action-row'; row.style.marginTop = '6px';
      const repInp = document.createElement('input'); repInp.placeholder = 'Ответ...'; repInp.value = t.reply || '';
      const repBtn = document.createElement('button'); repBtn.className = 'btn btn-primary btn-sm'; repBtn.textContent = 'Ответить';
      repBtn.addEventListener('click', async function() { t.reply = repInp.value.trim(); t.status = 'answered'; await saveState(); renderTickets(); });
      row.appendChild(repInp); row.appendChild(repBtn); div.appendChild(row);
    }
    box.appendChild(div);
  });
}
function populateAdminSelects() {
  const sel1 = document.getElementById('adm-prob-topic-select');
  const sel2 = document.getElementById('adm-edit-prob-select');
  const prev1 = sel1.value;
  sel1.innerHTML = ''; sel2.innerHTML = '<option value="">-- Новая задача --</option>';
  appState.topics.forEach(function(t) {
    const opt = document.createElement('option'); opt.value = t.id; opt.textContent = t.title; sel1.appendChild(opt);
    t.problems.forEach(function(p) {
      const po = document.createElement('option'); po.value = t.id + '::' + p.id; po.textContent = t.title + ' — ' + p.title; sel2.appendChild(po);
    });
  });
  if (prev1) sel1.value = prev1;
}

document.getElementById('adm-edit-prob-select').addEventListener('change', function() {
  const val = this.value;
  if (!val) { document.getElementById('adm-edit-prob-id').value = ''; document.getElementById('adm-prob-title').value = ''; document.getElementById('adm-prob-statement').value = ''; document.getElementById('adm-prob-tests').value = ''; return; }
  const parts = val.split('::');
  const topic = appState.topics.find(function(t) { return t.id === parts[0]; });
  const prob = topic ? topic.problems.find(function(p) { return p.id === parts[1]; }) : null;
  if (topic && prob) loadProblemToAdmin(topic.id, prob);
});

function loadProblemToAdmin(topicId, prob) {
  document.getElementById('admin-nav-btn').click();
  populateAdminSelects();
  document.getElementById('adm-prob-topic-select').value = topicId;
  document.getElementById('adm-edit-prob-select').value = topicId + '::' + prob.id;
  document.getElementById('adm-edit-prob-id').value = prob.id;
  document.getElementById('adm-prob-title').value = prob.title;
  document.getElementById('adm-prob-statement').value = prob.statement;
  document.getElementById('adm-prob-tests').value = prob.tests.map(function(t) { return t.input + ' => ' + t.output; }).join('\n');
}

document.getElementById('adm-save-topic-btn').addEventListener('click', async function() {
  const title = document.getElementById('adm-topic-title').value.trim();
  const desc = document.getElementById('adm-topic-desc').value.trim();
  const editId = document.getElementById('adm-edit-topic-id').value;
  if (!title) return;
  if (editId) { const t = appState.topics.find(function(x) { return x.id === editId; }); if (t) { t.title = title; t.description = desc; } }
  else { appState.topics.push({ id: 'topic_' + Date.now(), title: title, description: desc, problems: new Array() }); }
  document.getElementById('adm-edit-topic-id').value = ''; document.getElementById('adm-topic-title').value = ''; document.getElementById('adm-topic-desc').value = '';
  await saveState(); renderAll(); alert('Тема сохранена!');
});

document.getElementById('adm-save-prob-btn').addEventListener('click', async function() {
  const topicId = document.getElementById('adm-prob-topic-select').value;
  const title = document.getElementById('adm-prob-title').value.trim();
  const statement = document.getElementById('adm-prob-statement').value.trim();
  const rawTests = document.getElementById('adm-prob-tests').value.trim();
  const editId = document.getElementById('adm-edit-prob-id').value;
  if (!topicId || !title || !rawTests) { alert('Заполните тему, название и тесты!'); return; }
  const tests = new Array();
  rawTests.split('\n').forEach(function(line) {
    const idx = line.indexOf('=>');
    if (idx !== -1) tests.push({ input: line.slice(0, idx).trim().replace(/\\n/g, '\n'), output: line.slice(idx + 2).trim().replace(/\\n/g, '\n') });
  });
  const topic = appState.topics.find(function(t) { return t.id === topicId; }); if (!topic) return;
  if (editId) { const p = topic.problems.find(function(x) { return x.id === editId; }); if (p) { p.title = title; p.statement = statement; p.tests = tests; } }
  else { topic.problems.push({ id: 'prob_' + Date.now(), title: title, statement: statement, tests: tests }); }
  document.getElementById('adm-edit-prob-id').value = ''; document.getElementById('adm-edit-prob-select').value = ''; document.getElementById('adm-prob-title').value = ''; document.getElementById('adm-prob-statement').value = ''; document.getElementById('adm-prob-tests').value = '';
  await saveState(); renderAll(); alert('Задача сохранена!');
});

document.getElementById('adm-save-contest-btn').addEventListener('click', async function() {
  appState.contest = { title: document.getElementById('adm-contest-title').value.trim(), date: document.getElementById('adm-contest-date').value.trim() };
  await saveState(); renderContest(); alert('Контест обновлён!');
});

document.getElementById('adm-add-news-btn').addEventListener('click', async function() {
  const title = document.getElementById('adm-news-title').value.trim();
  const text = document.getElementById('adm-news-text').value.trim();
  if (!title || !text) return;
  appState.news.unshift({ id: 'news_' + Date.now(), title: title, text: text, date: new Date().toLocaleDateString('ru-RU') });
  document.getElementById('adm-news-title').value = ''; document.getElementById('adm-news-text').value = '';
  await saveState(); renderNews(); alert('Новость опубликована!');
});

document.getElementById('adm-add-stream-btn').addEventListener('click', async function() {
  const title = document.getElementById('adm-stream-title').value.trim();
  const url = document.getElementById('adm-stream-url').value.trim();
  if (!title || !url) return;
  appState.streams.unshift({ id: 'str_' + Date.now(), title: title, url: url });
  document.getElementById('adm-stream-title').value = ''; document.getElementById('adm-stream-url').value = '';
  await saveState(); renderStreams(); alert('Эфир добавлен!');
});

document.getElementById('adm-add-pres-btn').addEventListener('click', async function() {
  const title = document.getElementById('adm-pres-title').value.trim();
  const url = document.getElementById('adm-pres-url').value.trim();
  if (!title || !url) return;
  appState.presentations.unshift({ id: 'prs_' + Date.now(), title: title, url: url });
  document.getElementById('adm-pres-title').value = ''; document.getElementById('adm-pres-url').value = '';
  await saveState(); renderPresentations(); alert('Презентация добавлена!');
});

document.getElementById('adm-add-social-btn').addEventListener('click', async function() {
  const name = document.getElementById('adm-social-name').value.trim();
  const url = document.getElementById('adm-social-url').value.trim();
  if (!name || !url) return;
  appState.socials.push({ id: 'soc_' + Date.now(), name: name, url: url });
  document.getElementById('adm-social-name').value = ''; document.getElementById('adm-social-url').value = '';
  await saveState(); renderSocials(); alert('Ссылка добавлена!');
});

function renderAdminUsers() {
  const box = document.getElementById('adm-users-list'); box.innerHTML = '';
  Object.values(appState.users).forEach(function(u) {
    const div = document.createElement('div'); div.className = 'ticket-item';
    const isBanned = checkBanStatus(u);
    const info = document.createElement('div'); info.textContent = u.name + ' (' + u.role + ') | Решено: ' + (u.solved ? u.solved.length : 0) + (isBanned ? ' | 🚫 ЗАБАНЕН' : '');
    const row = document.createElement('div'); row.className = 'action-row'; row.style.marginTop = '6px';
    const reasonInp = document.createElement('input'); reasonInp.placeholder = 'Причина бана...'; reasonInp.value = u.banReason || '';
    const b15 = document.createElement('button'); b15.className = 'btn btn-outline btn-sm'; b15.textContent = 'Бан 15м';
    b15.addEventListener('click', async function() { u.banUntil = Date.now() + 15 * 60000; u.banReason = reasonInp.value.trim(); await saveState(); renderAdminUsers(); });
    const b24 = document.createElement('button'); b24.className = 'btn btn-outline btn-sm'; b24.textContent = 'Бан 24ч';
    b24.addEventListener('click', async function() { u.banUntil = Date.now() + 24 * 3600000; u.banReason = reasonInp.value.trim(); await saveState(); renderAdminUsers(); });
    const bInf = document.createElement('button'); bInf.className = 'btn btn-danger btn-sm'; bInf.textContent = 'Навсегда';
    bInf.addEventListener('click', async function() { u.banUntil = 'forever'; u.banReason = reasonInp.value.trim(); await saveState(); renderAdminUsers(); });
    const unb = document.createElement('button'); unb.className = 'btn btn-primary btn-sm'; unb.textContent = 'Разбан';
    unb.addEventListener('click', async function() { u.banUntil = null; u.banReason = ''; await saveState(); renderAdminUsers(); });
    row.appendChild(reasonInp); row.appendChild(b15); row.appendChild(b24); row.appendChild(bInf); row.appendChild(unb);
    div.appendChild(info); div.appendChild(row); box.appendChild(div);
  });
}

function renderAdminSubmissions() {
  const box = document.getElementById('adm-submissions-list'); box.innerHTML = '';
  if (appState.submissions.length === 0) { box.textContent = 'Посылок пока нет.'; return; }
  appState.submissions.slice(0, 30).forEach(function(s) {
    const div = document.createElement('div'); div.className = 'ticket-item';
    div.textContent = s.time + ' | ' + s.user + ' | ' + s.lang + ' | ' + s.verdict; box.appendChild(div);
  });
}

(async function initApp() {
  startSnow();
  await syncFromCloud();
  const savedSession = localStorage.getItem(SESSION_KEY);
  if (savedSession && appState.users[savedSession]) {
    currentUser = appState.users[savedSession];
    enterPlatform();
  }
  setInterval(syncFromCloud, 15000);
})();
