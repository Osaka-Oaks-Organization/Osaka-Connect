import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';

interface RouteContext {
  params: {
    id: string;
    labelId: string;
  };
}

export async function DELETE(
  request: NextRequest,
  { params }: RouteContext
) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const { id: transactionId, labelId } = params;

    // TODO: Verify transaction belongs to user
    // TODO: Delete label assignment
    // DELETE FROM transaction_label_assignments
    // WHERE transaction_id = $1 AND label_id = $2

    // TODO: Decrement usage count
    // UPDATE transaction_labels SET usage_count = usage_count - 1 WHERE id = $1 AND usage_count > 0

    return NextResponse.json({
      success: true,
      transactionId,
      labelId
    });
  } catch (error) {
    console.error('Failed to remove label:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
