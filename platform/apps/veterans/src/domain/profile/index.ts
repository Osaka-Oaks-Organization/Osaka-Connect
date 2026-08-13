/**
 * App-owned profile — preferences & workspace metadata.
 * Shared identity (name, IAL, email) lives in Profile Service (ADR-0004).
 * Never store SSN, medical, CUI, or IdP secrets here.
 */

export type PreferredContact = 'email' | 'phone' | 'none';
export type ThemePreference = 'light' | 'dark' | 'system';

export interface VeteransDomainProfile {
  person_id: string;
  preferred_facility_id: string | null;
  preferred_contact: PreferredContact;
  phone_e164: string | null;
  locale: string;
  timezone: string;
  notify_email: boolean;
  notify_sms: boolean;
  theme_preference: ThemePreference;
  open_claim_draft_ids: string[];
  updated_at?: string;
}

export function emptyVeteransDomainProfile(personId: string): VeteransDomainProfile {
  return {
    person_id: personId,
    preferred_facility_id: null,
    preferred_contact: 'email',
    phone_e164: null,
    locale: 'en-US',
    timezone: 'America/Chicago',
    notify_email: true,
    notify_sms: false,
    theme_preference: 'system',
    open_claim_draft_ids: [],
  };
}

export type ProfilePatch = Partial<
  Pick<
    VeteransDomainProfile,
    | 'preferred_facility_id'
    | 'preferred_contact'
    | 'phone_e164'
    | 'locale'
    | 'timezone'
    | 'notify_email'
    | 'notify_sms'
    | 'theme_preference'
    | 'open_claim_draft_ids'
  >
>;
