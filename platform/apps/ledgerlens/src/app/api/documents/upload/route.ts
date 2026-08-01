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
 * TODO: Move to async job queue for production
 * This is a placeholder that would call the parser system:
 * 
 * import { parseDocument } from '@/server/lib/parsers';
 * const result = await parseDocument(document);
 * await saveParseResult(document.id, result);
 */
async function processDocument(document: any) {
  // Placeholder for parser integration
  // In production:
  // 1. Import parseDocument from server/lib/parsers
  // 2. Run classification + parsing
  // 3. Save results to database (documents, document_fields, document_financial_records)
  // 4. Update document status to 'parsed' or 'error'
  
  console.log(`Queued document ${document.id} for parsing`);
  
  // Future implementation:
  // const result = await parseDocument(document);
  // await db.saveParseResult(document.id, result);
}
