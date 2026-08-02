import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';

/**
 * POST /api/pdf/extract
 * 
 * Extract data from uploaded PDF documents.
 * Handles credit reports, bank statements, loan statements, etc.
 * 
 * Returns creditAnalysis field for credit report PDFs.
 */
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const documentType = formData.get('type') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    // TODO: Process PDF with parser pipeline
    // import { DocumentClassifier } from '@/server/lib/parsers/document-classifier';
    // import { CreditReportParser } from '@/server/lib/parsers/credit-report-parser';
    // 
    // 1. Classify document type (if not provided)
    // const classifier = new DocumentClassifier();
    // const classification = await classifier.parse(pdfBuffer);
    // 
    // 2. Route to appropriate parser
    // if (classification.documentType === 'credit_report') {
    //   const parser = new CreditReportParser();
    //   const result = await parser.parse(pdfBuffer);
    //   return { ...result, creditAnalysis: analyzeCreditData(result) };
    // }

    // Mock response
    const isCreditReport = documentType === 'credit_report' || file.name.toLowerCase().includes('credit');

    const response: any = {
      success: true,
      documentType: isCreditReport ? 'credit_report' : 'bank_statement',
      extractedData: {
        institution: isCreditReport ? 'Experian' : 'Chase Bank',
        accountNumber: '****4821',
        statementDate: '2026-07-15',
        pages: 8,
      },
    };

    // Add creditAnalysis for credit reports
    if (isCreditReport) {
      response.creditAnalysis = {
        bureau: 'experian',
        tradelinesFound: 12,
        inquiriesFound: 1,
        publicRecordsFound: 0,
        accountSummary: {
          openAccounts: 10,
          closedAccounts: 2,
          totalBalance: 18420,
          totalCreditLimit: 45000,
          utilizationRate: 40.9,
        },
        reviewCandidates: [
          {
            type: 'high_utilization',
            severity: 'medium',
            accounts: ['Capital One ****4821', 'Chase ****1523'],
            description: 'Two accounts with utilization above 50%',
            fcraNote: 'High utilization may negatively impact credit scores (30% weight in FICO)',
          },
          {
            type: 'status_mismatch',
            severity: 'low',
            accounts: ['Discover ****8932'],
            description: 'Account reported as "Open" but may be closed per recent statement',
            fcraNote: 'Under FCRA § 1681s-2(b), furnishers must promptly investigate disputes',
          },
        ],
        estimatedImpact: {
          scoreRange: [660, 700],
          primaryFactors: ['Payment History: Positive', 'Utilization: Fair (41%)', 'Age: Good (4.2 years)'],
        },
      };
    }

    return NextResponse.json(response);
  } catch (error) {
    console.error('PDF extraction error:', error);
    return NextResponse.json(
      { error: 'Failed to extract PDF data' },
      { status: 500 }
    );
  }
}
