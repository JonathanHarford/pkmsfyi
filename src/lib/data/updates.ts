import rawUpdates from '$data/updates.json';
import type { UpdateEntry } from '$lib/schema/update';

export const ALL_UPDATES: UpdateEntry[] = rawUpdates as UpdateEntry[];
