document.querySelectorAll('.sub-btn').forEach(function(btn) {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.sub-btn').forEach(function(b) { b.classList.remove('active'); });
    document.querySelectorAll('.sub-content').forEach(function(c) { c.classList.add('hidden'); });
    btn.classList.add('active');
    const target = document.getElementById(btn.getAttribute('data-subtab'));
    if (target) target.classList.remove('hidden');
    renderAll();
  });
});

let audioCtx = null;
let musicPlaying = false;
let musicTimer = null;

function toggleHolidayMusic() {
  const btn = document.getElementById('setting-music-btn');
  if (musicPlaying) {
    musicPlaying = false;
    clearTimeout(musicTimer);
    if (btn) { btn.textContent = 'ВЫКЛ'; btn.className = 'btn btn-outline btn-sm'; }
    return;
  }
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') audioCtx.resume();
  musicPlaying = true;
  if (btn) { btn.textContent = 'ВКЛ'; btn.className = 'btn btn-primary btn-sm'; }

  const notes = new Array(
    { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.5 },
    { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.5 },
    { f: 329.63, d: 0.25 }, { f: 392.00, d: 0.25 }, { f: 261.63, d: 0.35 }, { f: 293.66, d: 0.15 }, { f: 329.63, d: 0.7 },
    { f: 349.23, d: 0.25 }, { f: 349.23, d: 0.25 }, { f: 349.23, d: 0.35 }, { f: 349.23, d: 0.15 },
    { f: 349.23, d: 0.25 }, { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.25 }, { f: 329.63, d: 0.25 },
    { f: 329.63, d: 0.25 }, { f: 293.66, d: 0.25 }, { f: 293.66, d: 0.25 }, { f: 329.63, d: 0.25 }, { f: 293.66, d: 0.5 }, { f: 392.00, d: 0.5 }
  );
  let idx = 0;

  function playNextNote() {
    if (!musicPlaying) return;
    const n = notes.at(idx);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(n.f, audioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + n.d * 0.95);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + n.d);
    idx = (idx + 1) % notes.length;
    musicTimer = setTimeout(playNextNote, n.d * 1050);
  }
  playNextNote();
}
document.getElementById('setting-music-btn').addEventListener('click', toggleHolidayMusic);

document.getElementById('setting-snow-btn').addEventListener('click', function() {
  snowActive = !snowActive;
  this.textContent = snowActive ? 'ВКЛ' : 'ВЫКЛ';
  this.className = snowActive ? 'btn btn-primary btn-sm' : 'btn btn-outline btn-sm';
});

document.getElementById('setting-tts-test-btn').addEventListener('click', function() {
  speakNaturalRussian('Привет! Голосовой помощник платформы спортпрог готов читать условия олимпиадных задач.');
});

function renderDuoWidget() {
  if (!currentUser) return;
  const streak = currentUser.streak || 1;
  const solvedToday = currentUser.solvedTodayCount || 0;
  document.getElementById('duo-streak-title').textContent = 'Ударный режим: ' + streak + ' дн.';
  const nextSch = appState.schedule.at(0);
  document.getElementById('duo-next-lesson').textContent = nextSch ? ('Занятие: ' + nextSch.day) : 'Тренировка открыта';
  const pct = Math.min(100, Math.round((solvedToday / 2) * 100));
  document.getElementById('duo-progress-bar').style.width = pct + '%';
  document.getElementById('duo-reminder-text').textContent = solvedToday >= 2
    ? 'Дневная цель выполнена (' + solvedToday + '/2 задач)! Так держать!'
    : 'Решено сегодня: ' + solvedToday + ' из 2 задач. Реши ещё, чтобы прокачать серию!';
}

function getRankTitle(count) {
  if (count >= 25) return 'Гроссмейстер';
  if (count >= 15) return 'Эксперт';
  if (count >= 8) return 'Специалист';
  if (count >= 3) return 'Ученик';
  return 'Новичок';
}
function getAchievementsList(user) {
  const solvedLen = user.solved ? user.solved.length : 0;
  const langsLen = user.langsUsed ? user.langsUsed.length : 0;
  const friendsLen = user.friends ? user.friends.length : 0;
  const streakNum = user.streak || 1;
  return new Array(
    { title: 'Первый шаг', desc: 'Решить первую задачу', unlocked: solvedLen >= 1 },
    { title: 'Втянуться в ритм', desc: 'Решить 5 задач', unlocked: solvedLen >= 5 },
    { title: 'Алгоритмист', desc: 'Решить 15 задач', unlocked: solvedLen >= 15 },
    { title: 'Легенда клуба', desc: 'Решить 25 задач', unlocked: solvedLen >= 25 },
    { title: 'Полиглот кода', desc: 'Сдать задачи на 2+ языках', unlocked: langsLen >= 2 },
    { title: 'Командный игрок', desc: 'Добавить хотя бы 1 друга', unlocked: friendsLen >= 1 },
    { title: 'Огненный стрик', desc: 'Заниматься 3 дня подряд', unlocked: streakNum >= 3 }
  );
}

function renderProfile() {
  if (!currentUser) return;
  let totalProbs = 0; appState.topics.forEach(function(t) { totalProbs += t.problems.length; });
  const solvedCount = currentUser.solved ? currentUser.solved.length : 0;

  document.getElementById('profile-name').textContent = currentUser.name;
  document.getElementById('profile-role').textContent = (currentUser.role === 'admin' ? 'Администратор' : 'Участник') + ' • В клубе с ' + (currentUser.joinedAt || '2026');
  document.getElementById('profile-rank-badge').textContent = getRankTitle(solvedCount);
  document.getElementById('profile-solved-count').textContent = solvedCount + ' / ' + totalProbs;
  document.getElementById('profile-streak-count').textContent = String(currentUser.streak || 1);
  document.getElementById('profile-friends-count').textContent = String(currentUser.friends ? currentUser.friends.length : 0);
  document.getElementById('profile-langs').textContent = (currentUser.langsUsed && currentUser.langsUsed.length) ? currentUser.langsUsed.join(', ') : '—';

  const achGrid = document.getElementById('profile-achievements-grid');
  achGrid.innerHTML = '';
  getAchievementsList(currentUser).forEach(function(a) {
    const card = document.createElement('div');
    card.className = 'glass-card ach-card' + (a.unlocked ? ' unlocked' : '');
    const h3 = document.createElement('h3'); h3.textContent = a.title;
    const p = document.createElement('p'); p.className = 'subtitle'; p.style.marginBottom = '0';
    p.textContent = a.desc + (a.unlocked ? ' (Получено)' : ' (Закрыто)');
    card.appendChild(h3); card.appendChild(p); achGrid.appendChild(card);
  });

  const mySubs = appState.submissions.filter(function(s) { return s.user === currentUser.name; });
  const list = document.getElementById('profile-submissions-list');
  list.innerHTML = '';
  if (mySubs.length === 0) { list.textContent = 'Посылок пока нет.'; return; }
  mySubs.slice(0, 15).forEach(function(s) {
    const row = document.createElement('div'); row.className = 'ticket-item';
    row.textContent = s.time + ' | ' + s.lang + ' | ' + s.verdict; list.appendChild(row);
  });
}
async function sendFriendRequestTo(targetKey) {
  const msgEl = document.getElementById('friend-status-msg');
  await syncFromCloud();
  const targetUser = appState.users[targetKey];
  if (!targetUser || targetKey === currentUser.id) return;
  if (currentUser.friends.indexOf(targetKey) !== -1) { msgEl.textContent = 'Уже в друзьях!'; return; }
  if (targetUser.friendRequests.indexOf(currentUser.id) !== -1) { msgEl.textContent = 'Заявка уже отправлена.'; return; }

  if (currentUser.friendRequests.indexOf(targetKey) !== -1) {
    currentUser.friendRequests = currentUser.friendRequests.filter(function(x) { return x !== targetKey; });
    currentUser.friends.push(targetKey);
    if (targetUser.friends.indexOf(currentUser.id) === -1) targetUser.friends.push(currentUser.id);
    msgEl.textContent = 'Вы приняли встречную заявку от ' + targetUser.name + '!';
  } else {
    targetUser.friendRequests.push(currentUser.id);
    msgEl.textContent = 'Заявка в друзья отправлена: ' + targetUser.name;
  }
  await saveState();
  renderFriends();
}

document.getElementById('friend-search-input').addEventListener('input', function() {
  const q = this.value.trim().toLowerCase();
  const resBox = document.getElementById('friend-search-results');
  resBox.innerHTML = '';
  if (!q || !currentUser) return;
  const matches = Object.values(appState.users).filter(function(u) {
    return u.id !== currentUser.id && u.name.toLowerCase().indexOf(q) !== -1;
  });
  matches.slice(0, 6).forEach(function(u) {
    const row = document.createElement('div'); row.className = 'problem-item';
    const lbl = document.createElement('span'); lbl.textContent = u.name + ' (' + getRankTitle(u.solved.length) + ')';
    const btn = document.createElement('button'); btn.className = 'btn btn-outline btn-sm';
    const isFriend = currentUser.friends.indexOf(u.id) !== -1;
    btn.textContent = isFriend ? 'В друзьях ✓' : '+ Добавить';
    btn.disabled = isFriend;
    btn.addEventListener('click', function() { sendFriendRequestTo(u.id); });
    row.appendChild(lbl); row.appendChild(btn); resBox.appendChild(row);
  });
});

document.getElementById('friend-add-btn').addEventListener('click', function() {
  const val = document.getElementById('friend-search-input').value.trim().toLowerCase();
  const msgEl = document.getElementById('friend-status-msg');
  if (!val) return;
  if (!appState.users[val]) { msgEl.textContent = 'Участник с таким именем не найден.'; return; }
  sendFriendRequestTo(val);
});
function renderFriends() {
  if (!currentUser) return;
  const reqCard = document.getElementById('friend-requests-card');
  const reqList = document.getElementById('friend-requests-list');
  reqList.innerHTML = '';

  const incoming = currentUser.friendRequests || new Array();
  if (incoming.length > 0) {
    reqCard.classList.remove('hidden');
    incoming.forEach(function(senderKey) {
      const sender = appState.users[senderKey];
      if (!sender) return;
      const row = document.createElement('div'); row.className = 'problem-item';
      const span = document.createElement('span'); span.textContent = sender.name + ' хочет добавить вас в друзья';
      const btns = document.createElement('div'); btns.className = 'action-row';
      const acc = document.createElement('button'); acc.className = 'btn btn-primary btn-sm'; acc.textContent = 'Принять';
      acc.addEventListener('click', async function() {
        currentUser.friendRequests = currentUser.friendRequests.filter(function(x) { return x !== senderKey; });
        if (currentUser.friends.indexOf(senderKey) === -1) currentUser.friends.push(senderKey);
        if (sender.friends.indexOf(currentUser.id) === -1) sender.friends.push(currentUser.id);
        await saveState(); renderFriends();
      });
      const dec = document.createElement('button'); dec.className = 'btn btn-danger btn-sm'; dec.textContent = 'Отклонить';
      dec.addEventListener('click', async function() {
        currentUser.friendRequests = currentUser.friendRequests.filter(function(x) { return x !== senderKey; });
        await saveState(); renderFriends();
      });
      btns.appendChild(acc); btns.appendChild(dec); row.appendChild(span); row.appendChild(btns); reqList.appendChild(row);
    });
  } else {
    reqCard.classList.add('hidden');
  }

  const fList = document.getElementById('friends-list');
  fList.innerHTML = '';
  const myFriends = currentUser.friends || new Array();
  document.getElementById('friends-count').textContent = String(myFriends.length);

  if (myFriends.length === 0) { fList.textContent = 'У вас пока нет друзей.'; return; }

  myFriends.forEach(function(fKey) {
    const fUser = appState.users[fKey];
    if (!fUser) return;
    const solvedNum = fUser.solved ? fUser.solved.length : 0;
    const card = document.createElement('div'); card.className = 'glass-card';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h3 = document.createElement('h3'); h3.textContent = fUser.name;
    const badge = document.createElement('span'); badge.className = 'user-badge'; badge.textContent = getRankTitle(solvedNum);
    top.appendChild(h3); top.appendChild(badge);
    const info = document.createElement('p'); info.className = 'subtitle'; info.style.marginBottom = '10px';
    info.textContent = 'Решено: ' + solvedNum + ' | Стрик: ' + (fUser.streak || 1) + ' дн.';
    const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = 'Удалить';
    del.addEventListener('click', async function() {
      if (!confirm('Удалить ' + fUser.name + ' из друзей?')) return;
      currentUser.friends = currentUser.friends.filter(function(x) { return x !== fKey; });
      fUser.friends = fUser.friends.filter(function(x) { return x !== currentUser.id; });
      await saveState(); renderFriends();
    });
    card.appendChild(top); card.appendChild(info); card.appendChild(del); fList.appendChild(card);
  });
}

function renderAll() {
  renderDuoWidget();
  renderTopics();
  renderContest();
  renderSchedule();
  renderNews();
  renderPresentations();
  renderSocials();
  renderFriends();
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
  const banner = document.getElementById('contest-banner');
  const c = appState.contest || { title: '', date: '' };
  if (!c.title) { banner.classList.add('hidden'); return; }
  banner.classList.remove('hidden');
  document.getElementById('contest-banner-title').textContent = c.title;
  document.getElementById('contest-countdown').textContent = c.date || '';
}

function renderSchedule() {
  const box = document.getElementById('schedule-list');
  if (!box) return;
  box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.schedule.length === 0) { box.textContent = 'Расписание пока не заполнено.'; return; }
  appState.schedule.forEach(function(item) {
    const row = document.createElement('div'); row.className = 'problem-item';
    const info = document.createElement('div');
    const dayEl = document.createElement('strong'); dayEl.style.color = '#38bdf8'; dayEl.textContent = item.day + ' — ';
    const topEl = document.createElement('span'); topEl.textContent = item.topic;
    info.appendChild(dayEl); info.appendChild(topEl); row.appendChild(info);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
      del.addEventListener('click', async function() {
        appState.schedule = appState.schedule.filter(function(x) { return x.id !== item.id; });
        await saveState(); renderSchedule(); renderDuoWidget();
      });
      row.appendChild(del);
    }
    box.appendChild(row);
  });
}

function renderNews() {
  const box = document.getElementById('news-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.news.length === 0) { box.textContent = 'Новостей пока нет.'; return; }
  appState.news.forEach(function(item) {
    const card = document.createElement('div'); card.className = 'ticket-item';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h = document.createElement('strong'); h.textContent = item.title; top.appendChild(h);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
      del.addEventListener('click', async function() { appState.news = appState.news.filter(function(x) { return x.id !== item.id; }); await saveState(); renderNews(); });
      top.appendChild(del);
    }
    const p = document.createElement('p'); p.className = 'statement-text'; p.textContent = item.text;
    const small = document.createElement('small'); small.textContent = item.date;
    card.appendChild(top); card.appendChild(p); card.appendChild(small); box.appendChild(card);
  });
}

function renderPresentations() {
  const box = document.getElementById('presentations-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.presentations.length === 0) { box.textContent = 'Материалов пока нет.'; return; }
  appState.presentations.forEach(function(pr) {
    const card = document.createElement('div'); card.className = 'ticket-item';
    const top = document.createElement('div'); top.className = 'topic-header';
    const h = document.createElement('strong'); h.textContent = pr.title; top.appendChild(h);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
      del.addEventListener('click', async function() { appState.presentations = appState.presentations.filter(function(x) { return x.id !== pr.id; }); await saveState(); renderPresentations(); });
      top.appendChild(del);
    }
    card.appendChild(top);
    const a = document.createElement('a'); a.href = pr.url; a.target = '_blank'; a.className = 'btn btn-primary btn-sm mt-12'; a.textContent = 'Открыть материал';
    card.appendChild(a); box.appendChild(card);
  });
}

function renderSocials() {
  const box = document.getElementById('socials-list'); box.innerHTML = '';
  const isAdmin = currentUser && currentUser.role === 'admin';
  if (appState.socials.length === 0) { box.textContent = 'Ссылок пока нет.'; return; }
  appState.socials.forEach(function(sc) {
    const row = document.createElement('div'); row.className = 'action-row';
    const a = document.createElement('a'); a.href = sc.url; a.target = '_blank'; a.className = 'btn btn-outline btn-sm'; a.textContent = sc.name; row.appendChild(a);
    if (isAdmin) {
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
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
    const solvedNum = u.solved ? u.solved.length : 0;
    const c1 = document.createElement('td'); c1.textContent = String(idx + 1);
    const c2 = document.createElement('td'); c2.textContent = u.name;
    const c3 = document.createElement('td'); c3.textContent = getRankTitle(solvedNum);
    const c4 = document.createElement('td'); c4.textContent = (u.streak || 1) + ' дн.';
    const c5 = document.createElement('td'); c5.textContent = String(solvedNum);
    tr.appendChild(c1); tr.appendChild(c2); tr.appendChild(c3); tr.appendChild(c4); tr.appendChild(c5); tbody.appendChild(tr);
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
      const del = document.createElement('button'); del.className = 'btn btn-danger btn-sm'; del.textContent = '✕';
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
  const tId = parts.at(0);
  const pId = parts.at(1);
  const topic = appState.topics.find(function(t) { return t.id === tId; });
  const prob = topic ? topic.problems.find(function(p) { return p.id === pId; }) : null;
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
  if (!topicId || !title || !rawTests) { alert('Заполните тему, название и тесты (в формате: 2 3 => 5)!'); return; }
  const tests = new Array();
  rawTests.split('\n').forEach(function(line) {
    const idx = line.indexOf('=>');
    if (idx !== -1) tests.push({ input: line.slice(0, idx).trim().replace(/\\n/g, '\n'), output: line.slice(idx + 2).trim().replace(/\\n/g, '\n') });
  });
  if (tests.length === 0) { alert('Добавьте хотя бы один тест с разделителем =>'); return; }
  const topic = appState.topics.find(function(t) { return t.id === topicId; }); if (!topic) return;
  if (editId) { const p = topic.problems.find(function(x) { return x.id === editId; }); if (p) { p.title = title; p.statement = statement; p.tests = tests; } }
  else { topic.problems.push({ id: 'prob_' + Date.now(), title: title, statement: statement, tests: tests }); }
  document.getElementById('adm-edit-prob-id').value = ''; document.getElementById('adm-edit-prob-select').value = ''; document.getElementById('adm-prob-title').value = ''; document.getElementById('adm-prob-statement').value = ''; document.getElementById('adm-prob-tests').value = '';
  await saveState(); renderAll(); alert('Задача сохранена!');
});

document.getElementById('adm-add-sched-btn').addEventListener('click', async function() {
  const day = document.getElementById('adm-sched-day').value.trim();
  const topic = document.getElementById('adm-sched-topic').value.trim();
  if (!day || !topic) return;
  appState.schedule.push({ id: 'sch_' + Date.now(), day: day, topic: topic });
  document.getElementById('adm-sched-day').value = ''; document.getElementById('adm-sched-topic').value = '';
  await saveState(); renderAll(); alert('Занятие добавлено в расписание!');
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

document.getElementById('adm-add-pres-btn').addEventListener('click', async function() {
  const title = document.getElementById('adm-pres-title').value.trim();
  const url = document.getElementById('adm-pres-url').value.trim();
  if (!title || !url) return;
  appState.presentations.unshift({ id: 'prs_' + Date.now(), title: title, url: url });
  document.getElementById('adm-pres-title').value = ''; document.getElementById('adm-pres-url').value = '';
  await saveState(); renderPresentations(); alert('Материал добавлен!');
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
    const info = document.createElement('div'); info.textContent = u.name + ' (' + u.role + ') | Решено: ' + (u.solved ? u.solved.length : 0) + (isBanned ? ' | ЗАБАНЕН' : '');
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
