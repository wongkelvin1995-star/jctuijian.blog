// Cloudflare Pages 中间件：把 www.jctuijian.blog 永久跳转（301）到 jctuijian.blog，保留路径与查询参数。
// 其他主机名（jctuijian.blog、*.pages.dev 预览地址）原样放行。
const CANONICAL_HOST = 'jctuijian.blog';

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (url.hostname === 'www.' + CANONICAL_HOST) {
    url.hostname = CANONICAL_HOST;
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
