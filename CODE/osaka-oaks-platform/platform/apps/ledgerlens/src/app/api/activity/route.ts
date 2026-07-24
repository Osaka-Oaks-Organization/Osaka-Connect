/**
 * Activity Log API Routes
 * GET    - Fetch activity log for current user
 * DELETE - Clear all activity (admin or user's own)
 */

import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import {
  getLedgerActivity,
  clearActivity,
  logActivity,
} from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * GET /api/activity
 * Fetch activity log for authenticated user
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
    
    // Parse query parameters
    const url = new URL(req.url);
    const limit = parseInt(url.searchParams.get('limit') || '200');
    
    console.log('[GET /api/activity]', { personId, limit });
    
    // Fetch activity (RLS automatically filters by person_id)
    const activity = await getLedgerActivity(personId, limit);
    
    console.log('[GET /api/activity] Found events:', activity.length);
    
    return NextResponse.json({ 
      ok: true, 
      activity,
      count: activity.length,
    });
  } catch (error) {
    console.error('[GET /api/activity] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to fetch activity',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}

/**
 * DELETE /api/activity
 * Clear all activity for current user
 */
export async function DELETE(req: Request) {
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
    
    console.log('[DELETE /api/activity]', { personId });
    
    // Clear activity (RLS ensures user can only clear their own)
    await clearActivity(personId);
    
    console.log('[DELETE /api/activity] Cleared activity');
    
    // Log the clear action itself
    await logActivity(
      personId,
      'clear',
      'Cleared activity log',
      { action: 'clear_activity' }
    );
    
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error('[DELETE /api/activity] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to clear activity',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
