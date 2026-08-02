import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

interface RouteContext {
  params: {
    id: string;
  };
}

export async function POST(
  request: NextRequest,
  { params }: RouteContext
) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { labelId } = await request.json();
    const transactionId = params.id;

    if (!labelId) {
      return NextResponse.json(
        { error: 'labelId is required' },
        { status: 400 }
      );
    }

    // TODO: Verify transaction belongs to user
    // TODO: Insert label assignment
    // INSERT INTO transaction_label_assignments (transaction_id, label_id, applied_by, applied_by_user_id)
    // VALUES ($1, $2, 'user', $3)
    // ON CONFLICT DO NOTHING

    // TODO: Increment usage count
    // UPDATE transaction_labels SET usage_count = usage_count + 1 WHERE id = $1

    return NextResponse.json({
      success: true,
      transactionId,
      labelId
    });
  } catch (error) {
    console.error('Failed to add label:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(
  request: NextRequest,
  { params }: RouteContext
) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const transactionId = params.id;

    // TODO: Fetch assigned labels
    // SELECT l.* FROM transaction_labels l
    // JOIN transaction_label_assignments a ON a.label_id = l.id
    // WHERE a.transaction_id = $1

    return NextResponse.json({
      labels: []
    });
  } catch (error) {
    console.error('Failed to fetch transaction labels:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
