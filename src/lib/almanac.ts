import { allBrands, entryMonthPlan, label } from './brands';
import { DATA_SNAPSHOT, SOURCE_FILE } from '../data/site';

/** 年鉴记录：历史快照，不覆盖旧值。目前只有 2026-12-09 的初始基准。 */
export type AlmanacRecord = {
  brand: string; type: string; oldValue: string | null; newValue: string; recordedAt: string;
  source: string; note: string; status: string;
};

export const SYSTEMS = [
  { id: 'brand', name: '品牌发展年鉴', desc: '品牌上线时间与有证据的重大变化' },
  { id: 'price', name: '套餐价格年鉴', desc: '历史套餐价格、调整日期与当前价格' },
  { id: 'nodes', name: '节点数量年鉴', desc: '不同时间的节点数量与地区分布' },
  { id: 'speed', name: '网络测速年鉴', desc: '不同时间的速度、延迟与测试环境' },
  { id: 'line', name: '网络线路年鉴', desc: '线路类型与服务配置的变化' },
  { id: 'ip', name: 'IP 质量年鉴', desc: '出口 IP 测试与属性核查结果' },
  { id: 'rec', name: '品牌推荐年鉴', desc: '编辑推荐调整与调整依据' },
  { id: 'policy', name: '服务政策年鉴', desc: '客服、退款、客户端与套餐政策变化' },
  { id: 'promo', name: '优惠资讯年鉴', desc: '优惠活动、有效期限与历史变化' },
  { id: 'risk', name: '风险观察年鉴', desc: '有可靠来源的服务异常、风险事件与恢复情况' },
];

const src = `${SOURCE_FILE}`;
export const baselineRecords: AlmanacRecord[] = allBrands.flatMap((b, i) => {
  const p = entryMonthPlan(b);
  const recs: AlmanacRecord[] = [
    { brand: label(b), type: '品牌发展', oldValue: null, newValue: `成立时间：${b.founded ?? '资料库未列出'}`, recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '初始基准', status: '资料库标注已核实' },
    { brand: label(b), type: '套餐价格', oldValue: null, newValue: p ? `入门月付 ¥${p.prices.month}（${p.name}，${p.trafficGB} GB）；套餐 ${b.plans.length} 个` : `套餐 ${b.plans.length} 个`, recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '初始基准，不含优惠码', status: '资料库标注已核实' },
    { brand: label(b), type: '节点数量', oldValue: null, newValue: `${b.nodeTotal ?? '未给出确切数量'}${b.nodeCountNote ? `（${b.nodeCountNote}）` : ''}`, recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '初始基准', status: '品牌说明' },
    { brand: label(b), type: '网络线路', oldValue: null, newValue: b.lineType ?? '未注明', recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '品牌宣称', status: '品牌说明（本站未独立测试）' },
    { brand: label(b), type: '服务政策', oldValue: null, newValue: `退款：${b.refund ?? '未列出'}；付款：${b.payment ?? '未列出'}`, recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '初始基准', status: '品牌说明' },
    { brand: label(b), type: '优惠资讯', oldValue: null, newValue: b.coupon.code ? `优惠码 ${b.coupon.code}（${b.coupon.discount ?? ''}），有效期未写明` : '未列出优惠码', recordedAt: DATA_SNAPSHOT, source: `${src} 第 ${b.sourceLines} 行`, note: '初始基准', status: '品牌说明' },
  ];
  if (i < 12) recs.push({ brand: label(b), type: '品牌推荐', oldValue: null, newValue: `编辑展示序号 ${i + 1}`, recordedAt: DATA_SNAPSHOT, source: '编辑指定', note: '编辑展示顺序，非性能排名', status: '编辑指定' });
  for (const t of b.tests) recs.push({ brand: label(b), type: '网络测速', oldValue: null, newValue: `${t.label}：${t.summary}`, recordedAt: t.date ?? DATA_SNAPSHOT, source: t.source, note: '非本站测试', status: '未独立核验' });
  return recs;
});
