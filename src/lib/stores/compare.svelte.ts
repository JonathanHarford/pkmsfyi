import { browser } from '$app/environment';

const STORAGE_KEY = 'pkmsfyi-compare';
const MAX_COMPARE = 4;

function loadInitial(): string[] {
	if (!browser) return [];
	try {
		const raw = sessionStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed = JSON.parse(raw);
		if (Array.isArray(parsed)) {
			return parsed.filter((s): s is string => typeof s === 'string').slice(0, MAX_COMPARE);
		}
	} catch {}
	return [];
}

class CompareStore {
	slugs = $state<string[]>(loadInitial());

	private persist() {
		if (!browser) return;
		try {
			sessionStorage.setItem(STORAGE_KEY, JSON.stringify(this.slugs));
		} catch {}
	}

	has(slug: string): boolean {
		return this.slugs.includes(slug);
	}

	toggle(slug: string) {
		if (this.slugs.includes(slug)) {
			this.slugs = this.slugs.filter((s) => s !== slug);
		} else if (this.slugs.length < MAX_COMPARE) {
			this.slugs = [...this.slugs, slug];
		}
		this.persist();
	}

	set(slugs: string[]) {
		this.slugs = [...new Set(slugs)].slice(0, MAX_COMPARE);
		this.persist();
	}

	remove(slug: string) {
		this.slugs = this.slugs.filter((s) => s !== slug);
		this.persist();
	}

	clear() {
		this.slugs = [];
		this.persist();
	}

	get isFull(): boolean {
		return this.slugs.length >= MAX_COMPARE;
	}
}

export const compareStore = new CompareStore();
export const MAX_COMPARE_TOOLS = MAX_COMPARE;
