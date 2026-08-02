import { NextResponse } from 'next/server';
import { generateDisputeLetter, type DisputeLetterInput } from '@/domain/dispute-letter';
import { requirePersonId } from '@/lib/plaid/session';
import { saveDisputeDraft } from '@/lib/credit-persistence';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export async function POST(req: Request) {
  const personId = await requirePersonId();
  if (!personId) {
    return NextResponse.json(
      { ok: false, error: 'Sign in required to generate dispute drafts.' },
      { status: 401 },
    );
  }

  try {
    const body = (await req.json()) as Partial<DisputeLetterInput>;
    const input: DisputeLetterInput = {
      recipientType: body.recipientType === 'furnisher' ? 'furnisher' : 'credit_bureau',
      consumerName: body.consumerName?.trim() || 'Consumer',
      consumerAddress: body.consumerAddress?.trim() || '[Your mailing address]',
      reportBureau: body.reportBureau?.trim() || 'Credit reporting company',
      reportDate: body.reportDate?.trim() || '[Report date]',
      accountName: body.accountName?.trim() || '',
      maskedAccountNumber: body.maskedAccountNumber?.trim() || '****',
      disputedField: body.disputedField?.trim() || 'account information',
      reportedValue: body.reportedValue?.trim() || '[reported value]',
      consumerClaimedValue: body.consumerClaimedValue?.trim(),
      factualExplanation: body.factualExplanation?.trim() || '',
      requestedAction: body.requestedAction ?? 'investigate',
      supportingDocuments: Array.isArray(body.supportingDocuments)
        ? body.supportingDocuments.map(String)
        : [],
      issue: body.issue,
      attestation: Boolean(body.attestation),
    };

    if (!input.accountName) {
      return NextResponse.json(
        { ok: false, error: 'Account / creditor name is required.' },
        { status: 400 },
      );
    }

    const draft = generateDisputeLetter(input);
    const saved = await saveDisputeDraft(personId, input, draft);
    return NextResponse.json({ ok: true, draft, saved });
  } catch (e) {
    return NextResponse.json(
      {
        ok: false,
        error: e instanceof Error ? e.message : 'Letter generation failed',
      },
      { status: 400 },
    );
  }
}
