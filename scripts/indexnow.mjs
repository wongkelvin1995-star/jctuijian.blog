#!/usr/bin/env node
// IndexNow 增量提交脚本。
// 用法：
//   node scripts/indexnow.mjs            预览（dry-run）：只列出待提交的 URL，不发送
//   node scripts/indexnow.mjs --send     网站部署上线、且密钥文件可公开访问之后才使用
//   node scripts/indexnow.mjs --send --all   提交 sitemap 中的全部 URL
// 说明：
// - 待提交 URL = dist/sitemap.xml 中 lastmod 与上次成功提交记录（.indexnow/state.json）不同的 URL。
// - 提交成功（HTTP 200/202）只表示搜索引擎收到了通知，不代表已经收录或排名。
// - 每次响应写入 .indexnow/log/，便于核对。
import { readFileSync, writeFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const HOST = 'jctuijian.blog';
const ENDPOINT = 'https://api.indexnow.org/indexnow';
const root = process.cwd();
const send = process.argv.includes('--send');
const all = process.argv.includes('--all');

const keyFile = readdirSync(join(root, 'public')).find((f) => /^[a-f0-9]{32}\.txt$/.test(f));
if (!keyFile) { console.error('未找到 public/<key>.txt 密钥文件'); process.exit(1); }
const key = readFileSync(join(root, 'public', keyFile), 'utf8').trim();
if (key + '.txt' !== keyFile) { console.error('密钥文件名与内容不一致'); process.exit(1); }

const sitemapPath = join(root, 'dist', 'sitemap.xml');
if (!existsSync(sitemapPath)) { console.error('请先运行 npm run build'); process.exit(1); }
const xml = readFileSync(sitemapPath, 'utf8');
const entries = [...xml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], lastmod: m[2] }));

const stateDir = join(root, '.indexnow');
const statePath = join(stateDir, 'state.json');
const state = existsSync(statePath) ? JSON.parse(readFileSync(statePath, 'utf8')) : {};
const pending = [...new Map(entries.filter((e) => all || state[e.url] !== e.lastmod).map((e) => [e.url, e])).values()];

console.log(`sitemap URL 共 ${entries.length} 条，待提交 ${pending.length} 条`);
if (!pending.length) process.exit(0);
if (!send) { pending.forEach((e) => console.log('  ' + e.url)); console.log('\n预览模式，未发送。部署上线后加 --send 提交。'); process.exit(0); }

const payload = { host: HOST, key, keyLocation: `https://${HOST}/${keyFile}`, urlList: pending.map((e) => e.url) };
mkdirSync(join(stateDir, 'log'), { recursive: true });
let res, text = '';
for (let attempt = 1; attempt <= 3; attempt++) {
  try {
    res = await fetch(ENDPOINT, { method: 'POST', headers: { 'Content-Type': 'application/json; charset=utf-8' }, body: JSON.stringify(payload) });
    text = await res.text();
    if (res.status !== 429 && res.status < 500) break;
  } catch (err) { text = String(err); res = undefined; }
  console.log(`第 ${attempt} 次提交失败（${res?.status ?? '网络错误'}），${attempt * 5} 秒后重试`);
  await new Promise((r) => setTimeout(r, attempt * 5000));
}
const stamp = new Date().toISOString().replace(/[:.]/g, '-');
writeFileSync(join(stateDir, 'log', `${stamp}.json`), JSON.stringify({ at: new Date().toISOString(), status: res?.status ?? null, body: text, urls: payload.urlList }, null, 2));
console.log(`响应状态：${res?.status ?? '无响应'} ${text}`);
if (res && (res.status === 200 || res.status === 202)) {
  for (const e of pending) state[e.url] = e.lastmod;
  writeFileSync(statePath, JSON.stringify(state, null, 2));
  console.log('已记录提交状态。注意：这只表示通知已被接收，不代表已收录。');
} else {
  console.log('未更新提交状态。403 通常表示密钥文件尚不可访问；422 表示 URL 与 host 不匹配。');
  process.exitCode = 1;
}
