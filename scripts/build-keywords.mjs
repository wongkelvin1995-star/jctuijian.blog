#!/usr/bin/env node
// 生成 docs/SEO-KEYWORD-MAP.csv 与 .md：500 个关键词（SSS 1 / SS 19 / S 50 / A 150 / B 280）。
// 不包含搜索量、难度或趋势：本项目没有可靠的关键词数据来源，不作估算。
// 发布状态根据 dist/ 中是否存在目标页面判断（先运行 npm run build）。
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const top = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-top.json'), 'utf8'));
const extra = JSON.parse(readFileSync(join(ROOT, 'src/data/brands-extra.json'), 'utf8'));
const brands = [...top, ...extra];
const CL = ['', '综合机场推荐', '机场品牌排行榜', '品牌百科及详细档案', '机场套餐及价格研究', '网络稳定性及线路研究', '机场节点及测速资料', 'IP 质量及设备兼容性', '机场选购知识及风险观察', '机场资讯及服务变化', '机场推荐年鉴及历史研究'];

// 目标页面：类型、建议 Title、建议 H1、所需资料
const P = {
  '/': ['首页', '机场推荐 - 机场推荐年鉴、优质机场排行榜与品牌测评指南', '机场推荐', '全部品牌资料、编辑顺序、披露'],
  '/ranking/': ['排行榜', '机场排行榜：12 家机场品牌编辑推荐与资料排序', '机场排行榜', '编辑顺序、评分模型、价格资料'],
  '/brands/': ['品牌目录', '机场品牌大全：34 家机场品牌资料目录', '机场品牌大全', '34 家品牌基础资料'],
  '/almanac/': ['年鉴', '机场推荐年鉴档案：十大年鉴研究系统与历史快照', '机场推荐年鉴档案', '按日期保存的资料快照'],
  '/almanac/2026/': ['年鉴详情', '2026 年机场推荐年鉴基准档案', '2026 年机场推荐年鉴基准档案', '2026-12-09 快照'],
  '/stable/': ['专题', '稳定机场推荐', '稳定机场推荐', '线路类型、多时段测速（缺）'],
  '/value/': ['专题', '性价比机场推荐', '性价比机场推荐', '价格、流量、每 GB 成本'],
  '/cheap/': ['专题', '便宜机场推荐', '便宜机场推荐', '入门价格、小流量套餐'],
  '/best/': ['专题', '好用的机场推荐：按场景选择', '好用的机场推荐', '场景、客户端、地区'],
  '/native-ip/': ['专题', '原生 IP 机场推荐', '原生 IP 机场资料', 'IP 宣称与 IP 检测记录'],
  '/pricing/': ['价格库', '机场套餐价格库', '机场套餐价格库', '全部套餐价格'],
  '/speedtest/': ['测速资料', '机场测速资料', '机场测速资料', '测速截图与记录'],
  '/nodes/': ['资料页', '机场节点资料', '机场节点资料', '节点地区与数量'],
  '/network/': ['资料页', '机场线路资料', '机场线路资料', '线路与协议资料'],
  '/reviews/': ['评测状态', '机场测评状态', '机场测评状态', '自有测试（缺）'],
  '/compare/': ['对比', '机场品牌对比', '机场品牌对比', '同档套餐资料'],
  '/guides/': ['栏目', '机场选购指南', '机场选购指南', '选购步骤'],
  '/wiki/': ['栏目', '机场知识百科', '机场知识百科', '术语定义'],
  '/clients/': ['栏目', '机场客户端与设备兼容', '机场客户端与设备兼容', '设备与客户端资料'],
  '/news/': ['栏目', '机场资讯', '机场资讯', '优惠与服务变化记录'],
  '/risk/': ['栏目', '机场风险观察', '机场风险观察', '可核实的事件记录（缺）'],
  '/faq/': ['FAQ', '机场推荐常见问题', '机场推荐常见问题', 'FAQ'],
};
const A = (slug) => `/articles/${slug}/`;
const ART = {
  'how-to-choose-jichang': ['文章', '机场推荐：如何选择适合自己的机场服务', '选购步骤'],
  'how-to-read-jichang-ranking': ['文章', '怎样看机场排行榜', '排行榜方法'],
  'judge-recommendation-credibility': ['文章', '怎样判断机场推荐是否可信', '披露与证据'],
  'value-cost-per-gb': ['文章', '机场性价比怎么算：每 GB 成本', '价格资料'],
  'monthly-vs-yearly': ['文章', '机场月付还是年付', '周期价格'],
  'traffic-plan-comparison': ['文章', '机场流量套餐怎么选', '流量与重置规则'],
  'read-speedtest-latency': ['文章', '怎样看机场测速与延迟截图', '测速资料'],
  'time-of-day-network': ['文章', '机场不同时段网络表现', '分时段测速'],
  'iepl-iplc-transit-basics': ['文章', 'IEPL、IPLC 与中转线路的区别', '线路资料'],
  'node-count-quality': ['文章', '机场节点数量与质量', '节点资料'],
  'native-ip-basics': ['文章', '原生 IP 是什么', 'IP 资料'],
  'client-compatibility': ['文章', '机场客户端兼容性', '客户端资料'],
  'editorial-standard-research-method': ['文章', '机场推荐年鉴的编辑标准与研究方法', '方法说明'],
};
for (const [s, [t, ti, d]] of Object.entries(ART)) P[A(s)] = [t, ti, ti, d];

const rows = [];
const add = (kw, tier, intent, cluster, url, prio) => rows.push({ kw, tier, intent, cluster, url, prio });

// SSS
add('机场推荐', 'SSS', '商业调查', 1, '/', 'P0');
// SS（TASK 013 指定）
[
  ['机场推荐年鉴', '导航', 10, '/'], ['机场排行榜', '商业调查', 2, '/ranking/'], ['机场排名', '商业调查', 2, '/ranking/'],
  ['稳定机场推荐', '商业调查', 5, '/stable/'], ['性价比机场推荐', '商业调查', 4, '/value/'], ['便宜机场推荐', '商业调查', 4, '/cheap/'],
  ['好用的机场', '商业调查', 1, '/best/'], ['优质机场推荐', '商业调查', 1, '/'], ['机场品牌', '信息', 3, '/brands/'],
  ['机场大全', '信息', 3, '/brands/'], ['机场评测', '商业调查', 2, '/reviews/'], ['机场测评', '商业调查', 2, '/reviews/'],
  ['机场测速', '信息', 6, '/speedtest/'], ['机场节点', '信息', 6, '/nodes/'], ['机场套餐', '商业调查', 4, '/pricing/'],
  ['机场价格对比', '商业调查', 4, '/pricing/'], ['原生IP机场推荐', '商业调查', 7, '/native-ip/'], ['机场选购指南', '信息', 8, '/guides/'],
  ['机场最新资讯', '信息', 9, '/news/'],
].forEach(([k, i, c, u]) => add(k, 'SS', i, c, u, 'P0'));
// S 50
[
  ['机场推荐排行榜', 2, '/ranking/'], ['机场品牌推荐', 1, '/'], ['机场品牌排行', 2, '/ranking/'], ['机场品牌目录', 3, '/brands/'], ['机场品牌资料', 3, '/brands/'],
  ['机场品牌对比', 2, '/compare/'], ['机场套餐价格', 4, '/pricing/'], ['机场年付价格', 4, A('monthly-vs-yearly')], ['机场月付价格', 4, '/pricing/'], ['机场年付折月价', 4, '/pricing/'],
  ['机场每GB价格', 4, A('value-cost-per-gb')], ['机场流量套餐', 4, A('traffic-plan-comparison')], ['不限时流量机场', 4, '/cheap/'], ['机场优惠码', 9, '/news/'], ['机场节点地区', 6, '/nodes/'],
  ['机场节点数量', 6, A('node-count-quality')], ['香港节点机场', 6, '/nodes/'], ['日本节点机场', 6, '/nodes/'], ['美国节点机场', 6, '/nodes/'], ['新加坡节点机场', 6, '/nodes/'],
  ['台湾节点机场', 6, '/nodes/'], ['机场网络线路', 5, '/network/'], ['IEPL专线机场', 5, A('iepl-iplc-transit-basics')], ['IPLC专线机场', 5, A('iepl-iplc-transit-basics')], ['中转机场', 5, '/network/'],
  ['机场稳定性', 5, '/stable/'], ['机场晚高峰', 5, A('time-of-day-network')], ['机场延迟', 6, A('read-speedtest-latency')], ['机场测速截图', 6, '/speedtest/'], ['机场速度测试', 6, '/speedtest/'],
  ['机场IP质量', 7, '/native-ip/'], ['原生IP机场', 7, '/native-ip/'], ['机场解锁流媒体', 7, '/best/'], ['机场AI工具', 7, '/best/'], ['机场客户端', 7, '/clients/'],
  ['Clash机场', 7, '/clients/'], ['机场设备兼容', 7, '/clients/'], ['机场协议', 5, '/network/'], ['机场退款政策', 8, '/risk/'], ['机场售后', 8, '/risk/'],
  ['机场风险', 8, '/risk/'], ['机场跑路', 8, '/risk/'], ['机场选择方法', 8, A('how-to-choose-jichang')], ['机场知识', 8, '/wiki/'], ['机场常见问题', 8, '/faq/'],
  ['机场资讯', 9, '/news/'], ['机场年鉴', 10, '/almanac/'], ['机场历史价格', 10, '/almanac/'], ['机场品牌历史', 10, '/almanac/2026/'], ['机场评分标准', 2, A('how-to-read-jichang-ranking')],
].forEach(([k, c, u]) => add(k, 'S', c === 1 || c === 2 ? '商业调查' : '信息', c, u, 'P1'));
// A 150
const a = (list, c, u, intent = '信息') => list.forEach((k) => add(k, 'A', intent, c, u, 'P2'));
a(['怎么选机场', '新手怎么选机场', '机场选购注意事项', '买机场前要看什么', '第一次买机场', '机场怎么买', '机场选哪个好', '适合新手的机场', '机场入门指南', '机场购买步骤', '机场试用', '机场月付试用', '机场选择标准', '个人用户怎么选机场', '机场推荐靠谱吗'], 8, A('how-to-choose-jichang'));
a(['机场排行榜怎么看', '机场排名可信吗', '机场排行榜依据', '机场推荐顺序', '机场评分怎么算', '机场排行榜标准', '编辑推荐机场', '机场排行榜更新'], 2, A('how-to-read-jichang-ranking'));
a(['机场推荐可信吗', '机场推荐返利', '机场推广链接', '机场推荐广告', '怎么识别机场软文', '机场测评可信度', '机场推荐利益关系', '机场推荐披露'], 8, A('judge-recommendation-credibility'));
a(['机场性价比怎么算', '机场每GB成本', '机场流量单价', '最便宜的机场流量', '机场性价比排行', '大流量机场', '机场流量价格对比', '高性价比机场套餐', '机场价格怎么比较', '机场流量够用吗'], 4, A('value-cost-per-gb'));
a(['机场月付还是年付', '机场年付划算吗', '机场季付', '机场半年付', '机场三年付', '机场长期套餐', '机场年付折扣', '机场周期折扣'], 4, A('monthly-vs-yearly'));
a(['机场流量怎么选', '机场每月流量多少够', '机场流量重置', '30天重置机场', '机场流量包', '一次性流量机场', '机场小流量套餐', '机场流量倍率'], 4, A('traffic-plan-comparison'));
a(['机场测速怎么看', '机场延迟多少正常', '机场ping值', '机场延迟截图', '机场超时节点', '机场测速工具', '机场速度慢怎么办', '机场测速方法'], 6, A('read-speedtest-latency'));
a(['机场晚高峰慢', '机场不同时段速度', '机场高峰期延迟', '机场夜间速度', '机场白天速度', '机场时段差异'], 5, A('time-of-day-network'));
a(['IEPL是什么', 'IPLC是什么', 'IEPL和IPLC区别', '专线机场和中转机场区别', 'BGP中转是什么', '机场直连', '机场专线优势', '机场线路怎么选', '机场线路类型', '专线机场推荐'], 5, A('iepl-iplc-transit-basics'));
a(['机场节点越多越好吗', '机场节点数量重要吗', '机场节点质量', '机场节点怎么选', '机场节点地区怎么选', '机场节点不可用', '机场节点分布'], 6, A('node-count-quality'));
a(['原生IP是什么', '原生IP和广播IP', '住宅IP机场', '独享IP机场', '机场IP纯净度', '机场IP检测', '机场解锁Netflix', '机场ChatGPT可用', '机场IP被封', '机场IP属性'], 7, A('native-ip-basics'));
a(['机场客户端推荐', 'Clash怎么导入订阅', 'Shadowrocket机场', 'iOS机场客户端', '安卓机场客户端', 'Windows机场客户端', 'Mac机场客户端', '机场订阅链接', '机场订阅导入', '机场多设备使用'], 7, A('client-compatibility'));
a(['机场推荐年鉴是什么', '机场资料怎么核实', '机场资料来源', '机场品牌宣称', '机场研究方法', '机场年鉴记录'], 10, A('editorial-standard-research-method'));
a(['机场跑路怎么办', '机场跑路风险', '机场退款', '机场停运', '机场长期套餐风险', '机场付款方式', '机场客服', '机场售后服务', '机场被骗', '机场安全吗'], 8, '/risk/');
a(['机场术语', '机场倍率是什么', '机场订阅是什么', '机场节点是什么', '什么是机场'], 8, '/wiki/');
a(['机场价格表', '机场套餐对比表', '机场价格筛选', '机场入门价格', '机场最低价格'], 4, '/pricing/', '商业调查');
a(['机场品牌对比哪个好', '同价位机场对比', '机场套餐横向对比', '机场品牌差异', '大流量机场对比'], 2, '/compare/', '商业调查');
a(['机场2026年鉴', '机场价格变化', '机场节点变化', '机场品牌变化'], 10, '/almanac/2026/');
a(['机场优惠活动', '机场折扣码', '机场新用户优惠'], 9, '/news/', '商业调查');
a(['看视频用什么机场', '游戏用什么机场', '跨境办公机场', '海外影音机场'], 1, '/best/', '商业调查');
// B 280：品牌词
const T = top.map((b) => b.slug);
const lbl = (b) => b.displayName || b.name;
const burl = (b) => (T.includes(b.slug) ? `/brands/${b.slug}/` : `/brands/#brand-${b.slug}`);
for (const b of brands) {
  const n = b.name;
  [[n, '导航'], [`${n}机场`, '导航'], [`${n}怎么样`, '商业调查'], [`${n}价格`, '商业调查'], [`${n}套餐`, '商业调查'], [`${n}节点`, '信息'], [`${n}优惠码`, '交易'], [`${n}评价`, '商业调查']]
    .forEach(([k, i]) => add(k, 'B', i, 3, burl(b), T.includes(b.slug) ? 'P2' : 'P3'));
}
[['奈飞机场推荐', 7, '/best/'], ['ChatGPT机场推荐', 7, '/best/'], ['游戏加速机场推荐', 1, '/best/'], ['iOS机场推荐', 7, '/clients/'], ['安卓机场推荐', 7, '/clients/'], ['Windows机场推荐', 7, '/clients/'], ['Mac机场推荐', 7, '/clients/'], ['Clash机场推荐', 7, '/clients/']]
  .forEach(([k, c, u]) => add(k, 'B', '商业调查', c, u, 'P3'));

// 校验
const want = { SSS: 1, SS: 19, S: 50, A: 150, B: 280 };
const cnt = rows.reduce((m, r) => ((m[r.tier] = (m[r.tier] || 0) + 1), m), {});
const dupes = rows.map((r) => r.kw.toLowerCase()).filter((k, i, arr) => arr.indexOf(k) !== i);
const errs = Object.entries(want).filter(([t, n]) => cnt[t] !== n).map(([t, n]) => `${t}: ${cnt[t] || 0}/${n}`);
if (dupes.length) errs.push('重复关键词：' + dupes.join('、'));
if (errs.length) { console.error('关键词数量不符：\n' + errs.join('\n')); process.exit(1); }

const dist = join(ROOT, 'dist');
const status = (u) => {
  const path = u.split('#')[0];
  if (!existsSync(dist)) return '未检查';
  return existsSync(join(dist, path, 'index.html')) ? (u.includes('#') ? '已发布（目录内条目）' : '已发布') : '规划中';
};
const meta = (u) => { const base = u.split('#')[0]; const p = P[base] || ['品牌页', '', '', '品牌资料']; return p; };
const out = rows.map((r) => {
  const [type, title, h1, need] = meta(r.url);
  const isBrand = r.url.startsWith('/brands/') && r.url !== '/brands/';
  const b = isBrand ? brands.find((x) => r.url.includes(x.slug)) : null;
  return {
    关键词: r.kw, 等级: r.tier, 搜索意图: r.intent, 主题集群: `${r.cluster}. ${CL[r.cluster]}`, 目标URL: r.url,
    页面类型: b ? (T.includes(b.slug) ? '品牌详情页' : '品牌目录条目') : type,
    建议Title: b ? `${lbl(b)}怎么样：套餐价格、节点地区与资料整理｜机场推荐年鉴` : title,
    建议H1: b ? `${lbl(b)}品牌资料` : h1,
    优先级: r.prio, 所需资料: b ? '品牌套餐、节点、线路、售后资料（资料库已有）；测速资料视品牌而定' : need, 发布状态: status(r.url),
  };
});
const cols = Object.keys(out[0]);
const esc = (v) => (/[",\n]/.test(v) ? `"${String(v).replace(/"/g, '""')}"` : v);
mkdirSync(join(ROOT, 'docs'), { recursive: true });
writeFileSync(join(ROOT, 'docs/SEO-KEYWORD-MAP.csv'), '﻿' + [cols.join(','), ...out.map((o) => cols.map((c) => esc(o[c])).join(','))].join('\n'));

const byUrl = {};
for (const o of out) (byUrl[o.目标URL.split('#')[0]] ??= []).push(o.关键词);
const md = [
  '# SEO 关键词地图', '',
  `生成脚本：\`npm run keywords\`。共 ${out.length} 个关键词：SSS ${cnt.SSS}、SS ${cnt.SS}、S ${cnt.S}、A ${cnt.A}、B ${cnt.B}。`, '',
  '- **不含搜索量、难度与趋势**：本项目没有可靠的关键词工具数据，不作估算。上线后应以 Bing Webmaster Tools 的“搜索表现”与“关键词研究”数据复核等级。',
  '- 500 个关键词不等于 500 个页面：相近意图归并到同一个承接页，避免站内竞争。',
  `- 发布状态按 dist/ 中是否存在目标页面判断：已发布 ${out.filter((o) => o.发布状态.startsWith('已发布')).length}，规划中 ${out.filter((o) => o.发布状态 === '规划中').length}。`,
  '- B 级中 22 家目录品牌的关键词暂由 /brands/ 目录条目承接，独立品牌页在编辑分析完成后建立。', '',
  '## 承接页面与关键词归并', '', '| 目标页面 | 关键词数 | 关键词（前 8 个） |', '| --- | --- | --- |',
  ...Object.entries(byUrl).sort((x, y) => y[1].length - x[1].length).map(([u, ks]) => `| ${u} | ${ks.length} | ${ks.slice(0, 8).join('、')} |`), '',
  '## 完整列表', '', `| ${cols.join(' | ')} |`, `| ${cols.map(() => '---').join(' | ')} |`,
  ...out.map((o) => `| ${cols.map((c) => String(o[c]).replace(/\|/g, '\\|')).join(' | ')} |`), '',
];
writeFileSync(join(ROOT, 'docs/SEO-KEYWORD-MAP.md'), md.join('\n'));
console.log(`已生成 ${out.length} 个关键词：`, cnt);
