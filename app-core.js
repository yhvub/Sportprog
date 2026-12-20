const STORAGE_KEY = 'sportprog_db_v13';
const SESSION_KEY = 'sportprog_session_v13';
const STUDENT_CODE = 'CLUB2026';
const ADMIN_CODE = 'PRIME-ROOT-2026';
const FIREBASE_URL = 'https://' + 'sportprog-66a38-default-rtdb' + '.firebaseio.com';

const LANG_CONFIG = {
  python: { language: 'python', template: 'a, b = map(int, input().split())\nprint(a + b)\n' },
  cpp: { language: 'c++', template: '#include <iostream>\nusing namespace std;\nint main() {\n    long long a, b;\n    if (cin >> a >> b) cout << a + b << "\\n";\n    return 0;\n}\n' },
  java: { language: 'java', template: 'import java.util.Scanner;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        if (sc.hasNextLong()) System.out.println(sc.nextLong() + sc.nextLong());\n    }\n}\n' },
  javascript: { language: 'javascript', template: 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf-8").trim().split(/\\s+/);\nif (input.length >= 2) console.log(Number(input[0]) + Number(input[1]));\n' }
};

function createDefaultState() {
  const demoTests = new Array();
  demoTests.push({ input: '2 3', output: '5' });
  demoTests.push({ input: '100 250', output: '350' });
  const demoProblems = new Array();
  demoProblems.push({ id: 'prob_1', title: 'A + B Проблема', statement: 'Даны два целых числа A и B. Выведите их сумму.', tests: demoTests });
  const topics = new Array();
  topics.push({ id: 'topic_1', title: 'Введение и линейные алгоритмы', description: 'Базовый ввод-вывод данных и арифметические операции.', problems: demoProblems });
  const socials = new Array();
  socials.push({ id: 'soc_1', name: 'Telegram канал кружка', url: 'https://t.me' });
  const schedule = new Array();
  schedule.push({ id: 'sch_1', day: 'Среда 17:00', topic: 'Разбор базовых алгоритмов и тренировка' });
  return {
    topics: topics, users: {}, news: new Array(), presentations: new Array(),
    socials: socials, schedule: schedule, tickets: new Array(), submissions: new Array(),
    chat: new Array(), contest: { title: '', date: '' }
  };
}

function normalizeState(raw) {
  const s = raw || createDefaultState();
  if (!Array.isArray(s.topics)) s.topics = new Array();
  s.topics.forEach(function(t) {
    if (!Array.isArray(t.problems)) t.problems = new Array();
    t.problems.forEach(function(p) { if (!Array.isArray(p.tests)) p.tests = new Array(); });
  });
  if (!s.users || typeof s.users !== 'object') s.users = {};
  Object.values(s.users).forEach(function(u) {
    if (!Array.isArray(u.solved)) u.solved = new Array();
    if (!Array.isArray(u.langsUsed)) u.langsUsed = new Array();
    if (!Array.isArray(u.friends)) u.friends = new Array();
    if (!Array.isArray(u.friendRequests)) u.friendRequests = new Array();
    if (typeof u.streak !== 'number') u.streak = 1;
    if (typeof u.avatarId !== 'string') u.avatarId = 'bolt';
    if (typeof u.avatarUrl !== 'string') u.avatarUrl = '';
    if (typeof u.email !== 'string') u.email = '';
  });
  if (!Array.isArray(s.news)) s.news = new Array();
  if (!Array.isArray(s.presentations)) s.presentations = new Array();
  if (!Array.isArray(s.socials)) s.socials = new Array();
  if (!Array.isArray(s.schedule)) s.schedule = new Array();
  if (!Array.isArray(s.tickets)) s.tickets = new Array();
  if (!Array.isArray(s.submissions)) s.submissions = new Array();
  if (!Array.isArray(s.chat)) s.chat = new Array();
  if (!s.contest || typeof s.contest !== 'object') s.contest = { title: '', date: '' };
  return s;
}

let appState = normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)));
let currentUser = null;
let activeProblem = null;
let authMode = 'login';
let solveTimerInterval = null;
let solveSeconds = 0;
async function syncFromCloud() {
  try {
    const resp = await fetch(FIREBASE_URL + '/sportprog.json?t=' + Date.now());
    const cloudData = await resp.json();
    if (cloudData && cloudData.topics) {
      appState = normalizeState(cloudData);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(appState));
      if (currentUser && appState.users[currentUser.id]) {
        currentUser = appState.users[currentUser.id];
        if (checkBanStatus(currentUser)) { showBanScreen(currentUser); return; }
        renderAll();
      }
    } else {
      await saveState();
    }
  } catch (e) { console.log('Офлайн режим'); }
}

async function saveState() {
  appState = normalizeState(appState);
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(appState)); } catch (e) {}
  try {
    await fetch(FIREBASE_URL + '/sportprog.json', {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(appState)
    });
  } catch (e) { console.log('Ошибка сохранения в Firebase'); }
}

let snowActive = true;
function startSnow() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let flakes = new Array();
  function initSnow() {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight; flakes = new Array();
    for (let i = 0; i < 110; i++) {
      flakes.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 2.8 + 1.4, speedY: Math.random() * 1.3 + 0.5, drift: Math.random() * 2 });
    }
  }
  function drawSnow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (snowActive) {
      ctx.save(); ctx.fillStyle = 'rgba(224, 242, 254, 0.9)'; ctx.shadowColor = '#bae6fd'; ctx.shadowBlur = 9; ctx.beginPath();
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes.at(i); ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        f.y += f.speedY; f.x += Math.sin(f.y * 0.015 + f.drift) * 0.5;
        if (f.y > canvas.height + 5) { f.y = -5; f.x = Math.random() * canvas.width; }
      }
      ctx.fill(); ctx.restore();
    }
    requestAnimationFrame(drawSnow);
  }
  window.addEventListener('resize', initSnow); initSnow(); drawSnow();
}

function checkBanStatus(user) {
  if (!user || !user.banUntil) return false;
  if (user.banUntil === 'forever') return true;
  if (Date.now() < user.banUntil) return true;
  user.banUntil = null; user.banReason = ''; saveState(); return false;
}

function showBanScreen(user) {
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('main-app').classList.add('hidden');
  document.getElementById('ban-screen').classList.remove('hidden');
  let timeStr = user.banUntil === 'forever' ? 'навсегда' : 'осталось ' + Math.ceil((user.banUntil - Date.now()) / 60000) + ' мин.';
  document.getElementById('ban-reason-text').textContent = 'Срок блокировки: ' + timeStr + '. ' + (user.banReason || '');
}
document.getElementById('ban-logout-btn').addEventListener('click', function() { localStorage.removeItem(SESSION_KEY); location.reload(); });

document.getElementById('mode-login-btn').addEventListener('click', function() {
  authMode = 'login'; this.classList.add('active'); document.getElementById('mode-reg-btn').classList.remove('active');
  document.getElementById('auth-title').textContent = 'Вход в закрытый клуб'; document.getElementById('reg-code-group').classList.add('hidden');
  document.getElementById('login-submit-btn').textContent = 'Войти'; document.getElementById('login-error').textContent = '';
});

document.getElementById('mode-reg-btn').addEventListener('click', function() {
  authMode = 'register'; this.classList.add('active'); document.getElementById('mode-login-btn').classList.remove('active');
  document.getElementById('auth-title').textContent = 'Регистрация участника'; document.getElementById('reg-code-group').classList.remove('hidden');
  document.getElementById('login-submit-btn').textContent = 'Зарегистрироваться'; document.getElementById('login-error').textContent = '';
});

document.getElementById('login-submit-btn').addEventListener('click', async function() {
  const rawName = document.getElementById('login-username').value.trim();
  const pass = document.getElementById('login-password').value.trim();
  const code = document.getElementById('login-code').value.trim();
  const errEl = document.getElementById('login-error');
  if (!rawName || !pass) { errEl.textContent = 'Заполните никнейм и пароль!'; return; }
  await syncFromCloud();
  const key = rawName.toLowerCase();

  if (authMode === 'login') {
    const user = appState.users[key];
    if (!user) { errEl.textContent = 'Аккаунт не найден. Нажмите «Регистрация»!'; return; }
    if (user.password && user.password !== pass) { errEl.textContent = 'Неверный пароль!'; return; }
    localStorage.setItem(SESSION_KEY, key); currentUser = user; enterPlatform();
  } else {
    if (appState.users[key]) { errEl.textContent = 'Этот никнейм уже занят!'; return; }
    if (code !== STUDENT_CODE && code !== ADMIN_CODE) { errEl.textContent = 'Неверный инвайт-код!'; return; }
    const role = code === ADMIN_CODE ? 'admin' : 'student';
    const todayStr = new Date().toISOString().slice(0, 10);
    appState.users[key] = {
      id: key, name: rawName, password: pass, role: role, solved: new Array(), langsUsed: new Array(),
      friends: new Array(), friendRequests: new Array(), streak: 1, lastActiveDate: todayStr,
      solvedTodayDate: '', solvedTodayCount: 0, avatarId: 'bolt', avatarUrl: '', email: '',
      joinedAt: new Date().toLocaleDateString('ru-RU'), banUntil: null, banReason: ''
    };
    await saveState(); localStorage.setItem(SESSION_KEY, key); currentUser = appState.users[key]; enterPlatform();
  }
});

function updateDailyStreak(user) {
  if (!user) return;
  const today = new Date().toISOString().slice(0, 10);
  const yesterday = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
  if (user.lastActiveDate !== today) {
    if (user.lastActiveDate === yesterday) user.streak = (user.streak || 1) + 1;
    else user.streak = 1;
    user.lastActiveDate = today;
    saveState();
  }
  if (user.solvedTodayDate !== today) {
    user.solvedTodayDate = today;
    user.solvedTodayCount = 0;
  }
}

function enterPlatform() {
  if (checkBanStatus(currentUser)) { showBanScreen(currentUser); return; }
  updateDailyStreak(currentUser);
  document.getElementById('login-screen').classList.add('hidden');
  document.getElementById('ban-screen').classList.add('hidden');
  document.getElementById('main-app').classList.remove('hidden');
  document.getElementById('support-open-btn').classList.remove('hidden');
  document.getElementById('logout-btn').classList.remove('hidden');
  const badge = document.getElementById('user-badge');
  badge.textContent = currentUser.name + (currentUser.role === 'admin' ? ' [ADMIN]' : '');
  badge.classList.remove('hidden');
  if (currentUser.role === 'admin') document.getElementById('admin-nav-btn').classList.remove('hidden');
  else document.getElementById('admin-nav-btn').classList.add('hidden');
  renderAll();
}

document.getElementById('logout-btn').addEventListener('click', function() { localStorage.removeItem(SESSION_KEY); currentUser = null; location.reload(); });

document.querySelectorAll('.nav-btn').forEach(function(btn) {
  if (!btn.getAttribute('data-tab')) return;
  btn.addEventListener('click', function() {
    if (window.speechSynthesis) window.speechSynthesis.cancel();
    document.querySelectorAll('.nav-btn').forEach(function(b) { if (b.getAttribute('data-tab')) b.classList.remove('active'); });
    document.querySelectorAll('.tab-content').forEach(function(t) { t.classList.add('hidden'); });
    btn.classList.add('active'); document.getElementById('tab-' + btn.getAttribute('data-tab')).classList.remove('hidden'); renderAll();
  });
});
document.getElementById('problem-search-input').addEventListener('input', renderTopics);
document.getElementById('problem-filter-select').addEventListener('change', renderTopics);

function renderTopics() {
  const container = document.getElementById('topics-list-view'); container.innerHTML = '';
  const query = document.getElementById('problem-search-input').value.trim().toLowerCase();
  const filterMode = document.getElementById('problem-filter-select').value;
  const userSolved = currentUser ? currentUser.solved : new Array();
  const isAdmin = currentUser && currentUser.role === 'admin';

  appState.topics.forEach(function(topic) {
    const filtered = topic.problems.filter(function(p) {
      const matchName = !query || p.title.toLowerCase().indexOf(query) !== -1;
      const isSol = userSolved.indexOf(p.id) !== -1;
      if (filterMode === 'solved' && !isSol) return false;
      if (filterMode === 'unsolved' && isSol) return false;
      return matchName;
    });
    if ((query || filterMode !== 'all') && filtered.length === 0) return;
    let solvedCount = 0; topic.problems.forEach(function(p) { if (userSolved.indexOf(p.id) !== -1) solvedCount++; });

    const card = document.createElement('div'); card.className = 'glass-card topic-card';
    const header = document.createElement('div'); header.className = 'topic-header';
    const title = document.createElement('h2'); title.className = 'snow-title'; title.textContent = topic.title;
    const rightBox = document.createElement('div'); rightBox.className = 'action-row';
    const counter = document.createElement('span'); counter.className = 'user-badge'; counter.textContent = 'Сдано: ' + solvedCount + ' / ' + topic.problems.length;
    rightBox.appendChild(counter);

    if (isAdmin) {
      const editT = document.createElement('button'); editT.className = 'btn btn-outline btn-sm'; editT.textContent = 'Ред.';
      editT.addEventListener('click', function() { document.getElementById('adm-edit-topic-id').value = topic.id; document.getElementById('adm-topic-title').value = topic.title; document.getElementById('adm-topic-desc').value = topic.description; document.getElementById('admin-nav-btn').click(); });
      const delT = document.createElement('button'); delT.className = 'btn btn-danger btn-sm'; delT.textContent = 'Удалить';
      delT.addEventListener('click', async function() { if (!confirm('Удалить тему?')) return; appState.topics = appState.topics.filter(function(t) { return t.id !== topic.id; }); await saveState(); renderAll(); });
      rightBox.appendChild(editT); rightBox.appendChild(delT);
    }
    header.appendChild(title); header.appendChild(rightBox);
    const desc = document.createElement('p'); desc.textContent = topic.description;
    card.appendChild(header); card.appendChild(desc);

    filtered.forEach(function(prob) {
      const item = document.createElement('div'); item.className = 'problem-item';
      const pName = document.createElement('span'); pName.style.cursor = 'pointer'; pName.style.flex = '1'; pName.textContent = prob.title;
      pName.addEventListener('click', function() { openProblem(prob); });
      const pAct = document.createElement('div'); pAct.className = 'action-row';
      const isDone = userSolved.indexOf(prob.id) !== -1;
      const pStat = document.createElement('span'); pStat.style.cursor = 'pointer';
      pStat.style.color = isDone ? '#e0f2fe' : '#7dd3fc';
      pStat.textContent = isDone ? 'Решено ✓' : 'Решить →';
      pStat.addEventListener('click', function() { openProblem(prob); });
      pAct.appendChild(pStat);
      if (isAdmin) {
        const editP = document.createElement('button'); editP.className = 'btn btn-outline btn-sm'; editP.textContent = 'Ред.';
        editP.addEventListener('click', function() { loadProblemToAdmin(topic.id, prob); });
        const delP = document.createElement('button'); delP.className = 'btn btn-danger btn-sm'; delP.textContent = '✕';
        delP.addEventListener('click', async function() { if (!confirm('Удалить задачу?')) return; topic.problems = topic.problems.filter(function(x) { return x.id !== prob.id; }); await saveState(); renderAll(); });
        pAct.appendChild(editP); pAct.appendChild(delP);
      }
      item.appendChild(pName); item.appendChild(pAct); card.appendChild(item);
    });
    container.appendChild(card);
  });
}

function getBestRussianVoice() {
  if (!('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  const ruVoices = voices.filter(function(v) { return v.lang && v.lang.toLowerCase().indexOf('ru') !== -1; });
  if (ruVoices.length === 0) return null;
  const preferred = new Array('google', 'svetlana', 'dmitry', 'irina', 'pavel', 'milena', 'yuri', 'natural', 'online');
  for (let i = 0; i < preferred.length; i++) {
    const word = preferred.at(i);
    const found = ruVoices.find(function(v) { return v.name.toLowerCase().indexOf(word) !== -1; });
    if (found) return found;
  }
  return ruVoices.at(0);
}

if ('speechSynthesis' in window) {
  window.speechSynthesis.onvoiceschanged = function() {
    const v = getBestRussianVoice();
    const lbl = document.getElementById('tts-voice-name');
    if (v && lbl) lbl.textContent = 'Диктор: ' + v.name;
  };
}

function speakNaturalRussian(text, onFinish) {
  if (!('speechSynthesis' in window)) { alert('Голосовой движок недоступен на этом устройстве.'); return; }
  window.speechSynthesis.cancel();
  const cleanText = String(text || '').replace(/[*#_`~<>]/g, ' ').replace(/\s+/g, ' ').trim();
  const sentences = cleanText.split(/(?<=[.!?])\s+/);
  const voice = getBestRussianVoice();
  let idx = 0;

  function speakNext() {
    if (idx >= sentences.length) { if (onFinish) onFinish(); return; }
    const part = sentences.at(idx);
    idx++;
    if (!part) { speakNext(); return; }
    const utter = new SpeechSynthesisUtterance(part);
    utter.lang = 'ru-RU';
    if (voice) utter.voice = voice;
    utter.rate = 0.96;
    utter.pitch = 1.02;
    utter.onend = function() { setTimeout(speakNext, 140); };
    utter.onerror = function() { if (onFinish) onFinish(); };
    window.speechSynthesis.speak(utter);
  }
  speakNext();
}
const codeEditor = document.getElementById('code-editor');
function autoResizeEditor() { codeEditor.style.height = 'auto'; codeEditor.style.height = Math.max(240, codeEditor.scrollHeight) + 'px'; }
codeEditor.addEventListener('input', autoResizeEditor);
document.getElementById('lang-select').addEventListener('change', function() { codeEditor.value = LANG_CONFIG[this.value].template; autoResizeEditor(); });
document.getElementById('reset-code-btn').addEventListener('click', function() { codeEditor.value = LANG_CONFIG[document.getElementById('lang-select').value].template; autoResizeEditor(); });

document.getElementById('tts-toggle-btn').addEventListener('click', function() {
  if (!('speechSynthesis' in window)) return;
  const btn = this;
  if (window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
    btn.textContent = 'Озвучить';
    return;
  }
  const textToRead = activeProblem ? ('Задача: ' + activeProblem.title + '. ' + activeProblem.statement) : '';
  btn.textContent = 'Стоп';
  speakNaturalRussian(textToRead, function() { btn.textContent = 'Озвучить'; });
});

document.getElementById('custom-run-toggle-btn').addEventListener('click', function() {
  document.getElementById('custom-run-box').classList.toggle('hidden');
});

function openProblem(prob) {
  activeProblem = prob;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  document.getElementById('tts-toggle-btn').textContent = 'Озвучить';
  document.getElementById('topics-controls').classList.add('hidden');
  document.getElementById('topics-list-view').classList.add('hidden');
  document.getElementById('problem-solve-view').classList.remove('hidden');
  document.getElementById('solve-title').textContent = prob.title;
  document.getElementById('solve-statement').textContent = prob.statement;
  const first = prob.tests.at(0) || { input: '', output: '' };
  document.getElementById('solve-sample-in').textContent = first.input;
  document.getElementById('solve-sample-out').textContent = first.output;
  document.getElementById('custom-stdin-input').value = first.input;
  codeEditor.value = LANG_CONFIG[document.getElementById('lang-select').value].template;
  autoResizeEditor();
  document.getElementById('verdict-box').classList.add('hidden');
  renderSubmissionsHistory();

  clearInterval(solveTimerInterval);
  solveSeconds = 0;
  document.getElementById('solve-stopwatch').textContent = '00:00';
  solveTimerInterval = setInterval(function() {
    solveSeconds++;
    const mins = String(Math.floor(solveSeconds / 60)).padStart(2, '0');
    const secs = String(solveSeconds % 60).padStart(2, '0');
    document.getElementById('solve-stopwatch').textContent = mins + ':' + secs;
  }, 1000);
}

function renderSubmissionsHistory() {
  const box = document.getElementById('solve-submissions-list'); box.innerHTML = '';
  const list = appState.submissions.filter(function(s) { return s.user === currentUser.name && s.probId === activeProblem.id; });
  if (list.length === 0) { box.textContent = 'Посылок пока нет.'; return; }
  list.slice(0, 5).forEach(function(s) { const row = document.createElement('div'); row.className = 'ticket-item'; row.textContent = s.time + ' | ' + s.lang + ' | ' + s.verdict; box.appendChild(row); });
}

document.getElementById('back-to-topics-btn').addEventListener('click', function() {
  clearInterval(solveTimerInterval);
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  document.getElementById('problem-solve-view').classList.add('hidden');
  document.getElementById('topics-controls').classList.remove('hidden');
  document.getElementById('topics-list-view').classList.remove('hidden');
  renderTopics();
});

function normalizeOutput(str) {
  return String(str || '').replace(/\r\n/g, '\n').split('\n').map(function(l) { return l.trimEnd(); }).join('\n').trim();
}

function sleepMs(ms) { return new Promise(function(resolve) { setTimeout(resolve, ms); }); }

function withTimeout(promise, ms, errText) {
  return Promise.race([promise, new Promise(function(_, reject) { setTimeout(function() { reject(errText); }, ms); })]);
}

let pyodideInstance = null;
async function runPythonLocal(code, stdinText) {
  const cdnBase = 'https://cdn.' + 'jsdelivr.net/pyodide/v0.26.4/full/';
  if (typeof loadPyodide === 'undefined') {
    await withTimeout(new Promise(function(resolve, reject) {
      const s = document.createElement('script'); s.src = cdnBase + 'pyodide.js';
      s.onload = resolve; s.onerror = function() { reject('Не удалось загрузить Python'); };
      document.head.appendChild(s);
    }), 15000, 'Тайм-аут загрузки Python');
  }
  if (!pyodideInstance) pyodideInstance = await withTimeout(loadPyodide({ indexURL: cdnBase }), 20000, 'Тайм-аут запуска Python');
  const lines = String(stdinText || '').replace(/\r\n/g, '\n').split('\n');
  let lineIdx = 0;
  pyodideInstance.setStdin({ stdin: function() { return lineIdx < lines.length ? lines.at(lineIdx++) : null; } });
  let outBuffer = '';
  pyodideInstance.setStdout({ batched: function(text) { outBuffer += text + '\n'; } });
  await withTimeout(pyodideInstance.runPythonAsync(code), 4000, 'Time Limit Exceeded (4 сек)');
  return outBuffer;
}

function runJSLocal(code, stdinText) {
  return new Promise(function(resolve, reject) {
    const workerCode = 'self.onmessage = function(e) { const inputData = e.data.stdin; let output = ""; const console = { log: function() { output += Array.from(arguments).join(" ") + "\\n"; } }; const require = function(mod) { if (mod === "fs") return { readFileSync: function() { return inputData; } }; throw new Error("Модуль недоступен"); }; try { eval(e.data.code); self.postMessage({ ok: true, out: output }); } catch (err) { self.postMessage({ ok: false, err: String(err) }); } };';
    const blob = new Blob([workerCode], { type: 'application/javascript' });
    const worker = new Worker(URL.createObjectURL(blob));
    const timer = setTimeout(function() { worker.terminate(); reject('Time Limit Exceeded (2 сек)'); }, 2000);
    worker.onmessage = function(e) { clearTimeout(timer); worker.terminate(); if (e.data.ok) resolve(e.data.out); else reject(e.data.err); };
    worker.postMessage({ code: code, stdin: stdinText });
  });
}
async function runOnGodbolt(langKey, rawCode, stdinText) {
  const map = {
    cpp: { id: 'g132', flags: '-O2 -std=c++20' },
    java: { id: 'java2100', flags: '' },
    python: { id: 'python312', flags: '' }
  };
  const cfg = map[langKey];
  if (!cfg) throw new Error('Unsupported');
  let code = rawCode;
  if (langKey === 'java') {
    code = rawCode.replace(/public\s+class\s+\w+/g, 'public class Main');
    if (code.indexOf('class Main') === -1 && code.indexOf('public static void main') !== -1) {
      code = 'import java.util.*;\npublic class Main {\n' + code + '\n}';
    }
  }
  const url = 'https://godbolt.org' + '/api/compiler/' + cfg.id + '/compile';
  const resp = await withTimeout(fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify({
      source: code,
      options: {
        userArguments: cfg.flags,
        executeParameters: { args: new Array(), stdin: stdinText },
        compilerOptions: { executorRequest: true },
        filters: { execute: true }
      }
    })
  }), 15000, 'Тайм-аут сервера компиляции');
  if (!resp.ok) throw new Error('Godbolt HTTP ' + resp.status);
  const data = await resp.json();
  const buildRes = data.buildResult || {};
  if (buildRes.code !== 0 && buildRes.stderr && buildRes.stderr.length > 0) {
    const errText = buildRes.stderr.map(function(x) { return x.text; }).join('\n');
    return { type: 'CE', message: errText };
  }
  if (data.code !== 0 && data.stderr && data.stderr.length > 0) {
    const runErr = data.stderr.map(function(x) { return x.text; }).join('\n');
    return { type: 'RE', message: runErr };
  }
  const outLines = (data.stdout || new Array()).map(function(x) { return x.text; }).join('\n');
  return { type: 'OK', output: outLines };
}

async function runOnWandbox(langKey, rawCode, stdinText) {
  const compilers = { python: 'cpython-3.10.15', cpp: 'gcc-12.3.0', java: 'openjdk-jdk-17.0.5+8' };
  let preparedCode = rawCode;
  if (langKey === 'java') {
    preparedCode = rawCode.replace(/public\s+class\s+\w+/g, 'class Main');
    if (preparedCode.indexOf('class Main') === -1 && preparedCode.indexOf('public static void main') !== -1) {
      preparedCode = 'import java.util.*;\npublic class Main {\n' + preparedCode + '\n}';
    }
  }
  const resp = await withTimeout(fetch('https://wandbox.org' + '/api/compile.json', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler: compilers[langKey], code: preparedCode, stdin: stdinText })
  }), 14000, 'Wandbox timeout');
  if (!resp.ok) throw new Error('Wandbox HTTP ' + resp.status);
  const data = await resp.json();
  if (data.compiler_error && data.compiler_error.trim() !== '') return { type: 'CE', message: data.compiler_error.trim() };
  if (data.status !== '0' && data.status !== 0) return { type: 'RE', message: (data.program_error || data.compiler_message || 'Runtime Error').trim() };
  return { type: 'OK', output: data.program_output || '' };
}

async function executeSingleTest(langKey, code, inputStr) {
  if (langKey === 'javascript') return { type: 'OK', output: await runJSLocal(code, inputStr) };
  if (langKey === 'python') {
    try { return await runOnGodbolt('python', code, inputStr); }
    catch (e1) {
      try { return await runOnWandbox('python', code, inputStr); }
      catch (e2) { return { type: 'OK', output: await runPythonLocal(code, inputStr) }; }
    }
  }
  try { return await runOnGodbolt(langKey, code, inputStr); }
  catch (e1) { return await runOnWandbox(langKey, code, inputStr); }
}

document.getElementById('run-custom-btn').addEventListener('click', async function() {
  const outPre = document.getElementById('custom-stdout-output');
  const langKey = document.getElementById('lang-select').value;
  outPre.textContent = 'Выполнение...';
  try {
    const res = await executeSingleTest(langKey, codeEditor.value, document.getElementById('custom-stdin-input').value);
    if (res.type === 'CE' || res.type === 'RE') outPre.textContent = 'Ошибка:\n' + res.message;
    else outPre.textContent = res.output || '(пустой вывод)';
  } catch (e) { outPre.textContent = 'Ошибка:\n' + String(e); }
});

document.getElementById('submit-code-btn').addEventListener('click', async function() {
  if (!activeProblem) return;
  const submitBtn = document.getElementById('submit-code-btn');
  const verdictBox = document.getElementById('verdict-box');
  submitBtn.disabled = true; verdictBox.className = 'verdict-box'; verdictBox.classList.remove('hidden');
  const langKey = document.getElementById('lang-select').value;
  const startTime = performance.now();

  try {
    for (let i = 0; i < activeProblem.tests.length; i++) {
      verdictBox.textContent = 'Проверка: тест #' + (i + 1) + ' из ' + activeProblem.tests.length + '...';
      if (i > 0 && langKey !== 'javascript') await sleepMs(350);
      const tItem = activeProblem.tests.at(i);
      const res = await executeSingleTest(langKey, codeEditor.value, tItem.input);
      if (res.type === 'CE') {
        verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Compilation Error:\n' + res.message;
        recordSubmission(langKey, 'Compilation Error'); return;
      }
      if (res.type === 'RE') {
        verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Runtime Error на тесте #' + (i + 1) + ':\n' + res.message;
        recordSubmission(langKey, 'Runtime Error'); return;
      }
      const actual = normalizeOutput(res.output);
      const expected = normalizeOutput(tItem.output);
      if (actual !== expected) {
        verdictBox.classList.add('verdict-err');
        verdictBox.textContent = 'Wrong Answer на тесте #' + (i + 1) + '\nОжидалось:\n' + expected + '\n\nПолучено:\n' + actual;
        recordSubmission(langKey, 'Wrong Answer (тест #' + (i + 1) + ')'); return;
      }
    }
    const elapsed = Math.round(performance.now() - startTime);
    verdictBox.classList.add('verdict-ok');
    verdictBox.textContent = 'Accepted! Все тесты пройдены (' + elapsed + ' мс)';
    recordSubmission(langKey, 'Accepted (' + elapsed + ' мс)');

    let changed = false;
    if (currentUser.solved.indexOf(activeProblem.id) === -1) {
      currentUser.solved.push(activeProblem.id);
      currentUser.solvedTodayCount = (currentUser.solvedTodayCount || 0) + 1;
      changed = true;
    }
    if (currentUser.langsUsed.indexOf(langKey) === -1) { currentUser.langsUsed.push(langKey); changed = true; }
    if (changed) { await saveState(); renderAll(); }
  } catch (e) {
    verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Ошибка проверки:\n' + String(e);
    recordSubmission(langKey, 'Error');
  } finally { submitBtn.disabled = false; }
});

function recordSubmission(lang, verdict) {
  appState.submissions.unshift({ user: currentUser.name, probId: activeProblem.id, lang: lang, verdict: verdict, time: new Date().toLocaleTimeString('ru-RU') });
  saveState(); renderSubmissionsHistory();
}
