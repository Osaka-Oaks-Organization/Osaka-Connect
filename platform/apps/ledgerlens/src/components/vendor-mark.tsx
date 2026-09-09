'use client';

import { useMemo, useState } from 'react';
import { resolveVendorBrand } from '@/domain/pf/merchant';
import { matchVendor } from '@/domain/pf/vendors';

export function VendorMark({
  vendor,
  size = 22,
}: {
  vendor?: string | null;
  size?: number;
}) {
  const brand = resolveVendorBrand(vendor);
  const matched = vendor ? matchVendor(vendor) : null;
  const [broken, setBroken] = useState(false);
  if (!vendor?.trim()) return null;
  const letter = (brand?.name || vendor).trim().charAt(0).toUpperCase();
  const color = matched?.color || brand?.color || '#5b6b63';
  return (
    <span className="vendor-mark" title={brand?.name || vendor} style={{ width: size, height: size }}>
      {brand?.logoUrl && !broken ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={brand.logoUrl}
          alt=""
          width={size}
          height={size}
          onError={() => setBroken(true)}
        />
      ) : (
        <span className="vendor-mark-letter" style={{ background: color }}>
          {letter}
        </span>
      )}
    </span>
  );
}
