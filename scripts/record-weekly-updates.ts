import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildToolDiffUpdateEntry, upsertUpdateEntry } from '../src/lib/automation/updates.ts';
import { PKMToolSchema, type PKMTool } from '../src/lib/schema/tool.ts';
import { UpdatesFileSchema } from '../src/lib/schema/update.ts';

const toolsDir = join(process.cwd(), 'data', 'tools');
const updatesPath = join(process.cwd(), 'data', 'updates.json');
const dryRun = process.argv.includes('--dry-run');

function git(args: string[]): string {
	return execFileSync('git', args, { encoding: 'utf-8' }).trim();
}

function getBaselineCommit(): string {
	const customIdx = process.argv.indexOf('--since');
	if (customIdx !== -1 && process.argv[customIdx + 1]) {
		return process.argv[customIdx + 1];
	}
	const lastUpdatesCommit = git(['log', '-n', '1', '--format=%H', '--', 'data/updates.json']);
	if (lastUpdatesCommit) return lastUpdatesCommit;
	return git(['rev-parse', 'HEAD']);
}

function loadToolsAtCommit(ref: string): PKMTool[] {
	const output = git(['ls-tree', '-r', '--name-only', ref, 'data/tools']);
	if (!output) return [];
	const paths = output
		.split('\n')
		.map((p) => p.trim())
		.filter((p) => p.endsWith('.json'))
		.sort();

	return paths.map((filePath) => {
		const raw = execFileSync('git', ['show', `${ref}:${filePath}`], { encoding: 'utf-8' });
		return PKMToolSchema.parse(JSON.parse(raw)) as PKMTool;
	});
}

function loadCurrentTools(): PKMTool[] {
	if (!existsSync(toolsDir)) return [];
	const files = readdirSync(toolsDir)
		.filter((f) => f.endsWith('.json'))
		.sort();
	return files.map((file) => {
		const raw = readFileSync(join(toolsDir, file), 'utf-8');
		return PKMToolSchema.parse(JSON.parse(raw)) as PKMTool;
	});
}

const baselineRef = getBaselineCommit();
const beforeTools = loadToolsAtCommit(baselineRef);
const afterTools = loadCurrentTools();

const now = new Date();
const runDate = now.toISOString().slice(0, 10);

const entry = buildToolDiffUpdateEntry({
	runDate,
	runIso: now.toISOString(),
	beforeTools,
	afterTools,
	id: `weekly-${runDate}`,
	title: `Weekly updates (${runDate})`,
	source: 'telemetry'
});

if (!entry) {
	console.log(`No substantive tool changes since ${baselineRef.slice(0, 7)}.`);
	process.exit(0);
}

if (dryRun) {
	console.log(`[dry-run] Would record ${entry.id} (since ${baselineRef.slice(0, 7)}):`);
	console.log(entry.body);
	process.exit(0);
}

const existingUpdates = existsSync(updatesPath)
	? UpdatesFileSchema.parse(JSON.parse(readFileSync(updatesPath, 'utf-8')))
	: [];
const nextUpdates = UpdatesFileSchema.parse(upsertUpdateEntry(existingUpdates, entry));
writeFileSync(updatesPath, JSON.stringify(nextUpdates, null, 2) + '\n');
console.log(`Recorded ${entry.id} (since ${baselineRef.slice(0, 7)}):\n${entry.body}`);
