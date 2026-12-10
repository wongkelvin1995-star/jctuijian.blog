// 资料评分（评分细则 v1，2026-12-10 起施行）。
// 只计算能由品牌公开资料逐项核对的 4 个维度（共 45 分）；网络稳定性、节点及线路质量、服务可靠性
// 需要测试或运营记录，资料不足，不计分、不估分。分数全部由本文件的规则计算，不做人工调整，
// 不输出 AggregateRating / Review 结构化数据。本文件不依赖其他模块，便于脚本独立复核。
import type { Brand, Plan } from './brands';

export const SCORE_RULES_VERSION = 'v1（2026-12-10）';

export type Item = { name: string; max: number; got: number; why: string };
export type DimScore = { id: string; name: string; max: number; got: number; items: Item[] };
export type BrandScore = { slug: string; total: number; max: number; dims: DimScore[] };

/** 资料不足、不计分的维度（与研究方法页的七维模型对应） */
export const UNSCORED = [
  { id: 'stability', name: '网络稳定性', weight: 25, reason: '需要同一品牌多时段、多天的连接记录，本站尚无自有测试' },
  { id: 'nodes', name: '节点及线路质量', weight: 20, reason: '节点数与线路类型只是品牌宣称，线路质量需要统一环境下的延迟与速度测试' },
  { id: 'reliability', name: '服务可靠性', weight: 10, reason: '需要服务公告、故障与处理记录，目前只有成立时间' },
];

const PERIODIC = (p: Plan) => p.group.includes('周期') && (p.trafficUnit === 'month' || p.trafficUnit === '30days');
const r3 = (n: number) => Math.round(n * 1000) / 1000;
const tier = (v: number, steps: [number, number][], rest: number) => {
  for (const [lim, pts] of steps) if (v <= lim) return pts;
  return rest;
};

function value(b: Brand): DimScore {
  const per = b.plans.filter(PERIODIC);
  const m = per.filter((p) => p.prices.month != null && p.trafficGB).map((p) => r3(p.prices.month! / p.trafficGB!));
  const y = per.filter((p) => p.prices.year != null && p.trafficGB).map((p) => r3(p.prices.year! / (p.trafficGB! * 12)));
  const entry = per.filter((p) => p.prices.month != null).map((p) => p.prices.month!);
  const bestM = m.length ? Math.min(...m) : null;
  const bestY = y.length ? Math.min(...y) : null;
  const minEntry = entry.length ? Math.min(...entry) : null;
  const hasSmall = b.plans.some((p) => p.group.includes('年付') && p.prices.year != null);
  const hasOnce = b.plans.some((p) => p.trafficUnit === 'once' && p.prices.once != null);
  const items: Item[] = [
    { name: '月付每 GB 最低成本', max: 8, got: bestM == null ? 0 : tier(bestM, [[0.08, 8], [0.11, 7], [0.12, 6], [0.14, 5], [0.16, 4]], 3), why: bestM == null ? '无月付价格' : `¥${bestM}/GB` },
    { name: '年付每 GB 最低成本', max: 6, got: bestY == null ? 0 : tier(bestY, [[0.07, 6], [0.09, 5], [0.1, 4], [0.12, 3]], 2), why: bestY == null ? '资料未列周期套餐年付价' : `¥${bestY}/GB` },
    { name: '入门月付门槛', max: 3, got: minEntry == null ? 0 : tier(minEntry, [[20, 3], [25, 2]], 1), why: minEntry == null ? '无月付价格' : `¥${minEntry}` },
    { name: '计费方式', max: 3, got: (bestY != null ? 1 : 0) + (hasSmall ? 1 : 0) + (hasOnce ? 1 : 0), why: [bestY != null && '周期年付', hasSmall && '年付小包', hasOnce && '不限时流量包'].filter(Boolean).join('、') || '仅月付' },
  ];
  return { id: 'value', name: '套餐性价比', max: 20, got: sum(items), items };
}

function clients(b: Brand): DimScore {
  const t = b.platforms ?? '';
  const main = ['Windows', 'macOS', 'iOS', 'Android'].filter((s) => t.includes(s));
  const extra = [/Linux/.test(t) && 'Linux', /路由器|软路由/.test(t) && '路由器', /电视/.test(t) && '电视盒子'].filter(Boolean) as string[];
  const iosDirect = t.includes('iOS') && !/iOS[^，、；]*(Nextin|联系客服)/.test(t);
  const clash = /支持/.test(b.clashImport ?? '') && !/联系|咨询/.test(b.clashImport ?? '');
  const items: Item[] = [
    { name: '主流系统', max: 4, got: main.length, why: main.join('、') || '资料未列' },
    { name: '其他系统与设备', max: 2, got: Math.min(2, extra.length), why: extra.join('、') || '未列' },
    { name: 'iOS 使用方式', max: 2, got: iosDirect ? 2 : t.includes('iOS') ? 1 : 0, why: !t.includes('iOS') ? '未列 iOS' : iosDirect ? '直接列出 iOS 支持' : '需通过第三方客户端或联系客服' },
    { name: '第三方客户端导入', max: 2, got: clash ? 2 : b.clashImport ? 1 : 0, why: b.clashImport ?? '资料未列' },
  ];
  return { id: 'clients', name: '客户端兼容性', max: 10, got: sum(items), items };
}

function support(b: Brand): DimScore {
  const s = b.support ?? '';
  const ch = [/在线客服|Crisp|客服专线|真人/.test(s) && '在线客服', /工单/.test(s) && '工单', /Telegram|交流群|@/.test(s) && 'Telegram / 群组'].filter(Boolean) as string[];
  const h = b.supportHours ?? '';
  const hPts = !h ? 0 : /24 小时|7×24|全天/.test(h) ? 3 : 2;
  const rf = b.refund ?? '';
  const rPts = !rf || /未公开|未公布|未见|后续公布/.test(rf) ? 0
    : /^(可申请退款|提供退款|支持不满意退款)/.test(rf) ? 4
    : /不支持|不接受|不提供/.test(rf) ? 1 : 2;
  const rWhy = rPts === 4 ? '写明可退款' : rPts === 2 ? '写明申请途径，条件以客服答复为准' : rPts === 1 ? '明确不退款' : '退款条款未公开';
  const items: Item[] = [
    { name: '客服渠道', max: 3, got: Math.min(3, ch.length), why: ch.join('、') || '资料未列' },
    { name: '服务时间', max: 3, got: hPts, why: h || '资料未列' },
    { name: '退款政策', max: 4, got: rPts, why: rWhy },
  ];
  return { id: 'support', name: '客服与售后', max: 10, got: sum(items), items };
}

function transparency(b: Brand): DimScore {
  const fields: [string, unknown][] = [
    ['成立时间', b.founded], ['节点数量', b.nodeTotal ?? b.nodeCountNote], ['协议', b.protocol], ['倍率', b.multiplier],
    ['支持系统', b.platforms], ['客服渠道', b.support], ['服务时间', b.supportHours], ['退款政策', b.refund], ['付款方式', b.payment], ['试用说明', b.trial],
  ];
  const have = fields.filter(([, v]) => v != null && v !== '').length;
  const items: Item[] = [{ name: '核心资料齐全度', max: 5, got: Math.floor(have / 2), why: `10 项核心资料公开 ${have} 项` }];
  return { id: 'transparency', name: '信息透明度', max: 5, got: sum(items), items };
}

const sum = (xs: { got: number }[]) => xs.reduce((n, x) => n + x.got, 0);

export function scoreBrand(b: Brand): BrandScore {
  const dims = [value(b), clients(b), support(b), transparency(b)];
  return { slug: b.slug, total: sum(dims), max: dims.reduce((n, d) => n + d.max, 0), dims };
}
