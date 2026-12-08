import { getCollection } from 'astro:content';

/** All reports, newest first. Drafts only show up while developing. */
export async function getReports() {
	const reports = await getCollection('reports', ({ data }) => import.meta.env.DEV || !data.draft);
	return reports.sort((a, b) => b.data.date.getTime() - a.data.date.getTime());
}
