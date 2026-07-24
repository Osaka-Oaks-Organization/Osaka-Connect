import { z } from 'zod';

export const EncodedKindSchema = z.enum(['deadline', 'eligibility', 'standard']);

export const AssertionSchema = z.object({
  id: z.string(),
  valid_from: z.string(),
  valid_to: z.string().nullable(),
  knowledge_from: z.string(),
  knowledge_to: z.string().nullable(),
  note: z.string().optional(),
  params: z.record(z.unknown()).default({}),
});

export const RuleDocumentSchema = z
  .object({
    id: z.string(),
    citation: z.string(),
    title: z.string(),
    encodability: z.enum(['rule', 'standard']),
    kind: EncodedKindSchema,
    assertions: z.array(AssertionSchema).min(1),
    evidenceNeeded: z.array(z.string()).min(1),
  })
  .superRefine((doc, ctx) => {
    if (doc.encodability === 'standard' && doc.kind === 'deadline') {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message:
          'encodability:standard cannot use kind:deadline — judgment is not mechanical',
      });
    }
  });

export type RuleDocument = z.infer<typeof RuleDocumentSchema>;
export type RuleAssertion = z.infer<typeof AssertionSchema>;

export type EvaluationResult =
  | {
      status: 'applicable';
      assertionId: string;
      params: Record<string, unknown>;
      note?: string;
    }
  | {
      status: 'not_applicable';
      reason: string;
    };
