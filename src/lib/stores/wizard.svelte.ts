class WizardStore {
	query = $state('');

	setQuery(qs: string) {
		this.query = qs.startsWith('?') ? qs.slice(1) : qs;
	}

	get href(): string {
		return this.query ? `/?${this.query}` : '/';
	}
}

export const wizardStore = new WizardStore();
