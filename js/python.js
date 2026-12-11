/* Python Lab · 页面逻辑
 * 代码只在本机浏览器执行；首次运行按需加载 Pyodide。
 */
(function () {
  'use strict';

  var codeEl = document.getElementById('pythonCode');
  if (!codeEl) return;

  var runBtn = document.getElementById('pythonRun');
  var stopBtn = document.getElementById('pythonStop');
  var clearBtn = document.getElementById('pythonClear');
  var resetBtn = document.getElementById('pythonReset');
  var outputEl = document.getElementById('pythonOutput');
  var statusEl = document.getElementById('pythonStatus');
  var stateEl = document.getElementById('pythonRunState');
  var examplesEl = document.getElementById('pythonExamples');

  var STORAGE_KEY = 'coverain:python:code';

  var DEFAULT_CODE = [
    '# Pyodide · 浏览器内 Python',
    '# Ctrl / Cmd + Enter 运行',
    '',
    'def fib(n):',
    '    a, b = 0, 1',
    '    for _ in range(n):',
    '        a, b = b, a + b',
    '    return a',
    '',
    'print("Hello, Coverain!")',
    'print("Fibonacci:", [fib(i) for i in range(10)])',
    '',
    'for i in range(1, 6):',
    '    print(f"{i} squared = {i * i}")',
  ].join('\n');

  var EXAMPLES = [
    {
      name: '基础输出',
      code: [
        'name = "Coverain"',
        'print(f"Hello, {name}!")',
        'for i in range(5):',
        '    print("line", i)',
      ].join('\n'),
    },
    {
      name: '列表与字典',
      code: [
        'cards = ["闪电战", "沙漠之狐", "虎式坦克"]',
        'deck = {"faction": "德国", "cards": cards}',
        '',
        'print("卡组:", deck["faction"], len(cards), "张")',
        'for i, card in enumerate(cards, 1):',
        '    print(i, card)',
      ].join('\n'),
    },
    {
      name: '字符串处理',
      code: [
        'text = "KARDS: 竞技场 代打 KARDS"',
        'print(text.lower())',
        'print(text.replace("KARDS", "K牌"))',
        'print(text.split())',
      ].join('\n'),
    },
    {
      name: 'math / random',
      code: [
        'import math',
        'import random',
        '',
        'print("pi =", round(math.pi, 6))',
        'print("sqrt(2) =", math.sqrt(2))',
        'print("sin(30°) =", math.sin(math.radians(30)))',
        '',
        'random.seed(42)',
        'dice = [random.randint(1, 6) for _ in range(5)]',
        'print("掷骰子:", dice)',
      ].join('\n'),
    },
    {
      name: '类与对象',
      code: [
        'class Deck:',
        '    def __init__(self, name):',
        '        self.name = name',
        '        self.cards = []',
        '',
        '    def add(self, card, n=1):',
        '        self.cards.extend([card] * n)',
        '',
        '    def __len__(self):',
        '        return len(self.cards)',
        '',
        'd = Deck("德美控制")',
        'd.add("闪电战", 3)',
        'print(d.name, len(d))',
      ].join('\n'),
    },
    {
      name: '算法：二分查找',
      code: [
        'def binary_search(nums, target):',
        '    lo, hi = 0, len(nums) - 1',
        '    while lo <= hi:',
        '        mid = (lo + hi) // 2',
        '        if nums[mid] == target:',
        '            return mid',
        '        if nums[mid] < target:',
        '            lo = mid + 1',
        '        else:',
        '            hi = mid - 1',
        '    return -1',
        '',
        'nums = list(range(1, 101))',
        'print(binary_search(nums, 42))',
      ].join('\n'),
    },
  ];

  var worker = null;
  var ready = false;
  var running = false;
  var pendingCode = null;
  var saveTimer = null;

  function setStatus(text, cls) {
    if (!statusEl) return;
    statusEl.textContent = text;
    statusEl.classList.remove('is-loading', 'is-ready', 'is-error');
    if (cls) statusEl.classList.add('is-' + cls);
  }

  function setRunState(text) {
    if (stateEl) stateEl.textContent = text;
  }

  function append(text, kind) {
    if (!outputEl) return;
    var span = document.createElement('span');
    span.className = 'python-' + (kind || 'out');
    span.textContent = text;
    outputEl.appendChild(span);
    outputEl.scrollTop = outputEl.scrollHeight;
  }

  function clearOutput() {
    if (outputEl) outputEl.textContent = '';
  }

  function saveCode(code) {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      try { localStorage.setItem(STORAGE_KEY, code); } catch (err) { /* ignore */ }
    }, 300);
  }

  function sendRun(code) {
    if (!worker || !ready) return;
    running = true;
    setStatus('运行中…', 'loading');
    setRunState('running');
    if (runBtn) runBtn.disabled = true;
    if (stopBtn) stopBtn.hidden = false;
    append('\n$ python main.py\n', 'meta');
    worker.postMessage({ type: 'run', code: code });
  }

  function stopWorker(message) {
    if (worker) {
      try { worker.terminate(); } catch (err) { /* ignore */ }
      worker = null;
    }
    ready = false;
    running = false;
    pendingCode = null;
    setRunState('idle');
    setStatus(message || '已停止，点「运行」会重新加载 Python 运行时。', 'idle');
    if (runBtn) runBtn.disabled = false;
    if (stopBtn) stopBtn.hidden = true;
  }

  function bootWorker() {
    if (worker) return;
    setStatus('正在加载 Python 运行时（首次约 10～20 秒）…', 'loading');
    setRunState('loading');
    if (runBtn) runBtn.disabled = true;
    if (stopBtn) stopBtn.hidden = false;

    try {
      worker = new Worker('js/python-worker.js');
    } catch (err) {
      setStatus('无法创建 Python 工作线程：' + (err && err.message ? err.message : err), 'error');
      worker = null;
      if (runBtn) runBtn.disabled = false;
      if (stopBtn) stopBtn.hidden = true;
      return;
    }

    worker.onmessage = function (event) {
      var msg = event.data || {};
      if (msg.type === 'boot-attempt') {
        setStatus('主 CDN 加载失败，正在尝试备用线路…', 'loading');
        return;
      }
      if (msg.type === 'ready') {
        ready = true;
        setRunState('ready');
        setStatus('Python 已就绪（浏览器内运行）', 'ready');
        if (runBtn) runBtn.disabled = false;
        if (stopBtn) stopBtn.hidden = true;
        if (pendingCode !== null) {
          var code = pendingCode;
          pendingCode = null;
          sendRun(code);
        }
        return;
      }
      if (msg.type === 'boot-error') {
        setStatus(msg.error || 'Python 运行时加载失败', 'error');
        setRunState('error');
        if (worker) {
          try { worker.terminate(); } catch (err) { /* ignore */ }
          worker = null;
        }
        ready = false;
        if (runBtn) runBtn.disabled = false;
        if (stopBtn) stopBtn.hidden = true;
        return;
      }
      if (msg.type === 'start') {
        running = true;
        setStatus('运行中…', 'loading');
        setRunState('running');
        if (runBtn) runBtn.disabled = true;
        if (stopBtn) stopBtn.hidden = false;
        return;
      }
      if (msg.type === 'stdout') {
        append(msg.text, 'out');
        return;
      }
      if (msg.type === 'stderr') {
        append(msg.text, 'err');
        return;
      }
      if (msg.type === 'done') {
        running = false;
        setRunState('idle');
        setStatus('运行完成', 'ready');
        if (runBtn) runBtn.disabled = false;
        if (stopBtn) stopBtn.hidden = true;
        if (msg.result) append('\n=> ' + msg.result + '\n', 'res');
        return;
      }
      if (msg.type === 'error') {
        running = false;
        setRunState('idle');
        setStatus('运行出错，详见输出', 'error');
        if (runBtn) runBtn.disabled = false;
        if (stopBtn) stopBtn.hidden = true;
        append('\n' + (msg.error || '未知错误') + '\n', 'err');
      }
    };

    worker.onerror = function (event) {
      setStatus('Python 工作线程出错：' + (event.message || '未知错误'), 'error');
      setRunState('error');
      if (worker) {
        try { worker.terminate(); } catch (err) { /* ignore */ }
        worker = null;
      }
      ready = false;
      running = false;
      if (runBtn) runBtn.disabled = false;
      if (stopBtn) stopBtn.hidden = true;
    };
  }

  function handleRun() {
    if (running) return;
    var code = codeEl.value;
    saveCode(code);
    if (!worker) {
      pendingCode = code;
      bootWorker();
      return;
    }
    if (!ready) {
      pendingCode = code;
      return;
    }
    sendRun(code);
  }

  if (runBtn) runBtn.addEventListener('click', handleRun);
  if (stopBtn) stopBtn.addEventListener('click', function () { stopWorker(); });
  if (clearBtn) clearBtn.addEventListener('click', clearOutput);
  if (resetBtn) {
    resetBtn.addEventListener('click', function () {
      codeEl.value = DEFAULT_CODE;
      saveCode(DEFAULT_CODE);
      codeEl.focus();
    });
  }

  codeEl.addEventListener('input', function () { saveCode(codeEl.value); });
  codeEl.addEventListener('keydown', function (event) {
    if (event.key === 'Tab') {
      event.preventDefault();
      var start = codeEl.selectionStart;
      var end = codeEl.selectionEnd;
      codeEl.value = codeEl.value.slice(0, start) + '    ' + codeEl.value.slice(end);
      codeEl.selectionStart = codeEl.selectionEnd = start + 4;
      saveCode(codeEl.value);
    }
    if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
      event.preventDefault();
      handleRun();
    }
  });

  if (examplesEl) {
    EXAMPLES.forEach(function (example) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'python-example';
      btn.textContent = example.name;
      btn.addEventListener('click', function () {
        codeEl.value = example.code;
        saveCode(example.code);
        codeEl.focus();
      });
      examplesEl.appendChild(btn);
    });
  }

  var saved = null;
  try { saved = localStorage.getItem(STORAGE_KEY); } catch (err) { saved = null; }
  codeEl.value = saved || DEFAULT_CODE;
})();
