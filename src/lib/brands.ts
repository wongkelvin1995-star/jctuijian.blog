import top from '../data/brands-top.json';
import extra from '../data/brands-extra.json';

export type Prices = {
  month: number | null; quarter: number | null; half: number | null; year: number | null;
  biennial: number | null; triennial: number | null; once: number | null;
};
export type Plan = {
  group: string; name: string; trafficGB: number | null;
  trafficUnit: 'month' | '30days' | 'once' | 'year' | null | string;
  prices: Prices; note: string | null;
};
export type TestRecord = {
  label: string; date: string | null; time: string | null; kind: string; source: string; summary: string; image?: string;
};
export type Brand = {
  libraryRank: number; slug: string; name: string; displayName?: string; nameEn: string | null; founded: string | null;
  affiliateUrl: string; sourceLines: string; verifiedNote: string; summary: string;
  positioning: string | null; regions: { name: string; nodes: number | null }[]; nodeTotal: number | null;
  nodeCountNote: string | null; lineType: string | null; protocol: string | null; multiplier: string | null;
  devices: string | null; platforms: string | null; clashImport: string | null; subscriptionNote: string | null;
  plans: Plan[]; discountRule: string | null; trafficRules: string[]; streaming: string | null; ai: string | null;
  coupon: { code: string | null; discount: string | null; applies: string | null; excludes: string | null };
  support: string | null; supportHours: string | null; refund: string | null; trial: string | null; payment: string | null;
  strengths: string[]; audiences: string[]; tests: TestRecord[];
  editorial?: { why: string; limits: string[]; notFor: string };
};

/** 编辑指定的展示顺序（TASK 008），不是性能排名 */
export const TOP12_ORDER = [
  'lingdongyun', 'muguang', 'weifeng', 'feimaoyun', 'dalaoyun', 'flyv',
  'langwang', 'yinxingren', 'tiziyun', 'wuyou', 'firefly', 'quanqiuyun',
];

const topBrands = (top as Brand[]).slice().sort((a, b) => TOP12_ORDER.indexOf(a.slug) - TOP12_ORDER.indexOf(b.slug));
const extraBrands = (extra as Brand[]).slice().sort((a, b) => a.libraryRank - b.libraryRank);

export const top12: Brand[] = topBrands;
export const others: Brand[] = extraBrands;
export const allBrands: Brand[] = [...topBrands, ...extraBrands];

/** 只有前 12 家有编辑撰写的独立分析，才生成独立详情页 */
export const hasDetailPage = (b: Brand) => TOP12_ORDER.includes(b.slug);
export const brandUrl = (b: Brand) => (hasDetailPage(b) ? `/brands/${b.slug}/` : `/brands/#brand-${b.slug}`);
export const label = (b: Brand) => b.displayName ?? b.name;

export const fmt = (n: number | null | undefined, digits = 2) => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  const r = Math.round(n * 10 ** digits) / 10 ** digits;
  return `¥${r}`;
};
export const num = (n: number | null | undefined, digits = 2) => {
  if (n === null || n === undefined || Number.isNaN(n)) return '—';
  return String(Math.round(n * 10 ** digits) / 10 ** digits);
};

const PERIODIC = (p: Plan) => p.trafficUnit === 'month' || p.trafficUnit === '30days';

/** 年付折合月价 = 年付总价 ÷ 12 */
export const yearPerMonth = (p: Plan) => (p.prices.year != null ? p.prices.year / 12 : null);

/** 月付每 GB 成本 = 月付价 ÷ 当月流量（仅按月/按 30 天重置的套餐） */
export const monthPerGB = (p: Plan) =>
  PERIODIC(p) && p.prices.month != null && p.trafficGB ? p.prices.month / p.trafficGB : null;

/** 年付每 GB 成本 = 年付价 ÷（每期流量 × 12 期）；按 30 天刷新的套餐同样按 12 期计算，偏保守 */
export const yearPerGB = (p: Plan) =>
  PERIODIC(p) && p.prices.year != null && p.trafficGB ? p.prices.year / (p.trafficGB * 12) : null;

/** 不限时流量包每 GB 成本 = 总价 ÷ 总流量 */
export const oncePerGB = (p: Plan) =>
  p.trafficUnit === 'once' && p.prices.once != null && p.trafficGB ? p.prices.once / p.trafficGB : null;

export const periodicPlans = (b: Brand) => b.plans.filter((p) => p.group.includes('周期') && PERIODIC(p));

export const entryMonthPlan = (b: Brand) => {
  const ps = periodicPlans(b).filter((p) => p.prices.month != null);
  return ps.sort((x, y) => (x.prices.month! - y.prices.month!))[0] ?? null;
};
export const entryYearPlan = (b: Brand) => {
  const ps = periodicPlans(b).filter((p) => p.prices.year != null);
  return ps.sort((x, y) => (x.prices.year! - y.prices.year!))[0] ?? null;
};
export const smallYearPlan = (b: Brand) =>
  b.plans.filter((p) => p.group.includes('年付') && p.prices.year != null).sort((x, y) => x.prices.year! - y.prices.year!)[0] ?? null;
export const maxMonthlyTraffic = (b: Brand) =>
  Math.max(0, ...periodicPlans(b).map((p) => p.trafficGB ?? 0)) || null;

export const unitText = (u: Plan['trafficUnit']) =>
  u === 'month' ? 'GB/月' : u === '30days' ? 'GB/30 天' : u === 'once' ? 'GB（不限时）' : u === 'year' ? 'GB/年' : 'GB';

/** 流量单位文字，按套餐判断：一次性流量包若资料写明有效期（如环球云“有效期 365 天”），不得显示为“不限时” */
/** 节点合计：有确切数字用确切数字；只有约数（如“共 50+ 个节点”）时显示约数，不用各地区之和代替 */
export const nodeTotalText = (b: Brand) => (b.nodeTotal != null ? String(b.nodeTotal) : b.nodeCountNote?.match(/\d+\+/)?.[0] ?? null);
export const onceValidDays =(p: Plan) => (p.trafficUnit === 'once' ? Number(p.group.match(/有效期\s*(\d+)\s*天/)?.[1]) || null : null);
export const trafficText = (p: Plan) => {
  const d = onceValidDays(p);
  return d ? `GB（一次性，有效期 ${d} 天）` : unitText(p.trafficUnit);
};

export const regionNames =(b: Brand) => b.regions.map((r) => r.name);
export const hasRegion = (b: Brand, name: string) => b.regions.some((r) => r.name === name);

/** 品牌宣称原生 / 住宅 IP 的文本线索（仅作“品牌宣称”展示） */
export const ipClaim = (b: Brand) => {
  const text = [b.streaming, b.positioning, b.summary, ...b.strengths, ...b.plans.map((p) => `${p.name} ${p.note ?? ''}`)].join(' ');
  const hits: string[] = [];
  if (/原生 ?IP/.test(text)) hits.push('原生 IP');
  if (/住宅 ?IP|家宽/.test(text)) hits.push('住宅 / 家宽 IP');
  if (/独享|独立公网|专属公网/.test(text)) hits.push('独享 / 独立 IP 定制');
  return hits;
};

export const lineFamily = (b: Brand) => {
  const t = b.lineType ?? '';
  const f: string[] = [];
  if (/IEPL/.test(t)) f.push('IEPL');
  if (/IPLC/.test(t)) f.push('IPLC');
  if (/BGP/.test(t)) f.push('BGP 优化');
  if (/中转/.test(t)) f.push('中转');
  if (/直连/.test(t)) f.push('直连');
  return f.length ? f : ['未注明'];
};
