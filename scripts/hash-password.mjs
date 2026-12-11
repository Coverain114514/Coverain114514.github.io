#!/usr/bin/env node
/**
 * 生成上传密码的 SHA-256 哈希
 * 用法：node scripts/hash-password.mjs 你的密码
 * 然后把输出的哈希填到 js/config.js 的 admin.passwordHash
 */
import { createHash } from 'node:crypto';

const password = process.argv.slice(2).join(' ');

if (!password) {
  console.error('用法: node scripts/hash-password.mjs 你的密码');
  process.exit(1);
}

console.log(createHash('sha256').update(password).digest('hex'));
