/* Python Lab · Pyodide worker
 * 在 Web Worker 里加载 CPython，主页面不会被死循环卡死，可随时停止。
 */
'use strict';

var CDNS = [
  'https://fastly.jsdelivr.net/pyodide/v0.26.4/full/',
  'https://gcore.jsdelivr.net/pyodide/v0.26.4/full/',
  'https://cdn.jsdelivr.net/pyodide/v0.26.4/full/',
];

var pyodide = null;
var ready = false;

function send(type, data) {
  self.postMessage(Object.assign({ type: type }, data || {}));
}

function emit(stream, text) {
  var value = String(text == null ? '' : text);
  if (!value) return;
  if (value.charAt(value.length - 1) !== '\n') value += '\n';
  send(stream, { text: value });
}

async function boot() {
  for (var i = 0; i < CDNS.length; i++) {
    var base = CDNS[i];
    try {
      importScripts(base + 'pyodide.js');
      pyodide = await loadPyodide({ indexURL: base });

      try {
        pyodide.setStdout({ batched: function (s) { emit('stdout', s); } });
        pyodide.setStderr({ batched: function (s) { emit('stderr', s); } });
      } catch (err) {
        pyodide.globals.set('_js_stdout', function (s) { emit('stdout', s); });
        pyodide.globals.set('_js_stderr', function (s) { emit('stderr', s); });
        pyodide.runPython([
          'import sys',
          'class _Writer:',
          '    def __init__(self, cb): self.cb = cb',
          '    def write(self, s):',
          '        if s: self.cb(s)',
          '    def flush(self): pass',
          'sys.stdout = _Writer(_js_stdout)',
          'sys.stderr = _Writer(_js_stderr)',
        ].join('\n'));
      }

      ready = true;
      send('ready', { cdn: base });
      return;
    } catch (err) {
      send('boot-attempt', { cdn: base, error: String(err && err.message ? err.message : err) });
    }
  }
  send('boot-error', { error: '无法从 CDN 加载 Pyodide，请检查网络后点「运行」重试。' });
}

self.onmessage = async function (event) {
  var msg = event.data || {};
  if (msg.type !== 'run') return;

  if (!ready || !pyodide) {
    send('error', { error: 'Python 运行时尚未就绪，请稍后再试。' });
    return;
  }

  send('start');
  try {
    var result = await pyodide.runPythonAsync(String(msg.code || ''));
    var text = '';
    if (result !== undefined && result !== null) {
      try { text = String(result); } catch (err) { text = ''; }
      if (typeof result.destroy === 'function') {
        try { result.destroy(); } catch (err) { /* ignore */ }
      }
    }
    send('done', { result: text });
  } catch (err) {
    send('error', { error: String(err && err.message ? err.message : err) });
  }
};

boot();
