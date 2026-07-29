'use client';

import { SiteNav } from '@/components/SiteNav';
import { FloatingSensei } from '@/components/FloatingSensei';

export function AppShell({
  children,
  bare = false,
}: {
  children: React.ReactNode;
  bare?: boolean;
}) {
  return (
    <>
      {!bare ? <SiteNav /> : null}
      <main>{children}</main>
      <FloatingSensei />
    </>
  );
}
