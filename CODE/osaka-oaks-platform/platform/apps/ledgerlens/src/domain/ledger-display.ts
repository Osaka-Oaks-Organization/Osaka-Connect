/**
 * Display helpers: who / when / where / card from FinanceLine metadata.
 */

import type { FinanceLine } from './finance';

export type LedgerPartyView = {
  merchant: string | null;
  company: string | null;
  cardName: string | null;
  cardLast4: string | null;
  accountTitle: string | null;
  city: string | null;
  region: string | null;
  location: string | null;
  when: string;
  authorizedDate: string | null;
  category: string;
  pending: boolean;
  source: string;
  accountSubtype: string | null;
};

function metaString(meta: Record<string, unknown> | undefined, key: string): string | null {
  const v = meta?.[key];
  if (typeof v === 'string' && v.trim()) return v.trim();
  return null;
}

function metaBool(meta: Record<string, unknown> | undefined, key: string): boolean {
  return meta?.[key] === true;
}

/** Resolve merchant, company, card, and place for a ledger row. */
export function partyFromLine(line: FinanceLine): LedgerPartyView {
  const m = line.metadata ?? {};
  const merchant =
    metaString(m, 'merchant') ??
    metaString(m, 'merchantName') ??
    metaString(m, 'merchant_name');
  const company =
    metaString(m, 'company') ??
    metaString(m, 'institution') ??
    metaString(m, 'institutionName');
  const cardName =
    metaString(m, 'cardName') ??
    metaString(m, 'accountName') ??
    metaString(m, 'account_name') ??
    metaString(m, 'officialName');
  const cardLast4 =
    metaString(m, 'cardLast4') ??
    metaString(m, 'mask') ??
    metaString(m, 'accountMask');
  const city = metaString(m, 'city');
  const region = metaString(m, 'state') ?? metaString(m, 'region');
  const joined = [city, region].filter(Boolean).join(', ');
  const location =
    metaString(m, 'locationRaw') ??
    metaString(m, 'locationLabel') ??
    metaString(m, 'formattedAddress') ??
    (joined || null);
  const authorizedDate =
    metaString(m, 'authorizedDate') ?? metaString(m, 'transacted');

  return {
    merchant: merchant || (line.source === 'manual' ? line.label : null),
    company,
    cardName,
    cardLast4,
    accountTitle: cardName
      ? cardLast4
        ? `${cardName} ····${cardLast4}`
        : cardName
      : cardLast4
        ? `····${cardLast4}`
        : null,
    city,
    region,
    location,
    when: line.date.slice(0, 10),
    authorizedDate: authorizedDate ? authorizedDate.slice(0, 10) : null,
    category:
      metaString(m, 'plaidCategory') ??
      metaString(m, 'categoryDetailed') ??
      line.category,
    pending: metaBool(m, 'pending'),
    source: line.source ?? 'manual',
    accountSubtype: metaString(m, 'accountSubtype'),
  };
}

export function displayWho(line: FinanceLine): string {
  const p = partyFromLine(line);
  return p.merchant || p.company || line.label || 'Unknown';
}

export function displayWhere(line: FinanceLine): string {
  const p = partyFromLine(line);
  if (p.location) return p.location;
  if (
    metaString(line.metadata, 'website') ||
    (line.tags ?? []).includes('online')
  ) {
    return 'Online / card-not-present';
  }
  return '—';
}
