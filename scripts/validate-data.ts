import { readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { PKMToolSchema, type PKMTool } from '../src/lib/schema/tool.ts';

export function loadAndValidateTools(toolsDir = join(process.cwd(), 'data', 'tools')): {
	tools: PKMTool[];
	errors: string[];
} {
	const files = readdirSync(toolsDir)
		.filter((f) => f.endsWith('.json'))
		.sort();

	const tools: PKMTool[] = [];
	const errors: string[] = [];
	const seenSlugs = new Set<string>();

	for (const file of files) {
		const fullPath = join(toolsDir, file);
		const expectedSlug = basename(file, '.json');
		let raw: unknown;
		try {
			raw = JSON.parse(readFileSync(fullPath, 'utf-8'));
		} catch (err) {
			errors.push(`${file}: Invalid JSON — ${(err as Error).message}`);
			continue;
		}

		const parsed = PKMToolSchema.safeParse(raw);
		if (!parsed.success) {
			for (const issue of parsed.error.issues) {
				errors.push(`${file} [${issue.path.join('.')}]: ${issue.message}`);
			}
			continue;
		}

		if (parsed.data.slug !== expectedSlug) {
			errors.push(`${file}: slug "${parsed.data.slug}" does not match filename "${expectedSlug}.json"`);
			continue;
		}

		if (seenSlugs.has(parsed.data.slug)) {
			errors.push(`${file}: duplicate slug "${parsed.data.slug}"`);
			continue;
		}

		seenSlugs.add(parsed.data.slug);
		tools.push(parsed.data);
	}

	return { tools, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { tools, errors } = loadAndValidateTools();
	if (errors.length > 0) {
		console.error(`Validation failed with ${errors.length} error(s):`);
		for (const e of errors) console.error(`  - ${e}`);
		process.exit(1);
	}
	console.log(`✓ Validated ${tools.length} tool files in data/tools/`);
}
