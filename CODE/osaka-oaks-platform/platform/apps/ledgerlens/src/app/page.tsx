import { Navigation } from '@/components/navigation';

export default function LandingPage() {
  return (
    <>
      <Navigation />
      <section className="hero">
        <div className="hero-copy">
          <h1>LedgerLens</h1>
          <p>
            See income, expenses, and debt in one place — forecast the next
            quarter, and turn bank PDFs into editable tables with OCR.
          </p>
          <div className="cta-row">
            <a className="btn btn-primary" href="/workspace">
              Start tracking
            </a>
            <a className="btn btn-ghost" href="/workspace/documents">
              Upload a statement
            </a>
          </div>
        </div>
        <aside className="hero-aside">
          <h2>Built for clarity</h2>
          <ul>
            <li>Weekly → yearly budgets</li>
            <li>Debt-to-income at a glance</li>
            <li>PDF OCR + amount aggregator</li>
            <li>Activity log on every change</li>
          </ul>
        </aside>
      </section>

      <section className="section" id="products">
        <h2>Products &amp; services</h2>
        <p className="lead">
          One workspace for veterans and households who need a trustworthy
          ledger — not another spreadsheet maze.
        </p>
        <div className="product-grid">
          <article>
            <h3>Track &amp; forecast</h3>
            <p>
              Record income, expenses, and debt. Project 30–90 day cash
              position from recent averages.
            </p>
          </article>
          <article>
            <h3>PDF Services</h3>
            <p>
              Adobe OCR + Extract pipeline: upload statements, parse text,
              aggregate dollar amounts into your ledger table.
            </p>
          </article>
          <article>
            <h3>Budget studio</h3>
            <p>
              Weekly, monthly, quarterly, and yearly views with debt-to-income
              and category breakdowns.
            </p>
          </article>
          <article>
            <h3>Math lab</h3>
            <p>
              Drop OCR numbers into tables, reclassify flows, and recalculate
              totals without leaving the app.
            </p>
          </article>
          <article>
            <h3>Activity trail</h3>
            <p>
              Every upload, add, and delete is logged so you can audit what
              changed and when.
            </p>
          </article>
          <article>
            <h3>Identity-ready</h3>
            <p>
              Hooks into the platform Profile Service (`person_id`) for
              Login.gov / ID.me when you go live.
            </p>
          </article>
        </div>
      </section>
    </>
  );
}
