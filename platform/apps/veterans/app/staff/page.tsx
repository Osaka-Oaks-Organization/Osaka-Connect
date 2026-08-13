'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import {
  createColumnHelper,
  flexRender,
  getCoreRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type Me = {
  ok: boolean;
  person_id?: string;
  display_name?: string | null;
  roles?: string[];
  plane?: string;
};

type MembershipRow = {
  id: string;
  person_id: string;
  roles: string[];
  email: string | null;
  display_name: string | null;
  org_name: string | null;
  updated_at: string;
};

const col = createColumnHelper<MembershipRow>();

export default function StaffPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [rows, setRows] = useState<MembershipRow[]>([]);
  const [db, setDb] = useState<boolean | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe({ ok: false }));

    fetch('/api/admin/memberships')
      .then(async (r) => {
        const j = await r.json();
        if (!r.ok) {
          setErr(j.error ?? 'failed');
          return;
        }
        setDb(Boolean(j.database));
        setRows(j.memberships ?? []);
      })
      .catch(() => setErr('network'));
  }, []);

  const columns = useMemo(
    () => [
      col.accessor('display_name', {
        header: 'Name',
        cell: (c) => c.getValue() ?? '—',
      }),
      col.accessor('email', {
        header: 'Email',
        cell: (c) => c.getValue() ?? '—',
      }),
      col.accessor('person_id', {
        header: 'person_id',
        cell: (c) => <code className="text-xs">{c.getValue().slice(0, 12)}…</code>,
      }),
      col.accessor('roles', {
        header: 'Roles',
        cell: (c) => (
          <div className="flex flex-wrap gap-1">
            {c.getValue().map((r) => (
              <Badge key={r} variant={r === 'admin' ? 'default' : 'secondary'}>
                {r}
              </Badge>
            ))}
          </div>
        ),
      }),
      col.accessor('org_name', {
        header: 'Org',
        cell: (c) => c.getValue() ?? '—',
      }),
      col.accessor('updated_at', {
        header: 'Updated',
        cell: (c) => new Date(c.getValue()).toLocaleString(),
      }),
    ],
    []
  );

  const table = useReactTable({ data: rows, columns, getCoreRowModel: getCoreRowModel() });

  return (
    <main className="mx-auto max-w-6xl space-y-6 p-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold tracking-tight">Staff console</h1>
          <p className="text-muted-foreground text-sm">
            Workforce plane (Okta) — memberships from Neon when DATABASE_URL is set.
          </p>
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline">
            <Link href="/dashboard">Veteran dashboard</Link>
          </Button>
          <Button asChild variant="outline">
            <Link href="/staff/shipments">Shipments</Link>
          </Button>
          <Button asChild>
            <Link href="/admin">Admin</Link>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Session</CardTitle>
          <CardDescription>person_id + RBAC from Okta groups / session cookie</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2 text-sm">
          {!me && <p>Loading…</p>}
          {me?.ok && (
            <>
              <p>
                <span className="text-muted-foreground">Name:</span> {me.display_name ?? '—'}
              </p>
              <p>
                <span className="text-muted-foreground">person_id:</span>{' '}
                <code>{me.person_id}</code>
              </p>
              <p>
                <span className="text-muted-foreground">plane:</span> {me.plane ?? '—'}
              </p>
              <div className="flex flex-wrap gap-2 pt-2">
                {(me.roles ?? []).map((r) => (
                  <Badge key={r} variant={r === 'admin' ? 'default' : 'secondary'}>
                    {r}
                  </Badge>
                ))}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>App memberships</CardTitle>
          <CardDescription>
            Dense table (TanStack Table) —{' '}
            {db === false ? 'no DATABASE_URL (empty)' : `${rows.length} row(s)`}
            {err ? ` · ${err}` : ''}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[640px] border-collapse text-sm">
            <thead>
              {table.getHeaderGroups().map((hg) => (
                <tr key={hg.id} className="border-b text-left">
                  {hg.headers.map((h) => (
                    <th key={h.id} className="px-2 py-2 font-medium text-muted-foreground">
                      {flexRender(h.column.columnDef.header, h.getContext())}
                    </th>
                  ))}
                </tr>
              ))}
            </thead>
            <tbody>
              {table.getRowModel().rows.length === 0 ? (
                <tr>
                  <td colSpan={columns.length} className="px-2 py-6 text-muted-foreground">
                    No memberships yet. Sign in (citizen or Okta) with DATABASE_URL set to upsert
                    rows.
                  </td>
                </tr>
              ) : (
                table.getRowModel().rows.map((row) => (
                  <tr key={row.id} className="border-b border-border/60">
                    {row.getVisibleCells().map((cell) => (
                      <td key={cell.id} className="px-2 py-2 align-top">
                        {flexRender(cell.column.columnDef.cell, cell.getContext())}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </main>
  );
}
