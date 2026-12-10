# Bing 提交与运营指南

**本次没有执行任何提交**：项目未部署，也没有 Bing Webmaster Tools 权限。以下全部为人工待办。

## 一、部署后立即检查

- [ ] `https://jctuijian.blog/` 返回 200，HTTPS 有效，`http://` 与 `www` 301 到 `https://jctuijian.blog/`
- [ ] `https://jctuijian.blog/robots.txt` 可访问，内容为 Allow + Sitemap
- [ ] `https://jctuijian.blog/sitemap.xml` 可访问，59 条 URL
- [ ] `https://jctuijian.blog/a30adffd37df3d74fffb1e928709af83.txt` 可访问，内容等于密钥
- [ ] 不存在的地址返回 404 状态码并显示 404 页面
- [ ] `/ranking`（无斜杠）301 到 `/ranking/`

## 二、Bing Webmaster Tools

1. 添加站点 `https://jctuijian.blog/`，用 DNS 或 XML 文件或 meta 标签验证所有权（meta 标签需要加到 `src/layouts/Base.astro` 的 head 中）。
2. 提交 Sitemap：`https://jctuijian.blog/sitemap.xml`。
3. URL Inspection：首页 → 查看 Live URL 抓取结果，确认渲染出的 HTML 包含 H1“机场推荐”与 12 家品牌。
4. 同样检查 `/ranking/`、`/brands/`、`/pricing/`、`/almanac/` 与 12 个品牌页的索引状态。
5. 查看 SEO Reports、Recommendations、Site Explorer。
6. 查看结构化数据报告：应识别 WebSite、Organization、ItemList、BreadcrumbList、BlogPosting、Person、ProfilePage、FAQPage。
7. 查看 IndexNow 活动：确认收到通知。

## 三、IndexNow

```
npm run build
npm run indexnow              # 预览待提交 URL
npm run indexnow -- --send    # 部署完成、密钥文件可访问后再执行
```

- 首次运行会提交 59 条；之后只提交 lastmod 变化的 URL（状态保存在 `.indexnow/state.json`，日志在 `.indexnow/log/`）。
- 返回 200/202 只代表通知被接收，**不代表已收录**。
- 403：密钥文件不可访问；422：URL 与 host 不匹配；429：请求过多，脚本会重试 3 次。

## 四、“机场推荐”搜索表现记录

每周一次，写入下表（数据只来自 Bing Webmaster Tools）：

| 日期 | 首页是否收录 | 曝光 | 点击 | 点击率 | 平均排名 | 备注 |
| --- | --- | --- | --- | --- | --- | --- |
| | | | | | | |

## 五、诊断顺序

1. 首页没有收录 → 先查抓取（robots、状态码、canonical）与内容质量。
2. 已收录但无曝光 → 查搜索意图匹配与独特价值（年鉴、资料审计是否足够突出）。
3. 有曝光但排名低 → 查内容完整度、可信度（作者、披露）、内部链接、与竞争页面的信息差距。
4. 排名较高但点击率低 → 再根据真实搜索摘要调整 Title 与 Description。

不要在没有数据时频繁修改首页 Title。
