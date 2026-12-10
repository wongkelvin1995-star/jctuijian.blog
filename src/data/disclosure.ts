// 推广与利益披露的唯一数据源。四类资料分开管理：
//   作者公开介绍 → ./author.ts（来自最新版作者 MD）
//   品牌资料     → ./brands-top.json、./brands-extra.json（来自机场资料库）
//   推广佣金说明 → 本文件 PROMO_*、FOOTER_TEXT、CARD_PROMO
//   品牌利益关系 → 本文件 BRAND_RELATIONS
// 真实关系发生变化时，只改 BRAND_RELATIONS，并在 RELATION_CHANGES 留下变更记录；不得为了显得独立而删除仍然有效的关系。
// 所有页面通过 components/Disclosure.astro 与 components/BrandCard.astro 读取这里的文字，页面中不另写披露段落。

/** 详细披露页地址（站内有效链接，由 site-check 第 69、81、85 项检查） */
export const DISCLOSURE_URL = '/affiliate-disclosure/';
export const DISCLOSURE_LINK_TEXT = '推广与利益披露';

/** 统一推广说明（各页面开头的披露框、品牌详情页、披露页开头） */
export const PROMO_NOTE = {
  lead: '推广说明：本站提供机场品牌资料、套餐分析及网络服务体验分享。通过本站推广链接注册或购买，本站可能获得推广佣金，但不会增加您的购买费用。具体品牌利益关系、资料来源及评价依据，请参阅『',
  tail: '』。',
};

/** 品牌卡片与品牌页推广链接旁的一句话说明 */
export const CARD_PROMO = '推广链接：通过相关链接注册或购买，本站可能获得推广佣金，但不会增加您的购买费用。';

/** 页脚文字（由 Base.astro 的 footer 渲染；「推广与利益披露」渲染为站内链接） */
export const FOOTER_TEXT = {
  lead: '专注机场推荐、品牌对比与网络服务资讯分享。本站可能通过推广链接获得佣金，但不会增加您的购买费用。详情请参阅「',
  linkText: DISCLOSURE_LINK_TEXT,
  linkHref: DISCLOSURE_URL + '#commission',
  tail: '」。',
};

export type Relation = {
  /** 披露页“关系类型”一栏 */
  type: string;
  /** 一句话说明：用于列出该品牌的页面的披露框、该品牌详情页的利益关系入口 */
  short: string;
  /** 完整说明：只在详细披露页显示 */
  detail: string;
  /** 登记日期（真实日期） */
  registered: string;
};

/**
 * 已登记的品牌利益关系（键为品牌 slug）。目前没有仍然有效的登记。
 * 新增关系时在这里登记；所有页面会自动显示。
 */
export const BRAND_RELATIONS: Record<string, Relation> = {};

export type RelationChange = { slug: string; date: string; before: string; after: string; reason: string };

/** 关系登记的变更记录（不删除，供披露页公开） */
export const RELATION_CHANGES: RelationChange[] = [
  {
    slug: 'lingdongyun',
    date: '2026-12-10',
    before: '2026-12-09 登记为“运营关系：与本站由同一运营方运营”',
    after: '撤销运营关系登记；与其他品牌相同，链接含推广参数，本站可能获得推广佣金',
    reason: '经本站运营方确认，本站与灵动云的运营关系已不存在',
  },
];

/** 未登记品牌的关系说明 */
export const RELATION_PENDING = '链接含推广参数；关系类型【待确认】';

export const relationOf = (slug: string): Relation | undefined => BRAND_RELATIONS[slug];
export const relationAnchor = (slug: string) => `${DISCLOSURE_URL}#rel-${slug}`;
export const relationChangeOf = (slug: string): RelationChange | undefined => RELATION_CHANGES.find((c) => c.slug === slug);
