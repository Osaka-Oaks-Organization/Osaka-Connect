import Link from 'next/link';

const PRODUCTS = [
  {
    name: 'Nihongo Connect Quest',
    href: '/products#nihongo',
    blurb: 'Self-paced Japanese — Austin ↔ Shizuoka.',
  },
  {
    name: 'LedgerLens',
    href: '/products#ledgerlens',
    blurb: 'Income, expenses, DTI, PDF OCR budgets.',
  },
  {
    name: 'VeteransConnect',
    href: '/products#veterans',
    blurb: 'Claims and benefits keyed by person_id.',
  },
  {
    name: 'VC Staff',
    href: '/products#vc-staff',
    blurb: 'Workforce console for case support.',
  },
];

export default function HomePage() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="brand">
          Osaka <span>Oaks</span>
        </Link>
        <nav className="nav-links" aria-label="Primary">
          <Link href="/products">Products</Link>
          <Link href="/about">About</Link>
        </nav>
        <Link className="btn btn-primary" href="/products">
          Explore
        </Link>
      </header>

      <section className="hero">
        <h1>Osaka Oaks</h1>
        <p>
          One platform identity. Separate apps for learning, ledgers, and
          veterans services — Profile Service outside everything.
        </p>
        <div className="cta-row">
          <Link className="btn btn-primary" href="/products">
            View products
          </Link>
          <Link
            className="btn btn-ghost"
            href="/about"
            style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }}
          >
            About the platform
          </Link>
        </div>
      </section>

      <section className="section">
        <h2>Products</h2>
        <p className="muted">Jump into an app surface — each has its own routes.</p>
        <div className="grid">
          {PRODUCTS.map((p) => (
            <Link key={p.name} className="card" href={p.href}>
              <h3>{p.name}</h3>
              <p>{p.blurb}</p>
            </Link>
          ))}
        </div>
      </section>
    </>
  );
}
