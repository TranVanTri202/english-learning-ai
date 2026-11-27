import { z } from "zod";

export const groqWordSchema = z.object({
  word: z.string(),
  start: z.number(),
  end: z.number(),
});

export const groqSegmentSchema = z.object({
  id: z.number().optional(),
  start: z.number(),
  end: z.number(),
  text: z.string(),
});

export const groqVerboseTranscriptionSchema = z.object({
  text: z.string(),
  language: z.string().optional(),
  segments: z.array(groqSegmentSchema).optional().default([]),
  words: z.array(groqWordSchema).optional().default([]),
});

export type GroqVerboseTranscription = z.infer<typeof groqVerboseTranscriptionSchema>;

export const lessonAnalysisSentenceSchema = z.object({
  orderIndex: z.number().int().nonnegative(),
  viText: z.string().min(1),
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]).optional(),
});

export const lessonAnalysisResultSchema = z.object({
  cefrLevel: z.enum(["A1", "A2", "B1", "B2", "C1", "C2"]),
  sentences: z.array(lessonAnalysisSentenceSchema),
});

export type LessonAnalysisResult = z.infer<typeof lessonAnalysisResultSchema>;
