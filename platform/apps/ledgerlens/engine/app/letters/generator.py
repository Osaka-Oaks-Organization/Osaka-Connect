"""
Dispute letter assembly.

Division of labour, and it is strict:

    TEMPLATE   owns structure, the demand, and every legal citation
    CORPUS     supplies statute text, pinned to a dated version
    LLM        may rewrite ONE paragraph — the factual narrative — and is given
               only the evidence rows. It never sees or writes a citation, a
               deadline, or a demand.

Why: a hallucinated statutory cite in a letter to a bureau is worse than no
letter. It hands the CRA a reason to treat the whole submission as unreliable,
and if you are a credit repair organization it is a misleading statement under
15 USC 1679b(a)(1). Citations come from a table, not a model.

Every rendered letter stores corpus_version + template_version + evidence ids,
so any letter you sent can be reconstructed exactly, months later.
"""
from __future__ import annotations

import datetime as dt
import hashlib
from dataclasses import dataclass, field

from app.letters.basis import Claim, EvidenceKind, Route, validate

TEMPLATE_VERSION = "2026.08.1"


@dataclass
class Consumer:
    full_name: str
    address_lines: list[str]
    city_state_zip: str
    dob_last4: str | None = None
    ssn_last4: str | None = None


@dataclass
class Recipient:
    name: str
    address_lines: list[str]
    city_state_zip: str
    kind: Route


@dataclass
class Letter:
    body: str
    corpus_version: str
    template_version: str
    claim_keys: list[str]
    evidence_manifest: list[str]
    enclosures: list[str]
    response_due: dt.date
    sent_via: str = "certified mail, return receipt requested"

    @property
    def fingerprint(self) -> str:
        return hashlib.sha256(self.body.encode()).hexdigest()[:16]


# ---------------------------------------------------------------------------
CRA_DEMAND = """\
I dispute the following information in my file. I have identified each item, \
stated the specific basis for the dispute, and enclosed documentation \
supporting it.

{claims}

Under 15 U.S.C. § 1681i(a)(1), please conduct a reinvestigation of each item \
above. Under § 1681i(a)(2), please forward to the furnisher all relevant \
information I have provided, including the enclosed documents.

If an item cannot be verified, § 1681i(a)(5)(A) requires that it be deleted or \
modified. If any item is later reinserted, § 1681i(a)(5)(B) requires written \
notice to me within five business days.

Under § 1681i(a)(7), I request a description of the procedure used to \
determine the accuracy of each item, including the business name, address, and \
telephone number of any furnisher contacted.

Please send me an updated copy of my file when the reinvestigation is complete.
"""

FURNISHER_DEMAND = """\
I am submitting a direct dispute under 12 C.F.R. § 1022.43 concerning \
information you furnish about the account below.

{claims}

This submission identifies the specific information disputed, explains the \
basis for the dispute, and encloses supporting documentation as required.

Under 15 U.S.C. § 1681s-2(b), please investigate, review all information \
enclosed, and report the results to each consumer reporting agency to which \
you furnished this information. If the information is found inaccurate or \
incomplete, § 1681s-2(b)(1)(D)–(E) requires that you correct it with every \
such agency.

Under § 1681s-2(a)(3), if you continue to furnish this information while the \
dispute is pending, please report it as disputed by the consumer.
"""


def _render_claim(i: int, claim: Claim, basis) -> str:
    ident = f"{claim.creditor}"
    if claim.account_last4:
        ident += f", account ending {claim.account_last4}"
    return (
        f"{i}. {ident}\n"
        f"   Disputed: {basis.label}\n"
        f"   Basis: {claim.asserted_fact}\n"
        f"   Enclosure: Exhibit {chr(64 + i)}"
    )


def generate(consumer: Consumer, recipient: Recipient, claims: list[Claim],
             corpus_version: str, today: dt.date | None = None,
             narrative: str | None = None) -> Letter:
    """Assemble one letter. Raises EvidenceError before rendering anything if
    any claim lacks its required evidence."""
    today = today or dt.date.today()
    if not claims:
        raise ValueError("no claims")

    validated = [(c, validate(c)) for c in claims]   # gate, before any text exists

    # Route sanity: don't send a furnisher-only basis to a bureau.
    for c, b in validated:
        if recipient.kind is Route.cra and b.route is Route.furnisher:
            raise ValueError(f"'{b.label}' is a direct dispute; send it to the furnisher")

    rendered = "\n\n".join(
        _render_claim(i, c, b) for i, (c, b) in enumerate(validated, start=1)
    )
    demand = (CRA_DEMAND if recipient.kind is Route.cra else FURNISHER_DEMAND)
    demand = demand.format(claims=rendered)

    # 30 days under 1681i(a)(1)(A). Track this date — a missed deadline is
    # itself grounds for escalation, and most operators never notice.
    due = today + dt.timedelta(days=30)

    head = "\n".join([
        consumer.full_name, *consumer.address_lines, consumer.city_state_zip, "",
        today.strftime("%B %-d, %Y"), "",
        recipient.name, *recipient.address_lines, recipient.city_state_zip, "",
        f"Re: Dispute of inaccurate information — {consumer.full_name}",
    ])
    if consumer.ssn_last4:
        head += f"\n    SSN ending {consumer.ssn_last4}"

    parts = [head, "", "To whom it may concern:", ""]
    if narrative:
        parts += [narrative.strip(), ""]
    parts += [demand, "", "Sincerely,", "", "", consumer.full_name]

    manifest, enclosures = [], []
    for i, (c, _) in enumerate(validated, start=1):
        for kind, ids in c.evidence_ids.items():
            for eid in ids:
                manifest.append(f"{kind.value}:{eid}")
        enclosures.append(f"Exhibit {chr(64 + i)} — supporting documentation for item {i}")
    enclosures.append("Copy of government-issued identification")
    enclosures.append("Proof of current address")

    return Letter(
        body="\n".join(parts),
        corpus_version=corpus_version,
        template_version=TEMPLATE_VERSION,
        claim_keys=[c.basis_key for c, _ in validated],
        evidence_manifest=manifest,
        enclosures=enclosures,
        response_due=due,
    )


# ---------------------------------------------------------------------------
NARRATIVE_SYSTEM = """\
You write one paragraph of factual background for a consumer credit dispute.

Absolute constraints:
- Use ONLY the facts in the evidence rows given to you. Invent nothing.
- Do not cite any statute, regulation, section number, or case.
- Do not state a deadline or make a demand. The template handles those.
- Do not characterize intent, use adjectives of blame, or express emotion.
- If the evidence does not support a clear factual statement, output exactly:
  INSUFFICIENT_EVIDENCE

Write plainly, in first person, 3-5 sentences. Dates and dollar amounts exactly
as given."""


def build_narrative_prompt(evidence_rows: list[dict]) -> list[dict]:
    lines = [
        f"- {r['post_date']}: {r['description']} — ${r['amount_cents']/100:,.2f}"
        f" (source: page {r.get('page')} of {r.get('document')})"
        for r in evidence_rows
    ]
    return [{"role": "user", "content": "Evidence rows:\n" + "\n".join(lines)}]


def accept_narrative(text: str) -> str | None:
    """Reject a narrative that smuggled in a citation or a demand."""
    if not text or "INSUFFICIENT_EVIDENCE" in text:
        return None
    banned = ("U.S.C.", "USC", "C.F.R.", "CFR", "§", "within 30 days",
              "must delete", "required by law", "FCRA")
    if any(b.lower() in text.lower() for b in banned):
        return None
    return text.strip()
