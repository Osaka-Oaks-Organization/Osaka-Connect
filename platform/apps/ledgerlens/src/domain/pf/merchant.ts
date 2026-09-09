import { normalizeDescription } from '../../engine/money';
import {
  COMMON_VENDORS as VENDOR_CATALOG,
  matchVendor,
  vendorLogoUrl as catalogLogoUrl,
  type Vendor,
} from './vendors';

const POS_PREFIX =
  /^(SQ|TST|SP|PY|PAYPAL|AMZN|AMAZON|GOOGLE|UBER\s*EATS|DOORDASH|WMT|WM)\s*\*?\s*/i;

const TRAILING_LOCATION = /\s+[A-Z]{2}\s*$/;
const STORE_NUM = /\s+#?\d{3,6}\s*$/;

export type VendorBrand = {
  name: string;
  norm: string;
  domain?: string;
  logoUrl?: string;
  color?: string;
  slug?: string;
};

export function vendorLogoUrl(domain: string): string {
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export const COMMON_VENDORS = VENDOR_CATALOG.map((vendor) => vendor.name);

function titleCase(s: string): string {
  return s
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Banks send garbage ("SQ *BLUE BOTTLE 8829 OAKLAND CA").
 * Cleaning this string is the biggest perceived-quality win.
 */
export function cleanMerchant(raw: string): string {
  let s = (raw || '').replace(/\s+/g, ' ').trim();
  s = s.replace(POS_PREFIX, '');
  s = s.replace(/[*#]+/g, ' ').replace(/\s+/g, ' ').trim();
  s = s.replace(TRAILING_LOCATION, '').trim();
  s = s.replace(STORE_NUM, '').trim();

  const vendor = matchVendor(s);
  if (vendor) return vendor.name;
  return titleCase(s) || 'Unknown merchant';
}

export function merchantMatchKey(rawOrClean: string): string {
  return normalizeDescription(cleanMerchant(rawOrClean) || rawOrClean);
}

const PHONE = /\b(?:\+?1[-.\s]?)?(?:\(?\d{3}\)?[-.\s]?)\d{3}[-.\s]?\d{4}\b/g;
const DATE_FRAG = /\b\d{1,2}[/-]\d{1,2}(?:[/-]\d{2,4})?\b/g;

/**
 * Stable grouping key stored on pf_transactions.merchant_norm.
 * Strip phones, dates, store numbers — don't re-normalize at query time.
 */
export function merchantNorm(raw: string): string {
  let s = (raw || '').replace(PHONE, ' ').replace(DATE_FRAG, ' ');
  return merchantMatchKey(s);
}

export function resolveVendorBrand(raw: string | null | undefined): VendorBrand | null {
  const source = (raw || '').trim();
  if (!source) return null;
  const cleaned = cleanMerchant(source);
  const norm = merchantNorm(source);
  const vendor = matchVendor(source) ?? matchVendor(cleaned);
  if (vendor) {
    return brandFromVendor(vendor, norm);
  }
  return { name: cleaned, norm };
}

export function brandFromVendor(vendor: Vendor, norm = vendor.name.toUpperCase()): VendorBrand {
  return {
    name: vendor.name,
    norm,
    domain: vendor.domain ?? undefined,
    logoUrl: catalogLogoUrl(vendor) ?? undefined,
    color: vendor.color,
    slug: vendor.slug,
  };
}
