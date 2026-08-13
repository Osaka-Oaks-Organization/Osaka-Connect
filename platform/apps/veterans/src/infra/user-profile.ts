import {
  emptyVeteransDomainProfile,
  type ProfilePatch,
  type PreferredContact,
  type ThemePreference,
  type VeteransDomainProfile,
} from '@/domain/profile';
import { getPrisma } from './db';

/** In-memory fallback when DATABASE_URL is unset (local / CI without Neon). */
const mem = new Map<string, VeteransDomainProfile>();

function fromRow(row: {
  personId: string;
  preferredFacilityId: string | null;
  preferredContact: string | null;
  phoneE164: string | null;
  locale: string;
  timezone: string;
  notifyEmail: boolean;
  notifySms: boolean;
  themePreference: string;
  openClaimDraftIds: string[];
  updatedAt: Date;
}): VeteransDomainProfile {
  return {
    person_id: row.personId,
    preferred_facility_id: row.preferredFacilityId,
    preferred_contact: (row.preferredContact as PreferredContact) || 'email',
    phone_e164: row.phoneE164,
    locale: row.locale,
    timezone: row.timezone,
    notify_email: row.notifyEmail,
    notify_sms: row.notifySms,
    theme_preference: (row.themePreference as ThemePreference) || 'system',
    open_claim_draft_ids: row.openClaimDraftIds ?? [],
    updated_at: row.updatedAt.toISOString(),
  };
}

export async function getUserProfile(personId: string): Promise<VeteransDomainProfile> {
  const db = getPrisma();
  if (!db) {
    return mem.get(personId) ?? emptyVeteransDomainProfile(personId);
  }
  const row = await db.userProfile.findUnique({ where: { personId } });
  if (!row) return emptyVeteransDomainProfile(personId);
  return fromRow(row);
}

export async function upsertUserProfile(
  personId: string,
  patch: ProfilePatch
): Promise<VeteransDomainProfile> {
  const current = await getUserProfile(personId);
  const next: VeteransDomainProfile = {
    ...current,
    ...patch,
    person_id: personId,
    preferred_facility_id:
      patch.preferred_facility_id !== undefined
        ? patch.preferred_facility_id
        : current.preferred_facility_id,
    phone_e164: patch.phone_e164 !== undefined ? patch.phone_e164 : current.phone_e164,
  };

  const db = getPrisma();
  if (!db) {
    next.updated_at = new Date().toISOString();
    mem.set(personId, next);
    return next;
  }

  const row = await db.userProfile.upsert({
    where: { personId },
    create: {
      personId,
      preferredFacilityId: next.preferred_facility_id,
      preferredContact: next.preferred_contact,
      phoneE164: next.phone_e164,
      locale: next.locale,
      timezone: next.timezone,
      notifyEmail: next.notify_email,
      notifySms: next.notify_sms,
      themePreference: next.theme_preference,
      openClaimDraftIds: next.open_claim_draft_ids,
    },
    update: {
      preferredFacilityId: next.preferred_facility_id,
      preferredContact: next.preferred_contact,
      phoneE164: next.phone_e164,
      locale: next.locale,
      timezone: next.timezone,
      notifyEmail: next.notify_email,
      notifySms: next.notify_sms,
      themePreference: next.theme_preference,
      openClaimDraftIds: next.open_claim_draft_ids,
    },
  });
  return fromRow(row);
}
