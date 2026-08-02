import { NextRequest, NextResponse } from 'next/server';
import { generateDisputeLetter, LetterGateError } from '@/server/lib/legal/letter-generator';
import type { LetterRequest, DisputeItem } from '@/server/lib/legal/letter-generator';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      consumer_name,
      consumer_address,
      consumer_city_state_zip,
      report_number,
      report_date,
      bureau,
      items,
      enclosures,
      attestation
    } = body;

    if (!attestation) {
      return NextResponse.json(
        {
          error: 'Attestation required',
          message: 'You must attest that the information provided is accurate to the best of your knowledge'
        },
        { status: 400 }
      );
    }

    if (!consumer_name || !consumer_address || !consumer_city_state_zip) {
      return NextResponse.json(
        { error: 'Consumer information required (name, address, city/state/zip)' },
        { status: 400 }
      );
    }

    if (!bureau || !['experian', 'equifax', 'transunion'].includes(bureau)) {
      return NextResponse.json(
        { error: 'Valid bureau required (experian, equifax, transunion)' },
        { status: 400 }
      );
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: 'At least one dispute item required' },
        { status: 400 }
      );
    }

    const letterRequest: LetterRequest = {
      consumer_name,
      consumer_address,
      consumer_city_state_zip,
      report_number,
      report_date,
      recipient_key: bureau,
      items: items as DisputeItem[],
      enclosures: enclosures || [],
      letter_date: new Date()
    };

    const letterText = generateDisputeLetter(letterRequest);

    return NextResponse.json({
      success: true,
      dispute: {
        id: `dispute_${Date.now()}`,
        bureau,
        letterText,
        subject: `Dispute of inaccurate information in credit report`,
        status: 'draft',
        generatedAt: new Date().toISOString(),
        mailingInstructions: [
          'Print this letter and supporting documents',
          'Sign the letter by hand above your printed name',
          'Make copies for your records',
          'Send via USPS Certified Mail with Return Receipt Requested',
          'Keep the tracking number and green receipt card',
          'Bureau must respond within 30 days of receipt (45 days if you send additional info)'
        ],
        legalBasis: [
          'Fair Credit Reporting Act (15 U.S.C. § 1681i)',
          'Regulation V (12 CFR § 1022.43)',
          'CFPB Consumer Dispute Guidelines'
        ],
        warnings: [
          'DO NOT make false statements or provide inaccurate information',
          'Keep all receipts, tracking numbers, and certified mail cards',
          'Document all communications with bureaus',
          'If disputing directly with furnisher, do so in parallel with bureau dispute',
          'Never use phrases like "violated", "must delete", or other legal conclusions'
        ]
      }
    });
  } catch (error) {
    console.error('Dispute letter generation error:', error);
    
    if (error instanceof LetterGateError) {
      return NextResponse.json(
        { error: 'Letter validation failed', details: error.message },
        { status: 400 }
      );
    }

    return NextResponse.json(
      { error: 'Failed to generate dispute letter', details: error instanceof Error ? error.message : String(error) },
      { status: 500 }
    );
  }
}
