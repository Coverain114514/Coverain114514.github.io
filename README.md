# Coverain · 个人主页

Coverain 的个人主页：上海海关学院海关稽查专业学生、抖音游戏主播，**极客终端 / 暗色霓虹**风格，纯 HTML + CSS + JS 手写，零框架、零构建，直接部署在 GitHub Pages。

<img src="assets/preview-dark.png" alt="暗色主题桌面端预览" width="100%">

<table>
  <tr>
    <td><img src="assets/preview-light.png" alt="浅色主题预览"></td>
    <td><img src="assets/preview-mobile.png" alt="移动端预览"></td>
  </tr>
</table>

## 特性

- **终端风首屏**：命令行打字机开场、霓虹绿/青配色、网格与扫描线背景，背景里有一个秒级跳动、模糊虚化的固定时钟（滚动时保持可见）
- **快捷菜单**：鼠标悬停（手机点按）左上角 `~/coverain` 展开首页 / 博客 / K牌卡组推荐 / 工具箱 / 留言板 / Python，每个入口都是独立页面
- **深浅双主题**：一键切换，记忆偏好，刷新不闪白
- **多页结构**：首页（关于 / 项目 / 经历 / 生活 / 联系）+ 博客 / K牌卡组推荐 / 工具箱 / 留言板 / Python / 编辑器，各自独立滚动，不再出现「在工具箱却高亮 contact」的问题
- **Markdown 博客**：`posts/*.md` 自动生成文章列表，站内弹窗阅读，无需构建
- **点赞 + 评论**：已接入 [JSONBin](https://jsonbin.io) 云端，所有访客共享；云端不可用时自动退回浏览器本机存储
- **网页写博客**：博客板块「写文章」入口，输入密码后可在网页上发布 / 编辑 / 删除文章，支持 Markdown 实时预览，文章存进 JSONBin
- **云端卡组推荐**：编辑器「卡组推荐」标签页里在线增删改 KARDS 卡组，卡组存进 JSONBin，公开页自动更新
- **编辑器插图**：博客编辑器支持「插入图片」粘贴外链；卡组编辑器支持卡组代码 + 图片链接
- **卡组图自动生成**：在「写卡组」里填游戏内的 `%%` 卡组代码，卡组页会在代码下方自动生成并展示卡组图（所有访客可见，由 [Kards Arsenal KAPI](https://github.com/CraftSoul/kapi) 生成）；也可以直接填图片链接覆盖
- **留言板 / 工具箱**：留言存云端；工具箱包含番茄钟、倒计时、秒表、世界时钟、抽签、待办、白噪音、单位换算
- **Python Lab**：浏览器内 Pyodide 运行 Python，代码只在本地执行；入口在左上角菜单「留言板」下方
- **细节动效**：滚动入场、鼠标跟随光效、移动端手势菜单，且尊重 `prefers-reduced-motion`
- **响应式**：桌面 / 平板 / 手机完整适配
- **零依赖**：没有 npm 包、没有 CDN 脚本、没有 Google Fonts（国内访问也快）

## 快速开始

```bash
# 在项目目录里
node scripts/serve.mjs
# 打开 http://localhost:5173
```

> 不要直接双击 `index.html`：浏览器会拦截本地 `fetch`，文章列表会加载失败。用上面的脚本或者 VS Code 的 Live Server 都可以。

没有 Node 也行，`python -m http.server` 或任何静态服务器都能跑。

## 目录结构

```text
.
├── index.html              # 首页（Hero / 关于 / 项目 / 经历 / 生活 / 联系）
├── blog.html               # 博客
├── decks.html              # K牌卡组推荐
├── tools.html              # 工具箱
├── guestbook.html          # 留言板
├── python.html             # Python Lab（Pyodide）
├── editor.html             # 内容编辑器（文章 + 卡组）
├── 404.html                # 404 页
├── css/
│   └── style.css           # 全部样式，主题变量在文件顶部
├── js/
│   ├── config.js           # 站点配置：GitHub、邮箱、JSONBin、上传密码
│   ├── interactions.js     # 点赞 / 评论 / 文章 / 卡组（云端 + 本地降级）
│   ├── main.js             # 主题、导航、时钟、Markdown、编辑器、工具箱
│   ├── python.js           # Python Lab 页面逻辑
│   └── python-worker.js    # Pyodide Web Worker
├── posts/
│   ├── posts.json          # 文章清单（新增文章要在这里加一行）
│   └── *.md                # 每篇文章
├── assets/
│   ├── avatar.svg          # 头像（可换成自己的照片）
│   ├── favicon.svg         # 站点图标
│   └── preview-*.png       # README 预览图，不需要可删
├── scripts/
│   ├── serve.mjs           # 本地预览服务器（零依赖）
│   └── hash-password.mjs   # 生成上传密码的 SHA-256 哈希
├── .nojekyll               # 告诉 GitHub Pages 不要用 Jekyll
└── README.md
```

## 页面结构

| 页面 | 地址 | 内容 |
| --- | --- | --- |
| 首页 | `index.html` | Hero、关于、项目、经历与荣誉、生活、联系 |
| 博客 | `blog.html` | 文章列表 + 文章弹窗 + 评论区 |
| 卡组推荐 | `decks.html` | KARDS 卡组卡片 |
| 工具箱 | `tools.html` | 番茄钟 / 倒计时 / 秒表 / 世界时钟 / 抽签 / 待办 / 白噪音 / 单位换算 |
| 留言板 | `guestbook.html` | 留言表单 + 留言列表 |
| Python | `python.html` | 浏览器内运行 Python（Pyodide） |
| 编辑器 | `editor.html?tab=post` 或 `?tab=deck` | 密码门禁后的文章 / 卡组管理 |

左上角 `~/coverain` 悬停菜单是所有页面的统一入口；子页面右上角有「← 返回首页」和主题切换。

## 部署到 GitHub Pages

你的用户名是 `Coverain114514`，所以仓库名用 **`Coverain114514.github.io`**，网站地址就是 `https://coverain114514.github.io`。

### 1. 创建仓库

在 GitHub 新建一个 **Public** 仓库，名字必须是 `Coverain114514.github.io`（免费账号的私有仓库不能发布 Pages）。

### 2. 推送代码

```bash
git init -b main
git add .
git commit -m "feat: personal homepage"
git remote add origin https://github.com/Coverain114514/Coverain114514.github.io.git
git push -u origin main
```

（如果本仓库已经初始化过 git，跳过前两行，直接 push。）

### 3. 开启 Pages

仓库 **Settings → Pages → Build and deployment**：

- Source 选 **Deploy from a branch**
- Branch 选 **main**，目录选 **/ (root)**
- 点 Save

等 1～3 分钟，访问 `https://coverain114514.github.io`。之后每次 `git push`，一两分钟内自动更新。

### 4. 自定义域名（可选）

有域名的话：在域名商添加 CNAME 记录指向 `coverain114514.github.io`，再到仓库 Settings → Pages → Custom domain 填写并开启 HTTPS。GitHub 会自动在仓库根目录生成 `CNAME` 文件。

## 改成你自己的（上线前清单）

| 要改的东西 | 位置 | 说明 |
| --- | --- | --- |
| 邮箱 | `index.html` 的 `contact` 板块（`mailto:`、显示文字、`data-copy` 三处）+ `js/config.js` | 已填 `Coverain114514@outlook.com` |
| 学校 / 专业 / 年级 | `index.html` 里 `about-meta` 的 SCHOOL / YEAR | 已填「上海海关学院 · 海关稽查」，2026 级大一 |
| 项目 | `index.html` 的 `projects` 板块 | 已换成个人主页、KARDS 竞技场代打、情感分析与安抚、KARDS 卡组推荐；要加链接就照第一张卡片的 `.proj-links` 补 |
| 经历 / 荣誉 | `index.html` 的 `journey` 板块 | 时间线为 2026 年；荣誉已填最佳极客奖、CSP-S、GESP、小提琴十级、抖音主播，可随实际继续补充 |
| 生活 / 兴趣 | `index.html` 的 `life` 板块 | 文案和标签随意改 |
| 社交账号 | `index.html` 的 `contact` 板块 | 已接入 GitHub 和抖音；其他账号照注释里的格式追加 |
| 上传密码 | `js/config.js` 的 `admin.passwordHash` | 用 `node scripts/hash-password.mjs 新密码` 生成哈希后替换 |
| 头像 | `assets/avatar.svg` 或改成自己的照片 | 换成照片时把 `<img src="assets/avatar.svg">` 指到新文件即可 |
| 标题 / 描述 / 分享卡片 | `index.html` 的 `<head>` | 改 title、description、og:url |
| 配色 | `css/style.css` 顶部的 `--accent` / `--accent2` | 暗色和浅色各一套，改一处全站生效 |
| 站点地址 | `js/config.js` 的 `siteUrl` | 用于后续扩展（RSS、分享） |
| 访问统计 | 每个页面底部的不蒜子 script | 不想要就把 script 和页脚两个数字删掉 |

## 写文章与卡组

编辑器现在是独立页面 `editor.html`，密码门禁后有两个标签页：**文章** 和 **卡组推荐**。内容都存进 JSONBin，发布后所有访客可见。

### 文章

1. 打开 `blog.html`，点「写文章」（跳转到 `editor.html?tab=post`）
2. 输入上传密码（哈希存在 `js/config.js` 的 `admin.passwordHash`）
3. 填标题、日期、标签、摘要和 Markdown 正文，点「预览」可以看效果
4. **插入图片**：先把图片上传到图床 / GitHub，再点「插入图片」粘贴图片链接，会自动插入 `![描述](链接)`
5. 点「发布」——文章会写进 JSONBin 的 `posts` 数组，博客页自动更新
6. 编辑器下方会列出所有云端文章，可以随时「编辑」或「删除」

### 卡组推荐

1. 打开 `decks.html`，点「写卡组」（跳转到 `editor.html?tab=deck`）
2. 填卡组名、阵营、流派、简介、卡表和思路
3. **卡组代码（可选）**：粘贴游戏内复制的 `%%` 代码，保存后卡组页会在代码下方自动生成卡组图，所有访客都能看到
4. **卡组图片链接（可选）**：填了就直接显示这张图，不再调用 KAPI
5. 保存后会写进 JSONBin 的 `decks` 数组，卡组页自动更新；下方列表可以编辑 / 删除

### 关于图片
- **博客图片**需要外链：本站不存储图片文件（JSONBin 单条记录只有 100KB），编辑器里的「插入图片」只接受 `http(s)` 图片链接
- **卡组图**不需要上传：卡组页根据已保存的卡组代码调用 KAPI 实时生成，所有访客看到的是同一套卡组图；生成结果只缓存在当前页面的内存里，刷新后重新生成
- 生成来源（均为 MIT）：[CraftSoul/kards-image-tool](https://github.com/CraftSoul/kards-image-tool)、[CraftSoul/kapi](https://github.com/CraftSoul/kapi)
- KAPI 是第三方免费服务，可能限流或临时不可用；卡组代码会发送到该服务

### Python Lab

入口：左上角 `~/coverain` 菜单 → 留言板下方「Python」，页面是 `python.html`。

- 基于 **Pyodide**（WebAssembly 版 CPython），在浏览器里运行，代码不会上传到服务器
- 首次点「运行」会从 CDN 加载运行时（约 10～20 秒），之后同一页面内直接复用
- 支持标准库，`math` / `random` / `json` / `datetime` / `statistics` / `re` / `collections` 等都可直接 import；编辑器支持 Tab 缩进、Ctrl / Cmd + Enter 运行、示例和本地保存代码
- numpy / pandas 等第三方包暂未加载（Pyodide 支持，需要的话可以再加加载逻辑）
- 代码运行在 Web Worker 里，死循环不会卡死页面；点「停止」可以终止并重置运行时
- 暂不开放网络请求，`requests` / `urllib` 不会访问外网
- CDN 依次尝试 `fastly.jsdelivr` / `gcore.jsdelivr` / `cdn.jsdelivr`，全部失败时页面会提示
- 如果之后想用 Python 爬其他网站，需要接 CORS 代理或自己的后端

### 修改密码

```bash
node scripts/hash-password.mjs 你的新密码
# 把输出的哈希替换到 js/config.js 的 admin.passwordHash
```

> ⚠️ 静态站的前端密码只是门禁，能防止误操作，但**不能真正防住懂技术的人**：JSONBin 的写密钥在网页源码里是公开的。请不要用它保护敏感内容。另外 JSONBin 免费版单条记录上限 100KB，图片请用外链图床（正文只存 Markdown 文本）。

### 本地 `.md` 文件（适合在仓库里批量写文章）

1. 在 `posts/` 新建一个 `.md` 文件，例如 `my-first-post.md`：

```markdown
---
title: 文章标题
date: 2026-12-20
tags: 随笔, 前端
summary: 一句话摘要，会显示在文章列表里。
---

正文从这里开始，支持标题、列表、表格、代码块、引用、链接和图片。
```

2. 把文件名加进 `posts/posts.json`：

```json
[
  "hello-world.md",
  "build-static-site.md",
  "toolchain-2026.md",
  "my-first-post.md"
]
```

3. 刷新页面即可。文章按 `date` 倒序排列。

图片放 `assets/`，Markdown 里写 `![描述](assets/xxx.png)`（路径是相对首页的，不是相对 md 文件）。

> 两种来源会自动合并显示：本地 `.md` 是固定文章，云端文章可以在网页上管理；同 slug 时云端版本优先。

## 云端点赞 / 评论（已接入）

本站已经配置好 JSONBin（`binId` 和 Key 在 `js/config.js`），点赞和评论会同步给所有访客；云端不可用时自动退回本机模式。下面是更换 bin 或迁移时用的完整步骤：

1. 注册 [jsonbin.io](https://jsonbin.io)，创建账号；
2. 创建一个 **Private Bin**，内容填：

```json
{ "version": 1, "likes": {}, "comments": {}, "posts": [], "decks": [] }
```

3. 记下 Bin ID（bin 地址里那一串），以及 **API Keys** 页面里的 Master Key；
4. 编辑 `js/config.js`：

```js
jsonbin: {
  binId: "你的 Bin ID",
  key: "你的 Key",
  keyHeader: "X-Master-Key",
},
```

5. 刷新页面，文章底部会显示「云端同步 · 评论公开可见」。

**更安全的做法**：在 API Keys 里新建一个 Access Key，只授予这个 bin 的 Read / Update 权限，然后 `keyHeader` 改成 `"X-Access-Key"`。本站当前就是这么配置的。

> ⚠️ 静态站的前端代码是公开的，Key 一定会被看到。本站已改用只对当前 bin 有 Read / Update 权限的 **Access Key**；如果以后重新生成 Key，记得同步更新 `js/config.js`。这个方案只适合个人小站的玩具级互动，**不要**用它存隐私或重要数据。访问量大了还会因为「读-改-写」互相覆盖，到时可以换成 Cloudflare Worker / Supabase 之类的方案。

免费额度大约每月 1 万次请求，个人站基本够用；云端不可用时会自动退回本机模式，页面不会报错。

## 访问统计

页脚的 visitors / views 用的是[不蒜子](https://busuanzi.ibruce.info)，免费、无需注册，按域名统计。部署到 `https://coverain114514.github.io` 后数字从 0 开始。如果不需要，删掉 `index.html` 底部那行 script 即可。

## 一些实现细节

- **主题**：颜色全部收在 CSS 变量里，`<html data-theme="dark|light">` 切换；主题判断写在 `<head>` 内联脚本中，避免刷新闪白。
- **Markdown**：自己写的小渲染器（约 100 行），不依赖 CDN，支持常用语法和表格；加载失败也不会白屏。
- **文章路由**：用 `#/blog/<slug>`，支持直接分享文章链接，浏览器前进/后退正常。
- **数据键名**：`coverain:theme`、`coverain:social:cache:v1`、`coverain:social:liked:v1`、`coverain:todos:v1`。
- **数据存储**：JSONBin 单条记录里包含 `likes` / `comments` / `posts` / `decks`；留言板存在 `comments.guestbook`，工具箱里的待办只存本机 `localStorage`。
- **无障碍**：跳转链接、焦点样式、弹窗焦点管理、`aria-label`、`prefers-reduced-motion` 降级。
- **无 JS**：内容仍然可见，只是没有动效和文章列表。

## 常见问题

**文章列表一直转圈 / 加载失败？**
用本地服务器打开（见「快速开始」），别双击 HTML。再检查 `posts/posts.json` 里的文件名和 `posts/` 下的是否完全一致（Linux 上区分大小写）。

**网页编辑器发布失败？**
先看编辑器顶部的连接状态。云端未连接时无法发布，检查 `js/config.js` 的 `binId` / `key` 和网络；内容超过 JSONBin 免费版 100KB 单条记录限制也会被拒绝，图片请用外链。

**`.nojekyll` 是什么？为什么文件类型显示 nojekyll？**
它是给 GitHub Pages 的标记文件，让 Pages 跳过 Jekyll 处理。Windows 会把 `.nojekyll` 当成「扩展名是 nojekyll 的未知文件」，双击会问用什么程序打开——这是正常的，不是报错。它**必须叫这个名字、保持空文件**，不要改名或加后缀；GitHub Pages 只检查文件名是否存在。没有它，`posts/*.md` 可能被 Jekyll 处理，导致博客列表加载失败。

**部署后样式没更新？**
GitHub Pages 有缓存，等 1～2 分钟并强制刷新（Ctrl / Cmd + Shift + R）。确认已经 push 到 `main` 分支。

**点赞/评论只有我自己能看到？**
这是本机模式。按上面的 JSONBin 教程填配置，或者接受这个设定（对个人站来说其实也够用）。

**想换配色 / 字体？**
配色改 `css/style.css` 顶部的变量；字体栈在 `body` 的 `font-family` 里，默认全部用系统等宽字体（没加载外部字体，快且稳）。

**想给项目加链接 / 改文案？**
项目卡片都在 `index.html` 的 `projects` 板块，标题、描述、标签直接改；需要外链就照第一张卡片里的 `.proj-links` 结构加一行 `<a>`。

## License

代码随便改、随便用。文章内容版权归 Coverain 所有。
