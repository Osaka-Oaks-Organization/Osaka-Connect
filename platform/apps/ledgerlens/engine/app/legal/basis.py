"""
Dispute basis taxonomy + the evidence gate.

THE CORE RULE, enforced in code:

    A letter may assert a fact only if that fact is bound to evidence
    already in the database.

This is not decoration. 15 U.S.C. 1679b(a)(1) makes it unlawful for a credit
repair organization to make, or to counsel a consumer to make, an untrue or
misleading statement to a consumer reporting agency or furnisher. A generator
that will emit "this account is not mine" on request is a machine for producing
exactly that violation.

It is also the better product. Credit bureaus route unevidenced form letters
into automated handling, where they are cheap to verify and dismiss. A dispute
that names the specific field, states a documented basis, and attaches the
source page is expensive to dismiss and far more likely to result in deletion
or correction. The guardrail and the win rate point the same direction.
"""
from __future__ import annotations

import enum
from dataclasses import dataclass, field


class EvidenceKind(str, enum.Enum):
    transaction = "transaction"          # a row we extracted, with page + bbox
    statement_field = "statement_field"  # e.g. credit_limit_cents off the header
    reconciliation = "reconciliation"    # the arithmetic proof for a statement
    consumer_attestation = "consumer_attestation"  # signed, dated, stored
    identity_theft_report = "identity_theft_report"
    court_record = "court_record"
    payoff_letter = "payoff_letter"


class Route(str, enum.Enum):
    cra = "cra"              # 15 USC 1681i
    furnisher = "furnisher"  # 12 CFR 1022.43 direct dispute
    both = "both"


@dataclass(frozen=True)
class Basis:
    key: str
    label: str
    # Every element must be satisfied by a linked evidence record before the
    # generator will render. No exceptions, no override flag.
    requires: list[EvidenceKind]
    provisions: list[str]        # keys into legal/registry.yaml
    route: Route
    # A basis whose truth only the consumer can know needs a signed attestation
    # on file, because we cannot verify it from documents.
    needs_attestation: bool = False
    guidance: str = ""


BASES: dict[str, Basis] = {b.key: b for b in [

    # ---- provable from documents we already parsed -----------------------
    Basis(
        key="balance_incorrect",
        label="Reported balance does not match the statement",
        requires=[EvidenceKind.statement_field, EvidenceKind.reconciliation],
        provisions=["fcra_dispute_cra", "fcra_furnisher_duties"],
        route=Route.both,
        guidance=("Strongest basis available to this system. Cite the closing "
                  "balance from the statement header and attach the reconciled "
                  "transaction ledger showing it. The arithmetic proves itself."),
    ),
    Basis(
        key="payment_not_credited",
        label="Payment made but reported late or missing",
        requires=[EvidenceKind.transaction],
        provisions=["fcra_dispute_cra", "fcra_furnisher_duties"],
        route=Route.both,
        guidance=("Attach the debit from the paying account showing date and "
                  "amount. Pair it with the receiving statement where possible — "
                  "both sides of the payment is much harder to verify away."),
    ),
    Basis(
        key="credit_limit_misreported",
        label="Credit limit reported incorrectly or omitted",
        requires=[EvidenceKind.statement_field],
        provisions=["fcra_dispute_cra", "fcra_furnisher_duties"],
        route=Route.both,
        guidance=("Under-reported or omitted limits inflate calculated "
                  "utilization. Low dollar stakes, meaningful score effect, and "
                  "trivially provable from the statement header."),
    ),
    Basis(
        key="duplicate_tradeline",
        label="Same debt reported more than once",
        requires=[EvidenceKind.statement_field],
        provisions=["fcra_dispute_cra"],
        route=Route.cra,
        guidance="Common after a charge-off is sold. Identify both tradelines by account number and creditor.",
    ),
    Basis(
        key="obsolete",
        label="Item past the reporting period",
        requires=[EvidenceKind.statement_field],
        provisions=["fcra_obsolete", "fcra_dispute_cra"],
        route=Route.cra,
        guidance=("Establish the START date before asserting this — the clock's "
                  "starting point differs by item type and is where these "
                  "disputes usually fail."),
    ),
    Basis(
        key="paid_but_reported_open",
        label="Account satisfied but still reported as owing",
        requires=[EvidenceKind.transaction, EvidenceKind.payoff_letter],
        provisions=["fcra_dispute_cra", "fcra_furnisher_duties"],
        route=Route.both,
    ),

    # ---- only the consumer can know; attestation required ----------------
    Basis(
        key="not_mine",
        label="Account does not belong to the consumer",
        requires=[EvidenceKind.consumer_attestation],
        provisions=["fcra_dispute_cra"],
        route=Route.cra,
        needs_attestation=True,
        guidance=("Requires a signed, dated attestation on file before "
                  "rendering. Do not use this basis for an account the consumer "
                  "recognizes but wants removed — that is the untrue statement "
                  "CROA 1679b(a)(1) prohibits, and it is the operator, not the "
                  "consumer, who is liable for counselling it."),
    ),
    Basis(
        key="identity_theft",
        label="Account resulted from identity theft",
        requires=[EvidenceKind.identity_theft_report, EvidenceKind.consumer_attestation],
        provisions=["fcra_identity_theft_block"],
        route=Route.cra,
        needs_attestation=True,
        guidance=("Requires a genuine identity theft report. Fastest remedy in "
                  "the statute — 4 business days — and correspondingly serious "
                  "to abuse; a knowingly false report is a federal offense. "
                  "Never offer this as an alternative when another basis fails."),
    ),
]}


# Explicitly refused. Named so the refusal is visible in the codebase rather
# than an unexplained gap someone later "fixes".
REFUSED = {
    "609_no_contract": (
        "The '609 letter' demanding deletion for want of a signed contract. "
        "15 USC 1681g is a file-disclosure right and says nothing of the kind. "
        "CRAs recognize the template on sight and it burns the consumer's "
        "credibility on the file."),
    "dispute_everything": (
        "Bulk disputing every tradeline regardless of accuracy. Triggers "
        "frivolous determinations under 1681i(a)(3), and disputing information "
        "known to be accurate is the misleading statement 1679b(a)(1) prohibits."),
    "cpn_or_sweep": (
        "Credit privacy numbers, file segregation, or 'credit sweeps'. "
        "Fraud. 1679b(a)(3) prohibits advising a consumer to alter their "
        "identification to prevent association with their existing file."),
}


@dataclass
class Claim:
    """One factual assertion in a letter, with its evidence attached."""
    basis_key: str
    tradeline_id: str
    creditor: str
    account_last4: str | None
    asserted_fact: str                    # plain, specific, verifiable
    evidence_ids: dict[EvidenceKind, list[int]] = field(default_factory=dict)


class EvidenceError(ValueError):
    pass


def validate(claim: Claim) -> Basis:
    """Raise unless every required evidence kind is present. Called by the
    generator before a single word is rendered."""
    if claim.basis_key in REFUSED:
        raise EvidenceError(f"basis '{claim.basis_key}' is refused: {REFUSED[claim.basis_key]}")

    basis = BASES.get(claim.basis_key)
    if basis is None:
        raise EvidenceError(f"unknown basis '{claim.basis_key}'")

    missing = [k.value for k in basis.requires if not claim.evidence_ids.get(k)]
    if missing:
        raise EvidenceError(
            f"'{basis.label}' requires evidence of kind(s) {missing}; none linked. "
            f"Attach the record, or choose a basis the documents actually support."
        )

    if basis.needs_attestation and not claim.evidence_ids.get(EvidenceKind.consumer_attestation):
        raise EvidenceError(f"'{basis.label}' requires a signed consumer attestation on file")

    if not claim.asserted_fact.strip():
        raise EvidenceError("asserted_fact must state what specifically is wrong")

    return basis
