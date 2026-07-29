import Link from 'next/link';

export default function AboutPage() {
  return (
    <>
      <header className="nav">
        <Link href="/" className="brand">
          Osaka <span>Oaks</span>
        </Link>
        <nav className="nav-links">
          <Link href="/products">Products</Link>
          <Link href="/about">About</Link>
        </nav>
      </header>
      <div className="page">
        <h1>About</h1>
        <p>
          Osaka Oaks separates authentication (IdPs), canonical profile (
          <code>person_id</code>), and app domain data. Apps never own identity —
          they call the Profile Service and store only domain records keyed by
          person_id.
        </p>
        <p className="muted" style={{ marginTop: '1rem' }}>
          See ADR-0004 Canonical Profile Service in the monorepo docs.
        </p>
        <p style={{ marginTop: '1.25rem' }}>
          <Link className="btn btn-primary" href="/products">
            Back to products
          </Link>
        </p>
      </div>
    </>
  );
}
