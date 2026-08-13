'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  getFilteredRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { STATUS_LABEL, type NormalizedStatus } from '@/domain/shipping/types';
import { TrackLookup } from '@/components/shipping/TrackLookup';

type ExceptionRow = {
  id: string;
  trackingNumber: string;
  carrier: 'usps' | 'fedex' | 'ups';
  status: NormalizedStatus;
  description: string;
  lastScanHoursAgo: number;
};

/** Demo exception queue — replace with Neon-backed list when shipping_tracking ships. */
const DEMO_QUEUE: ExceptionRow[] = [
  {
    id: '1',
    trackingNumber: '9400111899562555123456',
    carrier: 'usps',
    status: 'exception',
    description: 'VA award letter — no scan in 48h',
    lastScanHoursAgo: 52,
  },
  {
    id: '2',
    trackingNumber: '1Z999AA10123456784',
    carrier: 'ups',
    status: 'exception',
    description: 'Medical equipment — delivery exception',
    lastScanHoursAgo: 18,
  },
  {
    id: '3',
    trackingNumber: '123456789012',
    carrier: 'fedex',
    status: 'in_transit',
    description: 'Evidence packet — stuck at hub',
    lastScanHoursAgo: 61,
  },
];

const col = createColumnHelper<ExceptionRow>();

export default function StaffShipmentsPage() {
  const [filter, setFilter] = useState('');
  const [selected, setSelected] = useState<string | null>(DEMO_QUEUE[0]?.trackingNumber ?? null);

  const columns = useMemo(
    () => [
      col.accessor('trackingNumber', {
        header: 'Tracking #',
        cell: (c) => (
          <button
            type="button"
            className="font-mono text-xs underline-offset-2 hover:underline"
            onClick={() => setSelected(c.getValue())}
          >
            {c.getValue()}
          </button>
        ),
      }),
      col.accessor('carrier', {
        header: 'Carrier',
        cell: (c) => <Badge variant="secondary">{c.getValue().toUpperCase()}</Badge>,
      }),
      col.accessor('status', {
        header: 'Status',
        cell: (c) => (
          <Badge variant={c.getValue() === 'exception' ? 'outline' : 'secondary'}>
            {STATUS_LABEL[c.getValue()]}
          </Badge>
        ),
      }),
      col.accessor('description', { header: 'Case note' }),
      col.accessor('lastScanHoursAgo', {
        header: 'Hours since scan',
        cell: (c) => (
          <span className={c.getValue() > 48 ? 'font-medium text-red-700' : ''}>
            {c.getValue()}h
          </span>
        ),
      }),
    ],
    []
  );

  const table = useReactTable({
    data: DEMO_QUEUE,
    columns,
    state: { globalFilter: filter },
    onGlobalFilterChange: setFilter,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Shipping ops</h1>
          <p className="text-muted-foreground text-sm">
            Exception-first queue for mailed packets. Live carrier calls go through{' '}
            <code>/api/track</code> (secrets never in the browser).
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/staff">Staff home</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/track">Public track</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Exception queue</CardTitle>
          <CardDescription>
            Demo rows until Neon <code>shipping_tracking</code> is wired. Filter or paste a number
            below.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <input
            className="border-input bg-background w-full rounded-md border px-3 py-2 text-sm"
            placeholder="Filter tracking # or note…"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            aria-label="Filter queue"
          />
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                {table.getHeaderGroups().map((hg) => (
                  <tr key={hg.id} className="border-b">
                    {hg.headers.map((h) => (
                      <th key={h.id} className="px-2 py-2 font-medium">
                        {flexRender(h.column.columnDef.header, h.getContext())}
                      </th>
                    ))}
                  </tr>
                ))}
              </thead>
              <tbody>
                {table.getRowModel().rows.map((row) => (
                  <tr
                    key={row.id}
                    className={`border-b ${
                      selected === row.original.trackingNumber ? 'bg-muted/50' : ''
                    }`}
                  >
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-2 py-2 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Carrier detail</CardTitle>
          <CardDescription>
            Re-poll a number; compare demo vs live when credentials are set.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <TrackLookup
            key={selected ?? 'none'}
            initialNumber={selected ?? ''}
            autoFetch={Boolean(selected)}
          />
        </CardContent>
      </Card>
    </main>
  );
}
