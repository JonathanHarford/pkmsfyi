import { describe, expect, it } from 'vitest';
import { createDefaultQuizState } from './scoring';
import { decodeQuizState, encodeQuizState } from './url-state';

describe('URL state serialization (DC/NTH/MH)', () => {
	it('produces an empty query string for default quiz state', () => {
		const state = createDefaultQuizState();
		const params = encodeQuizState(state);
		expect(params.toString()).toBe('');
		expect(decodeQuizState(params)).toEqual(state);
	});

	it('round-trips a full mix of DC, NTH, and MH selections', () => {
		const state = createDefaultQuizState();
		state.platforms.macos = 'mh';
		state.platforms.ios = 'mh';
		state.platforms.web = 'nth';
		state.core.active_development = 'nth';
		state.core.open_source = 'mh';
		state.core.works_offline = 'mh';
		state.core.self_hostable = 'nth';
		state.core.subscription_free = 'nth';
		state.features.kanban_board = 'mh';
		state.features.graph_view = 'nth';

		const params = encodeQuizState(state);
		const decoded = decodeQuizState(params);
		expect(decoded).toEqual(state);
	});

	it('ignores unknown or malformed params gracefully', () => {
		const params = new URLSearchParams(
			'pmh=macos,bogus&pnth=ios,bad&cmh=open_source,fake&cnth=e2ee&cdc=active_development,nope&fmh=graph_view,not_a_feat&fnth=kanban_board'
		);
		const decoded = decodeQuizState(params);
		expect(decoded.platforms.macos).toBe('mh');
		expect(decoded.platforms.ios).toBe('nth');
		expect(decoded.core.open_source).toBe('mh');
		expect(decoded.core.e2ee).toBe('nth');
		expect(decoded.core.active_development).toBe('dc');
		expect(decoded.features.graph_view).toBe('mh');
		expect(decoded.features.kanban_board).toBe('nth');
	});
});
