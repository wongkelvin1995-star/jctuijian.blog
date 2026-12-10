import type { APIRoute } from 'astro';
import { getArticles, articleUrl } from '../lib/content';
import { allBrands, brandUrl, label } from '../lib/brands';

const PAGES: [string, string, string][] = [
  ['/ranking/', '机场排行榜', '编辑展示顺序与资料排序'], ['/pricing/', '机场套餐价格库', '全部套餐价格筛选'],
  ['/value/', '性价比机场', '每 GB 成本'], ['/cheap/', '便宜机场', '低价入门套餐'], ['/stable/', '稳定机场', '线路与稳定性资料'],
  ['/best/', '好用机场', '按场景推荐'], ['/native-ip/', '原生 IP 机场', '原生 IP 资料'], ['/speedtest/', '测速资料', '节点延迟截图'],
  ['/nodes/', '节点资料', '节点地区与数量'], ['/network/', '线路资料', 'IEPL IPLC 中转'], ['/almanac/', '年鉴档案', '历史快照'],
  ['/faq/', '常见问题', 'FAQ'], ['/clients/', '客户端', 'Clash 设备'], ['/wiki/', '知识百科', '术语'],
];

export const GET: APIRoute = async () => {
  const arts = await getArticles();
  const items = [
    ...arts.map((a) => ({ u: articleUrl(a), t: a.data.title, d: a.data.summary })),
    ...allBrands.map((b) => ({ u: brandUrl(b), t: label(b), d: [b.nameEn, b.positioning, b.lineType].filter(Boolean).join(' ') })),
    ...PAGES.map(([u, t, d]) => ({ u, t, d })),
  ];
  return new Response(JSON.stringify(items), { headers: { 'Content-Type': 'application/json; charset=utf-8' } });
};
