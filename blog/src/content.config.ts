import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const reports = defineCollection({
	// Files starting with an underscore, like the template, are skipped.
	loader: glob({ pattern: '[^_]*.md', base: './src/content/reports' }),
	schema: z.object({
		title: z.string(),
		date: z.coerce.date(),
		summary: z.string(),
		draft: z.boolean().default(false),
	}),
});

export const collections = { reports };
