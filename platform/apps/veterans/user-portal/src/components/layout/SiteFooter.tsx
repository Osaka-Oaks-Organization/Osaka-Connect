export function SiteFooter() {
  return (
    <footer className="portal-footer border-t border-border/70 bg-[#0f1c2e] text-slate-300">
      <div className="container grid gap-6 py-8 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <p className="font-display text-lg font-semibold text-white">VeteransConnect</p>
          <p className="mt-2 text-sm text-slate-400">
            Osaka Oaks LLC — veteran-facing services with Login.gov / Okta identity.
          </p>
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-300">Quick links</p>
          <ul className="mt-2 space-y-1 text-sm">
            <li>
              <a className="hover:text-white" href="http://localhost:3003/capability-statement">
                Capability statement
              </a>
            </li>
            <li>
              <a className="hover:text-white" href="http://localhost:3003/privacy">
                Privacy
              </a>
            </li>
            <li>
              <a className="hover:text-white" href="http://localhost:3003/terms">
                Terms
              </a>
            </li>
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold text-amber-300">Support</p>
          <p className="mt-2 text-sm text-slate-400">
            Local portal UI on Vite (:5173). Auth & APIs on Next.js (:3003).
          </p>
        </div>
      </div>
      <div className="border-t border-white/10 py-3 text-center text-xs text-slate-500">
        © {new Date().getFullYear()} Osaka Oaks LLC
      </div>
    </footer>
  );
}
