import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAndValidateTools } from './validate-data.ts';

function toYaml(value: unknown, indent = 0): string {
	const pad = '  '.repeat(indent);

	if (value === null || value === undefined) return 'null';
	if (typeof value === 'boolean' || typeof value === 'number') return String(value);
	if (typeof value === 'string') {
		if (
			value === '' ||
			/[:#\-\n\r\t"'{}[\],&*!?|>%@`]/.test(value) ||
			/^\s|\s$/.test(value) ||
			/^(true|false|null|yes|no|on|off|\d+(\.\d+)?)$/i.test(value)
		) {
			return JSON.stringify(value);
		}
		return value;
	}

	if (Array.isArray(value)) {
		if (value.length === 0) return '[]';
		return value
			.map((item) => {
				if (item !== null && typeof item === 'object') {
					const nested = toYaml(item, indent + 1);
					const lines = nested.split('\n');
					return `${pad}- ${lines[0].trimStart()}\n${lines.slice(1).join('\n')}`.trimEnd();
				}
				return `${pad}- ${toYaml(item, indent + 1)}`;
			})
			.join('\n');
	}

	if (typeof value === 'object') {
		const entries = Object.entries(value as Record<string, unknown>).filter(
			([, v]) => v !== undefined
		);
		if (entries.length === 0) return '{}';
		return entries
			.map(([k, v]) => {
				if (v !== null && typeof v === 'object') {
					const isEmptyArr = Array.isArray(v) && v.length === 0;
					const isEmptyObj = !Array.isArray(v) && Object.keys(v).length === 0;
					if (isEmptyArr || isEmptyObj) {
						return `${pad}${k}: ${isEmptyArr ? '[]' : '{}'}`;
					}
					return `${pad}${k}:\n${toYaml(v, indent + 1)}`;
				}
				return `${pad}${k}: ${toYaml(v, indent + 1)}`;
			})
			.join('\n');
	}

	return String(value);
}

const { tools, errors } = loadAndValidateTools();

if (errors.length > 0) {
	console.error(`Build failed: ${errors.length} schema error(s):`);
	for (const e of errors) console.error(`  - ${e}`);
	process.exit(1);
}

const sorted = [...tools].sort((a, b) => a.name.localeCompare(b.name));

const genDir = join(process.cwd(), 'src', 'lib', 'generated');
mkdirSync(genDir, { recursive: true });
const jsonPath = join(genDir, 'tools.json');
writeFileSync(jsonPath, JSON.stringify(sorted));

const publicDataDir = join(process.cwd(), 'static', 'data');
mkdirSync(publicDataDir, { recursive: true });
const yamlPath = join(publicDataDir, 'tools.yaml');
const yamlHeader = [
	'# pkms.fyi — Open PKM Dataset',
	`# Tools: ${sorted.length}`,
	`# Generated: ${new Date().toISOString().slice(0, 10)}`,
	'# License: Open data — primary source URLs included per claim.',
	'',
	''
].join('\n');
writeFileSync(yamlPath, yamlHeader + toYaml({ tools: sorted }) + '\n');

console.log(`✓ Bundled ${sorted.length} tools into ${jsonPath} and ${yamlPath}`);
