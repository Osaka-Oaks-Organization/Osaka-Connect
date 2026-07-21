/**
 * App-owned profile port — VeteransConnect domain only.
 * Shared identity lives in Profile Service (person_id).
 */
export interface VeteransDomainProfile {
  person_id: string;
  /** Local draft / claim workspace metadata — NOT in Profile Service. */
  open_claim_draft_ids: string[];
  preferred_facility_id: string | null;
}

export function emptyVeteransDomainProfile(personId: string): VeteransDomainProfile {
  return {
    person_id: personId,
    open_claim_draft_ids: [],
    preferred_facility_id: null,
  };
}
