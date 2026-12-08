/* ============================================================
   Coverain · 站点配置
   ------------------------------------------------------------
   这个文件是整站唯一需要“填密钥”的地方。
   不填 JSONBin 也能用：点赞和评论会自动退化为浏览器本地存储，
   适合先上线、之后再接云端。
   ============================================================ */

window.SITE_CONFIG = {
  // 你的 GitHub 用户名（部署到 username.github.io 时用）
  github: "Coverain114514",

  // 邮箱（和 index.html 里 contact 板块的三处保持一致）
  email: "Coverain114514@outlook.com",

  // 站点正式地址，用于分享卡片 / 后续做 RSS
  siteUrl: "https://coverain114514.github.io/",

  // ---------- JSONBin 云端点赞 + 评论 ----------
  // 配置说明见 README.md「云端点赞 / 评论」一节。
  // 注意：前端代码是公开的，这里的 Key 会出现在网页源码里。
  // 当前使用只对当前 bin 有 Read / Update 权限的 Access Key（比 Master Key 安全）。
  jsonbin: {
    binId: "6b156aa975de94618d4711c6",
    key: "$2a$10$I3Y7USQ9GaCIUCv6iFBwZ.7KUxzxeta6f8gUn2XQXFrg/xmAiJaCW",
    keyHeader: "X-Access-Key",
  },

  // ---------- 网页端博客编辑器 ----------
  // 上传密码的 SHA-256 哈希（这里存哈希，不存密码原文）。
  // 修改密码：node scripts/hash-password.mjs 你的新密码，把输出替换到下面。
  admin: {
    passwordHash: "b7ab30a912521ac36e433a5cfc8b5c1037884487af45ae5311ced235ee77faef",
  },
};
