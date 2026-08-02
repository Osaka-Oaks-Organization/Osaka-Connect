/**
 * US credit-union / bank descriptor grammar (deterministic Stage 2).
 * Gazetteer longest-suffix city split — not LLM-first.
 */

import {
  isStatementBoilerplate,
  looksLikeTransactionLine,
} from './statement-noise';
import type { NormalizedStatementTxn } from './statement-txn';

const US_STATES = new Set(
  (
    'AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS ' +
    'MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR'
  ).split(' '),
);

const AGGREGATORS: Record<string, string> = {
  SQ: 'Square',
  TST: 'Toast',
  PP: 'PayPal',
  PAYPAL: 'PayPal',
  LTF: 'Life Time',
  KLARNA: 'Klarna',
  SP: 'Shopify',
  WPY: 'WePay',
  IC: 'Instacart',
};

/** Seed gazetteer — production: Overture / GeoNames by state. */
const GAZETTEER: Record<string, Set<string>> = {
  TX: new Set([
    'austin',
    'georgetown',
    'jarrell',
    'round rock',
    'dallas',
    'houston',
    'san antonio',
    'cedar park',
    'pflugerville',
  ]),
  CA: new Set(['los angeles', 'san francisco', 'cupertino', 'san jose']),
  MN: new Set(['minneapolis', 'saint paul', 'chanhassen']),
  OH: new Set(['columbus', 'cleveland', 'cincinnati']),
  AZ: new Set(['phoenix', 'tempe', 'scottsdale']),
};

const ALL_CITIES = new Map<string, string>();
for (const [st, cities] of Object.entries(GAZETTEER)) {
  for (const c of cities) ALL_CITIES.set(c, st);
}

const PHONE = /^\d{3}-\d{3}-\d{4}$/;
const WEBSITE = /^(?:Www\.[A-Za-z0-9-]+|[A-Za-z0-9-]+\.(?:Com|Net|Org|Io|Co|Life))$/i;
const STORE_NUM = /\s+(#\d+|[A-Z]-?\d{3,}|\d{4})(?=\s|$)/;
const AGG_SPLIT = /^([A-Za-z][A-Za-z0-9.-]*)\s*\*\s*(.*)$/;

const MD = '(?<posted>\\d{2}-\\d{2})';
const MDY = '(?<txn>\\d{2}-\\d{2}-\\d{2})';
const CARD = 'Debit Card (?<card>\\d{4})';

const PATTERNS: Array<{ kind: string; re: RegExp }> = [
  {
    kind: 'pos',
    re: new RegExp(
      `^${MD}\\s+POS Debit\\s*-\\s*${CARD}(?:\\s+Transaction)?\\s+${MDY}\\s+(?<desc>.+)$`,
      'i',
    ),
  },
  {
    kind: 'pos_credit',
    re: new RegExp(
      `^${MD}\\s+POS Credit\\s*-\\s*${CARD}(?:\\s+Transaction)?\\s+${MDY}\\s+(?<desc>.+)$`,
      'i',
    ),
  },
  {
    kind: 'atm_fee',
    re: new RegExp(`^${MD}\\s+ATM Fee\\s*-\\s*Withdrawal\\s+${MDY}\\s+(?<desc>.+)$`, 'i'),
  },
  {
    kind: 'atm',
    re: new RegExp(`^${MD}\\s+ATM Withdrawal\\s+${MDY}\\s+(?<desc>.+)$`, 'i'),
  },
  {
    kind: 'ach_credit',
    re: new RegExp(
      `^${MD}\\s+Deposit\\s*-\\s*ACH\\s+Paid From\\s+(?<company>.+?)\\s+(?<ref>[0-9A-Za-z]{6})$`,
      'i',
    ),
  },
  {
    kind: 'zelle',
    re: new RegExp(
      `^${MD}\\s+Zelle\\s+(?<dir>DB|CR)\\s+(?<name>.+?)(?:\\s+(?<st>[A-Z]{2}))?$`,
    ),
  },
  {
    kind: 'external',
    re: new RegExp(`^${MD}\\s+Paid To\\s*-\\s*(?<name>.+?)\\s+Chk\\s+(?<ref>\\d+)$`, 'i'),
  },
  {
    kind: 'transfer',
    re: new RegExp(
      `^${MD}\\s+Transfer To (?<target>Shares|Loan|Checking|Credit Card|Chkg Line Of Credit)\\s*$`,
      'i',
    ),
  },
  {
    kind: 'transfer_bare',
    re: new RegExp(
      '^Transfer To (?<target>Shares|Loan|Checking|Credit Card|Chkg Line Of Credit)\\s*$',
      'i',
    ),
  },
];

function uid(): string {
  return crypto.randomUUID();
}

function emptyTxn(partial: Partial<NormalizedStatementTxn>): NormalizedStatementTxn {
  return {
    id: uid(),
    country: 'US',
    currency: 'USD',
    postedDate: null,
    transactionDate: null,
    kind: 'unknown',
    cardLast4: null,
    descriptorRaw: '',
    merchantRaw: null,
    merchantClean: null,
    aggregator: null,
    storeNumber: null,
    city: null,
    region: null,
    website: null,
    phone: null,
    counterparty: null,
    reference: null,
    amount: null,
    balance: null,
    direction: null,
    confidence: 0,
    needsLlm: false,
    notes: [],
    ...partial,
  };
}

function mmdd(s: string, year: number): string {
  const [m, d] = s.split('-');
  return `${year}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

function mmddyy(s: string): string {
  const [m, d, y] = s.split('-');
  return `20${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
}

export function splitCity(
  tokens: string[],
  state: string | null,
): { rest: string[]; city: string | null } {
  const pool = state ? (GAZETTEER[state] ?? new Set<string>()) : new Set(ALL_CITIES.keys());
  if (!pool.size) return { rest: tokens, city: null };
  for (const n of [3, 2, 1]) {
    if (tokens.length < n) continue;
    const cand = tokens.slice(-n).join(' ').toLowerCase();
    if (pool.has(cand)) {
      return {
        rest: tokens.slice(0, -n),
        city: tokens.slice(-n).join(' '),
      };
    }
  }
  return { rest: tokens, city: null };
}

export function parseUsDescriptorBody(
  desc: string,
  t: NormalizedStatementTxn,
): NormalizedStatementTxn {
  t.descriptorRaw = desc;
  const tokens = desc.split(/\s+/).filter(Boolean);

  if (tokens.length && US_STATES.has(tokens[tokens.length - 1]!)) {
    t.region = tokens.pop()!.toUpperCase();
  }

  if (tokens.length && PHONE.test(tokens[tokens.length - 1]!)) {
    t.phone = tokens.pop()!;
    t.notes.push('phone in city slot: card-not-present');
  } else if (tokens.length && WEBSITE.test(tokens[tokens.length - 1]!)) {
    t.website = tokens.pop()!;
    t.notes.push('domain in city slot: card-not-present');
  } else {
    const { rest, city } = splitCity(tokens, t.region);
    tokens.length = 0;
    tokens.push(...rest);
    if (city) t.city = city;
    else if (t.region) {
      t.notes.push('city not in gazetteer; merchant boundary uncertain');
      t.confidence = 0.55;
      t.needsLlm = true;
    } else {
      t.notes.push('no state and no city match; likely truncated');
      t.confidence = 0.4;
      t.needsLlm = true;
    }
  }

  let body = tokens.join(' ').trim();
  t.merchantRaw = body;

  const a = AGG_SPLIT.exec(body);
  if (a) {
    const prefix = a[1];
    const rest = a[2].trim();
    const key = prefix.toUpperCase().replace(/\.$/, '');
    if (AGGREGATORS[key]) {
      t.aggregator = AGGREGATORS[key];
      body = rest || prefix;
    } else {
      body = prefix;
      if (rest) t.notes.push(`product/plan token dropped: ${rest}`);
    }
  }

  const s = STORE_NUM.exec(` ${body}`);
  if (s) {
    t.storeNumber = s[1].trim();
    body = ` ${body}`.replace(s[0], ' ').trim();
  }

  t.merchantClean = body.replace(/\s{2,}/g, ' ').replace(/^[\s-]+|[\s-]+$/g, '');
  if (!t.needsLlm) t.confidence = Math.max(t.confidence, 0.9);
  return t;
}

/** Peel Amount($) / Balance($) from a credit-union ledger line. */
function peelLedgerAmounts(line: string): {
  body: string;
  amount: number | null;
  balance: number | null;
  direction: 'credit' | 'debit' | null;
} {
  const m = line
    .trim()
    .match(/^(.*?)(?:\s+([\d,]+\.\d{2})(-)?)(?:\s+([\d,]+\.\d{2}))?\s*$/);
  if (!m || !m[2]) {
    return { body: line.trim(), amount: null, balance: null, direction: null };
  }
  // Avoid peeling dates like 11-13-25 that aren't money
  const abs = Number(m[2].replace(/,/g, ''));
  if (!Number.isFinite(abs)) {
    return { body: line.trim(), amount: null, balance: null, direction: null };
  }
  const body = m[1].trim();
  // Require the body to still look like a txn detail (not a bare date)
  if (body.length < 8) {
    return { body: line.trim(), amount: null, balance: null, direction: null };
  }
  return {
    body,
    amount: abs,
    balance: m[4] ? Number(m[4].replace(/,/g, '')) : null,
    direction: m[3] === '-' ? 'debit' : 'credit',
  };
}

export function parseUsLine(
  line: string,
  stmtYear: number,
  prev: NormalizedStatementTxn | null,
): { txn: NormalizedStatementTxn | null; consumed: boolean } {
  const original = line.trimEnd();
  if (!original.trim()) return { txn: null, consumed: false };

  // Counterparty / wrap lines may look like plain text — allow before chrome filter.
  const maybeContinuation =
    Boolean(prev) &&
    (((prev!.kind === 'transfer' || prev!.kind === 'transfer_bare') &&
      !prev!.counterparty) ||
      (prev!.kind === 'pos' && !prev!.region));

  if (isStatementBoilerplate(original) && !maybeContinuation) {
    return { txn: null, consumed: false };
  }

  const peeled = peelLedgerAmounts(original);
  const raw = peeled.body;
  if (!raw.trim()) return { txn: null, consumed: false };

  for (const { kind, re } of PATTERNS) {
    const m = re.exec(raw);
    if (!m?.groups) continue;
    const g = m.groups;
    const t = emptyTxn({
      kind,
      confidence: 0.95,
      amount: peeled.amount,
      balance: peeled.balance,
      direction:
        peeled.direction ??
        (kind === 'ach_credit' || kind === 'zelle' ? null : 'debit'),
    });
    if (g.posted) t.postedDate = mmdd(g.posted, stmtYear);
    if (g.txn) t.transactionDate = mmddyy(g.txn);
    if (g.card) t.cardLast4 = g.card;

    if (kind === 'pos' || kind === 'pos_credit' || kind === 'atm' || kind === 'atm_fee') {
      parseUsDescriptorBody(g.desc ?? '', t);
      if (kind === 'pos_credit') t.direction = 'credit';
    } else if (kind === 'ach_credit') {
      const company = g.company ?? '';
      t.reference = g.ref ?? null;
      const parts = company.split(/\s+/);
      t.merchantClean = parts[0] ?? company;
      t.counterparty = parts.slice(1).join(' ') || null;
      t.merchantRaw = company;
      t.direction = 'credit';
    } else if (kind === 'zelle') {
      t.counterparty = g.name ?? null;
      t.region = g.st ?? null;
      t.merchantClean = g.name ?? null;
      t.direction = g.dir === 'CR' ? 'credit' : 'debit';
      if (t.direction === 'credit' && peeled.direction == null) {
        t.direction = 'credit';
      }
    } else if (kind === 'external') {
      t.counterparty = g.name ?? null;
      t.reference = g.ref ?? null;
      t.merchantClean = g.name ?? null;
      t.direction = 'debit';
    } else if (kind === 'transfer' || kind === 'transfer_bare') {
      t.merchantClean = `Transfer to ${(g.target ?? '').toLowerCase()}`;
      t.notes.push('counterparty expected on next line');
    }
    return { txn: t, consumed: false };
  }

  if (prev) {
    const stripped = raw.trim();
    if ((prev.kind === 'transfer' || prev.kind === 'transfer_bare') && !prev.counterparty) {
      // `raw` is already amount-peeled; amounts live on outer `peeled`.
      prev.counterparty = stripped;
      if (peeled.amount != null) {
        prev.amount = peeled.amount;
        prev.balance = peeled.balance;
        prev.direction = peeled.direction ?? 'debit';
      }
      prev.merchantClean = `Transfer to ${prev.counterparty}`;
      prev.notes = prev.notes.filter((n) => !n.includes('next line'));
      return { txn: null, consumed: true };
    }
    if (prev.kind === 'pos' && !prev.region) {
      const toks = stripped.split(/\s+/);
      if (toks.length && US_STATES.has(toks[toks.length - 1]!)) {
        const st = toks.pop()!.toUpperCase();
        const { city } = splitCity(toks, st);
        prev.region = st;
        prev.city = city;
        prev.notes = prev.notes.filter((n) => !n.includes('truncated') && !n.includes('uncertain'));
        prev.notes.push('descriptor wrapped across two lines');
        prev.confidence = 0.9;
        prev.needsLlm = false;
        return { txn: null, consumed: true };
      }
    }
  }

  // Do not flood the UI with mailer / address / voucher lines as "needs LLM".
  if (!looksLikeTransactionLine(original) && !looksLikeTransactionLine(raw)) {
    return { txn: null, consumed: false };
  }

  return {
    txn: emptyTxn({
      kind: 'unparsed',
      descriptorRaw: raw,
      amount: peeled.amount,
      balance: peeled.balance,
      direction: peeled.direction,
      confidence: 0.15,
      needsLlm: true,
      notes: ['matched date/amount shape but not Stage-2 grammar'],
    }),
    consumed: false,
  };
}

export function parseUsStatement(
  text: string,
  stmtYear = new Date().getFullYear(),
): NormalizedStatementTxn[] {
  const out: NormalizedStatementTxn[] = [];
  let prev: NormalizedStatementTxn | null = null;
  for (const raw of text.split(/\r?\n/)) {
    const { txn, consumed } = parseUsLine(raw, stmtYear, prev);
    if (consumed) continue;
    if (txn) {
      out.push(txn);
      prev = txn;
    }
  }
  return linkAtmFees(out);
}

function linkAtmFees(txns: NormalizedStatementTxn[]): NormalizedStatementTxn[] {
  for (const t of txns) {
    if (t.kind !== 'atm_fee') continue;
    for (const other of txns) {
      if (
        other.kind === 'atm' &&
        other.transactionDate === t.transactionDate &&
        other.merchantClean === t.merchantClean
      ) {
        t.notes.push(`fee for ATM withdrawal at ${other.merchantClean}`);
        break;
      }
    }
  }
  return txns;
}
