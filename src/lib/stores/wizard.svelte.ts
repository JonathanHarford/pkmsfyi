import { ALL_TOOLS } from '$lib/data/tools';
import { evaluateTools } from '$lib/engine/scoring';
import { decodeQuizState } from '$lib/engine/url-state';

class WizardStore {
	query = $state('');

	setQuery(qs: string) {
		this.query = qs.startsWith('?') ? qs.slice(1) : qs;
	}

	get hasCriteria(): boolean {
		return this.query.length > 0;
	}

	get matchCount(): number {
		if (!this.query) return ALL_TOOLS.length;
		const state = decodeQuizState(new URLSearchParams(this.query));
		return evaluateTools(ALL_TOOLS, state).matches.length;
	}

	get wizardHref(): string {
		return this.query ? `/?${this.query}` : '/';
	}

	get resultsHref(): string {
		return this.query ? `/tools?${this.query}` : '/tools';
	}
}

export const wizardStore = new WizardStore();
