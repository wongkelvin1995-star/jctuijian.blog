// 数据映射审计：对每个品牌，在资料库原文的对应行范围中查找核心字段，
// 找出“资料库有写、但 JSON 为空”的字段（已有资料未读取）。只读，不修改任何文件。
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = process.cwd();
const lib = readFileSync(join(ROOT, 'source-materials/机场资料库_34家_全部已核实_2026-12-09.md'), 'utf8').split(/\r?\n/);
const brands = [...JSON.parse(readFileSync(join(ROOT, 'src/data/brands-top.json'), 'utf8')), ...JSON.parse(readFileSync(join(ROOT, 'src/data/brands-extra.json'), 'utf8'))];

const FIELDS = {
  protocol: /^\s*-\s*(协议|支持协议)[:：]/,
  payment: /^\s*-\s*(付款方式|支付方式|付款|支付)[:：]/,
  support: /^\s*-\s*(客服|客服渠道|联系方式|售后客服)[:：]/,
  refund: /^\s*-\s*(退款|退款政策|售后)[:：]/,
  multiplier: /^\s*-\s*倍率[:：]/,
  platforms: /^\s*-\s*(支持系统|支持平台|客户端|官方客户端)[:：]/,
};
const KW = { protocol: /协议|VLESS|VMess|Trojan|Shadowsocks|Hysteria/i, payment: /支付宝|微信|USDT|付款/, support: /客服|工单|Telegram/, refund: /退款/, multiplier: /倍率/, platforms: /Windows|macOS|iOS|Android/ };

let unmapped = 0;
for (const b of brands) {
  const [s, e] = b.sourceLines.split('-').map(Number);
  const sec = lib.slice(s - 1, e);
  const out = [];
  for (const [k, re] of Object.entries(FIELDS)) {
    if (b[k] != null && b[k] !== '') continue;
    const line = sec.find((l) => re.test(l));
    const kwLines = sec.filter((l) => KW[k].test(l)).length;
    if (line) { out.push(`  ✗ ${k}: 资料库有字段行 → ${line.trim().slice(0, 90)}`); unmapped++; }
    else out.push(`  · ${k}: 资料库无字段行（关键词出现 ${kwLines} 行）`);
  }
  if (out.length) console.log(`${b.slug}\n${out.join('\n')}`);
}
console.log(`\n已有资料未读取：${unmapped} 处`);
