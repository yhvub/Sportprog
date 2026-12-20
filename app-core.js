const STORAGE_KEY = 'sportprog_db_v7';
const SESSION_KEY = 'sportprog_session_v7';
const STUDENT_CODE = 'CLUB2026';
const ADMIN_CODE = 'PRIME-ROOT-2026';
const FIREBASE_URL = 'https://' + 'sportprog-66a38-default-rtdb' + '.firebaseio.com';

const LANG_CONFIG = {
  python: { language: 'python', template: 'a, b = map(int, input().split())\nprint(a + b)\n' },
  cpp: { language: 'c++', template: '#include <iostream>\nusing namespace std;\nint main() { long long a, b; if (cin >> a >> b) cout << a + b << endl; return 0; }\n' },
  java: { language: 'java', template: 'import java.util.Scanner;\npublic class Main { public static void main(String[] args) { Scanner sc = new Scanner(System.in); if (sc.hasNextLong()) System.out.println(sc.nextLong() + sc.nextLong()); } }\n' },
  javascript: { language: 'javascript', template: 'const fs = require("fs");\nconst input = fs.readFileSync(0, "utf-8").trim().split(/\\s+/);\nif (input.length >= 2) console.log(Number(input[0]) + Number(input[1]));\n' }
};

function createDefaultState() {
  const topics = new Array();
  const demoTests = new Array();
  demoTests.push({ input: '2 3', output: '5' });
  demoTests.push({ input: '100 250', output: '350' });
  const demoProblems = new Array();
  demoProblems.push({ id: 'prob_1', title: 'A + B Проблема', statement: 'Даны два целых числа A и B. Выведите их сумму.', tests: demoTests });
  topics.push({ id: 'topic_1', title: 'Введение и линейные алгоритмы', description: 'Базовый ввод-вывод и арифметика.', problems: demoProblems });
  const socials = new Array();
  socials.push({ id: 'soc_1', name: 'Telegram канал кружка', url: 'https://t.me' });
  return { topics: topics, users: {}, news: new Array(), streams: new Array(), presentations: new Array(), socials: socials, tickets: new Array(), submissions: new Array() };
}

function normalizeState(raw) {
  const s = raw || createDefaultState();
  if (!Array.isArray(s.topics)) s.topics = new Array();
  s.topics.forEach(function(t) {
    if (!Array.isArray(t.problems)) t.problems = new Array();
    t.problems.forEach(function(p) { if (!Array.isArray(p.tests)) p.tests = new Array(); });
  });
  if (!s.users || typeof s.users !== 'object') s.users = {};
  Object.values(s.users).forEach(function(u) { if (!Array.isArray(u.solved)) u.solved = new Array(); });
  if (!Array.isArray(s.news)) s.news = new Array();
  if (!Array.isArray(s.streams)) s.streams = new Array();
  if (!Array.isArray(s.presentations)) s.presentations = new Array();
  if (!Array.isArray(s.socials)) s.socials = new Array();
  if (!Array.isArray(s.tickets)) s.tickets = new Array();
  if (!Array.isArray(s.submissions)) s.submissions = new Array();
  return s;
}

let appState = normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY)));
let currentUser = null;
let activeProblem = null;
let authMode = 'login';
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
  } catch (e) { alert('Ошибка связи с Firebase.'); }
}

function startSnow() {
  const canvas = document.getElementById('snow-canvas');
  if (!canvas) return;
  const ctx = canvas.getContext('2d');
  let snowActive = true;
  let flakes = new Array();
  function initSnow() {
    canvas.width = window.innerWidth; canvas.height = window.innerHeight; flakes = new Array();
    for (let i = 0; i < 110; i++) flakes.push({ x: Math.random() * canvas.width, y: Math.random() * canvas.height, r: Math.random() * 3 + 1.5, speedY: Math.random() * 1.4 + 0.6, drift: Math.random() * 2 });
  }
  function drawSnow() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (snowActive) {
      ctx.save(); ctx.fillStyle = 'rgba(224, 242, 254, 0.9)'; ctx.shadowColor = '#38bdf8'; ctx.shadowBlur = 8; ctx.beginPath();
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i]; ctx.moveTo(f.x, f.y); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        f.y += f.speedY; f.x += Math.sin(f.y * 0.015 + f.drift) * 0.6;
        if (f.y > canvas.height + 5) { f.y = -5; f.x = Math.random() * canvas.width; }
      }
      ctx.fill(); ctx.restore();
    }
    requestAnimationFrame(drawSnow);
  }
  window.addEventListener('resize', initSnow); initSnow(); drawSnow();
  document.getElementById('snow-toggle-btn').addEventListener('click', function() {
    snowActive = !snowActive; this.textContent = snowActive ? '❄️ Снег: ВКЛ' : '❄️ Снег: ВЫКЛ';
  });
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
    appState.users[key] = { id: key, name: rawName, password: pass, role: role, solved: new Array(), joinedAt: new Date().toLocaleDateString('ru-RU'), banUntil: null, banReason: '' };
    await saveState(); localStorage.setItem(SESSION_KEY, key); currentUser = appState.users[key]; enterPlatform();
  }
});

function enterPlatform() {
  if (checkBanStatus(currentUser)) { showBanScreen(currentUser); return; }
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
    document.querySelectorAll('.nav-btn').forEach(function(b) { if (b.getAttribute('data-tab')) b.classList.remove('active'); });
    document.querySelectorAll('.tab-content').forEach(function(t) { t.classList.add('hidden'); });
    btn.classList.add('active'); document.getElementById('tab-' + btn.getAttribute('data-tab')).classList.remove('hidden'); renderAll();
  });
});

document.getElementById('problem-search-input').addEventListener('input', renderTopics);

function renderTopics() {
  const container = document.getElementById('topics-list-view'); container.innerHTML = '';
  const query = document.getElementById('problem-search-input').value.trim().toLowerCase();
  const userSolved = currentUser ? currentUser.solved : new Array();
  const isAdmin = currentUser && currentUser.role === 'admin';

  appState.topics.forEach(function(topic) {
    const filtered = topic.problems.filter(function(p) { return !query || p.title.toLowerCase().indexOf(query) !== -1; });
    if (query && filtered.length === 0) return;
    let solvedCount = 0; topic.problems.forEach(function(p) { if (userSolved.indexOf(p.id) !== -1) solvedCount++; });

    const card = document.createElement('div'); card.className = 'glass-card topic-card';
    const header = document.createElement('div'); header.className = 'topic-header';
    const title = document.createElement('h2'); title.textContent = topic.title;
    const rightBox = document.createElement('div'); rightBox.className = 'action-row';
    const counter = document.createElement('span'); counter.className = 'user-badge'; counter.textContent = 'Сдано: ' + solvedCount + ' / ' + topic.problems.length;
    rightBox.appendChild(counter);

    if (isAdmin) {
      const editT = document.createElement('button'); editT.className = 'btn btn-outline btn-sm'; editT.textContent = '✏️';
      editT.addEventListener('click', function() { document.getElementById('adm-edit-topic-id').value = topic.id; document.getElementById('adm-topic-title').value = topic.title; document.getElementById('adm-topic-desc').value = topic.description; document.getElementById('admin-nav-btn').click(); });
      const delT = document.createElement('button'); delT.className = 'btn btn-danger btn-sm'; delT.textContent = '🗑️';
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
      const pStat = document.createElement('span'); pStat.style.cursor = 'pointer'; pStat.textContent = userSolved.indexOf(prob.id) !== -1 ? '✅ Решено' : 'Решить →';
      pStat.addEventListener('click', function() { openProblem(prob); });
      pAct.appendChild(pStat);
      if (isAdmin) {
        const editP = document.createElement('button'); editP.className = 'btn btn-outline btn-sm'; editP.textContent = '✏️';
        editP.addEventListener('click', function() { loadProblemToAdmin(topic.id, prob); });
        const delP = document.createElement('button'); delP.className = 'btn btn-danger btn-sm'; delP.textContent = '🗑️';
        delP.addEventListener('click', async function() { if (!confirm('Удалить задачу?')) return; topic.problems = topic.problems.filter(function(x) { return x.id !== prob.id; }); await saveState(); renderAll(); });
        pAct.appendChild(editP); pAct.appendChild(delP);
      }
      item.appendChild(pName); item.appendChild(pAct); card.appendChild(item);
    });
    container.appendChild(card);
  });
}
const codeEditor = document.getElementById('code-editor');
function autoResizeEditor() { codeEditor.style.height = 'auto'; codeEditor.style.height = Math.max(240, codeEditor.scrollHeight) + 'px'; }
codeEditor.addEventListener('input', autoResizeEditor);
document.getElementById('lang-select').addEventListener('change', function() { codeEditor.value = LANG_CONFIG[this.value].template; autoResizeEditor(); });

function openProblem(prob) {
  activeProblem = prob;
  document.getElementById('topics-controls').classList.add('hidden'); document.getElementById('topics-list-view').classList.add('hidden');
  document.getElementById('problem-solve-view').classList.remove('hidden');
  document.getElementById('solve-title').textContent = prob.title; document.getElementById('solve-statement').textContent = prob.statement;
  const first = prob.tests[0] || { input: '', output: '' };
  document.getElementById('solve-sample-in').textContent = first.input; document.getElementById('solve-sample-out').textContent = first.output;
  codeEditor.value = LANG_CONFIG[document.getElementById('lang-select').value].template; autoResizeEditor();
  document.getElementById('verdict-box').classList.add('hidden'); renderSubmissionsHistory();
}

function renderSubmissionsHistory() {
  const box = document.getElementById('solve-submissions-list'); box.innerHTML = '';
  const list = appState.submissions.filter(function(s) { return s.user === currentUser.name && s.probId === activeProblem.id; });
  if (list.length === 0) { box.textContent = 'Посылок пока нет.'; return; }
  list.slice(0, 5).forEach(function(s) { const row = document.createElement('div'); row.className = 'ticket-item'; row.textContent = s.time + ' | ' + s.lang + ' | ' + s.verdict; box.appendChild(row); });
}

document.getElementById('back-to-topics-btn').addEventListener('click', function() {
  document.getElementById('problem-solve-view').classList.add('hidden'); document.getElementById('topics-controls').classList.remove('hidden');
  document.getElementById('topics-list-view').classList.remove('hidden'); renderTopics();
});

function normalizeOutput(str) { return String(str || '').replace(/\r\n/g, '\n').split('\n').map(function(l) { return l.trimEnd(); }).join('\n').trim(); }

function withTimeout(promise, ms, errText) {
  return Promise.race([promise, new Promise(function(_, reject) { setTimeout(function() { reject(errText); }, ms); })]);
}

let pyodideInstance = null;
async function runPythonLocal(code, stdinText) {
  const cdnBase = 'https://cdn.' + 'jsdelivr.net/pyodide/v0.26.4/full/';
  if (typeof loadPyodide === 'undefined') {
    await withTimeout(new Promise(function(resolve, reject) {
      const s = document.createElement('script'); s.src = cdnBase + 'pyodide.js';
      s.onload = resolve; s.onerror = function() { reject('Ошибка загрузки Python'); };
      document.head.appendChild(s);
    }), 15000, 'Тайм-аут загрузки Python');
  }
  if (!pyodideInstance) pyodideInstance = await withTimeout(loadPyodide({ indexURL: cdnBase }), 20000, 'Тайм-аут инициализации Python');
  const lines = String(stdinText || '').replace(/\r\n/g, '\n').split('\n');
  let lineIdx = 0;
  pyodideInstance.setStdin({ stdin: function() { return lineIdx < lines.length ? lines[lineIdx++] : null; } });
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

let cachedCompilers = null;
async function getBestCompiler(langKey) {
  if (!cachedCompilers) {
    const r = await withTimeout(fetch('https://wandbox.org' + '/api/list.json'), 8000, 'Timeout');
    cachedCompilers = await r.json();
  }
  const prefixes = { python: 'cpython-3.', cpp: 'gcc-1', java: 'openjdk-jdk-' };
  const pref = prefixes[langKey];
  const found = cachedCompilers.find(function(c) { return c.name && c.name.indexOf(pref) === 0; });
  return found ? found.name : (langKey === 'python' ? 'cpython-3.10.15' : (langKey === 'cpp' ? 'gcc-head' : 'openjdk-head'));
}

async function runWandboxRemote(langKey, code, stdinText) {
  const compName = await getBestCompiler(langKey);
  const resp = await withTimeout(fetch('https://wandbox.org' + '/api/compile.json', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ compiler: compName, code: code, stdin: stdinText })
  }), 12000, 'Сервер компиляции не ответил');
  if (!resp.ok) throw new Error('HTTP ' + resp.status);
  const data = await resp.json();
  if (data.compiler_message && data.compiler_message.indexOf('Unknown compiler') !== -1) throw new Error('Unknown compiler');
  return data;
}

document.getElementById('submit-code-btn').addEventListener('click', async function() {
  if (!activeProblem) return;
  const verdictBox = document.getElementById('verdict-box');
  verdictBox.className = 'verdict-box'; verdictBox.classList.remove('hidden');
  const langKey = document.getElementById('lang-select').value;
  const startTime = performance.now();

  for (let i = 0; i < activeProblem.tests.length; i++) {
    verdictBox.textContent = '⏳ Проверка теста #' + (i + 1) + ' из ' + activeProblem.tests.length + '...';
    const test = activeProblem.tests[i];
    let actualRaw = '';
    try {
      if (langKey === 'javascript') {
        actualRaw = await runJSLocal(codeEditor.value, test.input);
      } else if (langKey === 'python') {
        try {
          const rData = await runWandboxRemote('python', codeEditor.value, test.input);
          if (rData.status !== '0' && rData.status !== 0) {
            verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Runtime Error на тесте #' + (i + 1) + '\n' + (rData.program_error || '');
            recordSubmission(langKey, 'Runtime Error'); return;
          }
          actualRaw = rData.program_output;
        } catch (cloudErr) {
          verdictBox.textContent = '⏳ Запуск локального Python...';
          actualRaw = await runPythonLocal(codeEditor.value, test.input);
        }
      } else {
        const data = await runWandboxRemote(langKey, codeEditor.value, test.input);
        if (data.compiler_error) {
          verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Compilation Error:\n' + data.compiler_error;
          recordSubmission(langKey, 'Compilation Error'); return;
        }
        if (data.status !== '0' && data.status !== 0) {
          verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Runtime Error на тесте #' + (i + 1) + '\n' + (data.program_error || '');
          recordSubmission(langKey, 'Runtime Error'); return;
        }
        actualRaw = data.program_output;
      }
      const actual = normalizeOutput(actualRaw); const expected = normalizeOutput(test.output);
      if (actual !== expected) {
        verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Wrong Answer на тесте #' + (i + 1) + '\nОжидалось: ' + expected + '\nПолучено: ' + actual;
        recordSubmission(langKey, 'Wrong Answer (тест #' + (i + 1) + ')'); return;
      }
    } catch (e) {
      verdictBox.classList.add('verdict-err'); verdictBox.textContent = 'Ошибка проверки:\n' + String(e);
      recordSubmission(langKey, 'Error'); return;
    }
  }
  const elapsed = Math.round(performance.now() - startTime);
  verdictBox.classList.add('verdict-ok'); verdictBox.textContent = '✅ Accepted! (' + elapsed + ' мс)';
  recordSubmission(langKey, '✅ Accepted (' + elapsed + ' мс)');
  if (currentUser.solved.indexOf(activeProblem.id) === -1) { currentUser.solved.push(activeProblem.id); await saveState(); }
});

function recordSubmission(lang, verdict) {
  appState.submissions.unshift({ user: currentUser.name, probId: activeProblem.id, lang: lang, verdict: verdict, time: new Date().toLocaleTimeString('ru-RU') });
  saveState(); renderSubmissionsHistory();
}
