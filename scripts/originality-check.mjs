#!/usr/bin/env node
// 跨博客文本重合度检查：用 10 字滑动片段（shingle）比较本站文章与其他博客的 .md/.mdx/.astro 文本。
// 只输出重合比例与最高的片段数量，不复制其他博客的内容。
// 用法：node scripts/originality-check.mjs ../2027jctuijian.blog ../2027jichangtj.blog
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join, basename } from 'node:path';

const N = 10;
const walk = (d) => readdirSync(d).flatMap((f) => {
  if (/^(node_modules|dist|\.astro|\.git)$/.test(f)) return [];
  const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p];
});
const clean = (s) => s.replace(/^---[\s\S]*?---/, '').replace(/<[^>]+>|[`*#>|\-\[\]()!_]/g, '').replace(/[\s　]+/g, '');
const shingles = (s) => { const set = new Set(); for (let i = 0; i + N <= s.length; i++) set.add(s.slice(i, i + N)); return set; };

const ours = walk(join(process.cwd(), 'src/content/articles')).filter((f) => f.endsWith('.md')).map((f) => ({ f: basename(f), sh: shingles(clean(readFileSync(f, 'utf8')).replace(/[^一-鿿0-9a-zA-Z]/g, '')) }));
const others = process.argv.slice(2).filter(existsSync);
const rows = [];
for (const dir of others) {
  const files = walk(dir).filter((f) => /\.(md|mdx|astro)$/.test(f));
  const theirs = new Set();
  for (const f of files) for (const s of shingles(clean(readFileSync(f, 'utf8')).replace(/[^一-鿿0-9a-zA-Z]/g, ''))) theirs.add(s);
  for (const o of ours) {
    let hit = 0; for (const s of o.sh) if (theirs.has(s)) hit++;
    rows.push({ site: basename(dir), files: files.length, article: o.f, ratio: o.sh.size ? hit / o.sh.size : 0, hit });
  }
}
console.log(`片段长度 ${N} 字；本站文章 ${ours.length} 篇`);
for (const r of rows.sort((a, b) => b.ratio - a.ratio)) console.log(`${(r.ratio * 100).toFixed(2).padStart(6)}%  ${String(r.hit).padStart(4)} 段  ${r.site}（${r.files} 个文件）  ${r.article}`);
