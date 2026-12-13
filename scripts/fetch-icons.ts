import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const toolsDir = join(process.cwd(), 'data', 'tools');
const outDir = join(process.cwd(), 'static', 'icons', 'tools');
mkdirSync(outDir, { recursive: true });

const files = readdirSync(toolsDir)
	.filter((f) => f.endsWith('.json'))
	.sort();

const fetched: string[] = [];
const failed: string[] = [];

for (const file of files) {
	const tool = JSON.parse(readFileSync(join(toolsDir, file), 'utf-8')) as {
		slug: string;
		website_url: string;
	};
	const host = new URL(tool.website_url).hostname;
	const url = `https://www.google.com/s2/favicons?domain=${encodeURIComponent(host)}&sz=64`;

	try {
		const res = await fetch(url, { redirect: 'follow' });
		if (!res.ok) throw new Error(`HTTP ${res.status}`);
		const buf = Buffer.from(await res.arrayBuffer());
		// Skip tiny 16x16 generic globe fallback (~726 bytes is often generic, still valid PNG > 100 bytes)
		if (buf.length < 100) throw new Error(`Too small (${buf.length}B)`);
		writeFileSync(join(outDir, `${tool.slug}.png`), buf);
		fetched.push(tool.slug);
	} catch (err) {
		failed.push(`${tool.slug} (${(err as Error).message})`);
	}
}

console.log(`Fetched ${fetched.length}/${files.length} icons into static/icons/tools/`);
if (failed.length > 0) {
	console.log(`Failed: ${failed.join(', ')}`);
}
