import { describe, expect, it } from 'vitest';
import {
	FEATURE_KEYS,
	FEATURE_LABELS,
	FeatureEntrySchema,
	PKMToolSchema,
	SUPPORT_LEVEL_META
} from './tool';
import { ALL_TOOLS } from '$lib/data/tools';

describe('PKMToolSchema', () => {
	it('validates every bundled tool in the dataset', () => {
		expect(ALL_TOOLS.length).toBeGreaterThanOrEqual(25);
		for (const tool of ALL_TOOLS) {
			const res = PKMToolSchema.safeParse(tool);
			expect(res.success, `Tool ${tool.slug} should be valid`).toBe(true);
		}
	});

	it('rejects invalid slugs, URLs, and dates', () => {
		const sample = structuredClone(ALL_TOOLS[0]);
		const badSlug = PKMToolSchema.safeParse({ ...sample, slug: 'Not Valid!' });
		expect(badSlug.success).toBe(false);

		const badUrl = PKMToolSchema.safeParse({ ...sample, website_url: 'not-a-url' });
		expect(badUrl.success).toBe(false);

		const badDate = PKMToolSchema.safeParse({
			...sample,
			health: { ...sample.health, last_verified_date: '12/13/2026' }
		});
		expect(badDate.success).toBe(false);
	});

	it('defines labels for every feature key and support level', () => {
		for (const key of FEATURE_KEYS) {
			expect(FEATURE_LABELS[key].label.length).toBeGreaterThan(0);
		}
		expect(Object.keys(SUPPORT_LEVEL_META)).toHaveLength(7);
	});

	it('requires a source_url with evidence when a feature status is planned', () => {
		const missingUrl = FeatureEntrySchema.safeParse({
			status: 'planned',
			note: 'On the public roadmap.'
		});
		expect(missingUrl.success).toBe(false);

		const withUrl = FeatureEntrySchema.safeParse({
			status: 'planned',
			note: 'On the public roadmap.',
			source_url: 'https://example.com/roadmap'
		});
		expect(withUrl.success).toBe(true);
	});
});
