import { Explanation, ExplainedAuthority } from './types';
import { AuthorityStore } from './authority-store';

export const EXPLANATIONS: Record<string, Explanation> = {
  'usc-15-1681c-a-4': {
    version: '1.0.0',
    plain: "Most negative account information has a time limit. A collection or charged-off account generally can't stay on your report more than seven years.",
    when_it_matters: "If the clock has run out, the item can be disputed as obsolete regardless of whether the debt was real."
  },
  'usc-15-1681c-c-1': {
    version: '1.0.0',
    plain: "The seven-year clock starts 180 days after the account first went delinquent — not when it was sold, not when a collector started reporting it, and not when it was last updated.",
    when_it_matters: "Selling a debt does not restart the clock. This is the single most misreported date on credit files."
  },
  'usc-15-1681e-b': {
    version: '1.0.0',
    plain: "Credit bureaus must use reasonable procedures to make reports as accurate as possible.",
    when_it_matters: "This is the provision behind most accuracy disputes. Internal contradictions in how an account is reported are evidence that procedures weren't reasonable."
  },
  'usc-15-1681i-a-1-A': {
    version: '1.0.0',
    plain: "When you dispute something, the bureau has 30 days to reinvestigate for free and either fix it, confirm it, or remove it.",
    when_it_matters: "The clock starts when they receive your dispute — which is why certified mail with tracking is worth the postage."
  },
  'usc-15-1681i-a-1-B': {
    version: '1.0.0',
    plain: "If you send more information during those 30 days, they get up to 15 extra days.",
    when_it_matters: "Send everything at once. Drip-feeding evidence extends their deadline."
  },
  'usc-15-1681i-a-3': {
    version: '1.0.0',
    plain: "A bureau can stop investigating if it decides your dispute is frivolous — including when you don't give enough information.",
    when_it_matters: "This is why disputing everything at once backfires. Specific, fact-supported disputes don't get dismissed."
  },
  'usc-15-1681s2-b': {
    version: '1.0.0',
    plain: "The company that furnished the information also has to investigate once the bureau notifies it, and must correct, delete, or stop reporting anything it can't verify.",
    when_it_matters: "Disputing with the bureau triggers this duty. Disputing only with the furnisher does not."
  },
  'cfr-12-1022-43': {
    version: '1.0.0',
    plain: "You can also dispute directly with the company that reported the information, for things like whether you owe it, the account terms, or your payment history.",
    when_it_matters: "Useful in parallel with a bureau dispute, not instead of one."
  },
  'usc-15-1681c-a-1': {
    version: '1.0.0',
    plain: "Bankruptcies can be reported for up to 10 years from the filing date.",
    when_it_matters: "Longer than everything else. Verify the date used."
  },
  'usc-15-1679b': {
    version: '1.0.0',
    plain: "It is illegal to tell a bureau or a lender something untrue about your credit standing, or to advise someone else to.",
    when_it_matters: "PRODUCT GUARDRAIL, not consumer guidance. Never generate a dispute claim the user has not personally asserted."
  }
};

export function explain(store: AuthorityStore, authority_ids: string[]): ExplainedAuthority[] {
  const out: ExplainedAuthority[] = [];
  for (const aid of authority_ids) {
    const a = store.get(aid);
    const e = EXPLANATIONS[aid];
    out.push({
      citation: a.citation,
      heading: a.heading,
      plain: e?.plain,
      when_it_matters: e?.when_it_matters,
      explanation_version: e?.version,
      verbatim_text: a.verbatim ? a.text : undefined,
      source_url: a.source_url,
      content_hash: store.contentHash(a)
    });
  }
  return out;
}
