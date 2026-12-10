# 项目架构

## 技术栈

- Astro 7.4.14，纯静态输出（`output: 'static'`），`trailingSlash: 'always'`，`build.format: 'directory'`，CSS 内联，HTML 压缩。
- 没有客户端框架。只有两处少量内联脚本：`/pricing/` 价格筛选、`/search/` 站内搜索。
- 所有正文内容都在服务端生成的 HTML 中，不依赖 JavaScript 渲染。

## 目录

| 路径 | 内容 | 是否公开 |
| --- | --- | --- |
| `src/data/brands-top.json` | 前 12 家品牌资料（按指定顺序，手工转录自资料库第 45–1944 行） | 构建后以 HTML 形式公开 |
| `src/data/brands-extra.json` | 其余 22 家品牌资料（资料库第 13–34 家） | 同上 |
| `src/data/site.ts` | 站点常量、作者资料、披露文字、导航 | 同上 |
| `src/data/faq.ts` | 80 个 FAQ（10 组） | 同上 |
| `src/data/updates.ts` | 真实更新记录 | 同上 |
| `src/lib/brands.ts` | 品牌类型、价格计算（年付÷12、每 GB 成本）、分类函数 | — |
| `src/lib/almanac.ts` | 十大年鉴系统定义与 2026 基准记录生成 | — |
| `src/lib/content.ts` | 文章栏目、十大主题集群 | — |
| `src/content/articles/*.md` | 13 篇原创文章 | 公开 |
| `src/layouts/Base.astro` | 页面骨架：head、JSON-LD、顶栏、导航、公告、面包屑、双栏、页脚 | — |
| `src/components/` | Sidebar、AuthorCard、Byline、Disclosure、SpeedFigure、ArticleList、CategoryPage、PlanTable | — |
| `src/pages/` | 全部路由 | — |
| `public/images/speedtest/` | 6 张测速截图（webp） | 公开 |
| `public/a30adffd37df3d74fffb1e928709af83.txt` | IndexNow 密钥文件 | 公开（按协议要求） |
| `public/robots.txt`、`public/favicon.svg` | — | 公开 |
| `source-materials/` | 三份原始 MD 与截图副本 | **不公开**，不在 `public/`，构建检查第 34 项验证未进入 dist |
| `scripts/` | site-check、data-check、build-keywords、indexnow | 不公开 |
| `docs/` | 交付文档 | 不公开（不在 public） |

## 路由（构建产物 61 个 HTML）

- 首页 `/`
- 资料与专题：`/ranking/` `/brands/` `/pricing/` `/value/` `/cheap/` `/stable/` `/best/` `/native-ip/` `/speedtest/` `/nodes/` `/network/` `/reviews/` `/compare/`
- 品牌详情：`/brands/{slug}/` × 12
- 年鉴：`/almanac/` `/almanac/2026/`
- 栏目：`/guides/` `/wiki/` `/clients/` `/risk/` `/news/` `/faq/` `/articles/` `/archive/` `/updates/`
- 文章：`/articles/{slug}/` × 13
- 信任页面：`/author/kelvin/` `/about/` `/editorial-policy/` `/methodology/` `/sources/` `/affiliate-disclosure/` `/corrections/` `/contact/` `/privacy/`
- noindex：`/search/`、`404.html`
- 端点：`/sitemap.xml`、`/search-index.json`

## 命令

```
npm run build        # 构建到 dist/
npm run check:site   # 构建产物 56 项检查 → docs/SITE-CHECK-RESULT.md
npm run check:data   # 品牌资料一致性检查 → docs/DATA-CHECK-RESULT.md
npm run keywords     # 生成 500 关键词地图
npm run indexnow     # IndexNow 预览；部署后加 -- --send 提交
```

## 部署配置

项目中没有部署平台配置，也没有部署权限。dist/ 可部署到任何静态托管。部署时需要：

- 让 `/xxx`（无尾斜杠）301 到 `/xxx/`（多数静态托管默认如此，需要部署后确认）。
- 把 404 页面配置为 `dist/404.html`。
- 强制 HTTPS，并统一 `www` 与裸域（canonical 使用裸域 `https://jctuijian.blog/`）。
