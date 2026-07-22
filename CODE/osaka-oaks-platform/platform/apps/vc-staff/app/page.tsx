'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';
import { OktaLoginButton } from '@/components/OktaLoginButton';

export default function LandingPage() {
  return (
    <AppShell>
      <section className="hero">
        <h1>VC Staff</h1>
        <p>
          Workforce tools for case review and support — Okta groups gate
          sys-admin and readonly access via Profile Service.
        </p>
        <div className="cta-row">
          <Link className="btn btn-primary" href="/dashboard">
            Open dashboard
          </Link>
          <OktaLoginButton />
        </div>
      </section>
      <section className="section">
        <h2>Workspace</h2>
        <div className="grid">
          <Link className="card" href="/dashboard">
            <h3>Dashboard</h3>
            <p>Queue health and assignments.</p>
          </Link>
          <Link className="card" href="/cases">
            <h3>Cases</h3>
            <p>Veteran case list and detail.</p>
          </Link>
          <Link className="card" href="/staff">
            <h3>Staff</h3>
            <p>Roles from Okta groups / app grants.</p>
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
