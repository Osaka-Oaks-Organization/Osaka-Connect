import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/lib/auth';
import { z } from 'zod';

const createLabelSchema = z.object({
  name: z.string().min(1).max(50),
  color: z.string().regex(/^#[0-9A-Fa-f]{6}$/),
  icon: z.string().optional(),
  type: z.enum(['category', 'tag', 'tax_deduction', 'flag']).default('category'),
  taxCategory: z.string().optional(),
  deductible: z.boolean().default(false),
  deductionPercentage: z.number().int().min(0).max(100).default(100),
  requiresReceipt: z.boolean().default(false),
  autoApplyRules: z.object({
    merchantPattern: z.string().optional(),
    amountRange: z.object({
      min: z.number().optional(),
      max: z.number().optional()
    }).optional(),
    categories: z.array(z.string()).optional()
  }).optional()
});

export async function GET(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    // Mock implementation - replace with actual database query
    const systemLabels = [
      {
        id: '1',
        name: 'Business Expense',
        color: '#10b981',
        icon: 'briefcase',
        type: 'tax_deduction',
        taxCategory: 'General',
        deductible: true,
        deductionPercentage: 100,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 42
      },
      {
        id: '2',
        name: 'Office Supplies',
        color: '#3b82f6',
        icon: 'pencil',
        type: 'tax_deduction',
        taxCategory: 'Schedule C Line 18',
        deductible: true,
        deductionPercentage: 100,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 28
      },
      {
        id: '3',
        name: 'Meals & Entertainment',
        color: '#f59e0b',
        icon: 'utensils',
        type: 'tax_deduction',
        taxCategory: 'Schedule C Line 24b',
        deductible: true,
        deductionPercentage: 50,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 35
      },
      {
        id: '4',
        name: 'Travel',
        color: '#8b5cf6',
        icon: 'plane',
        type: 'tax_deduction',
        taxCategory: 'Schedule C Line 24a',
        deductible: true,
        deductionPercentage: 100,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 18
      },
      {
        id: '5',
        name: 'Advertising',
        color: '#ec4899',
        icon: 'megaphone',
        type: 'tax_deduction',
        taxCategory: 'Schedule C Line 8',
        deductible: true,
        deductionPercentage: 100,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 12
      },
      {
        id: '6',
        name: 'Utilities',
        color: '#06b6d4',
        icon: 'zap',
        type: 'tax_deduction',
        taxCategory: 'Schedule C Line 25',
        deductible: true,
        deductionPercentage: 100,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 24
      },
      {
        id: '7',
        name: 'Personal',
        color: '#ef4444',
        icon: 'home',
        type: 'category',
        deductible: false,
        deductionPercentage: 0,
        requiresReceipt: false,
        isSystemLabel: true,
        usageCount: 156
      },
      {
        id: '8',
        name: 'Needs Receipt',
        color: '#a855f7',
        icon: 'file-text',
        type: 'flag',
        deductible: false,
        deductionPercentage: 0,
        requiresReceipt: true,
        isSystemLabel: true,
        usageCount: 8
      },
      {
        id: '9',
        name: 'Review Required',
        color: '#64748b',
        icon: 'alert-circle',
        type: 'flag',
        deductible: false,
        deductionPercentage: 0,
        requiresReceipt: false,
        isSystemLabel: true,
        usageCount: 5
      }
    ];

    // TODO: Fetch user-created labels from database
    // SELECT * FROM transaction_labels WHERE person_id = $1 OR is_system_label = true

    return NextResponse.json({
      labels: systemLabels,
      count: systemLabels.length
    });
  } catch (error) {
    console.error('Failed to fetch labels:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const session = await auth();
  if (!session?.user?.email) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const validated = createLabelSchema.parse(body);

    // TODO: Insert into database
    // INSERT INTO transaction_labels (person_id, name, color, icon, type, tax_category, deductible, requires_receipt)
    // VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
    // RETURNING *

    const newLabel = {
      id: crypto.randomUUID(),
      ...validated,
      isSystemLabel: false,
      usageCount: 0,
      createdAt: new Date().toISOString()
    };

    return NextResponse.json(newLabel, { status: 201 });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Validation error', details: error.errors },
        { status: 400 }
      );
    }

    console.error('Failed to create label:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
