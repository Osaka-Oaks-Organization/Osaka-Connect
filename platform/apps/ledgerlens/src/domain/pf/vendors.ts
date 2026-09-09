import { normalizeDescription } from '../../engine/money';
import type { MoneyFlow } from '../finance';

/** Common payee. Logo is the brand mark from `domain`, with a letter+color fallback. */
export type Vendor = {
  slug: string;
  name: string;
  domain: string | null;
  color: string;
  aliases: string[];
  defaultFlow?: MoneyFlow;
};

export const COMMON_VENDORS: Vendor[] = [
  { slug: 'va', name: 'VA', domain: 'va.gov', color: '#112e51', aliases: ['veterans affairs', 'dept of veterans', 'va.gov', 'va disability', 'va compensation'], defaultFlow: 'income' },
  { slug: 'treasury', name: 'U.S. Treasury', domain: 'treasury.gov', color: '#003366', aliases: ['us treasury', 'u.s. treasury', 'treasury'], defaultFlow: 'income' },
  { slug: 'adp', name: 'ADP', domain: 'adp.com', color: '#d0271d', aliases: ['adp'], defaultFlow: 'income' },
  { slug: 'gusto', name: 'Gusto', domain: 'gusto.com', color: '#f45d48', aliases: ['gusto'], defaultFlow: 'income' },
  { slug: 'netflix', name: 'Netflix', domain: 'netflix.com', color: '#e50914', aliases: ['netflix'], defaultFlow: 'expense' },
  { slug: 'spotify', name: 'Spotify', domain: 'spotify.com', color: '#1db954', aliases: ['spotify'], defaultFlow: 'expense' },
  { slug: 'hulu', name: 'Hulu', domain: 'hulu.com', color: '#1ce783', aliases: ['hulu'], defaultFlow: 'expense' },
  { slug: 'disney-plus', name: 'Disney+', domain: 'disneyplus.com', color: '#113ccf', aliases: ['disney+', 'disney plus', 'disneyplus'], defaultFlow: 'expense' },
  { slug: 'amazon', name: 'Amazon', domain: 'amazon.com', color: '#ff9900', aliases: ['amazon', 'amzn'], defaultFlow: 'expense' },
  { slug: 'walmart', name: 'Walmart', domain: 'walmart.com', color: '#0071ce', aliases: ['walmart', 'wmt'], defaultFlow: 'expense' },
  { slug: 'target', name: 'Target', domain: 'target.com', color: '#cc0000', aliases: ['target'], defaultFlow: 'expense' },
  { slug: 'costco', name: 'Costco', domain: 'costco.com', color: '#e31837', aliases: ['costco'], defaultFlow: 'expense' },
  { slug: 'starbucks', name: 'Starbucks', domain: 'starbucks.com', color: '#00704a', aliases: ['starbucks'], defaultFlow: 'expense' },
  { slug: 'blue-bottle', name: 'Blue Bottle Coffee', domain: 'bluebottlecoffee.com', color: '#1a1a1a', aliases: ['blue bottle coffee', 'blue bottle'], defaultFlow: 'expense' },
  { slug: 'whole-foods', name: 'Whole Foods', domain: 'wholefoodsmarket.com', color: '#00674b', aliases: ['whole foods'], defaultFlow: 'expense' },
  { slug: 'trader-joes', name: "Trader Joe's", domain: 'traderjoes.com', color: '#d2232a', aliases: ["trader joe's", 'trader joes', 'trader joe', 'trader'], defaultFlow: 'expense' },
  { slug: 'comcast', name: 'Comcast', domain: 'xfinity.com', color: '#000000', aliases: ['comcast'], defaultFlow: 'expense' },
  { slug: 'xfinity', name: 'Xfinity', domain: 'xfinity.com', color: '#000000', aliases: ['xfinity'], defaultFlow: 'expense' },
  { slug: 'verizon', name: 'Verizon', domain: 'verizon.com', color: '#ee0000', aliases: ['verizon'], defaultFlow: 'expense' },
  { slug: 'tmobile', name: 'T-Mobile', domain: 't-mobile.com', color: '#e20074', aliases: ['t-mobile', 'tmobile'], defaultFlow: 'expense' },
  { slug: 'att', name: 'AT&T', domain: 'att.com', color: '#009fdb', aliases: ['at&t', 'att'], defaultFlow: 'expense' },
  { slug: 'duke-energy', name: 'Duke Energy', domain: 'duke-energy.com', color: '#6cb33f', aliases: ['duke energy'], defaultFlow: 'expense' },
  { slug: 'shell', name: 'Shell', domain: 'shell.com', color: '#fbce07', aliases: ['shell'], defaultFlow: 'expense' },
  { slug: 'chevron', name: 'Chevron', domain: 'chevron.com', color: '#0033a0', aliases: ['chevron'], defaultFlow: 'expense' },
  { slug: 'uber', name: 'Uber', domain: 'uber.com', color: '#000000', aliases: ['uber'], defaultFlow: 'expense' },
  { slug: 'uber-eats', name: 'Uber Eats', domain: 'ubereats.com', color: '#06c167', aliases: ['uber eats', 'ubereats'], defaultFlow: 'expense' },
  { slug: 'lyft', name: 'Lyft', domain: 'lyft.com', color: '#ff00bf', aliases: ['lyft'], defaultFlow: 'expense' },
  { slug: 'doordash', name: 'DoorDash', domain: 'doordash.com', color: '#ff3008', aliases: ['doordash', 'door dash'], defaultFlow: 'expense' },
  { slug: 'apple', name: 'Apple', domain: 'apple.com', color: '#555555', aliases: ['apple.com', 'apple'], defaultFlow: 'expense' },
  { slug: 'google', name: 'Google', domain: 'google.com', color: '#4285f4', aliases: ['google'], defaultFlow: 'expense' },
  { slug: 'microsoft', name: 'Microsoft', domain: 'microsoft.com', color: '#00a4ef', aliases: ['microsoft', 'msft'], defaultFlow: 'expense' },
  { slug: 'adobe', name: 'Adobe', domain: 'adobe.com', color: '#eb1000', aliases: ['adobe'], defaultFlow: 'expense' },
  { slug: 'mcdonalds', name: "McDonald's", domain: 'mcdonalds.com', color: '#ffc72c', aliases: ["mcdonald's", 'mcdonalds'], defaultFlow: 'expense' },
  { slug: 'chipotle', name: 'Chipotle', domain: 'chipotle.com', color: '#451400', aliases: ['chipotle'], defaultFlow: 'expense' },
  { slug: 'chase', name: 'Chase', domain: 'chase.com', color: '#117aca', aliases: ['chase'], defaultFlow: 'debt' },
  { slug: 'capital-one', name: 'Capital One', domain: 'capitalone.com', color: '#004879', aliases: ['capital one', 'capitalone'], defaultFlow: 'debt' },
  { slug: 'amex', name: 'American Express', domain: 'americanexpress.com', color: '#006fcf', aliases: ['american express', 'amex'], defaultFlow: 'debt' },
  { slug: 'citi', name: 'Citi', domain: 'citi.com', color: '#003b70', aliases: ['citi', 'citibank'], defaultFlow: 'debt' },
  { slug: 'discover', name: 'Discover', domain: 'discover.com', color: '#ff6600', aliases: ['discover'], defaultFlow: 'debt' },
  { slug: 'wells-fargo', name: 'Wells Fargo', domain: 'wellsfargo.com', color: '#d71e28', aliases: ['wells fargo'], defaultFlow: 'debt' },
  { slug: 'sofi', name: 'SoFi', domain: 'sofi.com', color: '#00a3e0', aliases: ['sofi'], defaultFlow: 'debt' },
  { slug: 'navient', name: 'Navient', domain: 'navient.com', color: '#003da5', aliases: ['navient'], defaultFlow: 'debt' },
  { slug: 'nelnet', name: 'Nelnet', domain: 'nelnet.com', color: '#e31837', aliases: ['nelnet'], defaultFlow: 'debt' },
];

function colorFromSlug(slug: string): string {
  let hash = 0;
  for (let i = 0; i < slug.length; i += 1) {
    hash = (hash * 31 + slug.charCodeAt(i)) >>> 0;
  }
  const hue = hash % 360;
  return `hsl(${hue} 42% 38%)`;
}

export function vendorSlug(name: string): string {
  return name
    .trim()
    .toLowerCase()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
}

export function customVendor(name: string, extras?: Partial<Vendor>): Vendor | null {
  const trimmed = name.trim();
  if (!trimmed) return null;
  const slug = extras?.slug || vendorSlug(trimmed);
  if (!slug) return null;
  return {
    slug,
    name: trimmed,
    domain: extras?.domain ?? null,
    color: extras?.color ?? colorFromSlug(slug),
    aliases: extras?.aliases ?? [trimmed.toLowerCase()],
    defaultFlow: extras?.defaultFlow,
  };
}

export function vendorLogoUrl(vendor: Pick<Vendor, 'domain'> | null | undefined): string | null {
  const domain = vendor?.domain?.trim().toLowerCase();
  if (!domain) return null;
  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=64`;
}

export function vendorInitial(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  if (words.length === 1) return words[0].slice(0, 1).toUpperCase();
  return (words[0].slice(0, 1) + words[1].slice(0, 1)).toUpperCase();
}

function aliasKey(alias: string): string {
  return normalizeDescription(alias).replace(/[^A-Z0-9]+/g, '');
}

function tokens(raw: string): Set<string> {
  const out = new Set<string>();
  for (const part of normalizeDescription(raw)
    .split(/[\s,./]+/)
    .filter(Boolean)) {
    const compact = aliasKey(part);
    if (compact.length >= 2) out.add(compact);
    for (const piece of part.split(/[^A-Z0-9]+/).filter((item) => item.length >= 2)) {
      out.add(piece);
    }
  }
  return out;
}

/**
 * Longest alias wins so "Trader Joe's" beats "Trader" and "Uber Eats" beats "Uber".
 * Short keys (AT&T, VA) must match a whole token so "BATTLE" is not AT&T.
 */
export function matchVendor(raw: string, extras: Vendor[] = []): Vendor | null {
  const hay = aliasKey(raw);
  if (!hay) return null;
  const toks = tokens(raw);
  let best: { vendor: Vendor; len: number } | null = null;
  for (const vendor of [...COMMON_VENDORS, ...extras]) {
    const keys = [vendor.name, vendor.slug.replace(/-/g, ''), ...vendor.aliases];
    for (const alias of keys) {
      const key = aliasKey(alias);
      if (!key || key.length < 2) continue;
      const hit = key.length <= 5 ? toks.has(key) || hay === key : hay.includes(key);
      if (!hit) continue;
      if (!best || key.length > best.len) best = { vendor, len: key.length };
    }
  }
  return best?.vendor ?? null;
}

export function resolveVendor(
  raw: string | null | undefined,
  extras: Vendor[] = [],
): Vendor | null {
  if (!raw?.trim()) return null;
  return matchVendor(raw, extras) ?? customVendor(raw);
}

export function searchVendors(query: string, extras: Vendor[] = []): Vendor[] {
  const q = aliasKey(query);
  const pool = [...COMMON_VENDORS];
  for (const extra of extras) {
    if (!pool.some((v) => v.slug === extra.slug)) pool.push(extra);
  }
  if (!q) return pool.slice(0, 12);
  return pool
    .filter((vendor) => {
      const blob = aliasKey([vendor.name, vendor.slug, ...vendor.aliases].join(' '));
      return blob.includes(q);
    })
    .slice(0, 12);
}
