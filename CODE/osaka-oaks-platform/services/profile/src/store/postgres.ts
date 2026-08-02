import pg from 'pg';
import type {
  AppGrant,
  IdentityLink,
  Person,
  Profile,
} from '../types.js';
import type { PersonBundle, ProfileStore } from './types.js';

const { Pool } = pg;

export function createPostgresStore(databaseUrl: string): ProfileStore {
  const pool = new Pool({ connectionString: databaseUrl });

  return {
    async findLink(idp, externalSub) {
      const { rows } = await pool.query(
        `SELECT * FROM identity_link WHERE idp = $1 AND external_sub = $2`,
        [idp, externalSub],
      );
      return rows[0] ? mapLink(rows[0]) : null;
    },
    async getPerson(personId) {
      const { rows } = await pool.query(`SELECT * FROM person WHERE person_id = $1`, [
        personId,
      ]);
      return rows[0] ? mapPerson(rows[0]) : null;
    },
    async getProfile(personId) {
      const { rows } = await pool.query(`SELECT * FROM profile WHERE person_id = $1`, [
        personId,
      ]);
      return rows[0] ? mapProfile(rows[0]) : null;
    },
    async listGrants(personId) {
      const { rows } = await pool.query(`SELECT * FROM app_grant WHERE person_id = $1`, [
        personId,
      ]);
      return rows.map(mapGrant);
    },
    async createPersonBundle(bundle: PersonBundle) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query(
          `INSERT INTO person (person_id, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4)`,
          [
            bundle.person.person_id,
            bundle.person.status,
            bundle.person.created_at,
            bundle.person.updated_at,
          ],
        );
        await client.query(
          `INSERT INTO identity_link (
             link_id, person_id, idp, external_sub, plane, assurance_level, aal,
             verified_email, is_anchor, linked_at, last_seen_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            bundle.link.link_id,
            bundle.link.person_id,
            bundle.link.idp,
            bundle.link.external_sub,
            bundle.link.plane,
            bundle.link.assurance_level,
            bundle.link.aal,
            bundle.link.verified_email,
            bundle.link.is_anchor,
            bundle.link.linked_at,
            bundle.link.last_seen_at,
          ],
        );
        await client.query(
          `INSERT INTO profile (
             person_id, display_name, given_name, family_name, locale,
             avatar_uri, timezone, prefs, updated_at
           ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            bundle.profile.person_id,
            bundle.profile.display_name,
            bundle.profile.given_name,
            bundle.profile.family_name,
            bundle.profile.locale,
            bundle.profile.avatar_uri,
            bundle.profile.timezone,
            JSON.stringify(bundle.profile.prefs),
            bundle.profile.updated_at,
          ],
        );
        await client.query('COMMIT');
      } catch (e) {
        await client.query('ROLLBACK');
        throw e;
      } finally {
        client.release();
      }
    },
    async insertLink(link) {
      await pool.query(
        `INSERT INTO identity_link (
           link_id, person_id, idp, external_sub, plane, assurance_level, aal,
           verified_email, is_anchor, linked_at, last_seen_at
         ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
        [
          link.link_id,
          link.person_id,
          link.idp,
          link.external_sub,
          link.plane,
          link.assurance_level,
          link.aal,
          link.verified_email,
          link.is_anchor,
          link.linked_at,
          link.last_seen_at,
        ],
      );
    },
    async updateLink(link) {
      await pool.query(
        `UPDATE identity_link SET
           assurance_level = $1, aal = $2, verified_email = $3, last_seen_at = $4
         WHERE link_id = $5`,
        [
          link.assurance_level,
          link.aal,
          link.verified_email,
          link.last_seen_at,
          link.link_id,
        ],
      );
    },
    async updateProfile(profile) {
      await pool.query(
        `UPDATE profile SET
           display_name = $1, given_name = $2, family_name = $3, locale = $4,
           avatar_uri = $5, timezone = $6, prefs = $7, updated_at = $8
         WHERE person_id = $9`,
        [
          profile.display_name,
          profile.given_name,
          profile.family_name,
          profile.locale,
          profile.avatar_uri,
          profile.timezone,
          JSON.stringify(profile.prefs),
          profile.updated_at,
          profile.person_id,
        ],
      );
    },
  };
}

function mapPerson(row: Record<string, unknown>): Person {
  return {
    person_id: String(row.person_id),
    status: row.status as Person['status'],
    created_at: toIso(row.created_at),
    updated_at: toIso(row.updated_at),
  };
}

function mapLink(row: Record<string, unknown>): IdentityLink {
  return {
    link_id: String(row.link_id),
    person_id: String(row.person_id),
    idp: row.idp as IdentityLink['idp'],
    external_sub: String(row.external_sub),
    plane: row.plane as IdentityLink['plane'],
    assurance_level: row.assurance_level as IdentityLink['assurance_level'],
    aal: (row.aal as IdentityLink['aal']) ?? null,
    verified_email: row.verified_email ? String(row.verified_email) : null,
    is_anchor: Boolean(row.is_anchor),
    linked_at: toIso(row.linked_at),
    last_seen_at: toIso(row.last_seen_at),
  };
}

function mapProfile(row: Record<string, unknown>): Profile {
  return {
    person_id: String(row.person_id),
    display_name: row.display_name ? String(row.display_name) : null,
    given_name: row.given_name ? String(row.given_name) : null,
    family_name: row.family_name ? String(row.family_name) : null,
    locale: row.locale as Profile['locale'],
    avatar_uri: row.avatar_uri ? String(row.avatar_uri) : null,
    timezone: row.timezone ? String(row.timezone) : null,
    prefs:
      typeof row.prefs === 'object' && row.prefs
        ? (row.prefs as Record<string, unknown>)
        : {},
    updated_at: toIso(row.updated_at),
  };
}

function mapGrant(row: Record<string, unknown>): AppGrant {
  return {
    grant_id: String(row.grant_id),
    person_id: String(row.person_id),
    app_id: row.app_id as AppGrant['app_id'],
    roles: Array.isArray(row.roles) ? (row.roles as string[]) : [],
    org_id: row.org_id ? String(row.org_id) : null,
    granted_at: toIso(row.granted_at),
    updated_at: toIso(row.updated_at),
  };
}

function toIso(v: unknown): string {
  if (v instanceof Date) return v.toISOString();
  return String(v);
}
