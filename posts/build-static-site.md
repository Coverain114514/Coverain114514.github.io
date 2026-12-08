---
title: 用纯 HTML / CSS / JS 搭一个能写博客的个人站
date: 2026-12-06
tags: 前端, 教程, GitHub Pages
summary: 没有框架、没有构建工具，用最朴素的三件套做一个能自动列出 Markdown 文章、带深浅主题和云端点赞的静态站。
---

## 为什么不选框架

一开始我也试过 Astro 和 Vite。它们都很好，但对我这种「一个月可能只改两次页面」的人来说，多一层构建就多一层维护成本。

最后我选了最原始的三件套：

| 方案 | 优点 | 缺点 |
| --- | --- | --- |
| 纯 HTML/CSS/JS | 改完直接推，零构建 | 没有组件化 |
| Vite + 框架 | 开发体验好 | 要构建、要 CI |
| 博客框架 | 文章管理方便 | 学习与定制成本更高 |

结论：内容不多的时候，原生三件套的性价比高得离谱。

## 文件结构

整个站大概长这样：

```text
.
├── index.html          # 首页（所有板块）
├── css/style.css       # 样式，含暗/亮两套主题变量
├── js/
│   ├── config.js       # 邮箱、GitHub、JSONBin 配置
│   ├── interactions.js # 点赞 / 评论（云端 + 本地降级）
│   └── main.js         # 主题、导航、打字机、Markdown 渲染
├── posts/
│   ├── posts.json      # 文章清单
│   └── *.md            # 每篇文章
└── assets/             # 头像、图标
```

## 文章是怎么变出来的

静态托管没法列出目录，所以用了一个很土但有效的办法：`posts/posts.json` 里手写文件名清单，前端把每篇 `.md` 拉下来，解析头部元信息再渲染成 HTML。

每篇文章的格式：

```markdown
---
title: 标题
date: 2026-12-06
tags: 随笔, 建站
summary: 一句话摘要
---

正文从这里开始……
```

新增文章只需要两步：新建 `.md`，往 `posts.json` 里加一行。不用重新构建，推上去就生效。

## 深浅色主题怎么做的

所有颜色都收进 CSS 变量，挂在 `[data-theme="dark"]` 和 `[data-theme="light"]` 上：

```css
:root[data-theme="dark"] {
  --bg: #04090a;
  --accent: #00ffa3;
}
:root[data-theme="light"] {
  --bg: #f3f1e8;
  --accent: #00a878;
}
```

切换主题时只改 `html` 上的属性，再存进 `localStorage`。为了避免刷新闪白，主题判断放在 `<head>` 里的一段内联脚本中，比样式表更早执行。

## 点赞和评论怎么办

静态站没有后端，这是硬伤。我的处理是：

1. 默认把点赞和评论存 `localStorage`，保证随时能用
2. 想要多人可见，就接一个免费的 JSON 存储服务（JSONBin），填两个配置项即可
3. 云端不可用时自动降级回本地，不会让页面报错

> 注意：把写权限的 Key 放在前端是公开的，只适合这种小打小闹的互动，别用它存敏感数据。

## 部署到 GitHub Pages

1. 新建仓库，名字必须是 `你的用户名.github.io`
2. 把代码推到 `main` 分支
3. 仓库 Settings → Pages → Source 选 `Deploy from a branch`，分支 `main`，目录 `/ (root)`
4. 等一两分钟，访问 `https://你的用户名.github.io`

没有 Actions、没有构建步骤，push 完就上线。这也是我喜欢纯静态站的原因。

## 最后

这套方案不高级，但足够撑起一个个人主页。真正难的不是技术，是持续往里填东西。

共勉。
