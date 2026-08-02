import { sql } from '@/lib/db';
import type { CreditReportAnalysis } from '@/domain/credit-report';
import type { DisputeLetterDraft, DisputeLetterInput } from '@/domain/dispute-letter';

export async function saveCreditReport(
  personId: string,
  filename: string | undefined,
  analysis: CreditReportAnalysis,
) {
  const rows = await sql<
    { id: string; created_at: string }[]
  >`INSERT INTO credit_report_analyses (person_id, filename, analysis) VALUES (${personId}, ${filename ?? null}, ${JSON.stringify(analysis)}::jsonb) RETURNING id, created_at`;
  return rows[0];
}
export async function latestCreditReport(personId: string) {
  const rows = await sql<
    { id: string; filename: string | null; analysis: CreditReportAnalysis; created_at: string }[]
  >`SELECT id, filename, analysis, created_at FROM credit_report_analyses WHERE person_id = ${personId} ORDER BY created_at DESC LIMIT 1`;
  return rows[0] ?? null;
}
export async function deleteCreditData(personId: string) {
  await sql`DELETE FROM credit_dispute_drafts WHERE person_id = ${personId}`;
  await sql`DELETE FROM credit_report_analyses WHERE person_id = ${personId}`;
}
export async function saveDisputeDraft(
  personId: string,
  input: DisputeLetterInput,
  draft: DisputeLetterDraft,
) {
  const rows = await sql<
    { id: string; created_at: string }[]
  >`INSERT INTO credit_dispute_drafts (person_id, input, draft) VALUES (${personId}, ${JSON.stringify(input)}::jsonb, ${JSON.stringify(draft)}::jsonb) RETURNING id, created_at`;
  return rows[0];
}
