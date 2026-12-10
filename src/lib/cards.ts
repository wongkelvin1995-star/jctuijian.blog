// 品牌卡片的统一数据结构。所有字段都由品牌资料计算，不使用构建日期。
import { type Brand, entryMonthPlan, smallYearPlan, trafficText, fmt } from './brands';
import { CARD_COPY, DATA_ISSUES, type CardCopy } from '../data/brand-cards';
import { relationOf, type Relation } from '../data/disclosure';

export type VerifyStatus = '已核实' | '部分资料已核实' | '待进一步核实';

export type CardData = {
  brand: Brand;
  copy: CardCopy | null;
  entry: string;           // 最低月付及流量
  smallYear: string | null; // 年付小包
  nodes: string;
  line: string;
  multiplier: string;
  features: string[];
  status: VerifyStatus;
  statusReasons: string[];
  verifiedAt: string | null; // 资料库记录的核对日期
  source: string;
  relation: Relation | undefined;
};

/** 从资料库的 verifiedNote 中读取真实核对日期；没有记录则返回 null（不使用构建日期） */
export const verifiedDate = (b: Brand) => b.verifiedNote.match(/(\d{4}-\d{2}-\d{2}) 核对/)?.[1] ?? null;

/** 核心资料：缺少或互相矛盾时才降低核实状态 */
const CORE_FIELDS: [keyof Brand, string][] = [
  ['lineType', '线路类型'],
  ['protocol', '支持协议'],
  ['multiplier', '流量倍率'],
  ['platforms', '支持系统'],
  ['clashImport', '第三方客户端导入政策'],
  ['payment', '付款方式'],
  ['support', '客服渠道'],
  ['refund', '售后（退款）政策'],
];

const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 86400000);

/**
 * 核实状态规则（公开在 /methodology/#verify-status）：
 * - 待进一步核实：没有套餐价格，或没有任何节点资料，或资料库没有核对日期记录；
 * - 部分资料已核实：核心资料缺少（见 CORE_FIELDS、确切节点数、各地区节点数），倍率只覆盖部分套餐，
 *   或核心资料在资料库内部互相矛盾（DATA_ISSUES）；
 * - 已核实：核心资料齐全且一致，并有资料库核对日期。
 * 不影响状态的非核心事项（只作补充说明）：节点数的出处说明、没有测速记录或测速较旧、优惠码有效期、LOGO、官网首页地址。
 * “已核实”指资料库记录与本站交叉核对一致，不是第三方安全认证，也不是搜索引擎认证；线路与 IP 为品牌说明，本站未独立测试。
 */
export const verifyStatus = (b: Brand): { status: VerifyStatus; reasons: string[]; notes: string[] } => {
  const date = verifiedDate(b);
  const notes: string[] = [];
  if (!b.tests.length) notes.push('暂无测速或检测记录');
  else if (date) {
    const latest = b.tests.map((t) => t.date.slice(0, 10)).sort().reverse()[0];
    if (daysBetween(latest, date) > 30) notes.push(`最近一次测速记录为 ${latest}，超过 30 天`);
  }
  const missing: string[] = [];
  if (!b.plans.length) missing.push('缺少套餐价格');
  if (b.nodeTotal == null && !b.regions.some((r) => r.nodes != null) && !/\d+\+/.test(b.nodeCountNote ?? '')) missing.push('没有节点资料');
  if (!date) missing.push('没有核对日期记录');
  if (missing.length) return { status: '待进一步核实', reasons: missing, notes };
  const r: string[] = [];
  if (b.nodeTotal == null) r.push(`节点数只有约数（${b.nodeCountNote?.match(/\d+\+/)?.[0] ?? '未给出确切数量'}）`);
  const noCount = b.regions.filter((x) => x.nodes == null).map((x) => x.name);
  if (noCount.length) r.push(`${noCount.length} 个地区未给出节点数（${noCount.slice(0, 4).join('、')}${noCount.length > 4 ? '等' : ''}）`);
  for (const [k, n] of CORE_FIELDS) if (b[k] == null || b[k] === '') r.push(`${n}资料库未列出`);
  if (b.multiplier && /未列|仅/.test(b.multiplier)) r.push(`倍率只覆盖部分套餐（${b.multiplier}）`);
  for (const i of DATA_ISSUES[b.slug] ?? []) r.push(`资料库内部不一致：${i}`);
  return { status: r.length ? '部分资料已核实' : '已核实', reasons: r, notes };
};

export const cardData = (b: Brand): CardData => {
  const e = entryMonthPlan(b);
  const y = smallYearPlan(b);
  const { status, reasons } = verifyStatus(b);
  return {
    brand: b,
    copy: CARD_COPY[b.slug] ?? null,
    entry: e ? `${fmt(e.prices.month)}/月（${e.name}，${e.trafficGB} ${trafficText(e)}）` : '资料库未列出月付',
    smallYear: y ? `${fmt(y.prices.year)}/年（${y.name}，${y.trafficGB} ${trafficText(y)}）` : null,
    nodes: b.nodeTotal != null ? `${b.nodeTotal} 个，${b.regions.length} 个地区` : `未给出确切数量，${b.regions.length} 个地区`,
    line: b.lineType ?? '资料库未列出',
    multiplier: b.multiplier ?? '资料库未列出',
    features: b.strengths.slice(0, 3),
    status,
    statusReasons: reasons,
    verifiedAt: verifiedDate(b),
    source: `《机场资料库（34 家）》第 ${b.sourceLines} 行；测试 / 检测记录 ${b.tests.length} 条`,
    relation: relationOf(b.slug),
  };
};
