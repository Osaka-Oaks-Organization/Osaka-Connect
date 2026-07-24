/**
 * Admin Stats API Route
 * GET - Get system-wide statistics (ADMIN ONLY)
 * 
 * Demonstrates RBAC in action - only users with 'admin' role can access
 */

import { NextResponse } from 'next/server';
import { auth } from '@/app/api/auth/[...nextauth]/route';
import { sql } from '@/lib/db';

export const runtime = 'edge';
export const dynamic = 'force-dynamic';

/**
 * GET /api/admin/stats
 * Get system-wide statistics
 * REQUIRES: admin role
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
    const roles = session.user.roles || [];
    
    console.log('[GET /api/admin/stats]', { personId, roles });
    
    // RBAC Check: Verify user has admin role
    if (!roles.includes('admin')) {
      console.warn('[GET /api/admin/stats] Forbidden - not an admin', { personId });
      
      return NextResponse.json(
        { 
          ok: false, 
          error: 'Forbidden - Admin access required',
          your_roles: roles,
          required_role: 'admin',
        },
        { status: 403 }
      );
    }
    
    console.log('[GET /api/admin/stats] Admin access granted');
    
    // Fetch system-wide statistics (not filtered by RLS)
    const [userCount] = await sql<{ count: string }[]>`
      SELECT COUNT(*) as count FROM person WHERE status = 'active'
    `;
    
    const [entryCount] = await sql<{ count: string }[]>`
      SELECT COUNT(*) as count FROM ledger_entries
    `;
    
    const [activityCount] = await sql<{ count: string }[]>`
      SELECT COUNT(*) as count FROM ledger_activity
    `;
    
    const flowTotals = await sql<{ flow: string; total: string; count: string }[]>`
      SELECT 
        flow,
        SUM(amount) as total,
        COUNT(*) as count
      FROM ledger_entries
      GROUP BY flow
    `;
    
    const recentUsers = await sql<{ person_id: string; display_name: string; created_at: string }[]>`
      SELECT p.id as person_id, pr.display_name, p.created_at
      FROM person p
      JOIN profile pr ON pr.person_id = p.id
      WHERE p.status = 'active'
      ORDER BY p.created_at DESC
      LIMIT 10
    `;
    
    const topCategories = await sql<{ category: string; total: string; count: string }[]>`
      SELECT 
        category,
        SUM(amount) as total,
        COUNT(*) as count
      FROM ledger_entries
      GROUP BY category
      ORDER BY SUM(amount) DESC
      LIMIT 10
    `;
    
    const stats = {
      users: {
        total_active: parseInt(userCount.count),
      },
      entries: {
        total: parseInt(entryCount.count),
        by_flow: flowTotals.reduce((acc, row) => {
          acc[row.flow] = {
            total: parseFloat(row.total),
            count: parseInt(row.count),
          };
          return acc;
        }, {} as Record<string, { total: number; count: number }>),
      },
      activity: {
        total_events: parseInt(activityCount.count),
      },
      recent_users: recentUsers.map(u => ({
        person_id: u.person_id,
        display_name: u.display_name,
        joined_at: u.created_at,
      })),
      top_categories: topCategories.map(c => ({
        category: c.category,
        total: parseFloat(c.total),
        count: parseInt(c.count),
      })),
    };
    
    console.log('[GET /api/admin/stats] Stats generated:', {
      users: stats.users.total_active,
      entries: stats.entries.total,
    });
    
    return NextResponse.json({ 
      ok: true, 
      stats,
      generated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error('[GET /api/admin/stats] Error:', error);
    
    return NextResponse.json(
      { 
        ok: false, 
        error: 'Failed to fetch stats',
        details: error instanceof Error ? error.message : 'Unknown error',
      },
      { status: 500 }
    );
  }
}
