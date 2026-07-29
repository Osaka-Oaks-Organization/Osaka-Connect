import Link from 'next/link';

const APPS = [
  {
    id: 'nihongo',
    name: 'Nihongo Connect Quest',
    plane: 'Consumer · LINE / LIFF',
    routes: 'Learn, dictionary, Sensei, games, curriculum',
  },
  {
    id: 'ledgerlens',
    name: 'LedgerLens',
    plane: 'Citizen · finance',
    routes: 'Workspace, budget, documents OCR, math lab',
  },
  {
    id: 'veterans',
    name: 'VeteransConnect',
    plane: 'Citizen · Login.gov / ID.me · IAL2',
    routes: 'Dashboard, claims, benefits, service history',
  },
  {
    id: 'vc-staff',
    name: 'VC Staff',
    plane: 'Workforce · Okta',
    routes: 'Dashboard, cases, staff roles',
  },
];

export default function ProductsPage() {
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
        <h1>Products &amp; services</h1>
        <p className="muted">
          Each app is deployed separately; identity is shared via Profile Service.
        </p>
        <div className="grid">
          {APPS.map((a) => (
            <article key={a.id} id={a.id} className="card">
              <h3>{a.name}</h3>
              <p>{a.plane}</p>
              <p className="muted" style={{ marginTop: '0.5rem' }}>
                {a.routes}
              </p>
            </article>
          ))}
        </div>
      </div>
    </>
  );
}
