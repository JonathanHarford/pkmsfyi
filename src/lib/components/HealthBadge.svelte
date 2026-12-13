<script lang="ts">
	import { MAINTENANCE_LABELS, type MaintenanceStatus } from '$lib/schema/tool';

	interface Props {
		status: MaintenanceStatus;
	}

	let { status }: Props = $props();

	const textColors: Record<MaintenanceStatus, string> = {
		active: 'text-[var(--fg)] font-medium',
		slowing: 'text-[var(--paid-fg)] font-medium',
		maintenance_mode: 'text-[var(--paid-fg)] font-medium',
		abandoned: 'text-[var(--warn-fg)] font-medium'
	};
</script>

<span class={`text-xs ${textColors[status]}`}>
	{MAINTENANCE_LABELS[status]}
</span>
