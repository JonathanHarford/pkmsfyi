import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { PKMToolSchema, type PKMTool } from '../src/lib/schema/tool.ts';
import { UpdatesFileSchema, type UpdateEntry } from '../src/lib/schema/update.ts';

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

export function loadAndValidateUpdates(
	updatesPath = join(process.cwd(), 'data', 'updates.json')
): {
	updates: UpdateEntry[];
	errors: string[];
} {
	if (!existsSync(updatesPath)) {
		return { updates: [], errors: [] };
	}

	let raw: unknown;
	try {
		raw = JSON.parse(readFileSync(updatesPath, 'utf-8'));
	} catch (err) {
		return {
			updates: [],
			errors: [`updates.json: Invalid JSON — ${(err as Error).message}`]
		};
	}

	const parsed = UpdatesFileSchema.safeParse(raw);
	if (!parsed.success) {
		return {
			updates: [],
			errors: parsed.error.issues.map(
				(issue) => `updates.json [${issue.path.join('.')}]: ${issue.message}`
			)
		};
	}

	const errors: string[] = [];
	const seenIds = new Set<string>();
	for (const entry of parsed.data) {
		if (seenIds.has(entry.id)) {
			errors.push(`updates.json: duplicate id "${entry.id}"`);
		}
		seenIds.add(entry.id);
	}

	return { updates: parsed.data, errors };
}

if (import.meta.url === `file://${process.argv[1]}`) {
	const { tools, errors: toolErrors } = loadAndValidateTools();
	const { updates, errors: updateErrors } = loadAndValidateUpdates();
	const errors = [...toolErrors, ...updateErrors];
	if (errors.length > 0) {
		console.error(`Validation failed with ${errors.length} error(s):`);
		for (const e of errors) console.error(`  - ${e}`);
		process.exit(1);
	}
	console.log(
		`✓ Validated ${tools.length} tool files in data/tools/ and ${updates.length} entries in data/updates.json`
	);
}
