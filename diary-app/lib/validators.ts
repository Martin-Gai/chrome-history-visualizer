import { z } from "zod";

export const entrySourceSchema = z.enum(["typed", "voice", "mixed"]);

export const transcriptSegmentInputSchema = z.object({
  text: z.string().trim().min(1).max(5000),
  startMs: z.number().int().nonnegative(),
  endMs: z.number().int().nonnegative(),
  languageHint: z.string().trim().min(1).max(32).optional(),
  confidence: z.number().min(0).max(1).nullable().optional()
});

export const createEntrySchema = z.object({
  title: z.string().trim().max(200).optional().or(z.literal("")),
  content: z.string().trim().min(1).max(20000),
  source: entrySourceSchema,
  transcriptSegments: z.array(transcriptSegmentInputSchema).max(300).optional()
});

export const updateEntrySchema = z.object({
  title: z.string().trim().max(200).optional().or(z.literal("")),
  content: z.string().trim().min(1).max(20000).optional()
});

export const dateFilterSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
