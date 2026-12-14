import { z } from 'zod';

export const UpdateSourceSchema = z.enum(['manual', 'telemetry']);
export type UpdateSource = z.infer<typeof UpdateSourceSchema>;

export const UpdateEntrySchema = z.object({
	id: z
		.string()
		.min(1)
		.regex(/^[a-z0-9-]+$/, 'Update id must be lowercase alphanumeric with hyphens'),
	date: z
		.string()
		.regex(
			/^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2}:\d{2}(\.\d+)?Z)?$/,
			'Date must be YYYY-MM-DD or UTC ISO-8601 timestamp'
		),
	title: z.string().min(1).optional(),
	body: z.string().min(1),
	source: UpdateSourceSchema.default('manual')
});

export type UpdateEntry = z.infer<typeof UpdateEntrySchema>;

export const UpdatesFileSchema = z.array(UpdateEntrySchema);
