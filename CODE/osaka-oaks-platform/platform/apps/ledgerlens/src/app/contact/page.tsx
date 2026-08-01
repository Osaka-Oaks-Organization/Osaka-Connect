import Link from 'next/link';
import { AppLayout } from '@/components/app-layout';

export default function ContactPage() {
  return (
    <AppLayout>
      <section className="section">
        <h1>Contact Osaka Oaks LLC</h1>
        <p className="lead">
          Official contact channels for LedgerLens and Osaka Oaks LLC — a
          Service-Disabled Veteran-Owned Small Business registered in SAM.gov.
        </p>

        <div className="contact-grid">
          <article>
            <h2>General</h2>
            <p>
              <a href="mailto:team@osakaoaks.org">team@osakaoaks.org</a>
            </p>
            <p>
              Web:{' '}
              <a href="https://osakaoaks.org" rel="noopener noreferrer">
                osakaoaks.org
              </a>
            </p>
            <p>Texas, United States · Congressional District 35</p>
          </article>

          <article>
            <h2>Security</h2>
            <p>
              Report vulnerabilities to{' '}
              <a href="mailto:security@osakaoaks.org">security@osakaoaks.org</a>
            </p>
            <p>Do not send sensitive award data over unsecured channels.</p>
          </article>

          <article>
            <h2>Entity identifiers</h2>
            <ul className="contact-ids">
              <li>
                <strong>Legal name</strong> Osaka Oaks LLC
              </li>
              <li>
                <strong>UEI</strong> MUGPMK51DFB4
              </li>
              <li>
                <strong>CAGE</strong> 11WZ2
              </li>
              <li>
                <strong>SAM</strong> Active through Apr 2, 2027
              </li>
            </ul>
          </article>
        </div>

        <p className="contact-note">
          Product support for signed-in users is also available under{' '}
          <Link href="/settings">Settings</Link>. This site is operated by
          Osaka Oaks LLC and is not a U.S. Government website.
        </p>
      </section>
    </AppLayout>
  );
}
