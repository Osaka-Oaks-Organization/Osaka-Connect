/**
 * Ledger API Routes
 * GET  - Fetch all ledger entries for current user
 * POST - Create new ledger entry
 */

import { NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { normalizeCadence } from '@/domain/finance';
import {
  getLedgerEntries,
  getLedgerEntriesByFlow,
  createLedgerEntry,
  logActivity,
  type LedgerEntry,
} from '@/lib/db';
import {
  fileCreateEntry,
  fileListEntries,
  fileLogActivity,
} from '@/lib/ledger-file-store';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/ledger
 * Fetch all ledger entries for authenticated user
 */
export async function GET(req: Request) {
  try {
    // Check authentication
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const flow = new URL(req.url).searchParams.get('flow');
    const personId = session.user.id;

    let entries: LedgerEntry[] = [];
    try {
      entries =
        flow === 'income' || flow === 'expense' || flow === 'debt'
          ? await getLedgerEntriesByFlow(personId, flow)
          : await getLedgerEntries(personId);
    } catch (error) {
      console.warn('[GET /api/ledger] DB unavailable, using file store', error);
      const all = await fileListEntries(personId);
      entries =
        flow === 'income' || flow === 'expense' || flow === 'debt'
          ? all.filter((e) => e.flow === flow)
          : all;
    }
    
    return NextResponse.json({ 
      ok: true, 
      entries,
      count: entries.length,
    });
  } catch (error) {
    console.error('[GET /api/ledger] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to fetch entries',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * POST /api/ledger
 * Create new ledger entry
 */
export async function POST(req: Request) {
  try {
    // Check authentication
    const session = await auth();
    
    if (!session?.user?.id) {
      return NextResponse.json(
        { ok: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }
    
    const personId = session.user.id;
    
    // Parse request body
    const body = await req.json();
    
    console.log('[POST /api/ledger]', { personId, body });
    
    // Validate required fields
    const requiredFields = ['flow', 'label', 'category', 'amount', 'date'];
    const missingFields = requiredFields.filter(field => !body[field]);
    
    if (missingFields.length > 0) {
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Missing required fields',
          missing: missingFields,
        },
        { status: 400 }
      );
    }
    
    // Validate flow type
    if (!['income', 'expense', 'debt'].includes(body.flow)) {
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Invalid flow type',
          allowed: ['income', 'expense', 'debt'],
        },
        { status: 400 }
      );
    }
    
    // Validate amount is a number
    const amount = parseFloat(body.amount);
    if (isNaN(amount) || amount < 0) {
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Invalid amount - must be a positive number',
        },
        { status: 400 }
      );
    }
    
    const cadence = normalizeCadence(body.cadence ?? body.metadata?.cadence);
    const payload = {
      flow: body.flow,
      label: body.label,
      category: body.category,
      amount: amount.toFixed(2),
      date: body.date,
      source: body.source || 'manual',
      metadata: { ...(body.metadata && typeof body.metadata === 'object' ? body.metadata : {}), cadence },
    };

    let entry: LedgerEntry;
    try {
      entry = await createLedgerEntry(personId, payload);
      await logActivity(
        personId,
        'entry',
        `Added ${body.flow}: ${body.label} $${amount.toFixed(2)}`,
        { entry_id: entry.id, flow: body.flow, amount: amount.toFixed(2) },
      );
    } catch (error) {
      console.warn('[POST /api/ledger] DB unavailable, using file store', error);
      entry = await fileCreateEntry(personId, payload);
      await fileLogActivity(
        personId,
        'entry',
        `Added ${body.flow}: ${body.label} $${amount.toFixed(2)}`,
        { entry_id: entry.id },
      );
    }
    
    return NextResponse.json({ 
      ok: true, 
      entry,
    }, { status: 201 });
  } catch (error) {
    console.error('[POST /api/ledger] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to create entry',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
