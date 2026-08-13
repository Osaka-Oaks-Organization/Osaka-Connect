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
  rbac?: { can_admin?: boolean };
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

export default function AdminPage() {
  const [me, setMe] = useState<Me | null>(null);
  const [rows, setRows] = useState<MembershipRow[]>([]);
  const [db, setDb] = useState<boolean | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then(setMe)
      .catch(() => setMe({ ok: false }));

    fetch('/api/admin/memberships')
      .then((r) => r.json())
      .then((j) => {
        if (j.ok) {
          setDb(Boolean(j.database));
          setRows(j.memberships ?? []);
        }
      })
      .catch(() => undefined);
  }, []);

  const columns = useMemo(
    () => [
      col.accessor('person_id', {
        header: 'person_id',
        cell: (c) => <code className="text-xs">{c.getValue()}</code>,
      }),
      col.accessor('display_name', { header: 'Name', cell: (c) => c.getValue() ?? '—' }),
      col.accessor('email', { header: 'Email', cell: (c) => c.getValue() ?? '—' }),
      col.accessor('roles', {
        header: 'Roles',
        cell: (c) => (
          <div className="flex flex-wrap gap-1">
            {c.getValue().map((r) => (
              <Badge key={r}>{r}</Badge>
            ))}
          </div>
        ),
      }),
      col.accessor('org_name', { header: 'Org', cell: (c) => c.getValue() ?? '—' }),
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
          <h1 className="text-3xl font-semibold tracking-tight">Admin</h1>
          <p className="text-muted-foreground text-sm">
            Okta group <code>vc-admin</code> / role <code>admin</code> — org membership directory.
          </p>
        </div>
        <Button asChild variant="outline">
          <Link href="/staff">Back to staff</Link>
        </Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Access</CardTitle>
          <CardDescription>access:admin</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {me?.ok ? (
            <>
              <p className="text-sm">
                Signed in as <strong>{me.display_name ?? me.person_id}</strong>
              </p>
              <div className="flex flex-wrap gap-2">
                {(me.roles ?? []).map((r) => (
                  <Badge key={r}>{r}</Badge>
                ))}
              </div>
            </>
          ) : (
            <p className="text-sm text-muted-foreground">Loading session…</p>
          )}
          <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
            <li>Identity: Login.gov / ID.me (citizen) or Okta (workforce) — pluggable OIDC</li>
            <li>
              Authorization: session roles + Neon <code>app_membership</code> / permissions
            </li>
            <li>
              Profile prefs: Neon <code>user_profile</code> (never IdP userinfo dump)
            </li>
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Membership directory</CardTitle>
          <CardDescription>
            {db === false
              ? 'DATABASE_URL unset — directory empty until Neon is connected'
              : `${rows.length} membership(s)`}
          </CardDescription>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-sm">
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
              {table.getRowModel().rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60">
                  {row.getVisibleCells().map((cell) => (
                    <td key={cell.id} className="px-2 py-2 align-top">
                      {flexRender(cell.column.columnDef.cell, cell.getContext())}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </CardContent>
      </Card>
    </main>
  );
}
