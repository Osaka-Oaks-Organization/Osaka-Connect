/* ==========================================================================
 * descriptor-parser.js
 * Turns raw bank transaction descriptors into structured, reviewable records.
 *
 * Order matters. Never skip a tier — each one removes ambiguity the next
 * tier would otherwise have to guess at.
 *
 *   1. detectChannel()      regex   free
 *   2. stripStructure()     regex   free
 *   3. lookupMerchant()     hash    free
 *   4. resolveWithLLM()     batch   paid, cache-miss only
 *   5. applyOverride()      user    highest precedence
 * ========================================================================== */

/* --------------------------------------------------------------------------
 * TIER 1 — CHANNEL
 * The bank generates these prefixes from a fixed template. Match the most
 * specific pattern first; `internal: true` channels have no merchant and
 * must never be sent to the LLM.
 * ------------------------------------------------------------------------ */
const CHANNELS = [
  { id: "pos_debit",    internal: false, re: /^POS\s*Debit\s*-?\s*Debit\s*Card\s*(\d{4})\s+(\d{2}-\d{2}-\d{2})\s+(.+)$/i,
    map: (m) => ({ cardLast4: m[1], postedDate: m[2], blob: m[3] }) },

  { id: "pos_credit",   internal: false, re: /^POS\s*Credit\s*-?\s*Debit\s*Card\s*(\d{4})\s+(\d{2}-\d{2}-\d{2})\s+(.+)$/i,
    map: (m) => ({ cardLast4: m[1], postedDate: m[2], blob: m[3], isRefund: true }) },

  { id: "atm",          internal: false, re: /^ATM\s+(?:Withdrawal|Cash)\s*-?\s*(?:Debit\s*Card\s*(\d{4})\s+)?(\d{2}-\d{2}-\d{2})?\s*(.*)$/i,
    map: (m) => ({ cardLast4: m[1], postedDate: m[2], blob: m[3] }) },

  { id: "ach_debit",    internal: false, re: /^(?:ACH\s+Debit|Preauthorized\s+Debit|Electronic\s+Payment)\s*-?\s*(.+)$/i,
    map: (m) => ({ blob: m[1] }) },

  { id: "ach_credit",   internal: false, re: /^(?:ACH\s+Credit|Direct\s+Deposit|Deposit\s*-\s*ACH)\s*-?\s*(.+)$/i,
    map: (m) => ({ blob: m[1], isCredit: true }) },

  { id: "loc_advance",  internal: true,  re: /Line\s+Of\s+Credit\s+Advance/i,
    map: () => ({ blob: null, note: "Line of credit advance" }) },

  { id: "transfer",     internal: true,  re: /^Transfer\s+(To|From)\s+(.+)$/i,
    map: (m) => ({ blob: null, direction: m[1].toLowerCase(), counterAccount: m[2] }) },

  { id: "check",        internal: true,  re: /^Check\s*#?\s*(\d+)/i,
    map: (m) => ({ blob: null, checkNumber: m[1] }) },

  { id: "fee",          internal: true,  re: /\b(Service\s+Charge|Overdraft\s+Fee|NSF\s+Fee|Monthly\s+Fee)\b/i,
    map: (m) => ({ blob: null, feeType: m[1] }) },

  { id: "interest",     internal: true,  re: /\b(Interest\s+(?:Paid|Charged)|Dividend)\b/i,
    map: (m) => ({ blob: null }) },
];

function detectChannel(raw) {
  const s = raw.trim().replace(/\s+/g, " ");
  for (const c of CHANNELS) {
    const m = s.match(c.re);
    if (m) return { channel: c.id, internal: c.internal, ...c.map(m) };
  }
  return { channel: "unknown", internal: false, blob: s };
}

/* --------------------------------------------------------------------------
 * TIER 2 — STRUCTURAL STRIP
 * Peel store numbers and the trailing "CITY ST" off the merchant blob.
 *
 * The trailing two-letter state is the only reliable anchor. Everything to
 * its left, up to 3 tokens, is a *candidate* city — it may also be a mashed
 * street address ("1Infiniteloop") or part of the merchant name. Never
 * discard the original; keep locationRaw for review.
 * ------------------------------------------------------------------------ */
const US_STATES = new Set(("AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS " +
  "MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY DC PR").split(" "));

// Merchants whose descriptor address is a corporate HQ, not where you shopped.
const REMOTE_MERCHANTS = /^(apple|amazon|google|paypal|netflix|spotify|microsoft|uber|lyft|doordash|stripe|squareup)/i;

function stripStructure(blob) {
  if (!blob) return { merchantBlob: null, storeNumber: null, city: null, state: null, locationRaw: null };

  let work = blob.trim();
  let storeNumber = null;
  let state = null;
  let city = null;

  // Store number: "#781", "STORE 442", "No. 12"
  const store = work.match(/\s*#\s*(\d{2,6})\b|\bSTORE\s+(\d{2,6})\b/i);
  if (store) {
    storeNumber = store[1] || store[2];
    work = work.replace(store[0], " ").replace(/\s+/g, " ").trim();
  }

  // Trailing state code
  const st = work.match(/\s([A-Za-z]{2})$/);
  if (st && US_STATES.has(st[1].toUpperCase())) {
    state = st[1].toUpperCase();
    work = work.slice(0, st.index).trim();
  }

  // Candidate city: up to 3 trailing tokens, only when a state was found.
  // Confidence is low by design — the LLM tier or the user confirms it.
  let cityConfidence = 0;
  if (state) {
    const tokens = work.split(" ");
    for (let n = Math.min(3, tokens.length - 1); n >= 1; n--) {
      const candidate = tokens.slice(-n).join(" ");
      // A city token that starts with a digit is an address fragment, not a city.
      if (/^\d/.test(candidate)) { city = candidate; cityConfidence = 0.2; break; }
      if (/^[A-Za-z][A-Za-z\s.'-]+$/.test(candidate) && candidate.length <= 20) {
        city = candidate; cityConfidence = 0.55; break;
      }
    }
  }

  const merchantBlob = city ? work.slice(0, work.length - city.length).trim() : work;

  return {
    merchantBlob: merchantBlob || work,
    storeNumber,
    city,
    cityConfidence,
    state,
    locationRaw: [city, state].filter(Boolean).join(" ") || null,
  };
}

/* --------------------------------------------------------------------------
 * TIER 3 — MERCHANT DICTIONARY
 * The cache that makes this cheap. Key on an aggressively normalized form
 * so "H-E-B", "HEB", "H E B  #781" all collapse to one key.
 *
 * In production this is a table, not a constant: (user_id, key) -> merchant.
 * Seed it with the ~200 merchants that cover most US household spend.
 * ------------------------------------------------------------------------ */
function dictKey(blob) {
  return String(blob || "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]/g, "")   // drops hyphens, spaces, punctuation
    .replace(/^(sq|tst|pp|paypal|sp|ci)\b/, "") // payment-processor prefixes
    .slice(0, 40);
}

const SEED_DICTIONARY = {
  heb:                { name: "H-E-B",              category: "Groceries",     remote: false },
  applecashbalance:   { name: "Apple",              category: "Subscriptions", remote: true  },
  apple:              { name: "Apple",              category: "Subscriptions", remote: true  },
  amazon:             { name: "Amazon",             category: "Shopping",      remote: true  },
  amznmktp:           { name: "Amazon",             category: "Shopping",      remote: true  },
  walmart:            { name: "Walmart",            category: "Groceries",     remote: false },
  target:             { name: "Target",             category: "Shopping",      remote: false },
  shell:              { name: "Shell",              category: "Transport",     remote: false },
  chevron:            { name: "Chevron",            category: "Transport",     remote: false },
  netflixcom:         { name: "Netflix",            category: "Subscriptions", remote: true  },
  spotify:            { name: "Spotify",            category: "Subscriptions", remote: true  },
  pedernaleselectric: { name: "Pedernales Electric", category: "Utilities",    remote: true  },
  statefarm:          { name: "State Farm",         category: "Insurance",     remote: true  },
  cvspharmacy:        { name: "CVS Pharmacy",       category: "Healthcare",    remote: false },
};

function lookupMerchant(merchantBlob, dictionary = SEED_DICTIONARY) {
  const key = dictKey(merchantBlob);
  if (!key) return null;

  if (dictionary[key]) return { ...dictionary[key], key, source: "dictionary", confidence: 0.98 };

  // Prefix match catches "hebplus", "heb781", "shelloil"
  for (const k of Object.keys(dictionary)) {
    if (k.length >= 4 && key.startsWith(k)) {
      return { ...dictionary[k], key, source: "dictionary_prefix", confidence: 0.88 };
    }
  }
  return null;
}

/* --------------------------------------------------------------------------
 * TIER 4 — LLM BATCH (cache misses only)
 * One call per ~50 unknown blobs. Deduplicate before calling: 42 transactions
 * with 6 unknown merchants is ONE call about 6 strings, not 42 calls.
 * ------------------------------------------------------------------------ */
const RESOLVE_PROMPT = (blobs) => `You are normalizing US bank transaction descriptors.
For each input string, identify the real-world merchant.

Rules:
- "name" is the merchant's common consumer-facing name ("H-E-B", not "HEB #781 GEORGETOWN").
- If the string is not a merchant (internal transfer, fee, unclear), set name to null.
- "remote" is true when the merchant is online/subscription/biller, meaning any
  address in the descriptor is a corporate HQ rather than a place the cardholder went.
- "confidence" reflects how sure you are the string maps to that merchant.
- Do not invent merchants. Unrecognizable string means name: null, confidence: 0.

Return ONLY a JSON array, no prose, no fences, same order and length as the input:
[{"input":string,"name":string|null,"category":"Groceries"|"Dining"|"Utilities"|"Transport"|"Housing"|"Insurance"|"Healthcare"|"Subscriptions"|"Shopping"|"Income"|"Transfer"|"Fees"|"Other","remote":boolean,"confidence":number}]

Input:
${JSON.stringify(blobs, null, 0)}`;

async function resolveWithLLM(blobs, { apiKey, fetchImpl = fetch } = {}) {
  if (!blobs.length) return [];
  const unique = [...new Set(blobs)];

  const res = await fetchImpl("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(apiKey ? { "x-api-key": apiKey, "anthropic-version": "2023-06-01" } : {}),
    },
    body: JSON.stringify({
      model: "claude-sonnet-4-6",
      max_tokens: 2000,
      messages: [{ role: "user", content: RESOLVE_PROMPT(unique) }],
    }),
  });
  if (!res.ok) throw new Error(`Merchant lookup returned ${res.status}`);

  const data = await res.json();
  const text = (data.content || []).filter((b) => b.type === "text").map((b) => b.text).join("");
  const clean = text.replace(/```json|```/g, "").trim();
  const arr = JSON.parse(clean.slice(clean.indexOf("["), clean.lastIndexOf("]") + 1));

  return arr.map((r) => ({
    ...r,
    key: dictKey(r.input),
    source: "llm",
    confidence: Math.min(r.confidence ?? 0.7, 0.95), // LLM never outranks a user edit
  }));
}

/* --------------------------------------------------------------------------
 * MAIN — parse one descriptor through tiers 1–3
 * Returns a record with full provenance so the review UI can show its work.
 * ------------------------------------------------------------------------ */
function parseDescriptor(raw, dictionary = SEED_DICTIONARY) {
  const ch = detectChannel(raw);

  const base = {
    raw,
    channel: ch.channel,
    cardLast4: ch.cardLast4 ?? null,
    postedDate: ch.postedDate ?? null,
    isRefund: ch.isRefund ?? false,
    isCredit: ch.isCredit ?? false,
    checkNumber: ch.checkNumber ?? null,
    counterAccount: ch.counterAccount ?? null,
    merchantName: null,
    merchantKey: null,
    category: null,
    storeNumber: null,
    city: null,
    state: null,
    locationRaw: null,
    locationIsMerchantHq: false,
    resolvedBy: null,      // 'rule' | 'dictionary' | 'llm' | 'user'
    confidence: 0,
    needsReview: false,
    needsLlm: false,
  };

  // Internal transactions have no merchant. Finish here — do not guess.
  if (ch.internal) {
    return {
      ...base,
      category: ch.channel === "fee" ? "Fees" : "Transfer",
      resolvedBy: "rule",
      confidence: 0.97,
      merchantName: ch.counterAccount || ch.feeType || ch.note || null,
    };
  }

  const st = stripStructure(ch.blob);
  const hit = lookupMerchant(st.merchantBlob, dictionary);

  const record = {
    ...base,
    merchantBlob: st.merchantBlob,
    storeNumber: st.storeNumber,
    city: st.city,
    state: st.state,
    locationRaw: st.locationRaw,
  };

  if (!hit) {
    return { ...record, needsLlm: true, needsReview: true, confidence: 0.2 };
  }

  const remote = hit.remote || REMOTE_MERCHANTS.test(st.merchantBlob || "");

  return {
    ...record,
    merchantName: hit.name,
    merchantKey: hit.key,
    category: hit.category,
    locationIsMerchantHq: remote,
    // A remote merchant's city is meaningless — suppress it from location rollups.
    city: remote ? null : st.city,
    resolvedBy: hit.source,
    confidence: remote ? hit.confidence : Math.min(hit.confidence, 0.55 + st.cityConfidence * 0.4),
    needsReview: hit.confidence < 0.9,
  };
}

/* --------------------------------------------------------------------------
 * TIER 5 — USER OVERRIDE
 * A correction is not a one-row edit. It writes to the dictionary, so it
 * retroactively fixes every past row with the same key and pre-fixes every
 * future one. This is what makes review effort compound instead of repeat.
 * ------------------------------------------------------------------------ */
function applyOverride(dictionary, { merchantBlob, name, category, remote = false }) {
  const key = dictKey(merchantBlob);
  return {
    dictionary: { ...dictionary, [key]: { name, category, remote, userSet: true } },
    key,
    patch: { merchantName: name, category, merchantKey: key, resolvedBy: "user", confidence: 1, needsReview: false },
  };
}

function reapplyDictionary(records, dictionary) {
  return records.map((r) => {
    if (r.resolvedBy === "user") return r;
    const hit = lookupMerchant(r.merchantBlob, dictionary);
    if (!hit || !dictionary[hit.key]?.userSet) return r;
    return { ...r, merchantName: hit.name, category: hit.category, merchantKey: hit.key,
             resolvedBy: "dictionary", confidence: 0.99, needsReview: false };
  });
}

/* --------------------------------------------------------------------------
 * BATCH PIPELINE — the function your upload handler actually calls
 * ------------------------------------------------------------------------ */
async function parseAll(rawDescriptors, dictionary = SEED_DICTIONARY, opts = {}) {
  let records = rawDescriptors.map((d) => parseDescriptor(d, dictionary));
  let dict = { ...dictionary };

  const misses = [...new Set(records.filter((r) => r.needsLlm).map((r) => r.merchantBlob).filter(Boolean))];

  if (misses.length) {
    try {
      const resolved = await resolveWithLLM(misses, opts);
      for (const r of resolved) {
        if (r.name) dict[r.key] = { name: r.name, category: r.category, remote: r.remote, userSet: false };
      }
      records = records.map((r) => {
        if (!r.needsLlm) return r;
        const hit = lookupMerchant(r.merchantBlob, dict);
        if (!hit) return { ...r, needsLlm: false, needsReview: true };
        return { ...r, merchantName: hit.name, category: hit.category, merchantKey: hit.key,
                 locationIsMerchantHq: hit.remote, city: hit.remote ? null : r.city,
                 resolvedBy: "llm", confidence: hit.confidence, needsLlm: false,
                 needsReview: hit.confidence < 0.85 };
      });
    } catch {
      records = records.map((r) => (r.needsLlm ? { ...r, needsLlm: false, needsReview: true } : r));
    }
  }

  return { records, dictionary: dict };
}

/* --------------------------------------------------------------------------
 * AGGREGATION — always group by merchantKey, never by raw or merchantBlob.
 * "H-E-B #781" and "H-E-B #442" must roll into one vendor line.
 * ------------------------------------------------------------------------ */
function aggregate(records, amounts) {
  const byMerchant = {};
  const byCategory = {};

  records.forEach((r, i) => {
    const amt = amounts[i] ?? 0;
    const key = r.merchantKey || `unresolved:${dictKey(r.merchantBlob) || r.raw.slice(0, 20)}`;
    if (!byMerchant[key]) {
      byMerchant[key] = { name: r.merchantName || r.merchantBlob || "Unresolved",
                          category: r.category, count: 0, total: 0, needsReview: 0, stores: new Set() };
    }
    byMerchant[key].count++;
    byMerchant[key].total += amt;
    if (r.needsReview) byMerchant[key].needsReview++;
    if (r.storeNumber) byMerchant[key].stores.add(r.storeNumber);

    const cat = r.category || "Other";
    byCategory[cat] = (byCategory[cat] || 0) + amt;
  });

  return {
    byMerchant: Object.entries(byMerchant)
      .map(([k, v]) => ({ key: k, ...v, stores: [...v.stores] }))
      .sort((a, b) => b.total - a.total),
    byCategory: Object.entries(byCategory).sort((a, b) => b[1] - a[1]),
    reviewCount: records.filter((r) => r.needsReview).length,
  };
}

export {
  parseDescriptor, parseAll, detectChannel, stripStructure,
  lookupMerchant, resolveWithLLM, applyOverride, reapplyDictionary,
  aggregate, dictKey, SEED_DICTIONARY,
};
