/* ============================================================
   Coverain · 主逻辑
   ------------------------------------------------------------
   1) 主题切换   2) 终端打字机   3) 导航/滚动   4) 入场动画
   5) 鼠标光效   6) 复制/占位链接  7) 互动 UI   8) Markdown 博客
   9) 文章弹窗与评论
   ============================================================ */
(function () {
  'use strict';

  var social = window.Interactions;
  var CONFIG = window.SITE_CONFIG || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var posts = [];
  var staticPosts = [];
  var staticLoadFailed = false;
  var currentPost = null;
  var lastFocused = null;
  var editingSlug = null;
  var editorOpener = null;
  var EDITOR_SESSION_KEY = 'coverain:admin:session';

  /* ---------- 小工具 ---------- */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function pad(n) { return String(n).padStart(2, '0'); }
  function esc(str) {
    return String(str == null ? '' : str).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  /* ---------- 轻提示 ---------- */
  var toastEl = $('#toast');
  var toastTimer = null;
  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('is-visible'); }, 2600);
  }

  /* ---------- 1. 主题 ---------- */
  function initTheme() {
    var root = document.documentElement;
    var btn = $('#themeToggle');
    var meta = $('#themeColorMeta');

    function apply(theme, persist) {
      root.setAttribute('data-theme', theme);
      if (meta) meta.setAttribute('content', theme === 'light' ? '#f3f1e8' : '#04090a');
      if (btn) {
        btn.setAttribute('aria-label', theme === 'light' ? '切换到暗色主题' : '切换到浅色主题');
        btn.setAttribute('title', theme === 'light' ? '切换到暗色主题' : '切换到浅色主题');
      }
      if (persist) {
        try { localStorage.setItem('coverain:theme', theme); } catch (err) { /* ignore */ }
      }
    }

    apply(root.getAttribute('data-theme') === 'light' ? 'light' : 'dark', false);

    if (btn) {
      btn.addEventListener('click', function () {
        var next = root.getAttribute('data-theme') === 'light' ? 'dark' : 'light';
        apply(next, true);
      });
    }
  }

  /* ---------- 2. 终端打字机 ---------- */
  function initTerminal() {
    var box = $('#termLines');
    if (!box) return;

    var script = [
      { type: 'cmd', text: 'whoami' },
      { type: 'out', text: 'coverain · 上海海关学院' },
      { type: 'cmd', text: 'cat focus.txt' },
      { type: 'out', text: 'Web / AI / DevTools' },
      { type: 'cmd', text: 'status' },
      { type: 'ok', text: '● online · learning in public' },
      { type: 'cmd', text: 'echo "welcome"' },
      { type: 'out', text: 'welcome to my corner of the internet.' },
    ];

    if (reduceMotion) return; // 保留 HTML 里的静态文字

    box.textContent = '';

    (async function run() {
      await wait(300);
      for (var i = 0; i < script.length; i++) {
        var line = script[i];
        var p = document.createElement('p');

        if (line.type === 'cmd') {
          var prompt = document.createElement('span');
          prompt.className = 'term-prompt';
          prompt.textContent = '$ ';
          var cmd = document.createElement('span');
          cmd.className = 'term-cmd';
          p.appendChild(prompt);
          p.appendChild(cmd);
          box.appendChild(p);

          for (var j = 0; j < line.text.length; j++) {
            cmd.textContent += line.text.charAt(j);
            await wait(32);
          }
          await wait(150);
        } else {
          p.className = line.type === 'ok' ? 'term-ok' : 'term-out';
          p.textContent = line.text;
          box.appendChild(p);
          await wait(120);
        }
      }
    })();
  }

  /* ---------- 3. 导航 ---------- */
  function initNav() {
    var nav = $('#nav');
    if (!nav) return;

    var toggle = $('#menuToggle');
    var links = $$('#navLinks a');
    var sections = links.map(function (link) {
      var el = document.querySelector(link.getAttribute('href'));
      return el ? { el: el, link: link } : null;
    }).filter(Boolean);

    function closeMenu() {
      nav.classList.remove('is-open');
      document.body.classList.remove('nav-open');
      if (toggle) {
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', '打开菜单');
      }
    }

    if (toggle) {
      toggle.addEventListener('click', function () {
        var open = nav.classList.toggle('is-open');
        document.body.classList.toggle('nav-open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? '关闭菜单' : '打开菜单');
      });
    }

    links.forEach(function (link) { link.addEventListener('click', closeMenu); });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });

    document.addEventListener('click', function (e) {
      if (nav.classList.contains('is-open') && !nav.contains(e.target)) closeMenu();
    });

    function update() {
      nav.classList.toggle('is-scrolled', window.scrollY > 10);
      if (!sections.length) return;

      var active = null;
      sections.forEach(function (s) {
        if (s.el.getBoundingClientRect().top <= 140) active = s;
      });
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) {
        active = sections[sections.length - 1];
      }
      sections.forEach(function (s) {
        s.link.classList.toggle('is-active', s === active);
      });
    }

    var ticking = false;
    window.addEventListener('scroll', function () {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(function () {
        update();
        ticking = false;
      });
    }, { passive: true });
    window.addEventListener('resize', update);
    update();
  }

  /* ---------- 4. 滚动入场 ---------- */
  function initReveal() {
    var els = $$('[data-reveal]');
    if (!els.length) return;

    if (reduceMotion || !('IntersectionObserver' in window)) {
      els.forEach(function (el) { el.classList.add('is-visible'); });
      return;
    }

    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        io.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    els.forEach(function (el) { io.observe(el); });
  }

  /* ---------- 5. 鼠标光效 ---------- */
  function initCursor() {
    var glow = $('#cursorGlow');
    if (!glow || reduceMotion) return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    var targetX = window.innerWidth / 2;
    var targetY = window.innerHeight / 3;
    var x = targetX;
    var y = targetY;
    var raf = null;

    function loop() {
      x += (targetX - x) * 0.12;
      y += (targetY - y) * 0.12;
      glow.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0)';
      if (Math.abs(targetX - x) > 0.4 || Math.abs(targetY - y) > 0.4) {
        raf = requestAnimationFrame(loop);
      } else {
        raf = null;
      }
    }

    window.addEventListener('pointermove', function (e) {
      targetX = e.clientX;
      targetY = e.clientY;
      glow.classList.add('is-visible');
      if (!raf) raf = requestAnimationFrame(loop);
    }, { passive: true });

    document.addEventListener('mouseleave', function () {
      glow.classList.remove('is-visible');
    });
  }

  /* ---------- 6. 复制 / 占位链接 ---------- */
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.top = '-1000px';
      document.body.appendChild(ta);
      ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return ok;
    } catch (err) {
      return false;
    }
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text)
        .then(function () { return true; })
        .catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }

  function initActions() {
    document.addEventListener('click', function (e) {
      var copyBtn = e.target.closest ? e.target.closest('[data-copy]') : null;
      if (copyBtn) {
        e.preventDefault();
        copyText(copyBtn.getAttribute('data-copy') || '').then(function (ok) {
          toast(ok ? '邮箱已复制，期待你的来信 ✉' : '复制失败，请手动选中邮箱');
        });
        return;
      }

      var todo = e.target.closest ? e.target.closest('[data-todo-link]') : null;
      if (todo) {
        e.preventDefault();
        toast('这个链接还是占位符，换成真实地址后再点 :)');
      }
    });
  }

  /* ---------- 7. 互动 UI ---------- */
  function updateModeLabels() {
    if (!social) return;
    var cloud = social.getMode() === 'cloud';
    var modeEl = $('#interactionMode');
    if (modeEl) {
      modeEl.textContent = cloud ? '云端同步 · 评论公开可见' : '本机模式 · 数据仅保存在你的浏览器';
    }
    var hint = $('#formHint');
    if (hint) {
      hint.textContent = cloud ? '评论会公开显示，请友善发言。' : '当前为本机模式，评论只保存在你的浏览器里。';
    }
  }

  function syncPostLikeUI() {
    var btn = $('#postLikeBtn');
    if (!btn) return;
    var slug = currentPost ? currentPost.slug : '';
    var likedNow = Boolean(slug && social && social.isLiked(slug));
    btn.classList.toggle('is-liked', likedNow);
    btn.setAttribute('aria-pressed', String(likedNow));
    var countEl = $('#postLikeCount');
    if (countEl) countEl.textContent = String(slug && social ? social.getLikes(slug) : 0);
  }

  function refreshPostLikes() {
    if (!social) return;
    $$('[data-post-like]').forEach(function (el) {
      el.textContent = '♥ ' + social.getLikes(el.getAttribute('data-post-like'));
    });
  }

  function initSocial() {
    if (!social) return;

    var siteLikeBtn = $('#siteLikeBtn');

    social.onChange(syncSocialUI);

    if (siteLikeBtn) {
      siteLikeBtn.addEventListener('click', function () {
        social.toggleLike('site');
      });
    }

    window.addEventListener('social:sync-error', function (e) {
      toast((e.detail && e.detail.message) || '云端同步失败，已切换为本机模式');
    });
  }

  function syncSocialUI() {
    if (!social) return;

    var statLikes = $('#statLikes');
    var siteLikeBtn = $('#siteLikeBtn');
    var siteLikeCount = $('#siteLikeCount');

    if (statLikes) statLikes.textContent = String(social.totalLikes());
    if (siteLikeBtn) {
      var likedNow = social.isLiked('site');
      siteLikeBtn.classList.toggle('is-liked', likedNow);
      siteLikeBtn.setAttribute('aria-pressed', String(likedNow));
    }
    if (siteLikeCount) siteLikeCount.textContent = String(social.getLikes('site'));

    refreshPostLikes();
    updateModeLabels();
    if (currentPost) {
      syncPostLikeUI();
      renderComments();
    }

    var editorModal = $('#editorModal');
    if (editorModal && !editorModal.hidden) {
      updateEditorState();
      renderCloudPostList();
    }
  }

  /* ---------- 8. 博客 ---------- */
  function safeUrl(url) {
    var value = String(url || '').trim();
    if (/^(https?:\/\/|\/|#|\.\/|\.\.\/|mailto:)/i.test(value)) return value;
    return '#';
  }

  function inlineMd(text) {
    return text
      .replace(/`([^`]+)`/g, function (m, code) { return '<code>' + code + '</code>'; })
      .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/(^|[^*])\*([^*\n]+)\*/g, '$1<em>$2</em>')
      .replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, function (m, alt, url) {
        return '<img src="' + safeUrl(url) + '" alt="' + alt + '" loading="lazy">';
      })
      .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, function (m, label, url) {
        return '<a href="' + safeUrl(url) + '" target="_blank" rel="noopener">' + label + '</a>';
      });
  }

  function splitTableRow(line) {
    return line.trim().replace(/^\||\|$/g, '').split('|').map(function (cell) {
      return cell.trim();
    });
  }

  function isTableSeparator(line) {
    if (!/^\s*\|?[\s:|-]+\|?\s*$/.test(line)) return false;
    var cells = splitTableRow(line);
    return cells.length > 0 && cells.every(function (cell) {
      return /^:?-{2,}:?$/.test(cell);
    });
  }

  function buildTable(header, rows) {
    var html = '<table><thead><tr>';
    header.forEach(function (cell) { html += '<th>' + inlineMd(cell) + '</th>'; });
    html += '</tr></thead><tbody>';
    rows.forEach(function (row) {
      html += '<tr>';
      for (var i = 0; i < header.length; i++) {
        html += '<td>' + inlineMd(row[i] || '') + '</td>';
      }
      html += '</tr>';
    });
    return html + '</tbody></table>';
  }

  // 本地 Markdown 渲染：不依赖任何 CDN，离线也能用。
  // 支持标题、粗体/斜体、行内代码、代码块、链接、图片、引用、列表、分割线、表格。
  function renderMarkdown(md) {
    var escaped = esc(md.replace(/\r\n/g, '\n'));
    var blocks = [];
    var text = escaped.replace(/```([a-zA-Z0-9_+-]*)\n([\s\S]*?)```/g, function (m, lang, code) {
      var html = '<pre><code class="language-' + lang + '">' + code.replace(/\n$/, '') + '</code></pre>';
      blocks.push(html);
      return '\u0000BLOCK' + (blocks.length - 1) + '\u0000';
    });

    var lines = text.split('\n');
    var out = [];
    var para = [];
    var listType = null;

    function flushPara() {
      if (!para.length) return;
      out.push('<p>' + inlineMd(para.join(' ')) + '</p>');
      para = [];
    }
    function closeList() {
      if (!listType) return;
      out.push('</' + listType + '>');
      listType = null;
    }

    for (var i = 0; i < lines.length; i++) {
      var line = lines[i];
      var m;

      if (/^\u0000BLOCK\d+\u0000$/.test(line.trim())) {
        flushPara();
        closeList();
        out.push(blocks[Number(line.trim().replace(/[^\d]/g, ''))]);
        continue;
      }

      // 表格：一行表头 + 一行 | --- | 分隔线 + 若干数据行
      if (/^\s*\|.*\|\s*$/.test(line) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        flushPara();
        closeList();
        var header = splitTableRow(line);
        var rows = [];
        i += 2;
        while (i < lines.length && /^\s*\|.*\|\s*$/.test(lines[i])) {
          rows.push(splitTableRow(lines[i]));
          i++;
        }
        i--;
        out.push(buildTable(header, rows));
        continue;
      }

      if (!line.trim()) {
        flushPara();
        closeList();
        continue;
      }
      if ((m = line.match(/^(#{1,4})\s+(.*)$/))) {
        flushPara();
        closeList();
        var level = m[1].length;
        out.push('<h' + level + '>' + inlineMd(m[2]) + '</h' + level + '>');
        continue;
      }
      if (/^\s*(---|\*\*\*|___)\s*$/.test(line)) {
        flushPara();
        closeList();
        out.push('<hr>');
        continue;
      }
      if ((m = line.match(/^&gt;\s?(.*)$/))) {
        flushPara();
        closeList();
        out.push('<blockquote><p>' + inlineMd(m[1]) + '</p></blockquote>');
        continue;
      }
      if ((m = line.match(/^\s*[-*+]\s+(.*)$/))) {
        flushPara();
        if (listType !== 'ul') { closeList(); out.push('<ul>'); listType = 'ul'; }
        out.push('<li>' + inlineMd(m[1]) + '</li>');
        continue;
      }
      if ((m = line.match(/^\s*\d+\.\s+(.*)$/))) {
        flushPara();
        if (listType !== 'ol') { closeList(); out.push('<ol>'); listType = 'ol'; }
        out.push('<li>' + inlineMd(m[1]) + '</li>');
        continue;
      }
      para.push(line);
    }

    flushPara();
    closeList();
    return out.join('\n');
  }

  function parseFrontmatter(raw) {
    var match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
    if (!match) return { meta: {}, body: raw.trim() };

    var meta = {};
    match[1].split(/\r?\n/).forEach(function (line) {
      var idx = line.indexOf(':');
      if (idx <= 0) return;
      var key = line.slice(0, idx).trim();
      var value = line.slice(idx + 1).trim();
      if (key === 'tags') {
        value = value.replace(/^\[|\]$/g, '').split(',')
          .map(function (s) { return s.trim().replace(/^["']|["']$/g, ''); })
          .filter(Boolean);
      } else {
        value = value.replace(/^["']|["']$/g, '');
      }
      meta[key] = value;
    });

    return { meta: meta, body: raw.slice(match[0].length).trim() };
  }

  function stripMd(text) {
    return text
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/`[^`]*`/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^#{1,6}\s+/gm, '')
      .replace(/[*_>~#-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function fmtDate(value) {
    var str = String(value || '');
    if (/^\d{4}-\d{2}-\d{2}/.test(str)) return str.slice(0, 10).replace(/-/g, '.');
    return str;
  }

  function fmtTime(value) {
    var d = new Date(value);
    if (isNaN(d.getTime())) return String(value || '');
    var diff = Date.now() - d.getTime();
    if (diff < 60000) return '刚刚';
    if (diff < 3600000) return Math.floor(diff / 60000) + ' 分钟前';
    if (diff < 86400000) return Math.floor(diff / 3600000) + ' 小时前';
    if (diff < 604800000) return Math.floor(diff / 86400000) + ' 天前';
    return d.getFullYear() + '.' + pad(d.getMonth() + 1) + '.' + pad(d.getDate());
  }

  function fetchText(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error(url + ' → HTTP ' + res.status);
      return res.text();
    });
  }

  function fetchJson(url) {
    return fetch(url, { cache: 'no-cache' }).then(function (res) {
      if (!res.ok) throw new Error(url + ' → HTTP ' + res.status);
      return res.json();
    });
  }

  function renderPostList() {
    var listEl = $('#postList');
    if (!listEl) return;

    if (!posts.length) {
      listEl.innerHTML = '<p class="post-empty">还没有文章。去 posts/ 新建一个 .md，或者点上面的「写文章」发布第一篇。</p>';
      return;
    }

    listEl.innerHTML = posts.map(function (p) {
      var tags = p.tags.length
        ? '<ul class="tags">' + p.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>'
        : '';
      var source = p.source === 'cloud' ? '<span class="post-source">云端</span>' : '';
      return '<article class="post-item">' +
        '<a class="post-row" href="#/blog/' + encodeURIComponent(p.slug) + '" data-slug="' + esc(p.slug) + '">' +
          '<span class="post-date">' + esc(fmtDate(p.date)) + '</span>' +
          '<div class="post-main">' +
            '<h3>' + esc(p.title) + '</h3>' +
            '<p class="post-summary">' + esc(p.summary) + '</p>' +
            '<div class="post-meta-line">' + tags + source +
              '<span>' + p.minutes + ' min read</span>' +
              '<span class="post-likes" data-post-like="' + esc(p.slug) + '">♥ 0</span>' +
            '</div>' +
          '</div>' +
          '<span class="post-go" aria-hidden="true">→</span>' +
        '</a>' +
      '</article>';
    }).join('');
  }

  async function loadPosts() {
    var listEl = $('#postList');
    if (!listEl) return;

    try {
      var files = await fetchJson('posts/posts.json');
      var loaded = await Promise.all(files.map(async function (file) {
        var raw = await fetchText('posts/' + file);
        var parsed = parseFrontmatter(raw);
        var meta = parsed.meta;
        var body = parsed.body;
        var slug = file.replace(/\.md$/i, '');
        var plain = stripMd(body);
        var summary = meta.summary || (plain.slice(0, 90) + (plain.length > 90 ? '…' : ''));

        return {
          slug: slug,
          file: file,
          title: meta.title || slug,
          date: meta.date || '',
          tags: Array.isArray(meta.tags) ? meta.tags : [],
          summary: summary,
          minutes: Math.max(1, Math.round(body.replace(/```[\s\S]*?```/g, '').replace(/\s/g, '').length / 400)),
          body: body,
          source: 'static',
        };
      }));

      staticPosts = loaded.sort(function (a, b) {
        return String(b.date).localeCompare(String(a.date));
      });

      syncMergedPosts();
    } catch (err) {
      staticLoadFailed = true;
      console.error('[blog] 加载失败：', err);
      listEl.innerHTML = '<p class="post-error">文章列表加载失败。' +
        '请确认 <code>posts/posts.json</code> 存在；如果直接双击打开了 index.html，' +
        '浏览器会拦截本地 fetch，请运行 <code>node scripts/serve.mjs</code> 后再访问。</p>';
    }
  }

  function cloudPostToPost(p) {
    var body = String(p.body || '');
    var plain = stripMd(body);
    return {
      slug: p.slug,
      file: null,
      title: p.title,
      date: p.date,
      tags: Array.isArray(p.tags) ? p.tags : [],
      summary: p.summary || (plain.slice(0, 90) + (plain.length > 90 ? '…' : '')),
      minutes: Math.max(1, Math.round(body.replace(/```[\s\S]*?```/g, '').replace(/\s/g, '').length / 400)),
      body: body,
      source: 'cloud',
    };
  }

  // 静态文章 + JSONBin 云端文章合并，云端同 slug 优先
  function syncMergedPosts() {
    var bySlug = {};
    staticPosts.forEach(function (p) { bySlug[p.slug] = p; });

    if (social && typeof social.getCloudPosts === 'function') {
      social.getCloudPosts().forEach(function (p) {
        bySlug[p.slug] = cloudPostToPost(p);
      });
    }

    posts = Object.keys(bySlug).map(function (key) { return bySlug[key]; }).sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });

    // 静态文章都没加载出来时，保留错误提示，不要用空列表覆盖
    if (staticLoadFailed && !posts.length) return;

    renderPostList();
    if ($('#statPosts')) $('#statPosts').textContent = pad(posts.length);
    refreshPostLikes();
  }

  function openFromHash() {
    var hash = location.hash || '';
    if (hash.indexOf('#/blog/') !== 0) return;
    var slug;
    try { slug = decodeURIComponent(hash.slice('#/blog/'.length)); } catch (err) { return; }
    if (slug) openPost(slug);
  }

  function handleRoute() {
    if (!posts.length) return;
    var hash = location.hash || '';
    if (hash.indexOf('#/blog/') === 0) {
      var slug;
      try { slug = decodeURIComponent(hash.slice('#/blog/'.length)); } catch (err) { return; }
      if (slug && (!currentPost || currentPost.slug !== slug)) openPost(slug);
    } else if (currentPost) {
      closePost(false);
    }
  }

  /* ---------- 9. 文章弹窗与评论 ---------- */
  function showModal() {
    var modal = $('#postModal');
    if (!modal || !modal.hidden) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    var closeBtn = $('#postClose');
    if (closeBtn) closeBtn.focus({ preventScroll: true });
    var panel = $('.post-panel');
    if (panel) panel.scrollTop = 0;
  }

  function closePost(updateHash) {
    var modal = $('#postModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    currentPost = null;
    if (updateHash !== false) {
      try {
        history.replaceState(null, '', location.pathname + location.search + '#blog');
      } catch (err) { /* file:// 下可能报错 */ }
    }
    if (lastFocused && document.contains(lastFocused)) {
      try { lastFocused.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    lastFocused = null;
  }

  function renderComments() {
    var listEl = $('#commentList');
    if (!listEl) return;

    var comments = (currentPost && social) ? social.getComments(currentPost.slug) : [];
    var emptyEl = $('#commentsEmpty');
    if (emptyEl) emptyEl.hidden = comments.length > 0;
    if ($('#commentCount')) $('#commentCount').textContent = String(comments.length);

    listEl.innerHTML = comments.map(function (c) {
      var initial = String(c.name || '匿').trim().charAt(0) || '匿';
      return '<li class="comment-item">' +
        '<span class="comment-avatar" aria-hidden="true">' + esc(initial) + '</span>' +
        '<div>' +
          '<div class="comment-head">' +
            '<span class="comment-name">' + esc(c.name || '匿名同学') + '</span>' +
            '<time class="comment-time">' + esc(fmtTime(c.at)) + '</time>' +
          '</div>' +
          '<p class="comment-text">' + esc(c.text) + '</p>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  async function openPost(slug) {
    var post = posts.find(function (p) { return p.slug === slug; });
    if (!post) {
      toast('文章不存在，或还没加载完');
      return;
    }
    if (currentPost && currentPost.slug === slug) return;

    currentPost = post;
    lastFocused = document.activeElement;

    if ($('#postMeta')) {
      $('#postMeta').textContent = fmtDate(post.date) + ' · ' + post.minutes + ' min read';
    }
    if ($('#postTitle')) $('#postTitle').textContent = post.title;
    if ($('#postTags')) {
      $('#postTags').innerHTML = post.tags.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('');
    }

    var bodyEl = $('#postBody');
    if (bodyEl) bodyEl.innerHTML = '<p class="post-loading">loading article…</p>';

    var html = await renderMarkdown(post.body);
    if (!currentPost || currentPost.slug !== slug) return;
    if (bodyEl) {
      bodyEl.innerHTML = html;
      $$('a[href^="http"]', bodyEl).forEach(function (a) {
        a.setAttribute('target', '_blank');
        a.setAttribute('rel', 'noopener');
      });
    }

    var form = $('#commentForm');
    if (form) form.reset();
    var hp = $('#commentHp');
    if (hp) hp.value = '';

    renderComments();
    syncPostLikeUI();
    updateModeLabels();
    showModal();
  }

  function initModal() {
    var modal = $('#postModal');
    if (!modal) return;

    var closeBtn = $('#postClose');
    if (closeBtn) closeBtn.addEventListener('click', function () { closePost(); });

    $$('[data-close="modal"]').forEach(function (el) {
      el.addEventListener('click', function () { closePost(); });
    });

    var likeBtn = $('#postLikeBtn');
    if (likeBtn) {
      likeBtn.addEventListener('click', function () {
        if (!currentPost || !social) return;
        social.toggleLike(currentPost.slug);
      });
    }

    document.addEventListener('click', function (e) {
      var link = e.target.closest ? e.target.closest('[data-slug]') : null;
      if (!link) return;
      e.preventDefault();
      var slug = link.getAttribute('data-slug');
      if (!slug) return;
      try {
        history.pushState({ post: slug }, '', '#/blog/' + encodeURIComponent(slug));
      } catch (err) { /* file:// 下忽略 */ }
      openPost(slug);
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        e.preventDefault();
        closePost();
      }
    });

    window.addEventListener('popstate', handleRoute);
    window.addEventListener('hashchange', handleRoute);
  }

  function initCommentForm() {
    var form = $('#commentForm');
    if (!form) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();
      if (!currentPost || !social) return;

      var hp = $('#commentHp');
      if (hp && hp.value) return; // 蜜罐：机器人会填

      var nameEl = $('#commentName');
      var textEl = $('#commentText');
      var submit = $('#commentSubmit');
      var hint = $('#formHint');
      var text = textEl ? textEl.value : '';

      if (!text.trim()) {
        if (hint) hint.textContent = '评论不能为空';
        if (textEl) textEl.focus();
        return;
      }

      if (submit) { submit.disabled = true; submit.textContent = '发送中…'; }

      var res = await social.addComment(currentPost.slug, nameEl ? nameEl.value : '', text);
      if (submit) { submit.disabled = false; submit.textContent = '发送评论'; }

      if (!res.ok) {
        if (hint) hint.textContent = res.error || '发送失败';
        return;
      }

      if (textEl) textEl.value = '';
      renderComments();
      toast(res.synced ? '评论已发布，感谢留言 ♥' : '评论已保存（本机模式）');
    });
  }

  /* ---------- 10. 云端博客编辑器 ---------- */
  function todayIso() {
    var d = new Date();
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function getVal(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  function setVal(id, value) {
    var el = document.getElementById(id);
    if (el) el.value = value == null ? '' : value;
  }

  function sha256Hex(text) {
    return window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (buffer) {
      return Array.prototype.map.call(new Uint8Array(buffer), function (b) {
        return b.toString(16).padStart(2, '0');
      }).join('');
    });
  }

  function isEditorAuthed() {
    try { return sessionStorage.getItem(EDITOR_SESSION_KEY) === '1'; } catch (err) { return false; }
  }

  function setEditorAuthed(value) {
    try {
      if (value) sessionStorage.setItem(EDITOR_SESSION_KEY, '1');
      else sessionStorage.removeItem(EDITOR_SESSION_KEY);
    } catch (err) { /* 无痕模式忽略 */ }
  }

  function openEditor() {
    var modal = $('#editorModal');
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add('modal-open');
    if (isEditorAuthed()) showEditorApp();
    else showEditorAuth();
  }

  function closeEditor() {
    var modal = $('#editorModal');
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove('modal-open');
    if (editorOpener && document.contains(editorOpener)) {
      try { editorOpener.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
    }
    editorOpener = null;
  }

  function showEditorAuth() {
    var auth = $('#editorAuth');
    var app = $('#editorApp');
    if (auth) auth.hidden = false;
    if (app) app.hidden = true;

    var hint = $('#editorAuthHint');
    if (hint) {
      hint.textContent = (social && social.getMode() === 'cloud')
        ? ''
        : '云端未连接，发布功能暂不可用；请检查 js/config.js 和网络后刷新。';
    }

    var input = $('#editorPassword');
    if (input) {
      input.value = '';
      setTimeout(function () { input.focus(); }, 60);
    }
  }

  function showEditorApp() {
    var auth = $('#editorAuth');
    var app = $('#editorApp');
    if (auth) auth.hidden = true;
    if (app) app.hidden = false;

    updateEditorState();
    renderCloudPostList();

    if (!editingSlug) {
      setTimeout(function () {
        var title = $('#postTitleInput');
        if (title) title.focus();
      }, 60);
    }
  }

  function updateEditorState() {
    var state = $('#editorSyncState');
    if (!state) return;
    var cloud = Boolean(social && social.getMode() === 'cloud');
    state.textContent = cloud ? '云端已连接 · 发布后所有访客可见' : '云端未连接 · 暂时无法发布';
    state.classList.toggle('is-warning', !cloud);
  }

  function resetEditorForm() {
    editingSlug = null;
    setVal('postTitleInput', '');
    setVal('postTagsInput', '');
    setVal('postSummaryInput', '');
    setVal('postBodyInput', '');
    setVal('postDateInput', todayIso());

    var hint = $('#editorFormHint');
    if (hint) hint.textContent = '';

    var preview = $('#editorPreview');
    if (preview) { preview.hidden = true; preview.innerHTML = ''; }
    var previewBtn = $('#previewBtn');
    if (previewBtn) previewBtn.textContent = '预览';

    var saveBtn = $('#savePostBtn');
    if (saveBtn) { saveBtn.textContent = '发布'; saveBtn.disabled = false; }
  }

  function fillEditor(post) {
    editingSlug = post.slug;
    setVal('postTitleInput', post.title);
    setVal('postDateInput', post.date || todayIso());
    setVal('postTagsInput', (post.tags || []).join(', '));
    setVal('postSummaryInput', post.summary || '');
    setVal('postBodyInput', post.body || '');

    var saveBtn = $('#savePostBtn');
    if (saveBtn) saveBtn.textContent = '更新文章';

    var preview = $('#editorPreview');
    if (preview) { preview.hidden = true; preview.innerHTML = ''; }
    var previewBtn = $('#previewBtn');
    if (previewBtn) previewBtn.textContent = '预览';

    toast('已载入《' + post.title + '》，发布会覆盖原文');
    var panel = $('.editor-panel');
    if (panel) panel.scrollTop = 0;
  }

  function makeSlug(title, existing) {
    var base = String(title).trim().toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[\\/#?%*:|"<>`\[\]{}()!！，。、；;：？“”‘’·]+/g, '')
      .replace(/-+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 60);
    if (!base) base = 'post-' + Date.now().toString(36);

    var slug = base;
    var n = 2;
    while (existing.indexOf(slug) !== -1) {
      slug = base + '-' + n;
      n += 1;
    }
    return slug;
  }

  function renderCloudPostList() {
    var listEl = $('#cloudPostList');
    if (!listEl || !social) return;

    var cloudPosts = social.getCloudPosts().slice().sort(function (a, b) {
      return String(b.date).localeCompare(String(a.date));
    });
    if ($('#cloudCount')) $('#cloudCount').textContent = String(cloudPosts.length);
    if ($('#cloudEmpty')) $('#cloudEmpty').hidden = cloudPosts.length > 0;

    listEl.innerHTML = cloudPosts.map(function (p) {
      var tagText = (p.tags || []).join(' · ');
      return '<li class="cloud-post-item">' +
        '<div class="cloud-post-info">' +
          '<p class="cloud-post-title">' + esc(p.title) + '</p>' +
          '<p class="cloud-post-meta">' + esc(fmtDate(p.date)) +
            (tagText ? ' · ' + esc(tagText) : '') +
          '</p>' +
        '</div>' +
        '<div class="cloud-post-actions">' +
          '<button type="button" class="btn btn-ghost btn-sm" data-edit-post="' + esc(p.slug) + '">编辑</button>' +
          '<button type="button" class="btn btn-ghost btn-sm is-danger" data-delete-post="' + esc(p.slug) + '">删除</button>' +
        '</div>' +
      '</li>';
    }).join('');
  }

  async function handleEditorLogin(e) {
    e.preventDefault();
    var hint = $('#editorAuthHint');
    var input = $('#editorPassword');
    var expected = String((CONFIG.admin && CONFIG.admin.passwordHash) || '').trim().toLowerCase();

    if (!expected) {
      if (hint) hint.textContent = '还没有配置上传密码（js/config.js 的 admin.passwordHash）';
      return;
    }
    if (!input || !input.value) return;

    var submit = $('#editorLoginForm button[type="submit"]');
    if (submit) submit.disabled = true;
    try {
      var hash = await sha256Hex(input.value);
      if (hash !== expected) {
        if (hint) hint.textContent = '密码不对，再试一次';
        input.select();
        return;
      }
      setEditorAuthed(true);
      if (hint) hint.textContent = '';
      showEditorApp();
      toast('已进入编辑器');
    } catch (err) {
      if (hint) hint.textContent = '当前环境无法校验密码（需要 HTTPS 或 localhost）';
    } finally {
      if (submit) submit.disabled = false;
    }
  }

  async function handlePostSave(e) {
    e.preventDefault();
    var hint = $('#editorFormHint');
    var title = getVal('postTitleInput').trim();
    var bodyText = getVal('postBodyInput').trim();

    if (!social || social.getMode() !== 'cloud') {
      if (hint) hint.textContent = '云端未连接，无法发布到 bin';
      return;
    }
    if (!title) {
      if (hint) hint.textContent = '请先填标题';
      var titleEl = $('#postTitleInput');
      if (titleEl) titleEl.focus();
      return;
    }
    if (!bodyText) {
      if (hint) hint.textContent = '正文不能为空';
      var bodyEl = $('#postBodyInput');
      if (bodyEl) bodyEl.focus();
      return;
    }

    var tags = getVal('postTagsInput')
      .split(',')
      .map(function (t) { return t.trim(); })
      .filter(Boolean)
      .slice(0, 8);
    var plain = stripMd(bodyText);
    var summary = getVal('postSummaryInput').trim()
      || (plain.slice(0, 90) + (plain.length > 90 ? '…' : ''));

    var slug = editingSlug || makeSlug(title, posts.map(function (p) { return p.slug; }));
    var wasEditing = Boolean(editingSlug);

    var saveBtn = $('#savePostBtn');
    if (saveBtn) {
      saveBtn.disabled = true;
      saveBtn.textContent = wasEditing ? '更新中…' : '发布中…';
    }

    var result = await social.saveCloudPost({
      slug: slug,
      title: title,
      date: getVal('postDateInput') || todayIso(),
      tags: tags,
      summary: summary,
      body: bodyText,
    });

    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = wasEditing ? '更新文章' : '发布';
    }

    if (!result.ok) {
      if (hint) hint.textContent = result.error || '保存失败';
      return;
    }

    if (hint) hint.textContent = '';
    toast(result.synced
      ? (wasEditing ? '文章已更新' : '文章已发布到云端')
      : '已保存到本机（云端同步失败）');

    resetEditorForm();
    syncMergedPosts();
    renderCloudPostList();
    updateEditorState();
  }

  function initEditor() {
    var link = $('#openEditorLink');
    var modal = $('#editorModal');
    if (!link || !modal) return;

    link.addEventListener('click', function (e) {
      e.preventDefault();
      editorOpener = link;
      openEditor();
    });

    var closeBtn = $('#editorClose');
    if (closeBtn) closeBtn.addEventListener('click', closeEditor);

    $$('[data-close="editor"]').forEach(function (el) {
      el.addEventListener('click', closeEditor);
    });

    var loginForm = $('#editorLoginForm');
    if (loginForm) loginForm.addEventListener('submit', handleEditorLogin);

    var postForm = $('#postForm');
    if (postForm) postForm.addEventListener('submit', handlePostSave);

    var newBtn = $('#newPostBtn');
    if (newBtn) {
      newBtn.addEventListener('click', function () {
        resetEditorForm();
        var titleEl = $('#postTitleInput');
        if (titleEl) titleEl.focus();
        toast('新建文章');
      });
    }

    var logoutBtn = $('#editorLogout');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', function () {
        setEditorAuthed(false);
        resetEditorForm();
        showEditorAuth();
        toast('已退出编辑器');
      });
    }

    var previewBtn = $('#previewBtn');
    if (previewBtn) {
      previewBtn.addEventListener('click', async function () {
        var preview = $('#editorPreview');
        var bodyEl = $('#postBodyInput');
        if (!preview) return;
        if (!preview.hidden) {
          preview.hidden = true;
          previewBtn.textContent = '预览';
          return;
        }
        preview.innerHTML = await renderMarkdown(bodyEl ? bodyEl.value : '');
        preview.hidden = false;
        previewBtn.textContent = '收起预览';
      });
    }

    var listEl = $('#cloudPostList');
    if (listEl) {
      listEl.addEventListener('click', async function (e) {
        var editBtn = e.target.closest ? e.target.closest('[data-edit-post]') : null;
        if (editBtn) {
          var slug = editBtn.getAttribute('data-edit-post');
          var found = social ? social.getCloudPosts().filter(function (p) { return p.slug === slug; })[0] : null;
          if (found) fillEditor(found);
          return;
        }

        var deleteBtn = e.target.closest ? e.target.closest('[data-delete-post]') : null;
        if (!deleteBtn) return;

        var targetSlug = deleteBtn.getAttribute('data-delete-post');
        var target = social ? social.getCloudPosts().filter(function (p) { return p.slug === targetSlug; })[0] : null;
        if (!target) return;
        if (!window.confirm('确定删除《' + target.title + '》？删除后无法恢复。')) return;

        deleteBtn.disabled = true;
        var res = await social.deleteCloudPost(targetSlug);
        deleteBtn.disabled = false;

        if (!res.ok) {
          toast(res.error || '删除失败');
          return;
        }
        if (editingSlug === targetSlug) resetEditorForm();
        renderCloudPostList();
        syncMergedPosts();
        toast('文章已删除');
      });
    }

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        e.preventDefault();
        closeEditor();
      }
    });

    resetEditorForm();
  }

  /* ---------- 启动 ---------- */
  function init() {
    initTheme();
    initTerminal();
    initNav();
    initReveal();
    initCursor();
    initActions();
    initSocial();
    initModal();
    initCommentForm();
    initEditor();

    var staticReady = loadPosts();
    var cloudReady = social ? social.init().then(syncSocialUI) : Promise.resolve();

    Promise.all([staticReady, cloudReady]).then(function () {
      syncMergedPosts();
      openFromHash();
    });

    var yearEl = $('#year');
    if (yearEl) yearEl.textContent = String(new Date().getFullYear());
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
