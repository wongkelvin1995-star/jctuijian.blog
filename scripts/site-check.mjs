#!/usr/bin/env node
// 构建产物自动检查（npm run build 之后运行）。结果写入 docs/SITE-CHECK-RESULT.md，失败项使进程以 1 退出。
import { readFileSync, readdirSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const ROOT = process.cwd();
const DIST = join(ROOT, 'dist');
const SITE = 'https://jctuijian.blog';
const TODAY = new Date().toISOString().slice(0, 10);
const results = [];
const check = (id, name, problems, level = 'fail') =>
  results.push({ id, name, ok: problems.length === 0, level, problems: problems.slice(0, 30), total: problems.length });

if (!existsSync(DIST)) { console.error('dist 不存在，请先构建'); process.exit(1); }
const walk = (d) => readdirSync(d).flatMap((f) => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : [p]; });
const files = walk(DIST);
const rel = (p) => '/' + relative(DIST, p).split(sep).join('/');
const htmlFiles = files.filter((f) => f.endsWith('.html'));
const pathOf = (f) => rel(f).replace(/index\.html$/, '').replace(/\.html$/, '/');
const pages = htmlFiles.map((f) => {
  const html = readFileSync(f, 'utf8');
  const path = pathOf(f);
  const attr = (re) => (html.match(re) || [])[1];
  const text = html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  return {
    f, path, html, text,
    title: attr(/<title>([^<]*)<\/title>/),
    desc: attr(/<meta name="description" content="([^"]*)"/),
    canonical: attr(/<link rel="canonical" href="([^"]*)"/),
    noindex: /<meta name="robots" content="noindex/.test(html),
    h1: (html.match(/<h1[\s>]/g) || []).length,
    ld: [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]),
    links: [...html.matchAll(/<a\s[^>]*href="([^"]+)"[^>]*>/g)].map((m) => ({ href: m[1], tag: m[0] })),
    imgs: [...html.matchAll(/<img\s[^>]*>/g)].map((m) => m[0]),
  };
});
const indexable = pages.filter((p) => !p.noindex && p.path !== '/404/');
const decode = (s = '') => s.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');

// 1–7 基础元素
check(1, 'dist 中存在 HTML 页面', htmlFiles.length ? [] : ['没有 HTML']);
check(2, '每页都有 <title>', pages.filter((p) => !p.title).map((p) => p.path));
const dup = (key) => { const m = {}; for (const p of indexable) (m[p[key]] ??= []).push(p.path); return Object.entries(m).filter(([, v]) => v.length > 1).map(([k, v]) => `${k} → ${v.join(', ')}`); };
check(3, 'Title 全站唯一', dup('title'));
check(4, '每页都有 meta description', pages.filter((p) => !p.desc).map((p) => p.path));
check(5, 'Description 全站唯一', dup('desc'));
check(6, 'Description 长度 40–160 字', indexable.filter((p) => p.desc && (decode(p.desc).length < 40 || decode(p.desc).length > 160)).map((p) => `${p.path} (${decode(p.desc).length})`), 'warn');
check(7, '每页只有一个 H1', pages.filter((p) => p.h1 !== 1).map((p) => `${p.path} (${p.h1})`));

// 8–10 canonical
check(8, '可索引页面都有 canonical', indexable.filter((p) => !p.canonical).map((p) => p.path));
check(9, 'canonical 与页面地址一致', indexable.filter((p) => p.canonical && p.canonical !== SITE + p.path).map((p) => `${p.path} → ${p.canonical}`));
check(10, 'canonical 使用 https 且以 / 结尾', indexable.filter((p) => p.canonical && !/^https:\/\/jctuijian\.blog\/(.*\/)?$/.test(p.canonical)).map((p) => p.canonical));

// 11–14 sitemap
const smXml = existsSync(join(DIST, 'sitemap.xml')) ? readFileSync(join(DIST, 'sitemap.xml'), 'utf8') : '';
const sm = [...smXml.matchAll(/<loc>([^<]+)<\/loc><lastmod>([^<]+)<\/lastmod>/g)].map((m) => ({ url: m[1], lastmod: m[2] }));
const smSet = new Set(sm.map((s) => s.url));
check(11, 'noindex 页面不在 sitemap', pages.filter((p) => p.noindex && smSet.has(SITE + p.path)).map((p) => p.path));
check(12, '所有可索引页面都在 sitemap', indexable.filter((p) => !smSet.has(SITE + p.path)).map((p) => p.path));
const builtSet = new Set(pages.map((p) => SITE + p.path));
check(13, 'sitemap 中的 URL 都有对应页面', sm.filter((s) => !builtSet.has(s.url)).map((s) => s.url));
check(14, 'sitemap lastmod 为真实日期格式且不晚于今天', sm.filter((s) => !/^\d{4}-\d{2}-\d{2}$/.test(s.lastmod) || s.lastmod > TODAY).map((s) => `${s.url} ${s.lastmod}`));

// 15–17 robots 与 IndexNow
const robots = existsSync(join(DIST, 'robots.txt')) ? readFileSync(join(DIST, 'robots.txt'), 'utf8').trim() : '';
check(15, 'robots.txt 允许抓取', /User-agent: \*\s+Allow: \//.test(robots) && !/Disallow: \/\s*$/m.test(robots) ? [] : ['robots.txt 内容不符']);
check(16, 'robots.txt 声明 sitemap', robots.includes('Sitemap: https://jctuijian.blog/sitemap.xml') ? [] : ['缺少 Sitemap 行']);
const keyFiles = files.filter((f) => /[\\/][a-f0-9]{32}\.txt$/.test(f));
check(17, 'IndexNow 密钥文件存在且内容与文件名一致', keyFiles.length === 1 && readFileSync(keyFiles[0], 'utf8').trim() + '.txt' === rel(keyFiles[0]).slice(1) ? [] : [`找到 ${keyFiles.length} 个密钥文件`]);

// 18–22 链接
const exists = (href) => {
  const clean = href.split('#')[0].split('?')[0];
  if (!clean) return true;
  const p = join(DIST, decodeURIComponent(clean));
  return existsSync(clean.endsWith('/') ? join(p, 'index.html') : p);
};
const internal = pages.flatMap((p) => p.links.filter((l) => l.href.startsWith('/')).map((l) => ({ page: p.path, href: decode(l.href) })));
check(18, '站内链接全部可访问（无 404）', internal.filter((l) => !exists(l.href)).map((l) => `${l.page} → ${l.href}`));
check(19, '站内页面链接以 / 结尾（无跳转）', internal.filter((l) => { const c = l.href.split(/[?#]/)[0]; return c && !c.endsWith('/') && !/\.[a-z0-9]+$/i.test(c); }).map((l) => `${l.page} → ${l.href}`));
const external = pages.flatMap((p) => p.links.filter((l) => /^https?:/.test(l.href)).map((l) => ({ page: p.path, ...l })));
const affiliate = external.filter((l) => /[?&](code|aff|ref|invite|from)=/i.test(decode(l.href)));
check(20, '推广链接都带 rel="sponsored"', affiliate.filter((l) => !/rel="[^"]*sponsored/.test(l.tag)).map((l) => `${l.page} → ${l.href}`));
check(21, '推广链接同时带 nofollow', affiliate.filter((l) => !/rel="[^"]*nofollow/.test(l.tag)).map((l) => `${l.page} → ${l.href}`));
check(22, 'target="_blank" 链接带 noopener', pages.flatMap((p) => p.links.filter((l) => /target="_blank"/.test(l.tag) && !/noopener/.test(l.tag)).map((l) => `${p.path} → ${l.href}`)));

// 23–25 图片
const allImgs = pages.flatMap((p) => p.imgs.map((t) => ({ page: p.path, t })));
check(23, '图片都有 alt', allImgs.filter((i) => !/\salt="[^"]+"/.test(i.t)).map((i) => `${i.page}: ${i.t.slice(0, 80)}`));
check(24, '图片写明 width 与 height', allImgs.filter((i) => !/\swidth="\d+"/.test(i.t) || !/\sheight="\d+"/.test(i.t)).map((i) => `${i.page}: ${i.t.slice(0, 80)}`));
check(25, '图片文件存在', allImgs.map((i) => ({ ...i, src: (i.t.match(/src="([^"]+)"/) || [])[1] })).filter((i) => i.src?.startsWith('/') && !exists(i.src)).map((i) => `${i.page} → ${i.src}`));

// 26–31 结构化数据
const ldAll = [];
const ldErr = [];
for (const p of pages) for (const raw of p.ld) { try { ldAll.push({ page: p, data: JSON.parse(raw) }); } catch (e) { ldErr.push(`${p.path}: ${e.message}`); } }
const types = (o, acc = []) => { if (Array.isArray(o)) o.forEach((x) => types(x, acc)); else if (o && typeof o === 'object') { if (o['@type']) acc.push(...[].concat(o['@type'])); Object.values(o).forEach((v) => types(v, acc)); } return acc; };
check(26, 'JSON-LD 全部可解析', ldErr);
check(27, '没有 AggregateRating', ldAll.filter((l) => types(l.data).includes('AggregateRating')).map((l) => l.page.path));
check(28, '没有 Review / Rating 标记', ldAll.filter((l) => types(l.data).some((t) => /Review|Rating/.test(t))).map((l) => l.page.path));
check(29, 'FAQPage 中的问题都在页面上可见', ldAll.filter((l) => types(l.data).includes('FAQPage')).flatMap((l) => (l.data.mainEntity || []).filter((q) => !l.page.text.includes(q.name.replace(/\s+/g, ' ').trim())).map((q) => `${l.page.path}: ${q.name}`)));
check(30, '非首页页面带 BreadcrumbList', indexable.filter((p) => p.path !== '/' && !p.ld.some((s) => s.includes('"BreadcrumbList"'))).map((p) => p.path));
check(31, '结构化数据中没有邮箱', ldAll.filter((l) => /@[a-z0-9-]+\.[a-z]+/i.test(JSON.stringify(l.data)) && /"email"|gmail|mailto/i.test(JSON.stringify(l.data))).map((l) => l.page.path));

// 32–36 隐私与敏感资料
const EMAIL = 'wongkelvin1995@gmail.com';
const EMAIL_OK = new Set(['/author/kelvin/', '/contact/']);
// 邮箱以可见文字形式只出现在作者页与联系页；作者卡片与侧栏的“联系作者”是 mailto 链接（Kelvin-Author-Profile.md 05）
check(32, `作者邮箱（可见文字）只出现在作者页与联系页`, pages.filter((p) => p.text.includes(EMAIL) && !EMAIL_OK.has(p.path)).map((p) => p.path));
const allText = files.filter((f) => /\.(html|json|xml|txt|js|css)$/.test(f)).map((f) => ({ f: rel(f), s: readFileSync(f, 'utf8') }));
check(33, '构建产物中没有其他个人邮箱', allText.flatMap((x) => [...x.s.matchAll(/[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/gi)].map((m) => m[0]).filter((e) => e !== EMAIL && !/\.(webp|png|svg)$/i.test(e)).map((e) => `${x.f}: ${e}`)));
const bannedFiles = files.filter((f) => /AUTHOR_KEVIN|EEAT_KEVIN|机场资料库|source-materials|\.md$/i.test(rel(f)));
check(34, '原始资料（作者资料库、品牌资料库、.md）未进入公开目录', bannedFiles.map(rel));
check(35, '没有订阅链接、令牌或 API 密钥', allText.flatMap((x) => [...x.s.matchAll(/(api\/v1\/client\/subscribe|[?&]token=[A-Za-z0-9]{8,}|sk-[A-Za-z0-9]{20,}|vmess:\/\/|vless:\/\/|ss:\/\/[A-Za-z0-9])/g)].map((m) => `${x.f}: ${m[0]}`)));
check(36, '没有 TODO / undefined / NaN / [object Object] 等残留', pages.flatMap((p) => [...p.text.matchAll(/(TODO|undefined|NaN|\[object Object\]|lorem ipsum|null 元|¥null)/gi)].map((m) => `${p.path}: ${m[0]}`)));

// 37 措辞
const BANNED = ['实测', '亲测', '长期使用', '独立评测', '第三方推荐', '客观中立'];
const banned = [];
for (const p of pages) for (const w of BANNED) for (const m of p.text.matchAll(new RegExp(w, 'g'))) {
  const before = p.text.slice(Math.max(0, m.index - 14), m.index);
  const after = p.text.slice(m.index + w.length, m.index + w.length + 2);
  if (w === '实测' && before.endsWith('真')) continue; // “真实测试”不是“实测”
  const quoted =/[“「"‘]\S{0,4}$/.test(before) || /^\S{0,1}[”」"’]/.test(after);
  const negated = /(不|没有|无|非|禁止|未|不得|不属于|不是|不把|不使用|不声称)[^。；]{0,12}$/.test(before);
  if (!quoted && !negated) banned.push(`${p.path}: …${before}${w}${p.text.slice(m.index + w.length, m.index + w.length + 10)}…`);
}
check(37, '没有未加限定的“实测/亲测/长期使用/独立评测/第三方推荐/客观中立”', banned);

// 38–41 首页
const home = pages.find((p) => p.path === '/');
check(38, '首页 Title 符合要求', home?.title === '机场推荐 - 机场推荐年鉴、优质机场排行榜与品牌测评指南' ? [] : [home?.title]);
check(39, '首页 H1 为“机场推荐”', /<h1[^>]*>\s*机场推荐\s*<\/h1>/.test(home?.html || '') ? [] : ['H1 不符']);
const ORDER = ['灵动云', '暮光加速', '微风网络', '飞猫云', '大佬云', 'FLYV', '浪网', '隐形人', '梯子云', '无忧', 'Firefly', '全球云'];
const cards = [...(home?.html || '').matchAll(/<article class="bcard"[^>]*>\s*<h3[^>]*>([\s\S]*?)<\/h3>/g)].map((m) => m[1].replace(/<[^>]+>/g, '').trim());
check(40, '首页 12 家品牌顺序与指定顺序一致', cards.length === 12 && ORDER.every((n, i) => cards[i]?.includes(n)) ? [] : [`实际：${cards.join(' / ')}`]);
check(41, '首页 canonical 为 https://jctuijian.blog/', home?.canonical === SITE + '/' ? [] : [home?.canonical]);

// 42–47 其他
check(42, '每页 html lang="zh-CN" 与 viewport', pages.filter((p) => !p.html.includes('<html lang="zh-CN"') || !p.html.includes('name="viewport"')).map((p) => p.path));
check(43, '单页 HTML 小于 250 KB', pages.filter((p) => Buffer.byteLength(p.html) > 250 * 1024).map((p) => `${p.path} ${(Buffer.byteLength(p.html) / 1024).toFixed(0)} KB`), 'warn');
const mainText = (p) => p.html.split('<aside class="side"')[0].replace(/<[^>]+>/g, ' ');
check(44, '已撤销的灵动云运营关系不再被当作现状陈述（披露页变更记录、更正记录与更新记录除外）', indexable.filter((p) => !['/affiliate-disclosure/', '/corrections/', '/updates/'].includes(p.path) && /同一运营方运营|运营方自述/.test(mainText(p))).map((p) => p.path));
const arts = pages.filter((p) => p.path.startsWith('/articles/') && p.path !== '/articles/');
check(45, '文章页有作者链接、发布时间与 BlogPosting', arts.filter((p) => !p.html.includes('rel="author"') || !/<time datetime="\d{4}-\d{2}-\d{2}/.test(p.html) || !p.html.includes('"BlogPosting"')).map((p) => p.path));
const smMap = Object.fromEntries(sm.map((s) => [s.url, s.lastmod]));
check(46, '文章 dateModified 与 sitemap lastmod 一致', arts.flatMap((p) => { const m = p.html.match(/"dateModified":"(\d{4}-\d{2}-\d{2})/); return m && smMap[SITE + p.path] !== m[1] ? [`${p.path}: ${m[1]} vs ${smMap[SITE + p.path]}`] : []; }));
check(47, '评分处显示“暂无评分”，不出现数字总分', /暂无评分/.test(pages.find((p) => p.path === '/ranking/')?.text || '') && !/(综合评分|总分)\s*[:：]?\s*\d/.test(pages.map((p) => p.text).join(' ')) ? [] : ['排行榜缺少“暂无评分”或出现数字总分']);

const homeTypes = ldAll.filter((l) => l.page.path === '/').flatMap((l) => types(l.data));
check(48, '首页输出 WebSite、Organization、ItemList 结构化数据', ['WebSite', 'Organization', 'ItemList'].filter((t) => !homeTypes.includes(t)).map((t) => `缺少 ${t}`));

// 49–55 作者资料（Kelvin-Author-Profile.md v3.1.0）
const AUTHOR_PATH = '/author/kelvin/';
const authorPage = pages.find((p) => p.path === AUTHOR_PATH);
check(49, '作者页存在于 /author/kelvin/，H1 与披露锚点正确', !authorPage ? ['作者页不存在'] : [
  ...(/<h1[^>]*>\s*Kelvin（凯文）· 机场网络编辑爱好者/.test(authorPage.html) ? [] : ['H1 不符']),
  ...(authorPage.html.includes('id="disclosure"') ? [] : ['缺少 #disclosure']),
  ...(authorPage.html.includes('<meta name="author" content="Kelvin（凯文）"') ? [] : ['Meta Author 不符']),
]);
check(50, '没有社交账号或代码托管主页链接', pages.flatMap((p) => p.links.filter((l) => /github\.com|gitlab\.com|twitter\.com|x\.com\/|t\.me\/|weibo\.com|facebook\.com|instagram\.com|youtube\.com/i.test(l.href)).map((l) => `${p.path} → ${l.href}`)));
check(51, '公开页面没有列出其他博客域名', pages.flatMap((p) => [...p.text.matchAll(/[a-z0-9-]+\.blog\b/gi)].map((m) => m[0]).filter((d) => d.toLowerCase() !== 'jctuijian.blog').map((d) => `${p.path}: ${d}`)));
const persons = ldAll.flatMap((l) => { const out = []; const walkLd = (o) => { if (Array.isArray(o)) o.forEach(walkLd); else if (o && typeof o === 'object') { if (o['@type'] === 'Person') out.push({ page: l.page.path, o }); Object.values(o).forEach(walkLd); } }; walkLd(l.data); return out; });
check(52, 'Person：name=Kelvin、alternateName=凯文、@id 统一、无 jobTitle/sameAs/email', persons.filter(({ o }) => o.name !== 'Kelvin' || o.alternateName !== '凯文' || o['@id'] !== SITE + AUTHOR_PATH + '#person' || o.jobTitle || o.sameAs || o.email).map(({ page }) => page));
check(53, '每篇文章有署名与作者卡片，并链接到作者页', arts.filter((p) => !p.html.includes(`href="${AUTHOR_PATH}" rel="author"`) || !p.html.includes('class="author-card"')).map((p) => p.path));
check(54, '侧栏作者简介含身份', indexable.filter((p) => !p.html.includes('author-sidebar__identity')).map((p) => p.path));
// 2026-12-10 Kelvin 指示：作者信息里不特别介绍“灵动云站长”身份
const block = (html, cls) => { const i = html.indexOf(cls); if (i < 0) return ''; const tag = html.lastIndexOf('<', i); const end = html.indexOf(tag >= 0 && html.startsWith('<aside', tag) ? '</aside>' : '</section>', i); return html.slice(i, end); };
const strip = (h) => h.replace(/<[^>]+>/g, '');
const AUTHOR_BAN = /灵动云|站长/;
check(57, '作者页、作者卡片、侧栏作者简介与 Person 不介绍灵动云站长身份', [
  ...(authorPage && AUTHOR_BAN.test(strip(authorPage.html.slice(authorPage.html.indexOf('<h1'), authorPage.html.indexOf('<aside class="side"'))) ) ? ['/author/kelvin/ 正文'] : []),
  ...pages.filter((p) => AUTHOR_BAN.test(strip(block(p.html, 'class="author-card"')))).map((p) => `${p.path} 作者卡片`),
  ...pages.filter((p) => AUTHOR_BAN.test(strip(block(p.html, 'class="widget author-sidebar"')))).map((p) => `${p.path} 侧栏作者简介`),
  ...persons.filter(({ o }) => AUTHOR_BAN.test(JSON.stringify(o))).map(({ page }) => `${page} Person`),
  ...pages.filter((p) => /灵动云的站长|是灵动云站长|运营机场品牌灵动云|Kelvin[^。]{0,6}运营灵动云/.test(p.text)).map((p) => `${p.path} 含“站长”身份表述`),
]);
check(55, '作者名称统一为 Kelvin（凯文），没有旧名称与旧地址', pages.flatMap((p) => [
  ...[...p.text.matchAll(/(.{0,7})凯文/g)].filter((m) => !m[1].endsWith('Kelvin（') && !m[1].endsWith('中文名')).map((m) => `${p.path}: …${m[0]}`),
  ...(/\/author\/kevin\/|Kevin/.test(p.html) ? [`${p.path}: 含 Kevin 或 /author/kevin/`] : []),
]));
const homeLinks = home?.links.some((l) => l.href === AUTHOR_PATH) && pages.find((p) => p.path === '/about/')?.links.some((l) => l.href === AUTHOR_PATH) && pages.find((p) => p.path === '/contact/')?.links.some((l) => l.href === AUTHOR_PATH);
check(56, '首页、关于本站、联系我们都链接到作者页', homeLinks ? [] : ['缺少作者页入口']);

const REL = new Set([...(readFileSync(join(ROOT, 'src/data/disclosure.ts'), 'utf8').match(/BRAND_RELATIONS:[^=]*=\s*\{([\s\S]*?)\};/)?.[1] || '').matchAll(/^  ([a-z0-9-]+): \{/gm)].map((m) => m[1]));
// 58–65 作者身份同步与披露一致性（2026-12-10 专项修补）
const OLD_IDENTITY = /本站运营品牌|本站自营|旗下品牌|作者运营品牌|自营机场|自营推荐|站长品牌|Self-owned|Self-operated|Owned Brand|Site-operated|作者自营|站长自营|作者旗下|站长旗下|本站旗下|灵动云站长|灵动云的站长|灵动云创始人|灵动云运营者|本站作者运营|由本站作者运营|作者运营灵动云|运营机场品牌灵动云/;
check(58, '构建产物中没有旧版作者身份标签或描述', allText.filter((t) => OLD_IDENTITY.test(t.s)).map((t) => `${t.f}: ${t.s.match(OLD_IDENTITY)[0]}`));
const PROMO_LEAD = '推广说明：本站提供机场品牌资料、套餐分析及网络服务体验分享。通过本站推广链接注册或购买，本站可能获得推广佣金，但不会增加您的购买费用。具体品牌利益关系、资料来源及评价依据，请参阅『推广与利益披露』。';
const discBoxes = (p) => [...p.html.matchAll(/<div class="disclosure" role="note">([\s\S]*?)<\/div>/g)].map((m) => m[1]);
const discPages = pages.filter((p) => p.html.includes('class="disclosure"'));
check(59, '所有披露框以统一推广说明开头，并链接到推广与利益披露页', discPages.filter((p) => discBoxes(p).some((h) => !h.replace(/<[^>]+>/g, '').trim().startsWith(PROMO_LEAD) || !h.includes('<a href="/affiliate-disclosure/">推广与利益披露</a>'))).map((p) => p.path));
const ld = pages.find((p) => p.path === '/brands/lingdongyun/');
check(60, '只有在 disclosure.ts 登记了关系的品牌，品牌页才有“利益关系”一行，并链接到披露页条目', pages.filter((p) => /^\/brands\/[^/]+\/$/.test(p.path)).flatMap((p) => { const slug = p.path.split('/')[2]; const has = p.html.includes('<p class="disclosure__rel">'); return REL.has(slug) === has && (!has || p.html.includes(`href="/affiliate-disclosure/#rel-${slug}"`)) ? [] : [`${p.path} ${has ? '多出或链接错误' : '缺少'}利益关系入口`]; }));
check(61, '每页 Meta Author 为 Kelvin（凯文），并有 Open Graph 与 Twitter Card', pages.filter((p) => !p.html.includes('<meta name="author" content="Kelvin（凯文）"') || !p.html.includes('property="og:title"') || !p.html.includes('name="twitter:card"')).map((p) => p.path));
const rss = existsSync(join(DIST, 'rss.xml')) ? readFileSync(join(DIST, 'rss.xml'), 'utf8') : '';
const rssItems = (rss.match(/<item>/g) || []).length;
check(62, 'RSS 存在，条目数等于文章数，作者为 Kelvin（凯文），不含邮箱', [
  ...(rss ? [] : ['dist/rss.xml 不存在']),
  ...(rss && rssItems !== arts.length ? [`RSS 条目 ${rssItems} ≠ 文章 ${arts.length}`] : []),
  ...(rss && (rss.match(/<dc:creator>Kelvin（凯文）<\/dc:creator>/g) || []).length !== rssItems + 1 ? ['dc:creator 不一致'] : []),
  ...(rss.includes('@') ? ['RSS 含邮箱'] : []),
  ...(rss.includes('<author>') ? ['RSS 使用 <author>'] : []),
]);
const BAD_PROPS = ['worksFor', 'affiliation', 'founder', 'jobTitle', 'sameAs', 'email'];
check(63, 'JSON-LD 中没有 worksFor、affiliation、founder、jobTitle、sameAs、email', ldAll.flatMap((l) => BAD_PROPS.filter((k) => JSON.stringify(l.data).includes(`"${k}"`)).map((k) => `${l.page.path}: ${k}`)));
const SRC_HARDCODE = ['src/layouts/Base.astro', 'src/components/AuthorCard.astro', 'src/components/Sidebar.astro', 'src/components/ArticleList.astro', 'src/components/Byline.astro', 'src/pages/author/kelvin.astro', 'src/pages/articles/[slug].astro', 'src/pages/brands/[slug].astro', 'src/pages/about.astro', 'src/pages/rss.xml.ts'];
check(64, '作者模块不硬编码作者名称（统一读取 src/data/author.ts）', SRC_HARDCODE.filter((f) => existsSync(join(ROOT, f)) && /Kelvin（凯文）|name: 'Kelvin'/.test(readFileSync(join(ROOT, f), 'utf8'))).map((f) => f));
const authorDefs = walk(join(ROOT, 'src')).filter((f) => /\.(ts|astro|mjs|js)$/.test(f) && /export const AUTHOR\s*=/.test(readFileSync(f, 'utf8')));
check(65, '作者配置只有一处（src/data/author.ts）', authorDefs.length === 1 && authorDefs[0].endsWith(join('data', 'author.ts')) ? [] : authorDefs.map((f) => relative(ROOT, f)));

// 66–76 品牌推荐卡片（2026-12-10 专项）
const brandData = [...JSON.parse(readFileSync(join(ROOT, 'src/data/brands-top.json'), 'utf8')), ...JSON.parse(readFileSync(join(ROOT, 'src/data/brands-extra.json'), 'utf8'))];
const bySlug = Object.fromEntries(brandData.map((b) => [b.slug, b]));
const cardsOf = (p) => [...p.html.matchAll(/<article class="bcard" id="card-([a-z0-9-]+)"[^>]*>([\s\S]*?)<\/article>/g)].map((m) => ({ slug: m[1], html: m[2], text: m[2].replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ') }));
const FIELDS = [['定位', /class="bcard__pos"/], ['最低月付', /<dt>最低月付<\/dt>/], ['节点', /<dt>节点（品牌说明）<\/dt>/], ['倍率', /<dt>流量倍率<\/dt>/], ['线路', /<dt>线路类型（品牌说明）<\/dt>/],
  ['特点', /主要特点（品牌说明）/], ['适合人群', /适合人群/], ['推荐理由', /class="bcard__reason"/], ['限制', /使用限制与购买前确认/], ['资料状态', /资料状态：/], ['来源', /来源：/], ['最后核实', /最后核实：/],
  ['推广链接', /（推广链接）<\/a>/], ['披露说明', /披露说明<\/a>/], ['披露文字', /class="bcard__disc"/]];
const cardPages = [['/', 12, true], ['/ranking/', 12, true], ...brandData.filter((b) => b.editorial).map((b) => [`/brands/${b.slug}/`, 1, false])];
check(66, '首页、排行榜与 12 个品牌页的卡片数量与 17 项内容完整', cardPages.flatMap(([path, n, needDetail]) => {
  const p = pages.find((x) => x.path === path); if (!p) return [`${path} 不存在`];
  const cs = cardsOf(p); const out = cs.length === n ? [] : [`${path} 卡片 ${cs.length}/${n}`];
  for (const c of cs) { for (const [name, re] of FIELDS) if (!re.test(c.html)) out.push(`${path} ${c.slug} 缺少${name}`); if (needDetail && !c.html.includes(`href="/brands/${c.slug}/">查看品牌详情`)) out.push(`${path} ${c.slug} 缺少品牌详情入口`); }
  return out; }));
const allCards = pages.flatMap((p) => cardsOf(p).map((c) => ({ ...c, page: p.path })));
const affTags = pages.flatMap((p) => p.links.filter((l) => /[?&](code|aff)=/.test(decode(l.href))).map((l) => ({ page: p.path, ...l })));
check(67, '推广链接 rel 为 sponsored nofollow noopener noreferrer，并在新窗口打开', affTags.filter((l) => !/rel="sponsored nofollow noopener noreferrer"/.test(l.tag) || !/target="_blank"/.test(l.tag)).map((l) => `${l.page} → ${l.href}`));
check(68, '卡片中的推广链接与该品牌资料中的地址完全一致', allCards.flatMap((c) => { const m = c.html.match(/<a href="([^"]+)" rel="sponsored[^"]*"/); const want = bySlug[c.slug]?.affiliateUrl; return m && decode(m[1]) === want ? [] : [`${c.page} ${c.slug}: ${m ? decode(m[1]) : '无链接'}`]; }));
const discPage = pages.find((p) => p.path === '/affiliate-disclosure/');
const discLinks = pages.flatMap((p) => p.links.filter((l) => l.href.startsWith('/affiliate-disclosure/#rel-')).map((l) => ({ page: p.path, id: l.href.split('#')[1] })));
check(69, '每个“披露说明”链接指向披露页中存在的锚点，且不指向购买页', discLinks.filter((l) => !discPage?.html.includes(`id="${l.id}"`)).map((l) => `${l.page} → #${l.id}`));
const homeCards = home ? cardsOf(home) : [];
const reasons = homeCards.map((c) => ({ slug: c.slug, r: (c.html.match(/class="bcard__reason"><strong>编辑推荐理由：<\/strong>([^<]+)/) || [])[1] || '' }));
const bigr = (s) => { const t = s.replace(/[\s，。；、：（）“”0-9a-zA-Z¥/.%-]/g, ''); const set = new Set(); for (let i = 0; i < t.length - 1; i++) set.add(t.slice(i, i + 2)); return set; };
const jac = (a, b) => { const A = bigr(a), B = bigr(b); let n = 0; for (const x of A) if (B.has(x)) n++; return n / (A.size + B.size - n || 1); };
const simPairs = []; for (let i = 0; i < reasons.length; i++) for (let j = i + 1; j < reasons.length; j++) simPairs.push({ a: reasons[i].slug, b: reasons[j].slug, s: jac(reasons[i].r, reasons[j].r) });
const maxSim = simPairs.sort((x, y) => y.s - x.s)[0];
check(70, '首页推荐理由 80–150 字，且两两相似度低于 0.30（字符二元组 Jaccard）', [
  ...reasons.filter((x) => { const n = x.r.replace(/\s/g, '').length; return n < 80 || n > 150; }).map((x) => `${x.slug} 长度 ${x.r.replace(/\s/g, '').length}`),
  ...simPairs.filter((x) => x.s >= 0.3).map((x) => `${x.a} / ${x.b} 相似度 ${x.s.toFixed(2)}`),
]);
const ABS = /全网第一|永不掉线|绝对稳定|永不跑路|100% ?解锁|全服务器永久在线|全网最低价/;
check(71, '没有无证据的绝对化描述（全网第一、永不掉线、绝对稳定、永不跑路、100% 解锁等）', allText.filter((t) => ABS.test(t.s)).map((t) => `${t.f}: ${t.s.match(ABS)[0]}`));
check(72, '卡片“最后核实”日期来自资料库记录，不是构建日期', allCards.flatMap((c) => { const d = (c.html.match(/最后核实：<time datetime="([^"]+)"/) || [])[1]; const want = (bySlug[c.slug]?.verifiedNote.match(/(\d{4}-\d{2}-\d{2}) 核对/) || [])[1]; return d === want && !(d === TODAY && !bySlug[c.slug]?.verifiedNote.includes(TODAY)) ? [] : [`${c.page} ${c.slug}: ${d} ≠ ${want}`]; }));
check(73, '卡片价格与节点数与品牌资料一致', allCards.flatMap((c) => { const b = bySlug[c.slug]; const out = []; const m = c.html.match(/<dt>最低月付<\/dt><dd>¥([\d.]+)\/月/); const pp = b.plans.filter((p) => p.group.includes('周期') && (p.trafficUnit === 'month' || p.trafficUnit === '30days') && p.prices.month != null).map((p) => p.prices.month); if (pp.length && (!m || Number(m[1]) !== Math.min(...pp))) out.push(`${c.page} ${c.slug} 价格 ${m?.[1]} ≠ ${Math.min(...pp)}`); if (b.nodeTotal != null && !c.html.includes(`<dd>${b.nodeTotal} 个，`)) out.push(`${c.page} ${c.slug} 节点数不符`); return out; }));
const headingSkips = indexable.flatMap((p) => { const hs = [...p.html.matchAll(/<h([1-6])[\s>]/g)].map((m) => +m[1]); const out = []; for (let i = 1; i < hs.length; i++) if (hs[i] > hs[i - 1] + 1) out.push(`${p.path}: h${hs[i - 1]}→h${hs[i]}`); return out; });
check(74, '标题层级不跳级（h2 之后不直接出现 h4）', headingSkips);
check(75, '品牌卡片只放一句推广说明，不再放长篇运营关系说明', allCards.filter((c) => /本品牌：|存在竞争关系|运营方自述/.test(c.html) || !c.html.includes('推广链接：通过相关链接注册或购买，本站可能获得推广佣金，但不会增加您的购买费用。')).map((c) => `${c.page} ${c.slug}`));
const statuses = homeCards.map((c) => (c.html.match(/bcard__status--\w+">([^<]+)</) || [])[1]);
check(76, '资料状态按规则计算，不全部标为“已核实”', statuses.length === 12 && statuses.some((s) => s !== '已核实') ? [] : [`状态：${statuses.join('、')}`]);
// 77–80 品牌身份标签与展示结构（2026-12-10 强制修补）
check(77, '没有品牌关系徽章：无 class="tag" 元素、无 RelationTag 组件、品牌资料中无 ownBrand 字段、披露配置中无 tag 字段', [
  ...pages.filter((p) => /class="tag[\s"]/.test(p.html)).map((p) => `${p.path} 含 tag 元素`),
  ...(existsSync(join(ROOT, 'src/components/RelationTag.astro')) ? ['RelationTag.astro 仍存在'] : []),
  ...brandData.filter((b) => 'ownBrand' in b).map((b) => `${b.slug} 含 ownBrand`),
  ...(/^\s+tag:/m.test(readFileSync(join(ROOT, 'src/data/disclosure.ts'), 'utf8')) ? ['disclosure.ts 含 tag 字段'] : []),
]);
check(78, '12 家品牌卡片名称下方都有线路、套餐特点、服务特点与资料状态摘要', cardPages.flatMap(([path]) => { const p = pages.find((x) => x.path === path); return p ? cardsOf(p).filter((c) => (c.html.match(/<p class="bcard__sub">([\s\S]*?)<\/p>/)?.[1].match(/<span>/g) || []).length < 4).map((c) => `${path} ${c.slug}`) : []; }));
const subs = homeCards.map((c) => (c.html.match(/<p class="bcard__sub">([\s\S]*?)<\/p>/)?.[1] || '').replace(/<[^>]+>/g, ''));
check(79, '品牌摘要彼此不同（无相同模板）', subs.length === 12 && new Set(subs).size === 12 ? [] : ['摘要有重复']);
const ldp = pages.find((p) => p.path === '/brands/lingdongyun/');
check(80, '灵动云运营关系的撤销有公开记录：披露页变更记录与灵动云行、更正记录；任何页面的披露框不再出现该关系', [
  ...(discPage?.html.includes('id="relation-changes"') && /id="rel-lingdongyun"[\s\S]*?已于 2026-12-10 撤销[\s\S]*?<\/tr>/.test(discPage.html) ? [] : ['披露页缺少变更记录或灵动云行']),
  ...(pages.find((p) => p.path === '/corrections/')?.text.includes('撤销“灵动云与本站由同一运营方运营”的关系登记') ? [] : ['更正记录缺少登记']),
  ...pages.filter((p) => discBoxes(p).some((h) => /灵动云/.test(h))).map((p) => `${p.path} 披露框仍提到灵动云`),
  ...(ldp && !ldp.html.includes('<p class="disclosure__rel">') ? [] : ['灵动云品牌页仍有利益关系一行']),
]);

// 85–89 披露统一、关于本站与研究方法（2026-12-10）
const walkSrc = (d) => readdirSync(d).flatMap((f) => { const q = join(d, f); return statSync(q).isDirectory() ? walkSrc(q) : /\.(astro|ts|md|mjs|json)$/.test(f) ? [q] : []; });
const LONG_REL = /本品牌：|本品牌的商业关系|与本站介绍的其他品牌存在竞争关系|运营方自述/;
check(85, '长篇运营关系说明只出现在推广与利益披露页（品牌页、卡片、其他页面无残留）', pages.filter((p) => p.path !== '/affiliate-disclosure/' && LONG_REL.test(p.html)).map((p) => `${p.path}: ${p.html.match(LONG_REL)[0]}`));
const srcDisc = readdirSync(join(ROOT, 'src/components')).filter((f) => /Disclosure|ConflictOfInterest/i.test(f));
const srcHard = walkSrc(join(ROOT, 'src')).filter((f) => !/disclosure\.ts$/.test(f) && /披露：部分品牌链接包含推广参数|DISCLOSURE_GLOBAL|DISCLOSURE_OWN_NOTE|AFF_DISCLOSURE/.test(readFileSync(f, 'utf8')));
check(86, '只有一个披露组件，页面不硬编码披露段落，不调用已废弃的披露常量', [...(srcDisc.join() === 'Disclosure.astro' ? [] : [`披露组件：${srcDisc.join('、')}`]), ...srcHard.map((f) => f.slice(ROOT.length + 1))]);
const about = pages.find((p) => p.path === '/about/');
const aboutLd = about ? [...about.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1])) : [];
const ABOUT_H2 = ['关于机场推荐年鉴', '为什么建立机场推荐年鉴', '我们的内容服务', '当前品牌资料库规模', '机场品牌收录标准', '机场推荐与评价依据', '品牌资料核实与更新机制', '作者与编辑理念', '推广与利益披露', '我们的内容质量承诺', '网站未来发展方向', '联系我们与资料纠错'];
const aboutStat = (k) => Number(about?.html.match(new RegExp(`<dt>${k}</dt><dd><strong>(\\d+)</strong>`))?.[1]);
check(87, '关于本站：Title、H1、描述、12 个模块、目录锚点、AboutPage/WebSite/Person/BreadcrumbList，统计数字与资料一致', about ? [
  ...(/<title>关于机场推荐年鉴｜网站介绍、编辑理念与机场资料收录标准<\/title>/.test(about.html) ? [] : ['Title']),
  ...((about.html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/g) || []).length === 1 && about.html.includes('<h1>关于机场推荐年鉴</h1>') ? [] : ['H1']),
  ...(about.html.includes('content="了解机场推荐年鉴（jctuijian.blog）的网站定位') ? [] : ['Meta Description']),
  ...ABOUT_H2.filter((h) => !new RegExp(`<h2>${h}</h2>`).test(about.html)).map((h) => `缺少 H2 ${h}`),
  ...[...about.html.matchAll(/<a href="#([a-z-]+)">/g)].map((m) => m[1]).filter((id) => !about.html.includes(`id="${id}"`)).map((id) => `目录锚点 #${id} 无目标`),
  ...['AboutPage', 'WebSite', 'Person', 'BreadcrumbList'].filter((t) => !aboutLd.some((x) => x['@type'] === t)).map((t) => `缺少 ${t}`),
  ...(aboutStat('收录机场品牌') === brandData.length ? [] : ['品牌数与资料不一致']),
  ...(aboutStat('原创文章') === readdirSync(join(ROOT, 'src/content/articles')).filter((f) => f.endsWith('.md')).length ? [] : ['文章数与资料不一致']),
  ...(aboutStat('独立品牌页') === pages.filter((p) => /^\/brands\/[^/]+\/$/.test(p.path)).length ? [] : ['品牌页数量与构建产物不一致']),
  ...(/同一运营方运营/.test(about.text) ? ['仍声称已撤销的运营关系'] : []),
  ...(/首页品牌展示顺序由编辑安排，不代表实际网络性能排名/.test(about.text) ? [] : ['缺少编辑展示顺序说明']),
  ...(/Bing[^。]{0,10}(认证|评分)/.test(about.text) ? ['声称 Bing 认证或评分'] : []),
] : ['缺少 /about/']);
const meth = pages.find((p) => p.path === '/methodology/');
const weights = meth ? [...meth.html.matchAll(/<span class="eval__num">(\d+) 分<\/span>/g)].map((m) => +m[1]) : [];
check(88, '研究方法：七大维度权重合计 100，栏目名称已更新，不再以“待评估 / 尚未定分”作为主要展示，横条标明为权重', meth ? [
  ...(weights.length === 7 && weights.reduce((a, b) => a + b, 0) === 100 ? [] : [`权重 ${weights.join('+')}`]),
  ...(['机场品牌综合评价模型（满分 100）', '研究与评价依据', '评估依据与资料说明', '评价结果说明'].filter((t) => !meth.text.includes(t)).map((t) => `缺少“${t}”`)),
  ...(/待评估|尚未定分|评分模型（满分/.test(meth.text) ? ['仍有旧版状态文字'] : []),
  ...(/横条表示各维度的\s*权重/.test(meth.text) ? [] : ['横条未说明代表权重']),
  ...(/本站自有测试为 0 条/.test(meth.text) ? [] : ['未说明自有测试情况']),
  ...([...meth.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].some((m) => m[1].includes('AggregateRating')) ? ['JSON-LD 含 AggregateRating'] : []),
] : ['缺少 /methodology/']);
const pricing = pages.find((p) => p.path === '/pricing/');
check(89, '有效期流量包不被标为“不限时”（价格库按套餐显示有效期）', pricing && /GB（一次性，有效期 365 天）/.test(pricing.html) && !/环球随行包[^<]*<\/td><td[^>]*>[^<]*不限时/.test(pricing.html) ? [] : ['/pricing/ 有效期流量包标注错误']);
// 90 资料评分（2026-12-10）：首页分数与 src/lib/score.ts 独立重算一致，研究方法页公开细则与逐项得分，无评分类结构化数据
{
  const { scoreBrand } = await import(new URL('../src/lib/score.ts', import.meta.url));
  const rd = (f) => JSON.parse(readFileSync(new URL(`../src/data/${f}`, import.meta.url), 'utf8'));
  const all = [...rd('brands-top.json'), ...rd('brands-extra.json')];
  const home = pages.find((p) => p.path === '/');
  const meth = pages.find((p) => p.path === '/methodology/');
  const errs = [];
  for (const b of all) {
    const s = scoreBrand(b);
    if (s.max !== 45 || s.total < 0 || s.total > 45) errs.push(`${b.slug} 分数越界`);
    if (!meth?.html.includes(`id="score-${b.slug}"`)) errs.push(`研究方法页缺少 ${b.slug} 逐项得分`);
    if (rd('brands-top.json').some((t) => t.slug === b.slug) && !new RegExp(`#score-${b.slug}"[^>]*>${s.total} / 45</a>`).test(home?.html || '')) errs.push(`首页 ${b.slug} 分数与重算不一致`);
  }
  if (!/id="score"/.test(meth?.html || '')) errs.push('研究方法页缺少资料评分细则');
  if (!/不代表网络速度或稳定性/.test(home?.text || '')) errs.push('首页未说明资料评分的含义');
  if (pages.some((p) => [...p.html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].some((m) => /AggregateRating|"Rating"|"Review"/.test(m[1])))) errs.push('JSON-LD 含评分类型');
  check(90, '资料评分：首页分数可复算、细则与逐项得分公开、无评分结构化数据', errs);
}
// 81–84 页脚与资料状态（2026-12-10）
const FOOT_TEXT = '© 2026 机场推荐年鉴（jctuijian.blog）｜专注机场推荐、品牌对比与网络服务资讯分享。本站可能通过推广链接获得佣金，但不会增加您的购买费用。详情请参阅「推广与利益披露」。';
const footOf = (p) => (p.html.match(/<footer class="foot">([\s\S]*?)<\/footer>/) || [])[1] || '';
const legalOf = (p) => (footOf(p).match(/<p class="foot__legal"[^>]*>([\s\S]*?)<\/p>/) || [])[1] || '';
const discPg = pages.find((x) => x.path === '/affiliate-disclosure/');
check(81, '每页页脚使用统一文字，「推广与利益披露」链接到披露页佣金说明且锚点存在，无旧版页脚文字', [
  ...pages.filter((p) => !p.html.includes('<footer class="foot">')).map((p) => `${p.path} 没有页脚`),
  ...pages.filter((p) => p.html.includes('<footer class="foot">') && legalOf(p).replace(/<[^>]+>/g, '') !== FOOT_TEXT).map((p) => `${p.path} 页脚文字不一致`),
  ...pages.filter((p) => p.html.includes('<footer class="foot">') && !/<a href="\/affiliate-disclosure\/#commission">推广与利益披露<\/a>/.test(legalOf(p))).map((p) => `${p.path} 缺少披露链接`),
  ...(discPg?.html.includes('id="commission"') ? [] : ['披露页缺少 #commission']),
  ...pages.filter((p) => /不承诺任何服务效果|部分链接包含推广参数，详见/.test(footOf(p))).map((p) => `${p.path} 旧版页脚残留`),
  ...pages.filter((p) => (p.html.match(/<footer/g) || []).length > 1).map((p) => `${p.path} 页脚重复`),
]);
check(82, '页脚不把作者身份或品牌归属作为介绍内容', pages.filter((p) => /Kelvin|凯文|灵动云|站长|作者|运营品牌|同一运营方/.test(legalOf(p))).map((p) => p.path));
const ALLOWED = new Set(['已核实', '部分资料已核实', '待进一步核实']);
const stat = {};
for (const p of pages) for (const m of p.html.matchAll(/data-status="([^"]+)"/g)) if (!ALLOWED.has(m[1])) (stat.bad ||= []).push(`${p.path} ${m[1]}`);
const OLD_STATUS = /部分已核实|尚未核实|资料不完整|核实状态未知|>待核实</;
check(83, '资料状态只使用三种规范文字，由 VerifyBadge 输出，无旧版状态文字', [...(stat.bad || []), ...pages.filter((p) => OLD_STATUS.test(p.html)).map((p) => `${p.path} 旧版状态`)]);
check(84, '“已核实”不被描述为搜索引擎或第三方安全认证', pages.filter((p) => /(Bing|必应|搜索引擎|第三方)[^。，；]{0,6}(官方)?(安全)?认证/.test(p.text.replace(/不是第三方安全认证(或搜索引擎认证)?|也不是搜索引擎认证/g, ''))).map((p) => p.path));
// 输出
const fails = results.filter((r) => !r.ok && r.level === 'fail');
const warns = results.filter((r) => !r.ok && r.level === 'warn');
const lines = [
  '# 构建产物自动检查结果', '',
  `- 运行时间：${new Date().toISOString()}`,
  `- 检查页面：${pages.length} 个 HTML（可索引 ${indexable.length} 个），sitemap URL ${sm.length} 条，站内链接 ${internal.length} 个，推广链接 ${affiliate.length} 个，JSON-LD ${ldAll.length} 段`,
  `- 检查项：${results.length}；通过 ${results.filter((r) => r.ok).length}；失败 ${fails.length}；警告 ${warns.length}`, '',
  '| # | 检查项 | 结果 | 问题数 |', '| --- | --- | --- | --- |',
  ...results.map((r) => `| ${r.id} | ${r.name} | ${r.ok ? '通过' : r.level === 'warn' ? '警告' : '失败'} | ${r.total} |`), '',
  ...results.filter((r) => !r.ok).flatMap((r) => [`## ${r.id}. ${r.name}`, '', ...r.problems.map((x) => `- ${String(x).replace(/\|/g, '\\|')}`), r.total > r.problems.length ? `- ……共 ${r.total} 条` : '', '']),
];
mkdirSync(join(ROOT, 'docs'), { recursive: true });
writeFileSync(join(ROOT, 'docs', 'SITE-CHECK-RESULT.md'), lines.join('\n'));
for (const r of results) console.log(`${r.ok ? 'PASS' : r.level === 'warn' ? 'WARN' : 'FAIL'} ${String(r.id).padStart(2)} ${r.name}${r.ok ? '' : `（${r.total}）\n      ${r.problems.slice(0, 5).join('\n      ')}`}`);
console.log(`\n共 ${results.length} 项：通过 ${results.filter((r) => r.ok).length}，失败 ${fails.length}，警告 ${warns.length}`);
process.exitCode = fails.length ? 1 : 0;
