/**
 * Ledger API Routes
 * GET  - Fetch all ledger entries for current user
 * POST - Create new ledger entry
 */

import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import {
  getLedgerEntries,
  createLedgerEntry,
  logActivity,
  type LedgerEntry,
} from '@/lib/db';

export const runtime = 'edge';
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
    
    const personId = session.user.id;
    
    console.log('[GET /api/ledger]', { personId });
    
    // Fetch entries (RLS automatically filters by person_id)
    const entries = await getLedgerEntries(personId);
    
    console.log('[GET /api/ledger] Found entries:', entries.length);
    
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
    
    // Create entry
    const entry = await createLedgerEntry(personId, {
      flow: body.flow,
      label: body.label,
      category: body.category,
      amount: amount.toFixed(2),
      date: body.date,
      source: body.source || 'manual',
      metadata: body.metadata || {},
    });
    
    console.log('[POST /api/ledger] Created entry:', entry.id);
    
    // Log activity
    await logActivity(
      personId,
      'entry',
      `Added ${body.flow}: ${body.label} $${amount.toFixed(2)}`,
      {
        entry_id: entry.id,
        flow: body.flow,
        amount: amount.toFixed(2),
      }
    );
    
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
