#!/usr/bin/env node
// 品牌资料一致性检查：只读 src/data，不修改任何资料。结果写入 docs/DATA-CHECK-RESULT.md。
import { readFileSync, existsSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const top = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-top.json'), 'utf8'));
const extra = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-extra.json'), 'utf8'));
const all = [...top, ...extra];
const fails = [], notes = [];
const ORDER = ['lingdongyun', 'muguang', 'weifeng', 'feimaoyun', 'dalaoyun', 'flyv', 'langwang', 'yinxingren', 'tiziyun', 'wuyou', 'firefly', 'quanqiuyun'];

if (all.length !== 34) fails.push(`品牌数 ${all.length}，应为 34`);
if (top.map((b) => b.slug).join() !== ORDER.join()) fails.push('前 12 家顺序与指定顺序不一致');
const slugs = all.map((b) => b.slug);
if (new Set(slugs).size !== slugs.length) fails.push('slug 重复');
const relSlugs = [...(readFileSync(join(process.cwd(), 'src/data/disclosure.ts'), 'utf8').match(/BRAND_RELATIONS:[^=]*=\s*\{([\s\S]*?)\};/)?.[1] || '').matchAll(/^  ([a-z0-9-]+): \{/gm)].map((m) => m[1]);
if (!/export const BRAND_RELATIONS: Record<string, Relation> = \{/.test(readFileSync(join(process.cwd(), 'src/data/disclosure.ts'), 'utf8'))) fails.push('disclosure.ts 中找不到 BRAND_RELATIONS（解析失败）');
for (const s of relSlugs) if (!top.some((b) => b.slug === s)) fails.push(`disclosure.ts 登记的品牌 ${s} 不在品牌资料中`);
if (top.some((b) => 'ownBrand' in b)) fails.push('品牌资料中不应再有 ownBrand 字段，商业关系只在 disclosure.ts 登记');
const ranks = all.map((b) => b.libraryRank).sort((a, b) => a - b);
if (ranks.join() !== Array.from({ length: 34 }, (_, i) => i + 1).join()) notes.push(`资料库序号不连续：${ranks.join(',')}`);

let plans = 0, prices = 0, tests = 0, imgs = 0, couponCount = 0;
const nodeNotes = [], priceNotes = [];
// 已确认价格无误的套餐（2026-12-10 确认，按资料保留）：单独列出，不计入异常
const PRICE_CONFIRMED = ['光速云/极速A版', '极连云/进阶套餐', '极连云/尊享套餐'];
for (const b of all) {
  if (!b.name || !b.sourceLines) fails.push(`${b.slug} 缺少名称或资料行号`);
  if (b.coupon?.code) couponCount++;
  for (const p of b.plans) {
    plans++;
    for (const [k, v] of Object.entries(p.prices || {})) {
      if (v == null) continue;
      prices++;
      if (typeof v !== 'number' || !(v > 0)) fails.push(`${b.slug}/${p.name} ${k} 价格无效：${v}`);
    }
    if (p.trafficGB != null && !(p.trafficGB > 0)) fails.push(`${b.slug}/${p.name} 流量无效`);
    const m = p.prices?.month, q = p.prices?.quarter, h = p.prices?.half, y = p.prices?.year;
    if (m && q && q > m * 3 + 0.01) priceNotes.push(`${b.name}/${p.name}：季付 ¥${q} 高于 3 个月月付 ¥${+(m * 3).toFixed(2)}`);
    if (h && y && y > h * 2 + 0.01) priceNotes.push(`${b.name}/${p.name}：年付 ¥${y} 高于两个半年付 ¥${+(h * 2).toFixed(2)}`);
    if (q && h && h > q * 2 + 0.01) priceNotes.push(`${b.name}/${p.name}：半年付 ¥${h} 高于两个季付 ¥${+(q * 2).toFixed(2)}`);
    if (q && h && h < q * 1.4) priceNotes.push(`${b.name}/${p.name}：半年付 ¥${h} 不到季付 ¥${q} 的 1.4 倍，折扣幅度异常`);
  }
  const sum = (b.regions || []).reduce((s, r) => s + (typeof r.nodes === 'number' ? r.nodes : 0), 0);
  const allCounted = (b.regions || []).length > 0 && b.regions.every((r) => typeof r.nodes === 'number');
  if (b.nodeTotal != null && allCounted && sum !== b.nodeTotal) nodeNotes.push(`${b.name}：节点总数 ${b.nodeTotal}，各地区合计 ${sum}`);
  for (const t of b.tests || []) {
    tests++;
    if (t.image) { imgs++; if (!existsSync(join(ROOT, 'public/images/speedtest', t.image + '.webp'))) fails.push(`${b.slug} 测速图片缺失：${t.image}`); }
    if (!t.source) fails.push(`${b.slug} 测速记录缺少来源`);
  }
}
const yearPerMonth = top.map((b) => { const p = b.plans.find((x) => x.prices?.year); return p ? `${b.name} ${p.name}: ¥${p.prices.year}/12 = ¥${(p.prices.year / 12).toFixed(2)}` : null; }).filter(Boolean);

const pub = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? pub(p) : [p]; });
const leak = pub(join(ROOT, 'public')).filter((f) => /\.md$|AUTHOR|EEAT|资料库/i.test(f));
if (leak.length) fails.push('public 中有原始资料：' + leak.join(', '));

const isOk = (x) => PRICE_CONFIRMED.some((k) => x.startsWith(k + '：'));
const openPrice = priceNotes.filter((x) => !isOk(x)), okPrice = priceNotes.filter(isOk);
const lines = [
  '# 品牌资料一致性检查结果', '', `- 运行时间：${new Date().toISOString()}`,
  `- 品牌 ${all.length} 家（独立品牌页 ${top.length} 家，目录 ${extra.length} 家）`,
  `- 套餐 ${plans} 个，价格数据点 ${prices} 个，有优惠码的品牌 ${couponCount} 家`,
  `- 测速 / 检测记录 ${tests} 条，其中带截图 ${imgs} 条`,
  `- 硬性错误：${fails.length}`, '',
  '## 硬性错误', '', ...(fails.length ? fails.map((x) => `- ${x}`) : ['无']), '',
  '## 节点数量不一致（按资料库原样保留，已在 /sources/ 公开）', '', ...(nodeNotes.length ? nodeNotes.map((x) => `- ${x}`) : ['无']), '',
  '## 价格结构异常（按资料库原样保留）', '', ...(openPrice.length ? openPrice.map((x) => `- ${x}`) : ['无']), '',
  '## 价格结构：已确认无误（2026-12-10）', '', ...(okPrice.length ? okPrice.map((x) => `- ${x}`) : ['无']), '',
  '## 年付折月价抽样（年付 ÷ 12）', '', ...yearPerMonth.map((x) => `- ${x}`), '',
  '## 其他说明', '', ...(notes.length ? notes.map((x) => `- ${x}`) : ['无']), '',
];
writeFileSync(join(ROOT, 'docs/DATA-CHECK-RESULT.md'), lines.join('\n'));
console.log(lines.slice(2, 8).join('\n'));
console.log(`节点不一致 ${nodeNotes.length} 条，价格结构异常 ${openPrice.length} 条（另有 ${okPrice.length} 条已确认无误）`);
process.exitCode = fails.length ? 1 : 0;
