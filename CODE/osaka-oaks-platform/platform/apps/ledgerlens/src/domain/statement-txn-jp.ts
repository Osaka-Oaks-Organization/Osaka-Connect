/**
 * Japan bank-statement Stage 2 (deterministic).
 * NFKC half-width katakana, Reiwa/Heisei era dates, JPY whole yen, 前株/後株.
 */

import { isStatementBoilerplate } from './statement-noise';
import { parseAmountForCurrency, type NormalizedStatementTxn } from './statement-txn';

/** Seed municipalities (kana + kanji). Production: 全国地方公共団体コード + KEN_ALL. */
const JP_PLACES = new Set([
  '東京',
  'とうきょう',
  '大阪',
  'おおさか',
  '京都',
  '横浜',
  '名古屋',
  '札幌',
  '福岡',
  '神戸',
  '仙台',
  '広島',
  '埼玉',
  '千葉',
  '川崎',
]);

function uid(): string {
  return crypto.randomUUID();
}

function emptyTxn(partial: Partial<NormalizedStatementTxn>): NormalizedStatementTxn {
  return {
    id: uid(),
    country: 'JP',
    currency: 'JPY',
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

/** Step zero for Zengin half-width katakana. */
export function normalizeJpText(input: string): string {
  return input
    .normalize('NFKC')
    .replace(/\u3000/g, ' ')
    .trim();
}

/**
 * Era → Gregorian.
 * 令和8年6月1日 → 2026-06-01 (Reiwa year + 2018)
 * 平成31年4月30日 → 2019-04-30 (Heisei year + 1988)
 * R8.6.4 / H31.4.30 abbreviated forms.
 */
export function parseJpDate(raw: string): string | null {
  const s = normalizeJpText(raw);
  let m = s.match(/令和\s*(\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (m) {
    const y = 2018 + Number(m[1]);
    return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  m = s.match(/平成\s*(\d{1,2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日/);
  if (m) {
    const y = 1988 + Number(m[1]);
    return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  m = s.match(/R\s*(\d{1,2})[./](\d{1,2})[./](\d{1,2})/i);
  if (m) {
    const y = 2018 + Number(m[1]);
    return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  m = s.match(/H\s*(\d{1,2})[./](\d{1,2})[./](\d{1,2})/i);
  if (m) {
    const y = 1988 + Number(m[1]);
    return `${y}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  m = s.match(/(\d{4})[./-](\d{1,2})[./-](\d{1,2})/);
  if (m) {
    return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  }
  return null;
}

/**
 * ｶ)ﾔﾏﾀﾞ → 前株 (株式会社ヤマダ)
 * ﾔﾏﾀﾞ(ｶ → 後株 (ヤマダ株式会社)
 */
export function expandKabushiki(name: string): {
  clean: string;
  position: 'mae' | 'ato' | null;
} {
  const s = normalizeJpText(name);
  if (/^(?:カ\)|㈱|株式会社)/.test(s) || /^カ\)/.test(s)) {
    const rest = s.replace(/^(?:カ\)|㈱|株式会社)\s*/, '').replace(/^カ\)\s*/, '');
    return { clean: `株式会社${rest}`, position: 'mae' };
  }
  if (/(?:\(カ|㈱|株式会社)$/.test(s) || /\(カ$/.test(s)) {
    const rest = s.replace(/\s*(?:\(カ|㈱|株式会社)$/, '').replace(/\s*\(カ$/, '');
    return { clean: `${rest}株式会社`, position: 'ato' };
  }
  // Half-width forms already NFKC'd to カ)
  if (s.startsWith('カ)')) {
    return { clean: `株式会社${s.slice(2)}`, position: 'mae' };
  }
  if (s.endsWith('(カ')) {
    return { clean: `${s.slice(0, -2)}株式会社`, position: 'ato' };
  }
  return { clean: s, position: null };
}

const LINE_RE =
  /^(?<date>\S+)\s+(?<desc>.+?)\s+(?<amount>[\d,]+)\s*(?:円)?(?:\s+(?<balance>[\d,]+))?$/;

export function parseJpLine(line: string): NormalizedStatementTxn | null {
  const raw = normalizeJpText(line);
  if (!raw || raw.length < 4 || isStatementBoilerplate(raw)) return null;

  // Date-leading transfer / deposit / withdrawal lines
  const m = raw.match(LINE_RE);
  if (!m?.groups) {
    // Skip non-txn Japanese chrome; only keep amount-shaped leftovers for review.
    if (!/[\d,]+(?:円)?/.test(raw) || raw.length < 10) return null;
    return emptyTxn({
      kind: 'unparsed',
      descriptorRaw: raw,
      confidence: 0,
      needsLlm: true,
      notes: ['jp line did not match date/desc/amount grammar'],
    });
  }

  const posted = parseJpDate(m.groups.date);
  let desc = m.groups.desc.trim();
  const amount = parseAmountForCurrency(m.groups.amount, 'JPY');

  let kind = 'unknown';
  let direction: 'credit' | 'debit' | null = null;
  if (/振込|入金|給与|振替入金/.test(desc)) {
    kind = 'transfer_in';
    direction = 'credit';
  } else if (/引出|出金|支払|カード|デビット/.test(desc)) {
    kind = 'transfer_out';
    direction = 'debit';
  } else if (/手数料/.test(desc)) {
    kind = 'fee';
    direction = 'debit';
  } else if (/利息|金利/.test(desc)) {
    kind = 'interest';
    direction = 'credit';
  }

  const merchantDescriptor = desc.replace(
    /^(?:振込|振替入金|入金|給与|引出|出金|支払|カード|デビット|手数料|利息|金利)\s+/,
    '',
  );
  const { clean, position } = expandKabushiki(merchantDescriptor);
  const notes: string[] = [];
  if (position === 'mae') notes.push('kabushiki prefix (前株)');
  if (position === 'ato') notes.push('kabushiki suffix (後株)');

  // Place hint
  let city: string | null = null;
  for (const p of JP_PLACES) {
    if (clean.includes(p)) {
      city = p;
      break;
    }
  }

  return emptyTxn({
    kind,
    postedDate: posted,
    transactionDate: posted,
    descriptorRaw: raw,
    merchantRaw: desc,
    merchantClean: clean,
    city,
    amount,
    direction,
    confidence: posted && amount != null ? 0.88 : 0.45,
    needsLlm: !posted || amount == null,
    notes,
  });
}

export function parseJpStatement(text: string): NormalizedStatementTxn[] {
  const normalized = normalizeJpText(text);
  const out: NormalizedStatementTxn[] = [];
  for (const line of normalized.split(/\r?\n/)) {
    if (!line.trim()) continue;
    // Skip headers
    if (/口座|明細|残高|お取引|取引日|摘要/.test(line) && line.length < 40) {
      continue;
    }
    const t = parseJpLine(line);
    if (t) out.push(t);
  }
  return out;
}
