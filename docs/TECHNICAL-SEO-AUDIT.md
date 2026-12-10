# 技术 SEO 审计

审计时间 2026-12-09，2026-12-10 作者资料更新后复核；对象为本地构建产物 `dist/`（未部署，线上状态未检查）。机器结果见 `docs/SITE-CHECK-RESULT.md`（56 项，全部通过）。

## 抓取与索引

| 项目 | 结果 |
| --- | --- |
| robots.txt | `User-agent: *` / `Allow: /` / `Sitemap: https://jctuijian.blog/sitemap.xml` |
| sitemap.xml | 59 条 URL，等于全部可索引页面；lastmod 为真实日期（静态页 2026-12-09，文章取 updatedAt） |
| 不进 sitemap 的页面 | `/search/`（noindex, follow）、`404.html`（noindex） |
| canonical | 59 个可索引页面都有，指向自身的 https 地址并以 / 结尾 |
| 尾斜杠 | 站内链接全部以 / 结尾，没有站内跳转 |
| 断链 | 0 |
| 未授权 noindex | 无（只有搜索页与 404） |
| 重复 URL | 无（每个页面只有一个地址；目录品牌使用 `/brands/#brand-{slug}` 锚点，不生成页面） |
| IndexNow | 密钥文件 `/a30adffd37df3d74fffb1e928709af83.txt`；脚本 `scripts/indexnow.mjs`（预览 / 发送 / 去重 / 重试 / 日志）；**未发送** |

## 页面元素

| 项目 | 结果 |
| --- | --- |
| Title | 61 个页面都有，可索引页面全部唯一 |
| Description | 全部唯一，长度 40–160 字 |
| H1 | 每页 1 个 |
| 标题层级 | H1 → H2 → H3；首页 11 个内容 H2 |
| lang / viewport | `zh-CN`，全部有 |
| 内容可直接读取 | 全部正文在服务端 HTML 中，不依赖 JavaScript |

## 结构化数据（JSON-LD，全部可解析）

| 类型 | 页面数 |
| --- | --- |
| WebSite（含 SearchAction） | 1（首页） |
| Organization | 14（首页 + 13 篇文章） |
| ItemList | 3（首页、排行榜、品牌大全） |
| BreadcrumbList | 59 |
| BlogPosting | 13 |
| Person | 14（文章 + 作者页），无 email |
| ProfilePage | 1 |
| WebPage（about Organization） | 12（品牌页） |
| FAQPage | 1（/faq/，80 个问题全部在页面可见） |
| AggregateRating / Review / Rating | 0 |

## 性能（构建产物静态测量）

- 61 个 HTML，平均 30.8 KB；最大：/pricing/ 151 KB（253 行价格表）、/brands/ 116 KB、/almanac/2026/ 93 KB、首页 59 KB。
- CSS 内联（无额外请求），没有网络字体、第三方脚本或统计代码。
- 测速截图为 webp（245–347 KB），写明宽高，首屏以外 `loading="lazy"`。
- dist 总计约 3.4 MB（主要是 6 张截图）。
- **没有**运行 Lighthouse 或真实网络环境测速，线上 Core Web Vitals 未知，列为部署后待办。

## 移动端

- 375px 下抽查 10 个页面：页面宽度 371px，没有横向溢出（修复前为 756px）。
- 表格在 `.tbl-wrap` 中横向滚动；边栏移到正文后。

## 功能

- 站内搜索：`/search/?q=IEPL` 返回 21 条结果（本地验证）。
- 价格筛选：最高月付设为 20 后，253 行筛选到 20 行（本地验证）。
- 分页：文章 13 篇，未启用分页；文章超过约 30 篇时需要为 `/articles/` 增加可抓取的分页地址。

## 部署后待检查

HTTPS、`www` 与 `http` 跳转、无斜杠地址 301、404 状态码、服务器压缩与缓存头、真实 Core Web Vitals、Bing URL Inspection 渲染结果。
