import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

/**
 * GET /api/credit/report?reportId=...
 * 
 * Fetch full credit report with tradelines, inquiries, and public records.
 */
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

    // TODO: Fetch from database
    // const report = await db.query('SELECT * FROM credit_reports WHERE id = $1 AND person_id = $2', [reportId, session.user.personId]);
    // const tradelines = await db.query('SELECT * FROM credit_tradelines WHERE credit_report_id = $1', [reportId]);
    // const inquiries = await db.query('SELECT * FROM credit_inquiries WHERE credit_report_id = $1', [reportId]);
    // const publicRecords = await db.query('SELECT * FROM credit_public_records WHERE credit_report_id = $1', [reportId]);

    // Mock response
    return NextResponse.json({
      report: {
        id: reportId,
        bureau: 'experian',
        reportDate: '2026-07-15',
        status: 'parsed',
        estimatedScore: { min: 660, max: 700, midpoint: 680 },
      },
      tradelines: [
        {
          id: 'tl_1',
          creditorName: 'Capital One',
          accountNumber: '****4821',
          accountType: 'credit_card',
          balance: 2847,
          creditLimit: 5000,
          paymentStatus: 'current',
          accountStatus: 'open',
          openedDate: '2019-03-15',
        },
        {
          id: 'tl_2',
          creditorName: 'Chase Bank',
          accountNumber: '****1523',
          accountType: 'credit_card',
          balance: 4200,
          creditLimit: 5000,
          paymentStatus: 'current',
          accountStatus: 'open',
          openedDate: '2020-06-01',
        },
      ],
      inquiries: [
        {
          id: 'inq_1',
          companyName: 'Discover Card',
          inquiryDate: '2026-01-15',
          inquiryType: 'hard',
        },
      ],
      publicRecords: [],
      reviewCandidates: [
        {
          type: 'duplicate_account',
          severity: 'medium',
          tradelines: ['tl_1', 'tl_3'],
          description: 'Possible duplicate: Capital One ****4821 appears on Experian and Equifax with different balances',
          fcraNote: 'Under FCRA § 1681e(b), furnishers must maintain reasonable procedures to ensure maximum possible accuracy',
        },
      ],
    });
  } catch (error) {
    console.error('Credit report fetch error:', error);
    return NextResponse.json(
      { error: 'Failed to fetch report' },
      { status: 500 }
    );
  }
}
