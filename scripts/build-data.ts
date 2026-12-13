import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { loadAndValidateTools } from './validate-data.ts';

const { tools, errors } = loadAndValidateTools();

if (errors.length > 0) {
	console.error(`Build failed: ${errors.length} schema error(s):`);
	for (const e of errors) console.error(`  - ${e}`);
	process.exit(1);
}

const outDir = join(process.cwd(), 'src', 'lib', 'generated');
mkdirSync(outDir, { recursive: true });

const sorted = [...tools].sort((a, b) => a.name.localeCompare(b.name));
const outPath = join(outDir, 'tools.json');
writeFileSync(outPath, JSON.stringify(sorted));

console.log(`✓ Bundled ${sorted.length} tools into ${outPath}`);
