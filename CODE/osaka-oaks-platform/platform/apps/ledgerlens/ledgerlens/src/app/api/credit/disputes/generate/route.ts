import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    
    // TODO: Generate dispute letter using dispute-letter-generator.ts
    // import { DisputeLetterGenerator } from '@/server/lib/dispute-letter-generator';
    // const letter = DisputeLetterGenerator.generate(body);
    
    // Save to database
    // await db.query('INSERT INTO credit_disputes (...) VALUES (...)', [...]);

    // Mock response for now
    return NextResponse.json({
      success: true,
      dispute: {
        id: 'dispute_123',
        letterText: `[Consumer Name]
[Consumer Address]

August 1, 2026

[Credit Bureau]
[Bureau Address]

RE: Dispute of Information in Credit Report

To Whom It May Concern:

I am writing to dispute information in my credit report...`,
        subject: 'Dispute - Account Information',
        status: 'draft',
      },
    });
  } catch (error) {
    console.error('Dispute generation error:', error);
    return NextResponse.json(
      { error: 'Failed to generate dispute letter' },
      { status: 500 }
    );
  }
}
