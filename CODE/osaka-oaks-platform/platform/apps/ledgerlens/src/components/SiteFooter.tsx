import Link from 'next/link';

const YEAR = new Date().getFullYear();

export function SiteFooter() {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="site-footer-banner">
        <p>
          Official website of <strong>Osaka Oaks LLC</strong> — a Service-Disabled
          Veteran-Owned Small Business registered in SAM.gov for U.S. federal
          contracting.
        </p>
      </div>

      <div className="site-footer-inner">
        <div className="site-footer-grid">
          <div>
            <h2>Osaka Oaks LLC</h2>
            <p>
              Limited Liability Company · For-profit · Texas congressional
              district 35
            </p>
            <ul className="site-footer-meta">
              <li>
                <span>UEI</span> MUGPMK51DFB4
              </li>
              <li>
                <span>CAGE</span> 11WZ2
              </li>
              <li>
                <span>SAM</span> Active through Apr 2, 2027
              </li>
            </ul>
            <p className="site-footer-socio">
              Veteran-Owned · SDVOSB · SDVOSB Joint Venture
            </p>
          </div>

          <div>
            <h2>Contact</h2>
            <ul className="site-footer-contact">
              <li>
                <a href="mailto:team@osakaoaks.org">team@osakaoaks.org</a>
              </li>
              <li>
                <a href="mailto:security@osakaoaks.org">security@osakaoaks.org</a>
              </li>
              <li>
                <a href="https://osakaoaks.org">osakaoaks.org</a>
              </li>
              <li>Texas, United States</li>
            </ul>
            <p>
              <Link href="/contact">Contact page</Link>
            </p>
          </div>

          <div>
            <h2>Site</h2>
            <ul className="site-footer-links">
              <li>
                <Link href="/about">About</Link>
              </li>
              <li>
                <Link href="/features">Features</Link>
              </li>
              <li>
                <Link href="/workspace">Workspace</Link>
              </li>
              <li>
                <Link href="/login">Sign in</Link>
              </li>
            </ul>
          </div>
        </div>

        <p className="site-footer-legal">
          © {YEAR} Osaka Oaks LLC. LedgerLens is operated by Osaka Oaks LLC.
          This is not a U.S. Government website. Entity information is published
          for SAM.gov transparency.
        </p>
      </div>
    </footer>
  );
}
