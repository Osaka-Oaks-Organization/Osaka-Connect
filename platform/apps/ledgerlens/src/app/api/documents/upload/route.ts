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
        status: 'pending' as const,
        pageCount: undefined,
        size: file.size,
        type: file.type,
      };

      uploadedDocuments.push(document);

      // TODO: Queue for processing (OCR, extraction, etc.)
      // This would typically call your PDF parser service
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
