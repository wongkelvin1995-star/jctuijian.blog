// 品牌资料状态审计：读取构建产物中每个页面显示的资料状态，检查同一品牌在不同页面是否一致，并写出 docs/VERIFY-STATUS-AUDIT.md
// 用法：npx astro build && node scripts/verify-audit.mjs
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const top = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-top.json'), 'utf8'));
const extra = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-extra.json'), 'utf8'));
const all = [...top, ...extra];
const name = Object.fromEntries(all.map((b) => [b.slug, b.displayName || b.name]));

const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.html') ? [p] : []; });

// 每个 VerifyBadge 输出 data-status；按所在的品牌容器（id="card-*"、id="brand-*"、品牌页、表格行中的品牌链接）归属
const seen = {}; // slug -> [{page, status, why}]
const add = (slug, page, status, why) => { (seen[slug] ||= []).push({ page, status, why }); };
const OLD = /部分已核实|尚未核实|资料不完整|核实状态未知|>待核实</;
const oldHits = [];
for (const f of walk(DIST)) {
  const page = '/' + f.slice(DIST.length + 1).replace(/\\/g, '/').replace(/index\.html$/, '');
  const html = readFileSync(f, 'utf8');
  if (OLD.test(html.replace(/<script[\s\S]*?<\/script>/g, ''))) oldHits.push(page);
  const re = /<span class="vstatus">(?:资料状态：)?<span class="bcard__status bcard__status--(\w+)" data-status="([^"]+)">[^<]*<\/span>(?:<span class="vstatus__why">([^<]*)<\/span>)?<\/span>/g;
  let m;
  while ((m = re.exec(html))) {
    const before = html.slice(0, m.index);
    const ids = [...before.matchAll(/id="(?:card|brand)-([a-z0-9-]+?)(?:-name)?"/g)];
    const rowLink = before.slice(before.lastIndexOf('<tr')).match(/href="\/brands\/([a-z0-9-]+)\/"/);
    const pageSlug = page.match(/^\/brands\/([a-z0-9-]+)\/$/)?.[1];
    const slug = rowLink && before.lastIndexOf('<tr') > before.lastIndexOf('</tr>') ? rowLink[1] : ids.length ? ids[ids.length - 1][1] : pageSlug;
    if (slug) add(slug, page, m[2], m[3] || '');
  }
}

const rows = all.map((b) => {
  const s = seen[b.slug] || [];
  const statuses = [...new Set(s.map((x) => x.status))];
  return { slug: b.slug, name: name[b.slug], top: top.includes(b), count: s.length, statuses, why: s.find((x) => x.why)?.why ?? '', pages: [...new Set(s.map((x) => x.page))] };
});
const inconsistent = rows.filter((r) => r.statuses.length !== 1);
const tally = (list) => list.reduce((a, r) => ((a[r.statuses[0]] = (a[r.statuses[0]] || 0) + 1), a), {});

let md = `# 品牌资料状态审计（自动生成）\n\n由 \`scripts/verify-audit.mjs\` 读取构建产物生成。\n\n`;
md += `- 品牌：${all.length} 家（重点 ${top.length}，其他 ${extra.length}）\n- 重点品牌状态：${JSON.stringify(tally(rows.filter((r) => r.top)))}\n- 其他品牌状态：${JSON.stringify(tally(rows.filter((r) => !r.top)))}\n- 同一品牌在不同页面状态不一致：${inconsistent.length} 家\n- 旧版状态文字残留页面：${oldHits.length}\n\n`;
md += `| 品牌 | 范围 | 状态 | 出现次数 | 页面 | 待补内容 |\n| --- | --- | --- | --- | --- | --- |\n`;
for (const r of rows) md += `| ${r.name} | ${r.top ? '重点' : '其他'} | ${r.statuses.join(' / ') || '未显示'} | ${r.count} | ${r.pages.join(' ')} | ${r.why.replace(/^（待补：|）$/g, '') || '—'} |\n`;
writeFileSync(join(ROOT, 'docs/VERIFY-STATUS-AUDIT.md'), md);

for (const r of rows) console.log(`${r.top ? '★' : ' '} ${r.slug.padEnd(16)} ${r.statuses.join('/').padEnd(8)} x${r.count}  ${r.why}`);
console.log('重点:', tally(rows.filter((r) => r.top)), '其他:', tally(rows.filter((r) => !r.top)));
console.log('不一致:', inconsistent.map((r) => r.slug).join(',') || 0, '｜旧版状态残留:', oldHits.join(' ') || 0);
if (inconsistent.length || oldHits.length || rows.some((r) => r.top && r.count === 0)) process.exit(1);
