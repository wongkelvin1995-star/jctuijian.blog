// @ts-check
import { defineConfig } from 'astro/config';

// jctuijian.blog：纯静态输出（SSG），兼容 Cloudflare Pages。
// URL 策略：HTTPS、非 www、目录形式并统一带尾斜杠。
export default defineConfig({
  site: 'https://jctuijian.blog',
  trailingSlash: 'always',
  output: 'static',
  build: {
    format: 'directory',
    inlineStylesheets: 'always',
  },
  compressHTML: true,
  devToolbar: { enabled: false },
});
