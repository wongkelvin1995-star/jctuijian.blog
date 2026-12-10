# 品牌身份标签与展示结构修补报告

- 执行日期：2026-12-10
- 对象：本地项目与构建产物 `dist/`（未部署）
- 问题：上一轮把“作者自营”换成了“本站运营品牌”，但仍然保留品牌旁的关系徽章，以及驱动徽章的 `ownBrand` 字段和 `RelationTag` 组件。本次**删除整套徽章逻辑**，不再用任何同义标签替代。

## 1. 扫描结果

扫描范围：src、scripts、public（组件、数据、MD、JSON、TS、JS、CSS、配置）与 dist 构建产物。扫描了 14 个标签词：作者自营、本站运营品牌、本站自营品牌、本站旗下品牌、作者运营品牌、站长自营、作者旗下、自营机场、自营推荐、站长品牌、Self-owned、Self-operated、Owned Brand、Site-operated Brand；同时检查了 `RelationTag` 组件、`ownBrand` 字段、`tag` 字段与 `.tag` 样式。

| 类型 | 修改前残留位置 | 数量 |
| --- | --- | --- |
| 徽章组件 `RelationTag.astro`（条件渲染：已登记关系 → 显示徽章） | 18 个模板使用：首页（卡片与对比表）、排行榜、品牌大全、品牌详情页署名行、侧栏推荐、价格库、对比、性价比、便宜、稳定、最佳、原生 IP、节点、线路、测速、评测、文章“涉及品牌”、BrandCard | 1 个组件、18 个文件 |
| 品牌资料字段 `ownBrand` | brands-top.json（灵动云为 true，其余 11 家为 false） | 12 处 |
| 披露配置字段 `tag: '本站运营品牌'` | src/data/disclosure.ts | 1 处 |
| 正文中的“（本站运营品牌）” | 7 篇文章的表格与正文、最佳页面、年鉴推荐记录 | 10 处 |
| 提到“标注‘本站运营品牌’”的说明 | 披露组件、侧栏、排行榜、关于本站、研究方法、编辑规范、披露页、FAQ、2 篇文章、更新中心、稳定页面 | 13 处 |
| 构建产物 | 61 个 HTML 页面全部含有徽章（侧栏出现在每一页） | 61 页 |

修复后再次扫描：源代码与 dist 中，上述 14 个标签词、`class="tag"` 元素、`RelationTag`、`ownBrand` 都是 **0 处**（第 58、77 项检查）。

## 2. 展示逻辑的修改

| 修改前 | 修改后 |
| --- | --- |
| `disclosure.ts` 登记关系 → `RelationTag` 在品牌名旁显示红框徽章 | 删除 `RelationTag.astro` 和 `tag` 字段；登记的关系只用于披露区域，不再生成任何徽章 |
| 品牌资料 JSON 中的 `ownBrand` 字段 | 删除；商业关系只在 `src/data/disclosure.ts` 登记（数据检查会阻止该字段重新出现） |
| 卡片的品牌名后紧跟徽章 | 品牌名下方是资料摘要：**线路类型（品牌说明）｜套餐特点｜服务特点｜资料状态**，然后是核心定位 |
| 侧栏推荐：名称 + 徽章 + 价格 | 名称 + 价格 + 线路类型（品牌说明） |
| 各数据表格：名称 + 徽章 | 只有品牌名称（链接到详情页），所有品牌格式相同 |
| 年鉴推荐记录：“编辑展示序号 1（本站运营品牌）” | “编辑展示序号 1” |

## 3. 品牌名称下方的摘要（取自品牌资料）

| 品牌 | 线路类型（品牌说明） | 套餐特点 | 服务特点 |
| --- | --- | --- | --- |
| 灵动云 | IEPL / IPLC 专线 | 月付 ¥20 起，6 种付费周期 | 工单 24 小时内回复，可申请退款 |
| 暮光加速 | BGP 智能路由 + IPLC 出口 | ¥40 含 300 GB | 工单客服，退款需先询问 |
| 微风网络 | 全 IPLC 专线 | 入门每 GB ¥0.125 | 7×24 客服（夜间 AI），不支持退款 |
| 飞猫云 | IPLC 专线（节点名含 IEPL） | 15 个出口地区，¥84/年学生版 | 工单与在线客服 |
| 大佬云 | IEPL 专线 | 月付 ¥19.99 起 | Crisp 真人客服，仅支付宝 |
| FLYV | IEPL / IPLC 专线，美国 BGP 直连 | 四档流量 + 同档重置包 | 工单客服，工作时间处理 |
| 浪网 | IEPL 专线 + 三网优化 | 最高每月 2000 GB | Telegram 真人客服与工单 |
| 隐形人 | IEPL 专线 + BGP 优化 | ¥24 含 144 GB，支持 Linux | 24 小时客服，不满意退款 |
| 梯子云 | 按档位：中转至 IEPL 专线 | ¥89/年保活方案 | 24 小时在线客服，未见退款政策 |
| 无忧连接 | IPLC 专线 | 年付 MINI ¥79 | 7×24 客服（夜间 AI） |
| Firefly | IPLC 专线 | ¥25 含 150 GB | 7×24 客服（夜间 AI），工单退款 |
| 全球云 | BGP 优化 + 专线出口 | 三年付 6 折，支持路由器 | 7×24 工单与 Telegram |

每条都取自资料库的 lineType、plans、support、refund、platforms 等字段。资料状态按上一轮公开的规则计算。12 条摘要互不相同（第 79 项）。

## 4. 真实商业关系的披露（保留，并且容易找到）

灵动云与本站由同一运营方运营，这是真实关系，所以**保留披露**，只是不再作为推荐标签。现在可以在以下位置看到：

1. **灵动云品牌页开头的披露框**：“本品牌的商业关系：灵动云与本站由同一运营方运营……不属于第三方独立评测。”
2. **列出灵动云的页面开头的统一披露框**：“其中，灵动云与本站由同一运营方运营，相关介绍不属于第三方独立评测；具体关系见灵动云品牌页与披露说明。”
3. **灵动云卡片底部的披露区**：“本品牌：灵动云与本站由同一运营方运营……”
4. **商业关系披露页**：“已登记的运营关系”小节，以及关系表中带 `#rel-lingdongyun` 锚点的一行。每张卡片的“披露说明”链接都指向对应锚点。
5. **排行榜说明**：“运营关系不作为排序或评分的依据”。

补充：去掉侧栏徽章后，发现 `/clients/`、`/sources/`、`/archive/` 三页的正文提到灵动云，却没有披露（以前只靠侧栏徽章）。前两页已加上统一披露框，归档页加了关系说明链接（第 44 项检查改为只检查正文）。

## 5. 统一入口与推广链接

- 每个品牌推荐区域都有：查看品牌详情 ｜ 访问品牌（推广链接）｜ 披露说明（第 66、69 项）。
- 推广链接与披露说明分开管理：推广地址来自品牌资料 `affiliateUrl`，披露来自 `disclosure.ts`。
- 70 个推广链接与资料完全一致，rel 为 `sponsored nofollow noopener noreferrer`（第 67、68 项），邀请码没有改动。

## 6. 未改动的内容（已核对）

首页 Title“机场推荐 - 机场推荐年鉴、优质机场排行榜与品牌测评指南”、H1“机场推荐”、核心关键词（500 个）、品牌顺序（第 40 项）、推广链接、套餐价格、节点资料（第 73 项）、URL、Canonical、robots.txt、UI 框架：都没有改动。

- Sitemap 仍为 59 个 URL。只有 `/clients/`、`/sources/`、`/archive/` 的 lastmod 改为 2026-12-10，因为这三页今天新增了披露内容。
- 文章只删除了“（本站运营品牌）”标签，并改写了 3 句提到这个标签的说明，事实与结论不变，所以发布与更新日期保持不变。

## 7. 修改文件清单

- 删除：`src/components/RelationTag.astro`。
- 组件：`src/components/BrandCard.astro`（删除徽章，新增名称下方摘要）、`src/components/Sidebar.astro`（删除徽章，加入线路摘要，修改说明文字）。
- 数据：`src/data/brand-cards.ts`（新增 lineShort、planFeature、service）、`src/data/disclosure.ts`（删除 tag 字段，修改披露补充句）、`src/data/brands-top.json`（删除 12 个 ownBrand 字段）、`src/data/faq.ts`、`src/data/updates.ts`。
- 逻辑：`src/lib/brands.ts`（类型中删除 ownBrand）、`src/lib/almanac.ts`。
- 页面（删除徽章或改写说明）：index、ranking、brands/index、brands/[slug]、articles/[slug]、best、cheap、compare、native-ip、network、nodes、pricing、reviews、speedtest、stable、value、about、methodology、editorial-policy、affiliate-disclosure、clients、sources、archive、sitemap.xml.ts。
- 文章：client-compatibility、editorial-standard-research-method、how-to-read-jichang-ranking、iepl-iplc-transit-basics、monthly-vs-yearly、native-ip-basics、node-count-quality、time-of-day-network、value-cost-per-gb。
- 样式：`src/styles/global.css`（删除 `.bcard__name .tag`，新增 `.bcard__sub`，移动端改为逐行显示）。
- 检查脚本：`scripts/site-check.mjs`（第 44 项改为检查正文，第 58 项加入 14 个标签词，新增第 77–80 项）、`scripts/data-check.mjs`、`scripts/card-score.mjs`（改为读取 disclosure.ts）。

## 8. 验收结果

| 检查 | 结果 |
| --- | --- |
| 构建 | 61 个页面，0 错误 |
| site-check | **80 项全部通过** |
| 第 77 项：没有徽章、组件、ownBrand、tag 字段 | 通过 |
| 第 58 项：14 个标签词在 dist 中为 0 | 通过 |
| 第 78、79 项：12 家都有摘要，且互不相同 | 通过 |
| 第 80 项：灵动云关系在品牌页开头、披露页锚点、卡片披露区中可见 | 通过 |
| 第 40 项：品牌顺序不变 | 通过 |
| data-check | 硬性错误 0 |
| card-score（内部标准） | 24 张卡片，平均 100.0 |
| 关键词 | 500 个 |
| 浏览器 | 排行榜桌面端截图、375px 移动端：徽章 0 个，页面宽度 375，卡片内无溢出；移动端摘要逐行显示 |

**结论：通过。** 品牌旁不再有任何关系徽章，也没有使用同义标签替代；真实的运营关系保留在品牌页、披露框、卡片披露区与披露页中。

## 9. 尚未解决

- 编辑展示顺序（灵动云第 1）按原始指令保留，说明文字写明“运营关系不作为排序或评分的依据”。是否调整顺序需要 Kelvin 决定（Kelvin-Author-Profile.md 07.3 的冲突仍然存在）。
- 网站尚未部署，Bing 相关操作需要部署后进行。
