#!/usr/bin/env node
// 比对本地版本号与线上版本号，防止手机/电脑两端改在旧代码上。
// 用法: node tools/check.mjs
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = process.env.SITE || 'https://greedy-cards-v2.pages.dev';

function localVer() {
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const m = html.match(/\?v=(\d+)/);
  return m ? m[1] : null;
}

async function remoteVer() {
  const res = await fetch(`${SITE}/index.html?cb=${Date.now()}`, { cache: 'no-store' });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const html = await res.text();
  const m = html.match(/\?v=(\d+)/);
  return m ? m[1] : null;
}

const l = localVer();
let r = null;
try { r = await remoteVer(); } catch (e) { console.error(`线上读取失败: ${e.message}`); process.exit(2); }

console.log(`本地 v${l ?? '?'}   线上 v${r ?? '?'}   ${SITE}`);

if (!l || !r) process.exit(2);
if (l === r) { console.log('✅ 一致'); process.exit(0); }
if (Number(l) < Number(r)) { console.log('⬇️  本地落后线上：先 git pull（或重新拉取仓库）再改'); process.exit(1); }
console.log('⬆️  本地领先线上：改完记得 push，等构建完成后再核对'); process.exit(1);