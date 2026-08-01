import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const reportId = searchParams.get('reportId');

    if (!reportId) {
      return NextResponse.json(
        { error: 'Report ID required' },
        { status: 400 }
      );
    }

    // TODO: Fetch credit report and calculate score
    // const report = await db.query('SELECT * FROM credit_reports WHERE id = $1', [reportId]);
    // const tradelines = await db.query('SELECT * FROM credit_tradelines WHERE credit_report_id = $1', [reportId]);
    // const inquiries = await db.query('SELECT * FROM credit_inquiries WHERE credit_report_id = $1', [reportId]);
    // const publicRecords = await db.query('SELECT * FROM credit_public_records WHERE credit_report_id = $1', [reportId]);
    
    // import { CreditScoreEstimator } from '@/server/lib/credit-score-estimator';
    // const estimate = CreditScoreEstimator.estimate(tradelines, inquiries, publicRecords);

    // Mock response for now
    return NextResponse.json({
      estimatedRange: [660, 700],
      midpoint: 680,
      confidence: 'moderate',
      rating: 'good',
      categoryScores: [
        {
          category: 'Payment History',
          weight: 0.35,
          score: 85,
          rating: 'good',
          description: '85/100 - Payment history accounts for 35% of FICO scores',
          factors: ['No negative payment history detected'],
        },
        {
          category: 'Amounts Owed (Utilization)',
          weight: 0.30,
          score: 65,
          rating: 'fair',
          description: '47% utilization - Utilization accounts for 30% of FICO scores',
          factors: ['Fair utilization: 47% - consider paying down balances'],
        },
      ],
      recommendations: [
        'Pay down revolving balances by $2,400 to reach 30% utilization',
        'Keep older accounts open to improve average age',
      ],
    });
  } catch (error) {
    console.error('Score calculation error:', error);
    return NextResponse.json(
      { error: 'Failed to calculate score' },
      { status: 500 }
    );
  }
}
