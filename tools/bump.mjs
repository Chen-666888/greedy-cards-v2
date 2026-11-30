#!/usr/bin/env node
// 同步所有 ?v=NNN 版本号：node tools/bump.mjs 385
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const ver = process.argv[2];
if (!ver || !/^\d+$/.test(ver)) {
  console.error('用法: node tools/bump.mjs <数字版本>');
  process.exit(1);
}

const files = [
  'index.html',
  'style.css',
  ...readdirSync(join(root, 'src')).filter((f) => f.endsWith('.js')).map((f) => `src/${f}`),
];

let changed = 0;
for (const rel of files) {
  const p = join(root, rel);
  const src = readFileSync(p, 'utf8');
  const out = src.replace(/\?v=\d+/g, `?v=${ver}`);
  if (out !== src) {
    writeFileSync(p, out);
    changed++;
    console.log(`bump ${rel}`);
  }
}
console.log(`done: v=${ver}, ${changed} file(s) changed`);
