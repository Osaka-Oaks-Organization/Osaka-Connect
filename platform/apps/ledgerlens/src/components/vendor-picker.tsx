'use client';

import { useMemo, useState } from 'react';
import { rememberVendor, useCachedVendors } from '@/lib/label-cache';
import { customVendor, searchVendors, type Vendor } from '@/domain/pf/vendors';
import { VendorMark } from '@/components/vendor-mark';

export function VendorPicker({
  value,
  onChange,
  disabled,
  id,
  placeholder = 'Vendor — Netflix, VA, Chase…',
}: {
  value: string;
  onChange: (name: string) => void;
  disabled?: boolean;
  id?: string;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const remembered = useCachedVendors();
  const extras = useMemo(
    () =>
      remembered
        .map((name) => customVendor(name))
        .filter((vendor): vendor is Vendor => Boolean(vendor)),
    [remembered],
  );
  const hits = searchVendors(value, extras);
  const chips = searchVendors('', extras).slice(0, 10);

  function pick(name: string) {
    rememberVendor(name);
    onChange(name);
    setOpen(false);
  }

  return (
    <div className="vendor-picker">
      <span className="vendor-field">
        <VendorMark vendor={value} />
        <input
          id={id}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          autoComplete="off"
          onFocus={() => setOpen(true)}
          onChange={(event) => {
            onChange(event.target.value);
            setOpen(true);
          }}
          onBlur={() => {
            if (value.trim()) rememberVendor(value);
            window.setTimeout(() => setOpen(false), 120);
          }}
        />
      </span>
      {!disabled && chips.length > 0 ? (
        <div className="vendor-chips" role="listbox" aria-label="Common vendors">
          {chips.map((vendor) => (
            <button
              key={vendor.slug}
              type="button"
              className={`vendor-chip${value === vendor.name ? ' is-on' : ''}`}
              onClick={() => pick(vendor.name)}
            >
              <VendorMark vendor={vendor.name} size={16} />
              {vendor.name}
            </button>
          ))}
        </div>
      ) : null}
      {open && !disabled && hits.length > 0 ? (
        <ul className="vendor-suggest">
          {hits.map((vendor) => (
            <li key={vendor.slug}>
              <button type="button" onMouseDown={() => pick(vendor.name)}>
                <VendorMark vendor={vendor.name} size={18} />
                <span>{vendor.name}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}
