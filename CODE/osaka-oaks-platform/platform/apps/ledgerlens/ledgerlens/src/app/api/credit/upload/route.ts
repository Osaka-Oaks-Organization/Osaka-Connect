import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;
    const bureau = formData.get('bureau') as string | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Validate file type
    if (file.type !== 'application/pdf') {
      return NextResponse.json(
        { error: 'Only PDF files are supported' },
        { status: 400 }
      );
    }

    // Create credit reports directory
    const uploadsDir = join(process.cwd(), 'uploads', 'credit-reports', session.user.personId);
    await mkdir(uploadsDir, { recursive: true });

    // Generate unique filename
    const timestamp = Date.now();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
    const filename = `${timestamp}_${sanitizedName}`;
    const filepath = join(uploadsDir, filename);

    // Write file to disk
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Create credit report record
    const creditReport = {
      id: `cr_${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
      filename: file.name,
      filepath,
      uploadDate: new Date().toISOString(),
      bureau: bureau || null,
      status: 'uploaded',
      personId: session.user.personId,
    };

    // Process credit report
    const { CreditReportParser } = await import('@/server/lib/parsers/credit-report-parser');
    const { CreditHealthEstimator } = await import('@/server/lib/credit/credit-health-estimator');
    const { evaluate } = await import('@/server/lib/legal/legal-engine');

    const parser = new CreditReportParser();
    const parseResult = await parser.parse({
      id: creditReport.id,
      filename: file.name,
      filepath,
      uploadDate: creditReport.uploadDate
    });

    const tradelines = parseResult.metadata?.tradelines || [];
    const inquiries = parseResult.metadata?.inquiries || [];
    const publicRecords = parseResult.metadata?.publicRecords || [];

    // Estimate credit health
    const healthEstimate = CreditHealthEstimator.estimate(tradelines);

    // Analyze for FCRA issues
    const legalTradelines = tradelines.map(t => ({
      id: t.id,
      creditor: t.creditorName,
      account_mask: t.accountNumberMasked,
      is_derogatory: t.accountStatus === 'charge_off' || t.accountStatus === 'collection',
      dofd: t.openedDate ? new Date(t.openedDate) : undefined,
      last_activity: t.lastReportedDate ? new Date(t.lastReportedDate) : undefined,
      balance: t.balance,
      credit_limit: t.creditLimit,
      status: t.accountStatus,
      record_type: t.accountType,
      bureau_values: { [t.bureau]: { balance: t.balance, status: t.accountStatus } }
    }));

    const findings = evaluate(legalTradelines, {});

    return NextResponse.json({
      success: true,
      creditReport: {
        ...creditReport,
        processed: true,
        tradelines,
        inquiries,
        publicRecords,
        healthEstimate,
        findings: findings.filter(f => f.letter_eligible),
        summary: {
          totalAccounts: tradelines.length,
          totalInquiries: inquiries.length,
          totalPublicRecords: publicRecords.length,
          actionableFindings: findings.filter(f => f.severity === 'actionable').length
        }
      }
    });
  } catch (error) {
    console.error('Credit report upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}
