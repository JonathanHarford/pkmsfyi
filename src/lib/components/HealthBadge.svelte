<script lang="ts">
	import { MAINTENANCE_LABELS, type MaintenanceStatus } from '$lib/schema/tool';

	interface Props {
		status: MaintenanceStatus;
	}

	let { status }: Props = $props();

	const styles: Record<MaintenanceStatus, { dot: string; badge: string }> = {
		active: {
			dot: 'bg-emerald-500',
			badge: 'bg-[var(--pos-bg)] text-[var(--pos-fg)] border-[var(--pos-border)]'
		},
		slowing: {
			dot: 'bg-amber-500',
			badge: 'bg-[var(--paid-bg)] text-[var(--paid-fg)] border-[var(--paid-border)]'
		},
		maintenance_mode: {
			dot: 'bg-orange-500',
			badge: 'bg-[var(--paid-bg)] text-[var(--paid-fg)] border-[var(--paid-border)]'
		},
		abandoned: {
			dot: 'bg-red-500',
			badge: 'bg-[var(--warn-bg)] text-[var(--warn-fg)] border-[var(--warn-border)]'
		}
	};
</script>

<span
	class={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[status].badge}`}
>
	<span class={`h-1.5 w-1.5 rounded-full ${styles[status].dot}`} aria-hidden="true"></span>
	{MAINTENANCE_LABELS[status]}
</span>
