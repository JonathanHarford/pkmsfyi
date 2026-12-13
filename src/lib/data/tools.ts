import rawTools from '$data/tools.json';
import type { PKMTool } from '$lib/schema/tool';

export const ALL_TOOLS: PKMTool[] = rawTools as PKMTool[];

export function getToolBySlug(slug: string): PKMTool | undefined {
	return ALL_TOOLS.find((t) => t.slug === slug);
}

export const GITHUB_REPO_URL = 'https://github.com/JonathanHarford/pkmsfyi';

export function buildFlagIssueUrl(params: {
	slug: string;
	toolName: string;
	field?: string;
	currentValue?: string;
}): string {
	const url = new URL(`${GITHUB_REPO_URL}/issues/new`);
	url.searchParams.set('template', 'flag-outdated-info.yml');
	url.searchParams.set('title', `[Data] ${params.toolName}: ${params.field ?? 'Outdated info'}`);
	url.searchParams.set('tool_slug', params.slug);
	if (params.field) url.searchParams.set('field_name', params.field);
	if (params.currentValue) url.searchParams.set('current_value', params.currentValue);
	return url.toString();
}

export function buildSuggestToolUrl(): string {
	return `${GITHUB_REPO_URL}/issues/new?template=suggest-tool.yml`;
}

export function buildSubmitReviewUrl(slug: string, toolName: string): string {
	const url = new URL(`${GITHUB_REPO_URL}/issues/new`);
	url.searchParams.set('template', 'submit-review.yml');
	url.searchParams.set('title', `[Review] ${toolName}: `);
	url.searchParams.set('tool_slug', slug);
	return url.toString();
}
