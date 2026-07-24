/**
 * Individual Ledger Entry API Routes
 * DELETE - Remove a ledger entry
 * PATCH  - Update a ledger entry
 */

import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import {
  deleteLedgerEntry,
  updateLedgerEntry,
  logActivity,
} from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * DELETE /api/ledger/[id]
 * Delete a ledger entry (only if it belongs to authenticated user)
 */
export async function DELETE(
  req: Request,
  { params }: { params: { id: string } }
) {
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
    const entryId = params.id;
    
    console.log('[DELETE /api/ledger/:id]', { personId, entryId });
    
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(entryId)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid entry ID format' },
        { status: 400 }
      );
    }
    
    // Delete entry (RLS ensures user can only delete their own)
    const deleted = await deleteLedgerEntry(personId, entryId);
    
    if (!deleted) {
      return NextResponse.json(
        { ok: false, error: 'Entry not found or not authorized' },
        { status: 404 }
      );
    }
    
    console.log('[DELETE /api/ledger/:id] Deleted:', entryId);
    
    // Log activity
    await logActivity(
      personId,
      'delete',
      `Removed entry ${entryId.slice(0, 8)}...`,
      { entry_id: entryId }
    );
    
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/ledger/:id] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to delete entry',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * PATCH /api/ledger/[id]
 * Update a ledger entry
 */
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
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
    const entryId = params.id;
    
    // Parse request body
    const body = await req.json();
    
    console.log('[PATCH /api/ledger/:id]', { personId, entryId, body });
    
    // Validate UUID format
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!uuidRegex.test(entryId)) {
      return NextResponse.json(
        { ok: false, error: 'Invalid entry ID format' },
        { status: 400 }
      );
    }
    
    // Validate flow type if provided
    if (body.flow && !['income', 'expense', 'debt'].includes(body.flow)) {
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Invalid flow type',
          allowed: ['income', 'expense', 'debt'],
        },
        { status: 400 }
      );
    }
    
    // Validate amount if provided
    if (body.amount !== undefined) {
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
      body.amount = amount.toFixed(2);
    }
    
    // Update entry (RLS ensures user can only update their own)
    const updated = await updateLedgerEntry(personId, entryId, body);
    
    if (!updated) {
      return NextResponse.json(
        { ok: false, error: 'Entry not found or not authorized' },
        { status: 404 }
      );
    }
    
    console.log('[PATCH /api/ledger/:id] Updated:', entryId);
    
    // Log activity
    await logActivity(
      personId,
      'update',
      `Updated entry ${entryId.slice(0, 8)}...`,
      { entry_id: entryId, changes: Object.keys(body) }
    );
    
    return NextResponse.json({ ok: true, entry: updated });
  } catch (error) {
    console.error('[PATCH /api/ledger/:id] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to update entry',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
