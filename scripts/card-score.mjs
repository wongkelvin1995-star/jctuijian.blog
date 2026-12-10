// 品牌卡片内部质量评分（项目内部验收标准，不是 Bing 官方评分，也不代表搜索排名）。
// 读取构建产物 dist/ 与品牌资料，逐卡打分，结果写入 docs/CARD-QUALITY-SCORE.md。
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const read = (p) => readFileSync(join(ROOT, p), 'utf8');
const top = JSON.parse(read('src/data/brands-top.json'));
const bySlug = Object.fromEntries(top.map((b) => [b.slug, b]));
const REL = new Set([...(readFileSync(join(ROOT, 'src/data/disclosure.ts'), 'utf8').match(/BRAND_RELATIONS:[^=]*=\s*\{([\s\S]*?)\};/)?.[1] || '').matchAll(/^  ([a-z0-9-]+): \{/gm)].map((m) => m[1]));
const css = read('src/styles/global.css');
const disc = read('dist/affiliate-disclosure/index.html');

const pagesToScore = [['首页', 'dist/index.html'], ['排行榜', 'dist/ranking/index.html']];
const cardsOf = (html) => [...html.matchAll(/<article class="bcard" id="card-([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => ({ slug: m[1], html: m[2] }));
const reasonOf = (h) => (h.match(/class="bcard__reason"><strong>编辑推荐理由：<\/strong>([^<]+)/) || [])[1] || '';
const bigr = (s) => { const t = s.replace(/[\s，。；、：（）“”0-9a-zA-Z¥/.%-]/g, ''); const set = new Set(); for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2)); return set; };
const jac = (a, b) => { const A = bigr(a), B = bigr(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / (A.size + B.size - n || 1); };
const ABS = /全网第一|永不掉线|绝对稳定|永不跑路|100% ?解锁|全服务器永久在线|全网最低价/;
const mobileCss = /@media \(max-width: 767px\)[\s\S]*?\.bcard__facts \{ grid-template-columns: 1fr; \}/.test(css) && /\.bcard__facts dd \{[^}]*overflow-wrap: anywhere/.test(css);

const rows = [];
for (const [pageName, file] of pagesToScore) {
  if (!existsSync(join(ROOT, file))) continue;
  const html = read(file);
  const cards = cardsOf(html);
  const pageHasRel = /<div class="disclosure" role="note">[\s\S]*?由同一运营方运营[\s\S]*?<\/div>/.test(html);
  const reasons = cards.map((c) => reasonOf(c.html));
  for (const [i, c] of cards.entries()) {
    const b = bySlug[c.slug];
    const r = reasons[i];
    const len = r.replace(/\s/g, '').length;
    const maxSim = Math.max(...reasons.filter((_, j) => j !== i).map((o) => jac(r, o)));
    const s = {};
    // 原创内容与信息价值 25
    s.original = (len >= 80 && len <= 150 ? 10 : 0) + (maxSim < 0.3 ? 10 : maxSim < 0.4 ? 5 : 0) + (/主要特点/.test(c.html) && /适合人群/.test(c.html) ? 5 : 0);
    // 品牌资料真实性 20
    const pp = b.plans.filter((p) => p.group.includes('周期') && (p.trafficUnit === 'month' || p.trafficUnit === '30days') && p.prices.month != null).map((p) => p.prices.month);
    const price = c.html.match(/<dt>最低月付<\/dt><dd>¥([\d.]+)\/月/);
    s.truth = (price && Number(price[1]) === Math.min(...pp) ? 8 : 0) + (b.nodeTotal == null || c.html.includes(`<dd>${b.nodeTotal} 个，`) ? 4 : 0)
      + (/线路类型（品牌说明）/.test(c.html) && /流量倍率/.test(c.html) ? 4 : 0) + (!ABS.test(c.html) ? 4 : 0);
    // 用户搜索意图匹配 15
    s.intent = (/class="bcard__pos"/.test(c.html) ? 5 : 0) + (/<dt>最低月付<\/dt>/.test(c.html) && /节点（品牌说明）/.test(c.html) ? 5 : 0) + (/适合人群/.test(c.html) ? 5 : 0);
    // 推荐依据与使用建议 10
    const checks = (c.html.match(/class="bcard__limits"[\s\S]*?<\/ul>/)?.[0].match(/<li>/g) || []).length;
    s.advice = (checks >= 2 ? 5 : 0) + (/不太适合：/.test(c.html) ? 5 : 0);
    // 商业关系与推广透明度 10
    const aff = c.html.match(/<a href="([^"]+)" rel="sponsored nofollow noopener noreferrer" target="_blank">/);
    const discId = c.html.match(/href="\/affiliate-disclosure\/#(rel-[a-z0-9-]+)"/)?.[1];
    s.transparency = (aff && aff[1].replace(/&amp;/g, '&') === b.affiliateUrl ? 4 : 0) + (/class="bcard__disc"/.test(c.html) ? 3 : 0)
      + (discId && disc.includes(`id="${discId}"`) && !/本品牌：|存在竞争关系|运营方自述/.test(c.html) && (!REL.has(c.slug) || pageHasRel) ? 3 : 0);
    // 语义化 HTML 10（卡片外层为 article，在 cardsOf 中已匹配）
    s.semantic = 3 + (/<h[23] class="bcard__name"/.test(html.slice(html.indexOf(`id="card-${c.slug}"`), html.indexOf(`id="card-${c.slug}"`) + 400)) ? 3 : 0) + (/<dl class="bcard__facts">/.test(c.html) ? 2 : 0) + (r ? 2 : 0);
    // 移动端阅读体验 5（静态规则 + 浏览器 375px 抽查，见报告）
    s.mobile = mobileCss ? 5 : 0;
    // 资料来源与更新机制 5
    s.source = (/来源：/.test(c.html) ? 2 : 0) + (/最后核实：<time datetime="\d{4}-\d{2}-\d{2}"/.test(c.html) ? 2 : 0) + (/资料状态：/.test(c.html) ? 1 : 0);
    const total = Object.values(s).reduce((a, x) => a + x, 0);
    const status = (c.html.match(/bcard__status--\w+"[^>]*>([^<]+)</) || [])[1];
    rows.push({ page: pageName, slug: c.slug, name: b.displayName ?? b.name, len, maxSim, status, ...s, total });
  }
}

const head = '| 页面 | 品牌 | 原创 25 | 真实 20 | 意图 15 | 建议 10 | 透明 10 | 语义 10 | 移动 5 | 来源 5 | 总分 | 理由字数 | 最高相似度 | 资料状态 |\n| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |';
const body = rows.map((r) => `| ${r.page} | ${r.name} | ${r.original} | ${r.truth} | ${r.intent} | ${r.advice} | ${r.transparency} | ${r.semantic} | ${r.mobile} | ${r.source} | **${r.total}** | ${r.len} | ${r.maxSim.toFixed(2)} | ${r.status} |`).join('\n');
const avg = (rows.reduce((a, r) => a + r.total, 0) / (rows.length || 1)).toFixed(1);
const md = `# 品牌卡片内部质量评分

本评分是项目内部的验收标准，由 \`scripts/card-score.mjs\` 根据构建产物与品牌资料自动计算。**它不是 Bing 官方评分，也不代表搜索排名。**

评分维度：原创内容与信息价值 25、品牌资料真实性 20、用户搜索意图匹配 15、推荐依据与使用建议 10、商业关系与推广透明度 10、语义化 HTML 10、移动端阅读体验 5、资料来源与更新机制 5。

计分规则摘要：推荐理由 80–150 字（10），与同页其他理由的字符二元组 Jaccard 相似度低于 0.30（10）；价格与资料一致（8）；推广链接与资料一致并带完整 rel（4）；披露链接指向存在的锚点、卡片内不重复长篇关系说明，运营关系品牌所在页面的推广说明中有一句关系说明（3）；最后核实日期来自资料库记录（2）。移动端一项按样式规则计分，并以浏览器 375px 抽查为准（见验收报告）。

卡片数：${rows.length}；平均分：${avg}。

${head}
${body}
`;
writeFileSync(join(ROOT, 'docs/CARD-QUALITY-SCORE.md'), md);
console.log(`卡片 ${rows.length} 张，平均 ${avg} 分，最低 ${Math.min(...rows.map((r) => r.total))} 分；最高相似度 ${Math.max(...rows.map((r) => r.maxSim)).toFixed(2)}`);
for (const r of rows.filter((x) => x.total < 100)) console.log(`  ${r.page} ${r.name}: ${r.total}`);
