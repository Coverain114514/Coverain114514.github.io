/* ============================================================
   Coverain · 点赞 / 评论
   ------------------------------------------------------------
   两种模式：
   - cloud : 在 js/config.js 里填了 binId + key，数据同步到 JSONBin
   - local : 没填（或云端不可用），数据存 localStorage，仅当前浏览器可见
   对外暴露 window.Interactions
   ============================================================ */
(function () {
  'use strict';

  var API_ROOT = 'https://api.jsonbin.io/v3/b';
  var cfg = (window.SITE_CONFIG && window.SITE_CONFIG.jsonbin) || {};
  var BIN_ID = String(cfg.binId || '').trim();
  var KEY = String(cfg.key || '').trim();
  var KEY_HEADER = cfg.keyHeader === 'X-Access-Key' ? 'X-Access-Key' : 'X-Master-Key';
  var CLOUD = Boolean(BIN_ID && KEY);

  var CACHE_KEY = 'coverain:social:cache:v1';
  var LIKED_KEY = 'coverain:social:liked:v1';
  var LAST_COMMENT_KEY = 'coverain:social:lastComment:v1';
  var COMMENT_COOLDOWN_MS = 20000;
  var MAX_COMMENTS = 200;
  var MAX_POSTS = 100;
  var MAX_DECKS = 60;
  var MAX_RECORD_BYTES = 92000;
  var REQUEST_TIMEOUT_MS = 9000;

  var data = emptyData();
  var liked = new Set(readStore(LIKED_KEY, []));
  var listeners = [];
  var mode = 'local';
  var initPromise = null;
  var pushChain = Promise.resolve();
  var syncErrorNotified = false;

  /* ---------- 基础工具 ---------- */
  function emptyData() {
    return { version: 1, likes: {}, comments: {}, posts: [], decks: [] };
  }

  function readStore(key, fallback) {
    try {
      var raw = window.localStorage.getItem(key);
      if (!raw) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return fallback;
    }
  }

  function writeStore(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* 无痕模式 / 存储已满时静默失败 */
    }
  }

  function normalize(raw) {
    var out = emptyData();
    if (!raw || typeof raw !== 'object') return out;

    if (raw.likes && typeof raw.likes === 'object') {
      Object.keys(raw.likes).forEach(function (k) {
        var n = Number(raw.likes[k]);
        if (isFinite(n)) out.likes[k] = Math.max(0, Math.floor(n));
      });
    }

    if (raw.comments && typeof raw.comments === 'object') {
      Object.keys(raw.comments).forEach(function (k) {
        if (!Array.isArray(raw.comments[k])) return;
        out.comments[k] = raw.comments[k]
          .filter(function (c) {
            return c && typeof c.text === 'string' && c.text.trim();
          })
          .slice(0, MAX_COMMENTS)
          .map(function (c) {
            return {
              id: c.id || uuid(),
              name: String(c.name || '匿名同学').slice(0, 24),
              text: String(c.text).slice(0, 500),
              at: c.at || new Date().toISOString(),
            };
          });
      });
    }

    if (Array.isArray(raw.posts)) {
      var seen = {};
      out.posts = raw.posts
        .map(cleanPost)
        .filter(function (post) {
          if (!post || seen[post.slug]) return false;
          seen[post.slug] = true;
          return true;
        })
        .slice(0, MAX_POSTS);
    }

    if (Array.isArray(raw.decks)) {
      var seenDecks = {};
      out.decks = raw.decks
        .map(cleanDeck)
        .filter(function (deck) {
          if (!deck || seenDecks[deck.slug]) return false;
          seenDecks[deck.slug] = true;
          return true;
        })
        .slice(0, MAX_DECKS);
    }

    return out;
  }

  function cleanDeck(d) {
    if (!d || typeof d !== 'object') return null;
    var title = String(d.title || '').trim().slice(0, 80);
    if (!title) return null;

    var slug = String(d.slug || '').trim().slice(0, 80);
    if (!slug) {
      slug = 'deck-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    }

    return {
      slug: slug,
      title: title,
      faction: String(d.faction || '').trim().slice(0, 20),
      archetype: String(d.archetype || '').trim().slice(0, 30),
      summary: String(d.summary || '').trim().slice(0, 240),
      deckCode: String(d.deckCode || '').replace(/[\u0000-\u001f]/g, '').trim().slice(0, 4000),
      imageUrl: String(d.imageUrl || '').trim().slice(0, 1000),
      cards: String(d.cards || '').replace(/\r\n/g, '\n').trim().slice(0, 20000),
      tips: String(d.tips || '').replace(/\r\n/g, '\n').trim().slice(0, 10000),
      createdAt: d.createdAt || new Date().toISOString(),
      updatedAt: d.updatedAt || new Date().toISOString(),
    };
  }

  function cleanPost(p) {
    if (!p || typeof p !== 'object') return null;
    var title = String(p.title || '').trim().slice(0, 120);
    var body = String(p.body || '').replace(/\r\n/g, '\n').trim().slice(0, 120000);
    if (!title || !body) return null;

    var slug = String(p.slug || '').trim().slice(0, 80);
    if (!slug) {
      slug = 'post-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    }

    var tags = Array.isArray(p.tags)
      ? p.tags.map(function (t) { return String(t).trim().slice(0, 24); }).filter(Boolean).slice(0, 8)
      : [];

    var date = String(p.date || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      date = new Date().toISOString().slice(0, 10);
    }

    return {
      slug: slug,
      title: title,
      date: date,
      tags: tags,
      summary: String(p.summary || '').trim().slice(0, 240),
      body: body,
      createdAt: p.createdAt || new Date().toISOString(),
      updatedAt: p.updatedAt || new Date().toISOString(),
    };
  }

  function byteLength(str) {
    try {
      return new TextEncoder().encode(str).length;
    } catch (err) {
      return String(str).length * 3;
    }
  }

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'c-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  function emit() {
    var detail = { mode: mode, data: data, liked: Array.from(liked) };
    listeners.forEach(function (cb) {
      try {
        cb(detail);
      } catch (err) {
        console.error('[interactions] listener error', err);
      }
    });
    try {
      window.dispatchEvent(new CustomEvent('social:update', { detail: detail }));
    } catch (err) {
      /* 老浏览器忽略 */
    }
  }

  function handleSyncError(err) {
    console.warn('[interactions] 云端同步失败：', err);
    if (mode === 'cloud') {
      mode = 'local';
      emit();
    }
    if (!syncErrorNotified) {
      syncErrorNotified = true;
      try {
        window.dispatchEvent(new CustomEvent('social:sync-error', {
          detail: { message: '云端同步失败，已切换为本机模式' },
        }));
      } catch (e) { /* ignore */ }
    }
  }

  /* ---------- 网络 ---------- */
  function request(url, options, timeoutMs) {
    var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var timer = setTimeout(function () {
      if (controller) controller.abort();
    }, timeoutMs || REQUEST_TIMEOUT_MS);

    var opts = Object.assign({}, options, { cache: 'no-store' });
    if (controller) opts.signal = controller.signal;

    return fetch(url, opts)
      .then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      })
      .finally(function () {
        clearTimeout(timer);
      });
  }

  function authHeaders() {
    var headers = {};
    headers[KEY_HEADER] = KEY;
    return headers;
  }

  function readRemote() {
    return request(
      API_ROOT + '/' + BIN_ID + '/latest',
      {
        method: 'GET',
        headers: Object.assign(
          { 'X-Bin-Meta': 'false', 'X-Bin-Versioning': 'false' },
          authHeaders()
        ),
      },
      REQUEST_TIMEOUT_MS
    ).then(function (json) {
      return json && json.record ? json.record : json;
    });
  }

  function writeRemote() {
    return request(
      API_ROOT + '/' + BIN_ID,
      {
        method: 'PUT',
        headers: Object.assign(
          { 'Content-Type': 'application/json' },
          authHeaders()
        ),
        body: JSON.stringify(data),
      },
      REQUEST_TIMEOUT_MS
    );
  }

  // 串行化写请求，减少并发覆盖的几率
  function schedulePush() {
    pushChain = pushChain
      .catch(function () { /* 前一次失败不应阻断后续 */ })
      .then(function () {
        if (mode !== 'cloud') return null;
        return writeRemote();
      })
      .catch(function (err) {
        handleSyncError(err);
        return null;
      });
    return pushChain;
  }

  /* ---------- 对外方法 ---------- */
  function init() {
    if (initPromise) return initPromise;

    initPromise = (function () {
      var cached = readStore(CACHE_KEY, null);
      if (cached) data = normalize(cached);
      emit();

      if (!CLOUD) {
        mode = 'local';
        emit();
        return Promise.resolve('local');
      }

      return readRemote()
        .then(function (remote) {
          data = normalize(remote);
          mode = 'cloud';
          writeStore(CACHE_KEY, data);
          emit();
          return 'cloud';
        })
        .catch(function (err) {
          console.warn('[interactions] 云端读取失败，使用本机数据：', err);
          mode = 'local';
          emit();
          return 'local';
        });
    })();

    return initPromise;
  }

  function getMode() {
    return mode;
  }

  function onChange(cb) {
    if (typeof cb !== 'function') return function () {};
    listeners.push(cb);
    return function unsubscribe() {
      listeners = listeners.filter(function (fn) { return fn !== cb; });
    };
  }

  function getLikes(key) {
    var k = String(key || 'site');
    return Number(data.likes[k] || 0);
  }

  function totalLikes() {
    return Object.keys(data.likes).reduce(function (sum, k) {
      return sum + Number(data.likes[k] || 0);
    }, 0);
  }

  function isLiked(key) {
    return liked.has(String(key || 'site'));
  }

  function toggleLike(key) {
    var k = String(key || 'site');
    var already = liked.has(k);

    if (already) liked.delete(k);
    else liked.add(k);

    var next = Math.max(0, Number(data.likes[k] || 0) + (already ? -1 : 1));
    data.likes[k] = next;

    writeStore(LIKED_KEY, Array.from(liked));
    writeStore(CACHE_KEY, data);
    emit();

    if (mode === 'cloud') schedulePush();

    return { liked: !already, count: next };
  }

  function getComments(slug) {
    var list = data.comments[String(slug)] || [];
    return list.slice();
  }

  function addComment(slug, rawName, rawText) {
    var key = String(slug || '');
    var text = String(rawText || '')
      .replace(/\r\n/g, '\n')
      .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '')
      .trim();
    var name = String(rawName || '')
      .replace(/\s+/g, ' ')
      .replace(/[\u0000-\u001f\u007f]/g, '')
      .trim()
      .slice(0, 24);

    if (!name) name = '匿名同学';
    if (!key) return Promise.resolve({ ok: false, error: '参数错误' });
    if (text.length < 1) return Promise.resolve({ ok: false, error: '评论不能为空' });
    if (text.length > 500) return Promise.resolve({ ok: false, error: '评论最多 500 字' });

    var last = Number(readStore(LAST_COMMENT_KEY, 0)) || 0;
    var now = Date.now();
    if (now - last < COMMENT_COOLDOWN_MS) {
      var wait = Math.ceil((COMMENT_COOLDOWN_MS - (now - last)) / 1000);
      return Promise.resolve({ ok: false, error: '发得太快啦，' + wait + ' 秒后再试' });
    }

    var comment = {
      id: uuid(),
      name: name,
      text: text.slice(0, 500),
      at: new Date().toISOString(),
    };

    data.comments[key] = [comment].concat(data.comments[key] || []).slice(0, MAX_COMMENTS);
    writeStore(LAST_COMMENT_KEY, now);
    writeStore(CACHE_KEY, data);
    emit();

    if (mode !== 'cloud') {
      return Promise.resolve({ ok: true, synced: false, comment: comment });
    }

    return schedulePush().then(function () {
      return { ok: true, synced: mode === 'cloud', comment: comment };
    });
  }

  /* ---------- 云端博客文章 ---------- */
  function getCloudPosts() {
    return (data.posts || []).slice();
  }

  function saveCloudPost(input) {
    var post = cleanPost(input);
    if (!post) return Promise.resolve({ ok: false, error: '标题和正文不能为空' });
    if (mode !== 'cloud') return Promise.resolve({ ok: false, error: '云端未连接，无法保存到 bin' });

    var list = (data.posts || []).slice();
    var index = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === post.slug) { index = i; break; }
    }
    if (index >= 0) post.createdAt = list[index].createdAt || post.createdAt;
    post.updatedAt = new Date().toISOString();

    if (index >= 0) list[index] = post;
    else list.unshift(post);
    list = list.slice(0, MAX_POSTS);

    var previous = data.posts;
    data.posts = list;

    if (byteLength(JSON.stringify(data)) > MAX_RECORD_BYTES) {
      data.posts = previous;
      return Promise.resolve({
        ok: false,
        error: '内容超出 JSONBin 免费版 100KB 单条记录上限，请删减正文或改用图片链接',
      });
    }

    writeStore(CACHE_KEY, data);
    emit();

    return schedulePush().then(function () {
      return { ok: true, synced: mode === 'cloud', post: post };
    });
  }

  function deleteCloudPost(slug) {
    var key = String(slug || '');
    if (mode !== 'cloud') return Promise.resolve({ ok: false, error: '云端未连接，无法删除' });

    var list = (data.posts || []).filter(function (p) { return p.slug !== key; });
    if (list.length === (data.posts || []).length) {
      return Promise.resolve({ ok: false, error: '文章不存在' });
    }

    data.posts = list;
    delete data.likes[key];
    delete data.comments[key];
    writeStore(CACHE_KEY, data);
    emit();

    return schedulePush().then(function () {
      return { ok: true, synced: mode === 'cloud' };
    });
  }

  /* ---------- KARDS 卡组推荐 ---------- */
  function getDecks() {
    return (data.decks || []).slice();
  }

  function saveDeck(input) {
    var deck = cleanDeck(input);
    if (!deck) return Promise.resolve({ ok: false, error: '卡组名不能为空' });
    if (mode !== 'cloud') return Promise.resolve({ ok: false, error: '云端未连接，无法保存卡组' });

    var list = (data.decks || []).slice();
    var index = -1;
    for (var i = 0; i < list.length; i++) {
      if (list[i].slug === deck.slug) { index = i; break; }
    }
    if (index >= 0) deck.createdAt = list[index].createdAt || deck.createdAt;
    deck.updatedAt = new Date().toISOString();

    if (index >= 0) list[index] = deck;
    else list.unshift(deck);
    list = list.slice(0, MAX_DECKS);

    var previous = data.decks;
    data.decks = list;

    if (byteLength(JSON.stringify(data)) > MAX_RECORD_BYTES) {
      data.decks = previous;
      return Promise.resolve({
        ok: false,
        error: '内容超出 JSONBin 免费版 100KB 单条记录上限，请精简卡表',
      });
    }

    writeStore(CACHE_KEY, data);
    emit();

    return schedulePush().then(function () {
      return { ok: true, synced: mode === 'cloud', deck: deck };
    });
  }

  function deleteDeck(slug) {
    var key = String(slug || '');
    if (mode !== 'cloud') return Promise.resolve({ ok: false, error: '云端未连接，无法删除' });

    var list = (data.decks || []).filter(function (d) { return d.slug !== key; });
    if (list.length === (data.decks || []).length) {
      return Promise.resolve({ ok: false, error: '卡组不存在' });
    }

    data.decks = list;
    writeStore(CACHE_KEY, data);
    emit();

    return schedulePush().then(function () {
      return { ok: true, synced: mode === 'cloud' };
    });
  }

  window.Interactions = {
    init: init,
    getMode: getMode,
    onChange: onChange,
    getLikes: getLikes,
    totalLikes: totalLikes,
    isLiked: isLiked,
    toggleLike: toggleLike,
    getComments: getComments,
    addComment: addComment,
    getCloudPosts: getCloudPosts,
    saveCloudPost: saveCloudPost,
    deleteCloudPost: deleteCloudPost,
    getDecks: getDecks,
    saveDeck: saveDeck,
    deleteDeck: deleteDeck,
  };
})();
