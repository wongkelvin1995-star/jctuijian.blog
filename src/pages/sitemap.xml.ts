import type { APIRoute } from 'astro';
import { getArticles, articleUrl } from '../lib/content';
import { top12 } from '../lib/brands';
import { SITE_URL, SITE_LAUNCH } from '../data/site';

// lastmod 只用真实日期：静态页面为上线日期，文章为其 updatedAt（未更新时等于 publishedAt）。
// 页面内容发生实质更新时，在 PAGE_LASTMOD 中写入实际日期。
const PAGE_LASTMOD: Record<string, string> = {
  // 2026-12-10：按 Kelvin-Author-Profile.md v3.1.0 更新作者资料与运营者说明
  '/author/kelvin/': '2026-12-10',
  '/about/': '2026-12-10',
  '/contact/': '2026-12-10',
  '/updates/': '2026-12-10',
  // 2026-12-10：商业关系披露与作者介绍解耦，披露页重写，灵动云页改为品牌关系说明
  '/affiliate-disclosure/': '2026-12-10',
  '/brands/lingdongyun/': '2026-12-10',
  // 2026-12-10：品牌推荐卡片重构（新增编辑推荐理由、购买前确认、资料状态与披露链接）
  '/': '2026-12-10',
  '/ranking/': '2026-12-10',
  '/brands/': '2026-12-10',
  // 2026-12-10：取消品牌关系标签后，为正文提到灵动云的页面补充披露
  '/clients/': '2026-12-10',
  '/sources/': '2026-12-10',
  '/archive/': '2026-12-10',
  // 2026-12-10：资料审计修正（唯兔云 / U1S1 节点合计、星岛梦 / 光速云约数、云界云套餐）
  '/pricing/': '2026-12-10', '/value/': '2026-12-10', '/cheap/': '2026-12-10', '/nodes/': '2026-12-10',
  '/news/': '2026-12-10', '/almanac/2026/': '2026-12-10', '/corrections/': '2026-12-10',
  // 2026-12-10：撤销灵动云运营关系登记后改写的页面
  '/stable/': '2026-12-10', '/editorial-policy/': '2026-12-10', '/faq/': '2026-12-10',
  // 2026-12-10：研究方法改版与资料评分；品牌评价页同步；年鉴档案新增入口
  '/methodology/': '2026-12-10', '/reviews/': '2026-12-10', '/almanac/': '2026-12-10',
  ...Object.fromEntries(['muguang', 'weifeng', 'feimaoyun', 'dalaoyun', 'flyv', 'langwang', 'yinxingren', 'tiziyun', 'wuyou', 'firefly', 'quanqiuyun'].map((s) => [`/brands/${s}/`, '2026-12-10'])),
};
const STATIC = [
  '/', '/ranking/', '/brands/', '/almanac/', '/almanac/2026/', '/stable/', '/value/', '/cheap/', '/best/', '/native-ip/',
  '/pricing/', '/speedtest/', '/nodes/', '/network/', '/reviews/', '/compare/', '/guides/', '/wiki/', '/clients/', '/news/',
  '/risk/', '/archive/', '/updates/', '/faq/', '/articles/', '/author/kelvin/', '/about/', '/editorial-policy/', '/methodology/',
  '/sources/', '/affiliate-disclosure/', '/corrections/', '/contact/', '/privacy/',
];

export const GET: APIRoute = async () => {
  const arts = await getArticles();
  const entries: [string, string][] = [
    ...STATIC.map((p) => [p, PAGE_LASTMOD[p] ?? SITE_LAUNCH] as [string, string]),
    ...top12.map((b) => [`/brands/${b.slug}/`, PAGE_LASTMOD[`/brands/${b.slug}/`] ?? SITE_LAUNCH] as [string, string]),
    ...arts.map((a) => [articleUrl(a), a.data.updatedAt ?? a.data.publishedAt] as [string, string]),
  ];
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries
    .map(([p, d]) => `  <url><loc>${SITE_URL}${p}</loc><lastmod>${d}</lastmod></url>`)
    .join('\n')}\n</urlset>\n`;
  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
