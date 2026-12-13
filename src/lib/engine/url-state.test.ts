import { describe, expect, it } from 'vitest';
import { createDefaultQuizState } from './scoring';
import { decodeQuizState, encodeQuizState } from './url-state';

describe('URL state serialization', () => {
	it('produces an empty query string for default quiz state', () => {
		const state = createDefaultQuizState();
		const params = encodeQuizState(state);
		expect(params.toString()).toBe('');
		expect(decodeQuizState(params)).toEqual(state);
	});

	it('round-trips a fully populated quiz state', () => {
		const state = createDefaultQuizState();
		state.filters = {
			platforms: ['macos', 'ios'],
			budget: 'free_only',
			requireLocalStorage: true,
			requireE2EE: true,
			requireOSS: true,
			requireOfflineFirst: true,
			excludeAbandoned: false
		};
		state.preferences = {
			mentalModels: ['files_and_folders', 'spatial_canvas'],
			tinkering: 'plug_and_play',
			upkeep: 'ai_automated',
			collaboration: 'team',
			featurePriorities: {
				graph_view: 3,
				kanban_board: 1
			},
			mobileCapturePriority: 3,
			portabilityPriority: 1
		};

		const params = encodeQuizState(state);
		const decoded = decodeQuizState(params);
		expect(decoded).toEqual(state);
	});

	it('gracefully ignores malformed or unknown query parameters', () => {
		const params = new URLSearchParams(
			'p=macos,bogus_os,macos&b=invalid&mm=not_a_model,outliner_blocks&t=nope&u=nope&c=nope&f=not_real:3,graph_view:9,kanban_board:1&mob=99&port=3'
		);
		const decoded = decodeQuizState(params);
		expect(decoded.filters.platforms).toEqual(['macos']);
		expect(decoded.filters.budget).toBe('subscription_ok');
		expect(decoded.preferences.mentalModels).toEqual(['outliner_blocks']);
		expect(decoded.preferences.tinkering).toBe('moderate');
		expect(decoded.preferences.upkeep).toBe('any');
		expect(decoded.preferences.collaboration).toBe('solo');
		expect(decoded.preferences.featurePriorities).toEqual({ kanban_board: 1 });
		expect(decoded.preferences.mobileCapturePriority).toBe(0);
		expect(decoded.preferences.portabilityPriority).toBe(3);
	});
});
