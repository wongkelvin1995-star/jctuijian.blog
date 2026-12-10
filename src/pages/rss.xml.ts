import type { APIRoute } from 'astro';
import { getArticles, articleUrl } from '../lib/content';
import { SITE_URL, SITE_NAME, SITE_TAGLINE } from '../data/site';
import { AUTHOR } from '../data/author';

// RSS 2.0。作者用 dc:creator（来自 src/data/author.ts），不使用需要邮箱的 <author> 元素。
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const rfc822 = (d: string) => new Date(`${d}T00:00:00+08:00`).toUTCString();

export const GET: APIRoute = async () => {
  const arts = (await getArticles()).slice().sort((a, b) => (b.data.publishedAt).localeCompare(a.data.publishedAt));
  const last = arts.map((a) => a.data.updatedAt ?? a.data.publishedAt).sort().at(-1)!;
  const items = arts.map((a) => {
    const url = SITE_URL + articleUrl(a);
    return `    <item>
      <title>${esc(a.data.title)}</title>
      <link>${url}</link>
      <guid isPermaLink="true">${url}</guid>
      <description>${esc(a.data.description)}</description>
      <dc:creator>${esc(AUTHOR.displayName)}</dc:creator>
      <pubDate>${rfc822(a.data.publishedAt)}</pubDate>
    </item>`;
  }).join('\n');
  const body = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(SITE_NAME)}</title>
    <link>${SITE_URL}/</link>
    <atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
    <description>${esc(SITE_TAGLINE)}</description>
    <language>zh-CN</language>
    <dc:creator>${esc(AUTHOR.displayName)}</dc:creator>
    <lastBuildDate>${rfc822(last)}</lastBuildDate>
${items}
  </channel>
</rss>
`;
  return new Response(body, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};