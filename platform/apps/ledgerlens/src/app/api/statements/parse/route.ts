import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';

export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    // Save file temporarily
    const uploadsDir = join(process.cwd(), 'uploads', 'temp');
    await mkdir(uploadsDir, { recursive: true });

    const timestamp = Date.now();
    const filename = `${timestamp}_${file.name.replace(/[^a-zA-Z0-9.-]/g, '_')}`;
    const filepath = join(uploadsDir, filename);

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    await writeFile(filepath, buffer);

    // Parse bank statement
    const parser = new BankStatementParser();
    const result = await parser.parse(filepath);

    // TODO: Save to database
    // const db = await getDb();
    // 
    // // Save document record
    // await db.query(`
    //   INSERT INTO documents (person_id, filename, institution, account_number, statement_date)
    //   VALUES ($1, $2, $3, $4, $5)
    //   RETURNING id
    // `, [session.user.personId, file.name, result.institutionName, result.accountNumber, result.statementPeriod.endDate]);
    //
    // // Save transactions
    // for (const txn of result.transactions) {
    //   await db.query(`
    //     INSERT INTO transactions (person_id, date, merchant, description, amount, balance, transaction_type)
    //     VALUES ($1, $2, $3, $4, $5, $6, $7)
    //   `, [session.user.personId, txn.date, txn.merchant, txn.description, txn.amount, txn.balance, txn.transactionType]);
    // }

    return NextResponse.json({
      success: true,
      document: {
        institutionName: result.institutionName,
        accountNumber: result.accountNumber,
        accountType: result.accountType,
        statementPeriod: result.statementPeriod,
        beginningBalance: result.beginningBalance,
        endingBalance: result.endingBalance,
      },
      transactions: result.transactions.map(txn => ({
        date: txn.date,
        merchant: txn.merchant || 'Unknown Merchant',
        description: txn.description,
        transactionType: txn.transactionType,
        amount: txn.amount,
        balance: txn.balance,
        bbox: txn.bbox, // Include bounding box for PDF highlighting
      })),
      stats: {
        totalTransactions: result.transactions.length,
        totalDebits: result.transactions.filter(t => t.amount < 0).length,
        totalCredits: result.transactions.filter(t => t.amount > 0).length,
        sumDebits: result.transactions
          .filter(t => t.amount < 0)
          .reduce((sum, t) => sum + Math.abs(t.amount), 0),
        sumCredits: result.transactions
          .filter(t => t.amount > 0)
          .reduce((sum, t) => sum + t.amount, 0),
        deterministic: result.stats.deterministic,
        needsReview: result.stats.needsReview,
        headerDetected: result.stats.headerDetected,
      },
    });
  } catch (error) {
    console.error('Statement parse error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to parse statement',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}
