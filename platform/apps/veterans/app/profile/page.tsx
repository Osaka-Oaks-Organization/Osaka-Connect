'use client';

import { FormEvent, useEffect, useState } from 'react';
import Link from 'next/link';
import { PortalShell } from '@/components/PortalShell';
import { useTheme } from '@/components/ThemeProvider';

type AppProfile = {
  preferred_facility_id: string | null;
  preferred_contact: 'email' | 'phone' | 'none';
  phone_e164: string | null;
  locale: string;
  timezone: string;
  theme_preference: 'light' | 'dark' | 'system';
  notify_email: boolean;
  notify_sms: boolean;
  open_claim_draft_ids?: string[];
  updated_at?: string;
};

type Me = {
  ok: boolean;
  authenticated?: boolean;
  person_id?: string;
  idp?: string;
  plane?: string;
  assurance_level?: string;
  aal?: string | null;
  display_name?: string | null;
  verified_email?: string | null;
  roles?: string[];
  highest_role?: string;
  can_confirmed_veteran_actions?: boolean;
  active_link?: { is_anchor?: boolean; plane?: string; assurance_level?: string } | null;
  grants?: Array<{ app_id: string; roles: string[] }>;
  membership?: {
    org_name?: string | null;
    roles?: string[];
    updated_at?: string;
  } | null;
  app_profile?: AppProfile | null;
  profile_error?: string;
  error?: string;
};

const emptyForm = (): AppProfile => ({
  preferred_facility_id: null,
  preferred_contact: 'email',
  phone_e164: null,
  locale: 'en-US',
  timezone: 'America/Chicago',
  theme_preference: 'system',
  notify_email: true,
  notify_sms: false,
});

export default function ProfilePage() {
  const { setTheme } = useTheme();
  const [me, setMe] = useState<Me | null>(null);
  const [form, setForm] = useState<AppProfile>(emptyForm());
  const [saving, setSaving] = useState(false);
  const [saveMsg, setSaveMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((j: Me) => {
        setMe(j);
        if (j.app_profile) setForm({ ...emptyForm(), ...j.app_profile });
      })
      .catch(() => setMe({ ok: false, error: 'Failed to load session' }));
  }, []);

  async function onSave(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setSaveMsg(null);
    try {
      const res = await fetch('/api/profile', {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          preferred_facility_id: form.preferred_facility_id || null,
          preferred_contact: form.preferred_contact,
          phone_e164: form.phone_e164 || null,
          locale: form.locale,
          timezone: form.timezone,
          theme_preference: form.theme_preference,
          notify_email: form.notify_email,
          notify_sms: form.notify_sms,
        }),
      });
      const j = await res.json();
      if (!res.ok || !j.ok) {
        setSaveMsg(
          j.error === 'database_unavailable'
            ? 'Database unavailable — prefs kept in memory when possible.'
            : (j.error ?? 'Save failed')
        );
      } else {
        setForm({ ...emptyForm(), ...j.app_profile });
        setSaveMsg('Preferences saved.');
        if (j.app_profile?.theme_preference && j.app_profile.theme_preference !== 'system') {
          setTheme(j.app_profile.theme_preference);
        }
      }
    } catch {
      setSaveMsg('Network error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <PortalShell title="Profile">
      <p className="muted">
        Identity (name, IAL, email) comes from Profile Service + IdP. Preferences below are
        app-local (Postgres) — never SSN or medical data (ADR-0004).
      </p>

      {!me && <p className="muted">Loading…</p>}

      {me && !me.ok && (
        <div className="panel">
          <p>Sign in with Login.gov or ID.me (IAL2) to resolve your person.</p>
          <div className="cta-row" style={{ marginTop: '1rem' }}>
            <Link className="btn btn-primary" href="/api/auth/login-gov">
              Login.gov
            </Link>
            <Link className="btn btn-ghost" href="/api/auth/id-me">
              ID.me
            </Link>
            <Link className="btn btn-ghost" href="/api/auth/dev-login">
              Dev login
            </Link>
          </div>
        </div>
      )}

      {me?.ok && (
        <div className="stack" style={{ display: 'grid', gap: '1.25rem' }}>
          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Identity</h2>
            <p className="muted" style={{ marginTop: 0 }}>
              Read-only — owned by Profile Service / IdP.
            </p>
            <dl className="grid" style={{ gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div>
                <dt className="muted">person_id</dt>
                <dd>
                  <code>{me.person_id}</code>
                </dd>
              </div>
              <div>
                <dt className="muted">display_name</dt>
                <dd>{me.display_name ?? '—'}</dd>
              </div>
              <div>
                <dt className="muted">IdP</dt>
                <dd>{me.idp}</dd>
              </div>
              <div>
                <dt className="muted">Plane</dt>
                <dd>{me.plane ?? me.active_link?.plane ?? 'citizen'}</dd>
              </div>
              <div>
                <dt className="muted">Assurance</dt>
                <dd>
                  {me.assurance_level} / {me.aal ?? '—'}
                </dd>
              </div>
              <div>
                <dt className="muted">Verified email</dt>
                <dd>{me.verified_email ?? '—'}</dd>
              </div>
              <div>
                <dt className="muted">Roles</dt>
                <dd>{(me.roles ?? []).join(', ') || 'user'}</dd>
              </div>
              <div>
                <dt className="muted">Confirmed-veteran gate</dt>
                <dd>{me.can_confirmed_veteran_actions ? 'pass' : 'fail'}</dd>
              </div>
              {me.membership?.org_name && (
                <div>
                  <dt className="muted">Organization</dt>
                  <dd>{me.membership.org_name}</dd>
                </div>
              )}
              {me.profile_error && (
                <div style={{ gridColumn: '1 / -1' }}>
                  <dt className="muted">Profile Service</dt>
                  <dd>{me.profile_error}</dd>
                </div>
              )}
            </dl>
          </section>

          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Preferences</h2>
            <form onSubmit={onSave} style={{ display: 'grid', gap: '0.85rem', maxWidth: 480 }}>
              <label>
                <span className="muted">Preferred contact</span>
                <select
                  value={form.preferred_contact}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      preferred_contact: e.target.value as AppProfile['preferred_contact'],
                    }))
                  }
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                >
                  <option value="email">Email</option>
                  <option value="phone">Phone</option>
                  <option value="none">None</option>
                </select>
              </label>
              <label>
                <span className="muted">Phone (E.164)</span>
                <input
                  type="tel"
                  value={form.phone_e164 ?? ''}
                  onChange={(e) => setForm((f) => ({ ...f, phone_e164: e.target.value || null }))}
                  placeholder="+12025550123"
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                />
              </label>
              <label>
                <span className="muted">Preferred facility ID</span>
                <input
                  value={form.preferred_facility_id ?? ''}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, preferred_facility_id: e.target.value || null }))
                  }
                  placeholder="vha_XXX"
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                />
              </label>
              <label>
                <span className="muted">Locale</span>
                <input
                  value={form.locale}
                  onChange={(e) => setForm((f) => ({ ...f, locale: e.target.value }))}
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                />
              </label>
              <label>
                <span className="muted">Timezone</span>
                <input
                  value={form.timezone}
                  onChange={(e) => setForm((f) => ({ ...f, timezone: e.target.value }))}
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                />
              </label>
              <label>
                <span className="muted">Theme preference</span>
                <select
                  value={form.theme_preference}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      theme_preference: e.target.value as AppProfile['theme_preference'],
                    }))
                  }
                  style={{ display: 'block', width: '100%', marginTop: 4 }}
                >
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={form.notify_email}
                  onChange={(e) => setForm((f) => ({ ...f, notify_email: e.target.checked }))}
                />
                Email notifications
              </label>
              <label style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="checkbox"
                  checked={form.notify_sms}
                  onChange={(e) => setForm((f) => ({ ...f, notify_sms: e.target.checked }))}
                />
                SMS notifications
              </label>
              <div className="cta-row">
                <button type="submit" className="btn btn-primary" disabled={saving}>
                  {saving ? 'Saving…' : 'Save preferences'}
                </button>
              </div>
              {saveMsg && <p className="muted">{saveMsg}</p>}
            </form>
          </section>

          <section className="panel">
            <h2 style={{ marginTop: 0, fontSize: '1.15rem' }}>Security</h2>
            <ul className="muted" style={{ margin: 0, paddingLeft: '1.2rem' }}>
              <li>MFA and password live at the IdP (Login.gov / ID.me / Okta) — not here.</li>
              <li>Frontend role checks are UX only; APIs enforce RBAC.</li>
              <li>App membership roles sync to Neon on login when DATABASE_URL is set.</li>
            </ul>
          </section>
        </div>
      )}
    </PortalShell>
  );
}
