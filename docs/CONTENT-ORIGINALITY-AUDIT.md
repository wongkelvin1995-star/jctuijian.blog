# 内容原创性审计

## 写作过程

- 13 篇文章与全部页面都是为本站单独撰写的。写作时**没有打开或读取** 2027jichangtj.blog、2027jctuijian.blog 等兄弟博客的文章正文，以避免复制。
- 品牌事实（套餐、平台、线路）只来自《机场资料库（34 家）》。兄弟博客大概率使用同一份资料库，所以品牌事实字段会相同，这是同源资料，不是抄袭；但对搜索引擎来说仍是重复信号。

## 自动重合度检查（2026-12-09）

脚本：`node scripts/originality-check.mjs ../2027jctuijian.blog ../2027jichangtj.blog`
方法：把文本去掉标点、空白和标记后切成 10 字滑动片段，计算本站每篇文章的片段中有多少出现在对方站点的 .md/.mdx/.astro 文件里。脚本只输出比例，不复制对方内容。

| 本站文章 | 与 2027jctuijian.blog | 与 2027jichangtj.blog |
| --- | --- | --- |
| client-compatibility | 16.28% | 14.27% |
| iepl-iplc-transit-basics | 10.95% | 6.13% |
| node-count-quality | 7.54% | 7.98% |
| time-of-day-network | 4.24% | 7.43% |
| how-to-choose-jichang | 7.20% | 5.94% |
| native-ip-basics | 未进前 11 | 5.00% |
| 其余文章 | 低于 4.24% | 低于 4.24% |

**重合片段的性质**：重合度最高的两篇，重合内容全部是品牌事实罗列，例如“隐形人 Windows、macOS、Linux、iOS、Android”“飞V 香港/台湾 IEPL、日本/新加坡 IPLC”“Clash、Clash Verge、Shadowrocket、sing-box”、协议名“VLESS、Trojan、Hysteria2”。没有发现成段相同的叙述文字。

## 风险与建议

1. **主题重叠**：从文件名看，2027jctuijian.blog 有 iepl-iplc-transit、node-count-meaning、time-of-day-latency-variance、native-shared-dedicated-ip 等文章，与本站 4 篇文章搜索意图几乎相同。同一作者的多个站点回答同一问题，Bing 可能视为重复内容或非自然站群。
2. **建议（需要 Kelvin 决定）**：
   - 优先方案：把 jctuijian.blog 与 2027jctuijian.blog 合并为一个站点（两者域名、主题几乎相同），旧站 301 到对应页面。
   - 如果保留多站：每个站只保留各自独有的意图。本站以“年鉴 / 历史快照 / 资料审计”为特色；上述 4 篇通用知识文章只保留在一个站点，其他站点改为链接或删除。
   - 不在兄弟站点之间批量互链。
3. 客户端兼容性文章中的平台罗列可以改为表格 + 本站独有的统计结论（例如“34 家中有 N 家提到 Linux”），降低逐字相同的长串。

## 桌面上的其他博客

`C:\Users\USERR\Desktop\博客` 下共有 81 个站点目录，本次只检查了任务点名的两个。其余站点是否与本站意图重叠，**未检查**，列为人工待办。
