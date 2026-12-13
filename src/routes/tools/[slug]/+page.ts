import { error } from '@sveltejs/kit';
import { ALL_TOOLS, getToolBySlug } from '$lib/data/tools';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => {
	return ALL_TOOLS.map((t) => ({ slug: t.slug }));
};

export const load: PageLoad = ({ params }) => {
	const tool = getToolBySlug(params.slug);
	if (!tool) {
		error(404, `Tool "${params.slug}" not found`);
	}
	return { tool };
};
