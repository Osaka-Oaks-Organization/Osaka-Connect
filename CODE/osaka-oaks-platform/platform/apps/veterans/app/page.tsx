'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

export default function LandingPage() {
  return (
    <AppShell>
      <section className="hero">
        <h1>VeteransConnect</h1>
        <p>
          See claims, benefits, and service history in one place — verified
          through Login.gov / ID.me and the platform Profile Service.
        </p>
        <div className="cta-row">
          <Link className="btn btn-primary" href="/dashboard">
            Open dashboard
          </Link>
          <Link className="btn btn-ghost" href="/claims" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
            View claims
          </Link>
        </div>
      </section>

      <section className="section">
        <h2>What you can do</h2>
        <p className="muted">Everything is one to three clicks from home.</p>
        <div className="grid">
          <Link className="card" href="/dashboard">
            <h3>Dashboard</h3>
            <p>Status at a glance — claims, confirmation, next steps.</p>
          </Link>
          <Link className="card" href="/claims">
            <h3>Benefits claims</h3>
            <p>Track open and closed claims from VA sandbox / Lighthouse.</p>
          </Link>
          <Link className="card" href="/benefits">
            <h3>Benefits overview</h3>
            <p>Letters, deposits, and benefit categories you can open.</p>
          </Link>
          <Link className="card" href="/service-history">
            <h3>Service history</h3>
            <p>Eligibility and service periods when assurance is high enough.</p>
          </Link>
          <Link className="card" href="/profile">
            <h3>Profile</h3>
            <p>Shared attributes from Profile Service (`person_id`).</p>
          </Link>
          <Link className="card" href="/api/smoke">
            <h3>System smoke</h3>
            <p>Health check for Profile Service wiring.</p>
          </Link>
        </div>
      </section>
    </AppShell>
  );
}
