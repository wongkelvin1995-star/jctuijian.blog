import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const dateStr = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

const articles = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/articles' }),
  schema: z.object({
    title: z.string(),
    seoTitle: z.string(),
    description: z.string(),
    summary: z.string(),
    // 分类对应十大主题集群的承接栏目
    category: z.enum(['guides', 'ranking', 'pricing', 'network', 'speedtest', 'nodes', 'ip', 'clients', 'risk', 'almanac', 'wiki']),
    cluster: z.number().int().min(1).max(10),
    publishedAt: dateStr,
    updatedAt: dateStr,
    brands: z.array(z.string()).default([]),
    related: z.array(z.string()).default([]),
    faq: z.array(z.object({ q: z.string(), a: z.string() })).default([]),
    draft: z.boolean().default(false),
  }),
});

export const collections = { articles };
