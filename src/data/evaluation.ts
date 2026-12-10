// 机场品牌综合评价模型（研究方法页）。权重与 Kelvin-Author-Profile.md 08.4 一致，合计 100。
// coverage 由品牌资料在构建时计算：只统计资料是否存在及来源，不生成任何品牌得分。
import type { Brand } from '../lib/brands';

export type Source = '品牌资料' | '品牌方 / 资料库提供的测试' | '本站测试';

export type Dimension = {
  id: string;
  name: string;
  weight: number;
  basis: string;   // 研究与评价依据
  note: string;    // 评估依据与资料说明
  /** 现有资料覆盖：返回具备该类资料的品牌数与资料来源 */
  coverage: (all: Brand[]) => { have: number; source: Source; detail: string };
  /** 尚缺的核查项目 */
  missing: string;
};

const count = (all: Brand[], f: (b: Brand) => boolean) => all.filter(f).length;

export const DIMENSIONS: Dimension[] = [
  {
    id: 'stability', name: '网络稳定性', weight: 25,
    basis: '多时段连接记录、高峰时段表现、延迟波动、连接中断及掉线记录。',
    note: '多时段连接表现观察。',
    coverage: (all) => ({ have: count(all, (b) => b.tests.some((t) => /延迟|连通/.test(t.kind ?? ''))), source: '品牌方 / 资料库提供的测试', detail: '单次延迟截图或连通性记录' }),
    missing: '同一品牌在多个时段、多天的连续连接记录；掉线与中断记录。',
  },
  {
    id: 'nodes', name: '节点及线路质量', weight: 20,
    basis: '节点地区、线路类型、节点数量、连接延迟、速度及网络覆盖情况。',
    note: '节点分布与线路质量分析。',
    coverage: (all) => ({ have: count(all, (b) => b.nodeTotal != null && !!b.lineType), source: '品牌资料', detail: '节点数与线路类型（品牌说明）' }),
    missing: '本站在统一环境下的延迟与速度测试；线路类型的独立验证。',
  },
  {
    id: 'value', name: '套餐性价比', weight: 20,
    basis: '套餐价格、流量额度、购买周期、每 GB 成本、年付折合月价及使用限制。',
    note: '基于套餐价格与流量对比。',
    coverage: (all) => ({ have: count(all, (b) => b.plans.some((p) => p.prices.month != null || p.prices.year != null || p.prices.once != null)), source: '品牌资料', detail: '套餐价格与流量，按下方公式计算' }),
    missing: '优惠码有效期；实际结算价格的抽查记录。',
  },
  {
    id: 'clients', name: '客户端兼容性', weight: 10,
    basis: '支持操作系统、官方客户端、第三方客户端支持、订阅政策及导入条件。',
    note: '客户端支持与导入条件分析。',
    coverage: (all) => ({ have: count(all, (b) => !!b.platforms && !!b.clashImport), source: '品牌资料', detail: '支持系统与第三方导入政策（品牌说明）' }),
    missing: '在各系统上实际安装客户端、导入订阅的验证记录。',
  },
  {
    id: 'reliability', name: '服务可靠性', weight: 10,
    basis: '品牌运营记录、服务公告、故障处理情况及历史服务变化。',
    note: '服务运营与历史记录观察。',
    coverage: (all) => ({ have: count(all, (b) => !!b.founded), source: '品牌资料', detail: '成立时间（品牌说明）' }),
    missing: '服务公告、故障与处理记录；资料变化的年鉴记录需要至少两次核对后才会出现。',
  },
  {
    id: 'support', name: '客服与售后', weight: 10,
    basis: '客服渠道、服务时间、响应记录、退款条款及售后服务政策。',
    note: '客服渠道与售后政策分析。',
    coverage: (all) => ({ have: count(all, (b) => !!b.support && !!b.refund), source: '品牌资料', detail: '客服渠道与退款政策（品牌公布）' }),
    missing: '实际联系客服的响应时间记录；退款申请的处理记录。',
  },
  {
    id: 'transparency', name: '信息透明度', weight: 5,
    basis: '品牌资料完整性、价格公开程度、服务条款及政策变更说明。',
    note: '品牌资料与服务条款核查。',
    coverage: (all) => ({ have: all.length, source: '品牌资料', detail: '由资料状态规则对核心资料逐项检查' }),
    missing: '服务条款全文与政策变更公告的存档。',
  },
];

export const TOTAL_WEIGHT = DIMENSIONS.reduce((n, d) => n + d.weight, 0);
