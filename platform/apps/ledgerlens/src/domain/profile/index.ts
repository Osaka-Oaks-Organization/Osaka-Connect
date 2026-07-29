/**
 * LedgerLens domain profile — app-owned only.
 */
export interface LedgerDomainProfile {
  person_id: string;
  default_ledger_id: string | null;
  fiscal_year_start_month: number;
}

export function emptyLedgerDomainProfile(personId: string): LedgerDomainProfile {
  return {
    person_id: personId,
    default_ledger_id: null,
    fiscal_year_start_month: 10,
  };
}
