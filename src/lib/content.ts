import { getCollection, type CollectionEntry } from 'astro:content';

export type Article = CollectionEntry<'articles'>;

export const CATEGORIES: Record<string, { name: string; href: string }> = {
  guides: { name: '选购指南', href: '/guides/' },
  ranking: { name: '机场排行榜', href: '/ranking/' },
  pricing: { name: '套餐价格', href: '/pricing/' },
  network: { name: '网络线路', href: '/network/' },
  speedtest: { name: '测速资料', href: '/speedtest/' },
  nodes: { name: '节点研究', href: '/nodes/' },
  ip: { name: '原生 IP 与 IP 质量', href: '/native-ip/' },
  clients: { name: '客户端知识', href: '/clients/' },
  risk: { name: '风险观察', href: '/risk/' },
  almanac: { name: '年鉴档案', href: '/almanac/' },
  wiki: { name: '知识百科', href: '/wiki/' },
};

export const CLUSTERS = [
  '综合机场推荐', '机场品牌排行榜', '品牌百科及详细档案', '机场套餐及价格研究', '网络稳定性及线路研究',
  '机场节点及测速资料', 'IP 质量及设备兼容性', '机场选购知识及风险观察', '机场资讯及服务变化', '机场推荐年鉴及历史研究',
];

export async function getArticles(): Promise<Article[]> {
  const all = await getCollection('articles', ({ data }) => !data.draft);
  return all.sort((a, b) => (a.data.publishedAt < b.data.publishedAt ? 1 : a.data.publishedAt > b.data.publishedAt ? -1 : a.data.cluster - b.data.cluster));
}

export const articleUrl = (a: Article) => `/articles/${a.id}/`;

export async function articlesBy(fn: (a: Article) => boolean) {
  return (await getArticles()).filter(fn);
}
