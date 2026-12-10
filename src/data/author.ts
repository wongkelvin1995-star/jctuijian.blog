// 作者公开介绍的唯一数据源：Kelvin-Author-Profile.md v3.1.0（2026-12-10）。
// 作者卡片、侧栏、作者页、首页作者模块、关于本站、页脚、Meta、JSON-LD、RSS 都从这里读取。
// 只放作者本人的公开介绍；商业关系另见 ./disclosure.ts，修改本文件不会影响披露内容。
// 不输出 jobTitle、sameAs、worksFor、affiliation、email 等无法证实或不应公开的属性。
import { SITE_URL } from './site';

export const AUTHOR = {
  id: 'kelvin',
  name: 'Kelvin',
  alternateName: '凯文',
  displayName: 'Kelvin（凯文）',
  identity: '机场网络编辑爱好者',
  siteRole: '作者与内容编辑',
  url: '/author/kelvin/',
  // 联系邮箱只以可见文字出现在作者页与联系页；不写入 JSON-LD
  email: 'wongkelvin1995@gmail.com',
  // 头像 kelvin-avatar.png（460×460）尚未放入项目；放到 public/images/author/ 后改为 '/images/author/kelvin-avatar.png'
  avatar: null as string | null,
  avatarAlt: '作者 Kelvin（凯文）的头像',
  // 03.1 极简版
  bioMinimal: 'Kelvin（凯文），机场网络编辑爱好者，关注机场服务与网络加速技术，在本站整理和分享网络知识。',
  // 03.2 侧栏版
  bioSidebar: 'Kelvin（凯文），机场网络编辑爱好者。在这里整理和分享机场与网络加速知识，力求内容真实、来源清楚。',
  // 03.3 简短版
  bioShort:
    'Kelvin（凯文）是一名机场网络编辑爱好者，关注机场服务、网络加速技术与互联网连接体验。分享的初衷，是把了解到的网络知识整理清楚，帮助读者看懂不同服务的特点与选择方法。内容力求真实，写明资料来源与时间。',
  // 内容方向（用于关于本站与首页作者模块）
  topics: '机场品牌资料整理、网络加速服务研究、客户端知识分享、套餐分析与网络连接体验',
  // 06：三个基础主题 + 本站主题，共 6 个
  knowsAbout: ['机场服务', '网络加速技术', '互联网连接体验', '机场套餐价格分析', '网络节点与线路类型', '原生 IP 与 IP 属性'],
};

export const AUTHOR_ABS_URL = SITE_URL + AUTHOR.url;
export const AUTHOR_PERSON_ID = AUTHOR_ABS_URL + '#person';

/** 全站统一的 Person 节点 */
export const authorPerson = () => ({
  '@context': 'https://schema.org',
  '@type': 'Person',
  '@id': AUTHOR_PERSON_ID,
  name: AUTHOR.name,
  alternateName: AUTHOR.alternateName,
  url: AUTHOR_ABS_URL,
  description: AUTHOR.bioShort,
  knowsAbout: AUTHOR.knowsAbout,
  ...(AUTHOR.avatar ? { image: SITE_URL + AUTHOR.avatar } : {}),
});
