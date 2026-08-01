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

    // TODO: Queue for processing
    // - Parse PDF with credit-report-parser.ts
    // - Calculate score estimate with credit-score-estimator.ts
    // - Save tradelines, inquiries, public records to database
    // - Generate initial what-if scenarios

    return NextResponse.json({
      success: true,
      creditReport,
    });
  } catch (error) {
    console.error('Credit report upload error:', error);
    return NextResponse.json(
      { error: 'Upload failed' },
      { status: 500 }
    );
  }
}
