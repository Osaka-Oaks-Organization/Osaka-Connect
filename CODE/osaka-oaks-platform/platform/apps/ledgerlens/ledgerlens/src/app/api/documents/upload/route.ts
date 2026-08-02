import { NextRequest, NextResponse } from 'next/server';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { auth } from '@/auth';

export async function POST(request: NextRequest) {
  try {
    // Check authentication
    const session = await auth();
    if (!session?.user?.personId) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const formData = await request.formData();
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json(
        { error: 'No files provided' },
        { status: 400 }
      );
    }

    const uploadedDocuments = [];

    // Create uploads directory if it doesn't exist
    const uploadsDir = join(process.cwd(), 'uploads', session.user.personId);
    await mkdir(uploadsDir, { recursive: true });

    for (const file of files) {
      // Generate unique filename
      const timestamp = Date.now();
      const sanitizedName = file.name.replace(/[^a-zA-Z0-9.-]/g, '_');
      const filename = `${timestamp}_${sanitizedName}`;
      const filepath = join(uploadsDir, filename);

      // Write file to disk
      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      await writeFile(filepath, buffer);

      // Create document record
      const document = {
        id: `doc_${timestamp}_${Math.random().toString(36).substr(2, 9)}`,
        filename: file.name,
        filepath: filepath,
        uploadedAt: new Date().toISOString(),
        status: 'uploaded' as const,
        pageCount: undefined,
        size: file.size,
        mimeType: file.type,
        uploadedBy: session.user.personId,
      };

      uploadedDocuments.push(document);

      // Queue for processing
      // In production, this would be an async job queue (Bull, BullMQ, etc.)
      // For now, we'll process inline for testing
      try {
        await processDocument(document);
      } catch (parseError) {
        console.error(`Failed to parse document ${document.id}:`, parseError);
        // Continue with other documents even if one fails
      }
    }

    return NextResponse.json({
      success: true,
      documents: uploadedDocuments,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}

/**
 * Process document through parser pipeline
 * 
 * Detects document type and routes to appropriate parser
 */
async function processDocument(document: any) {
  try {
    console.log(`Processing document ${document.id}: ${document.filename}`);

    // Import parser dynamically to avoid startup overhead
    const { BankStatementParser } = await import('@/server/lib/parsers/bank-statement-parser');
    
    // Parse the document
    const parser = new BankStatementParser();
    const result = await parser.parse(document.filepath);

    console.log(`Successfully parsed ${result.transactions.length} transactions from ${result.institutionName}`);

    // TODO: Save to database
    // const db = await getDb();
    // await db.query(`
    //   INSERT INTO documents (id, person_id, filename, institution, account_number, statement_date, status)
    //   VALUES ($1, $2, $3, $4, $5, $6, 'parsed')
    // `, [document.id, document.uploadedBy, document.filename, result.institutionName, result.accountNumber, result.statementPeriod.endDate]);
    //
    // for (const txn of result.transactions) {
    //   await db.query(`
    //     INSERT INTO transactions (person_id, date, merchant, description, amount, transaction_type, source_document_id)
    //     VALUES ($1, $2, $3, $4, $5, $6, $7)
    //   `, [document.uploadedBy, txn.date, txn.merchant, txn.description, txn.amount, txn.transactionType, document.id]);
    // }

    return result;
  } catch (error) {
    console.error(`Failed to process document ${document.id}:`, error);
    throw error;
  }
}
