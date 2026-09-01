/**
 * Document-level names from statement/bill OCR.
 * Reads the letterhead (top of page / first ~3k characters), not the $ line.
 */

import { documentDateFromText } from './ocr-dates';

export type DocumentIdentity = {
  title: string | null;
  vendor: string | null;
  billingName: string | null;
  date: string | null;
  confidence: number;
};

const ORG_HINT =
  /\b(inc|llc|ltd|corp|corporation|company|co|bank|credit union|electric|energy|water|gas|utility|insurance|healthcare|hospital|university|department|services|wireless|cable|authority|federal|associates?|group|holdings)\b/i;

const DOC_TYPE =
  /\b(account\s+statement|earnings\s+statement|pay\s*stub|paystub|credit\s+card\s+statement|utility\s+bill|electric\s+bill|invoice|statement|bill|receipt|notice|account\s+summary)\b/i;

const DOC_TYPE_WORD =
  /\b(statement|invoice|bill|receipt|notice|paystub|earnings|account|summary|page|total|amount|balance|payment|due)\b/i;

const NOISE_LINE =
  /^(page\s+\d+|www\.|https?:|tel:?|phone:?|fax:?|p\.?o\.?\s*box|customer\s+service|confidential|please\s+detach)/i;

const ADDRESS_LINE =
  /\d+\s+[A-Za-z].*\b(st|street|ave|avenue|rd|road|blvd|dr|drive|ln|lane|way|ct|court|suite|ste|fl|floor|apt|unit)\b/i;

const DATE_OR_ID =
  /\b(\d{1,2}[/-]\d{1,2}[/-]\d{2,4}|account\s*(#|number|no\.?)|stmt\s*date|statement\s+date|invoice\s*(#|number|no\.?))\b/i;

const VENDOR_LABEL =
  /(?:from|biller|vendor|payee|remit(?:\s*to)?|company(?:\s*name)?|issued\s*by|provider|merchant|seller|employer|payable\s*to)\b/i;

const BILLING_LABEL =
  /(?:billed?\s*to|bill\s*to|sold\s*to|account\s*(?:holder|name)|customer(?:\s*name)?|member(?:\s*name)?|employee(?:\s*name)?|prepared\s*for|in\s+care\s+of|attention|attn\.?|dear)\b/i;

const FIELD_STOP =
  /\s+(?:account(?:\s*(?:number|#|no\.?))?|acct(?:\s*#)?|amount\s*due|new\s*balance|statement\s*(?:date|period)|invoice(?:\s*(?:#|number|no))?|page\s+\d|employee(?:\s*id)?|ssn|ein|fein|routing|due\s*date|service\s*(?:from|address|period)|billing\s*address|current\s+earnings|regular\s+pay|federal\s+tax|mail\s+to|\$\d|\d{1,2}\/\d{1,2}\/\d{2,4})\b/i;

/** Longer keys first so "Bank of America" wins over "Bank". */
const KNOWN_ISSUERS: Array<[RegExp, string]> = [
  [/\bdepartment of veterans affairs\b/i, 'U.S. Department of Veterans Affairs'],
  [/\bveterans affairs\b/i, 'Veterans Affairs'],
  [/\bbank of america\b/i, 'Bank of America'],
  [/\bwells fargo\b/i, 'Wells Fargo'],
  [/\bcapital one\b/i, 'Capital One'],
  [/\bamerican express\b|\bamex\b/i, 'American Express'],
  [/\bnavy federal\b/i, 'Navy Federal'],
  [/\bduke energy\b/i, 'Duke Energy'],
  [/\bpacific gas\b|\bpg&e\b/i, 'PG&E'],
  [/\bdominion energy\b/i, 'Dominion Energy'],
  [/\bt-mobile\b|\btmobile\b/i, 'T-Mobile'],
  [/\bat&t\b|\batt\b/i, 'AT&T'],
  [/\bcomcast\b/i, 'Comcast'],
  [/\bxfinity\b/i, 'Xfinity'],
  [/\bverizon\b/i, 'Verizon'],
  [/\bjp\s*morgan\b|\bjpmorgan\b/i, 'JPMorgan Chase'],
  [/\bchase\b/i, 'Chase'],
  [/\bcitibank\b|\bciti\b/i, 'Citi'],
  [/\bdiscover\b/i, 'Discover'],
  [/\busaa\b/i, 'USAA'],
  [/\birs\b/i, 'IRS'],
];

function tidyName(raw: string, max = 64): string | null {
  const cleaned = raw
    .replace(/[+−\-]?\$[\d,]+\.\d{2}/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[\s,:;\-–—]+|[\s,:;\-–—]+$/g, '')
    .trim();
  if (cleaned.length < 3 || cleaned.length > max) return null;
  if (NOISE_LINE.test(cleaned) || ADDRESS_LINE.test(cleaned)) return null;
  if (/^[\d\s./$#-]+$/.test(cleaned)) return null;
  return cleaned;
}

function titleCaseOrg(value: string): string {
  if (value === value.toUpperCase() && value.length > 3) {
    return value
      .toLowerCase()
      .split(/\s+/)
      .map((word) => {
        if (['llc', 'inc', 'ltd', 'na', 'usa', 'va', 'irs'].includes(word)) {
          return word.toUpperCase();
        }
        if (/^[a-z](?:\.[a-z])+\.?$/.test(word)) return word.toUpperCase();
        if (word === 'of' || word === 'and' || word === 'the') return word;
        return word.charAt(0).toUpperCase() + word.slice(1);
      })
      .join(' ');
  }
  return value;
}

function titleCasePerson(value: string): string {
  let name = value.trim();
  if (/,/.test(name)) {
    const [last, rest] = name.split(',').map((part) => part.trim());
    if (last && rest) name = `${rest} ${last}`;
  }
  if (name !== name.toUpperCase() && /[a-z]/.test(name)) return name;
  return name
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .map((word) =>
      /^[a-z]\.?$/.test(word) ? word.toUpperCase() : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(' ');
}

function looksLikePerson(name: string): boolean {
  if (!name || ORG_HINT.test(name) || DOC_TYPE.test(name)) return false;
  if (/\d/.test(name)) return false;
  const lastFirst = /^[A-Za-z][A-Za-z'.-]+,\s+[A-Za-z][A-Za-z'.-]+(?:\s+[A-Z]\.?)?$/;
  if (lastFirst.test(name)) return true;
  const words = name.split(/\s+/);
  if (words.length < 2 || words.length > 4) return false;
  if (words.some((word) => DOC_TYPE_WORD.test(word))) return false;
  return words.every(
    (word) =>
      /^[A-Z][a-zA-Z'.-]+$/.test(word) ||
      /^[A-Z]\.?$/.test(word),
  );
}

function captureLabeled(text: string, label: RegExp): string | null {
  const source = `${label.source}\\s*[:\\-]?\\s*(.{2,72}?)(?=${FIELD_STOP.source}|$)`;
  const match = text.match(new RegExp(source, 'i'));
  return match?.[1] ? tidyName(match[1], 64) : null;
}

function knownIssuer(text: string): string | null {
  const head = text.slice(0, 2800);
  for (const [pattern, name] of KNOWN_ISSUERS) {
    if (pattern.test(head)) return name;
  }
  return null;
}

/** Newlines when we have them; otherwise split a flattened OCR blob. */
export function headerCandidatesFromText(text: string): string[] {
  const head = (text ?? '').slice(0, 3200);
  const rawLines = head.split(/\r?\n|\f|\u2028/);
  const chunks: string[] = [];
  const push = (value: string) => {
    const line = value.replace(/\s+/g, ' ').trim();
    if (line.length < 3) return;
    if (NOISE_LINE.test(line)) return;
    if (/^[\d\s./$-]+$/.test(line) && line.length < 28) return;
    if (!chunks.includes(line)) chunks.push(line);
  };

  for (const raw of rawLines) {
    const line = raw.replace(/\s+/g, ' ').trim();
    if (!line) continue;
    if (line.length <= 88) {
      push(line);
      continue;
    }
    for (const piece of line.split(
      /\s{2,}|\s*\|\s*|·|•|(?=\b(?:bill(?:ed)?\s*to|account\s*(?:holder|name|number)|employee|customer|amount\s*due|from|company)\b)/i,
    )) {
      push(piece);
    }
  }
  return chunks.slice(0, 40);
}

function guessDocType(lines: string[], filename?: string): string | null {
  for (const line of lines) {
    const match = line.match(DOC_TYPE);
    if (match?.[0]) {
      return match[0]
        .toLowerCase()
        .replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
  }
  if (filename) {
    const fromFile = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
    const match = fromFile.match(DOC_TYPE);
    if (match?.[0]) {
      return match[0].toLowerCase().replace(/\b\w/g, (ch) => ch.toUpperCase());
    }
  }
  return null;
}

function lineLooksLikeVendor(line: string): string | null {
  if (DATE_OR_ID.test(line) || ADDRESS_LINE.test(line)) return null;
  if (BILLING_LABEL.test(line) || VENDOR_LABEL.test(line)) return null;
  if (DOC_TYPE.test(line) && !ORG_HINT.test(line)) return null;
  const name = tidyName(line, 56);
  if (!name) return null;
  const words = name.split(/\s+/);
  if (words.length > 8) return null;
  if (looksLikePerson(name) && !ORG_HINT.test(name)) return null;
  if (ORG_HINT.test(name) || words.length <= 5) return titleCaseOrg(name);
  return null;
}

function guessVendor(lines: string[], blob: string, filename?: string): string | null {
  const labeled = captureLabeled(blob, VENDOR_LABEL);
  if (labeled && !looksLikePerson(labeled)) return titleCaseOrg(labeled);

  for (const line of lines.slice(0, 3)) {
    const fromLine = lineLooksLikeVendor(line);
    if (fromLine) return fromLine;
  }

  const known = knownIssuer(blob);
  if (known) return known;

  for (const line of lines.slice(3, 12)) {
    const fromLine = lineLooksLikeVendor(line);
    if (fromLine) return fromLine;
  }

  if (filename) {
    const bits = filename
      .replace(/\.[^.]+$/, '')
      .split(/[-_.\s]+/)
      .filter(
        (bit) =>
          bit.length > 1 &&
          !/^\d+$/.test(bit) &&
          !/^(pdf|stmt|statement|bill|invoice|aug|sep|oct|nov|dec|jan|feb|mar|apr|may|jun|jul)$/i.test(
            bit,
          ),
      );
    if (bits[0]) return titleCaseOrg(bits[0]);
  }
  return null;
}

function guessBillingName(lines: string[], blob: string, vendor: string | null): string | null {
  const labeled = captureLabeled(blob, BILLING_LABEL);
  if (labeled && labeled.toLowerCase() !== vendor?.toLowerCase()) {
    return looksLikePerson(labeled) || labeled.split(/\s+/).length <= 5
      ? titleCasePerson(labeled)
      : labeled;
  }
  for (const line of lines.slice(0, 16)) {
    const name = tidyName(line, 48);
    if (!name || !looksLikePerson(name)) continue;
    if (vendor && name.toLowerCase() === vendor.toLowerCase()) continue;
    return titleCasePerson(name);
  }
  return null;
}

function buildTitle(
  docType: string | null,
  vendor: string | null,
  filename?: string,
): string | null {
  if (vendor && docType) return `${vendor} ${docType}`;
  if (docType) return docType;
  if (vendor) return `${vendor} statement`;
  if (filename) {
    const stem = filename.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
    return tidyName(stem, 72);
  }
  return null;
}

export function parseDocumentIdentity(input: {
  text: string;
  filename?: string;
  headerLines?: string[];
}): DocumentIdentity {
  const fromAdobe = (input.headerLines ?? [])
    .map((line) => line.replace(/\s+/g, ' ').trim())
    .filter(Boolean);
  const fromText = headerCandidatesFromText(input.text ?? '');
  const lines = fromAdobe.length ? [...fromAdobe, ...fromText.slice(0, 12)] : fromText;
  const blob = [...fromAdobe, input.text ?? ''].join('\n');

  const vendor = guessVendor(lines, blob, input.filename);
  const billingName = guessBillingName(lines, blob, vendor);
  const docType = guessDocType(lines, input.filename);
  const title = buildTitle(docType, vendor, input.filename);

  const date = documentDateFromText([blob, input.text ?? ''].join('\n'));
  let hits = 0;
  if (vendor) hits += 1;
  if (billingName) hits += 1;
  if (docType) hits += 1;
  if (date) hits += 1;
  const confidence = hits === 0 ? 0 : hits === 1 ? 0.45 : hits === 2 ? 0.7 : 0.9;

  return { title, vendor, billingName, date, confidence };
}

/** Line-item name, prefixed with vendor when that is not already in the label. */
export function composeOcrLineLabel(
  itemLabel: string,
  vendor: string | null | undefined,
): string {
  const item = itemLabel.trim();
  const org = vendor?.trim();
  if (!org) return item;
  if (!item || item.toLowerCase() === 'paystub amount') return org;
  if (item.toLowerCase().includes(org.toLowerCase())) return item;
  return `${org} · ${item}`;
}
