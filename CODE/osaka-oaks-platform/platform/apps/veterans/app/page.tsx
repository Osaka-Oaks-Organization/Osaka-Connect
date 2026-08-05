'use client';

import Link from 'next/link';
import { LandingNav } from '@/components/LandingNav';

export default function LandingPage() {
  return (
    <>
      <LandingNav />
      <main>
        <section id="home" className="hero" tabIndex={-1}>
          <h1>OSAKA OAKS</h1>
          <p>
            SDVOSB federal contractor — cybersecurity, defense consulting, and
            VeteransConnect for claims and benefits in one place.
          </p>
          <div className="cta-row">
            <Link className="btn btn-primary" href="/dashboard">
              Open dashboard
            </Link>
            <a className="btn btn-ghost" href="/#industries" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}>
              View industries
            </a>
          </div>
        </section>

        <section id="about" className="section" tabIndex={-1}>
          <h2>About</h2>
          <p className="muted">
            Veteran-led. Security-cleared. Built to deliver for federal and commercial missions.
          </p>
          <Link className="btn btn-ghost" href="/about" style={{ marginTop: '1rem' }}>
            Learn more about our team
          </Link>
        </section>

        <section id="services" className="section" tabIndex={-1}>
          <h2>Services</h2>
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
          </div>
        </section>

        <section id="capabilities" className="section" tabIndex={-1}>
          <h2>Capabilities</h2>
          <p className="muted">Cleared engineering, advisory, and mission support across the federal portfolio.</p>
        </section>

        <section id="industries" className="section" tabIndex={-1}>
          <h2>Industries</h2>
          <p className="muted">Defense, civilian agencies, and U.S.–Japan commercial partnerships.</p>
          <div className="grid">
            <div className="card">
              <h3>Defense &amp; Intelligence</h3>
              <p>Cybersecurity and cleared consulting for mission owners.</p>
            </div>
            <div className="card">
              <h3>Federal Civilian</h3>
              <p>Modernization and benefits delivery for veterans and agencies.</p>
            </div>
            <div className="card">
              <h3>Commercial Advisory</h3>
              <p>U.S.–Japan market entry and partnership support.</p>
            </div>
          </div>
        </section>

        <section id="insights" className="section" tabIndex={-1}>
          <h2>Insights</h2>
          <p className="muted">Briefings and updates from the Osaka Oaks team.</p>
        </section>

        <section id="contact" className="section" tabIndex={-1}>
          <h2>Contact</h2>
          <p className="muted">Ready to get started? Request a consultation or open the veterans portal.</p>
          <div className="cta-row">
            <Link className="btn btn-primary" href="/api/auth/okta">
              Request a Consultation
            </Link>
            <Link className="btn btn-ghost" href="/dashboard">
              Veterans portal
            </Link>
          </div>
        </section>
      </main>
    </>
  );
}
