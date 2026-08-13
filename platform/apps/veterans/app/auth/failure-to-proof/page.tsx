import Link from 'next/link';

export const metadata = {
  title: 'Identity verification unavailable | VeteransConnect',
  description: 'Alternate path when Login.gov identity proofing cannot be completed.',
};

/**
 * Login.gov Failure to Proof URL — required for Identity Verification configs.
 * Register in Partner Portal: http://localhost:3003/auth/failure-to-proof (sandbox)
 */
export default function FailureToProofPage() {
  return (
    <main className="mx-auto max-w-xl px-6 py-16">
      <p className="text-sm text-[color:var(--color-muted,theme(colors.slate.600))]">
        VeteransConnect
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-[color:var(--color-ink,theme(colors.slate.900))]">
        We could not finish identity verification
      </h1>
      <p className="mt-4 text-base leading-relaxed text-[color:var(--color-muted,theme(colors.slate.600))]">
        Login.gov could not complete identity proofing for this visit. You can try again, use
        another supported sign-in option, or contact support. Do not submit real personal
        information when testing in the Login.gov sandbox.
      </p>
      <ul className="mt-8 flex flex-col gap-3 sm:flex-row">
        <li>
          <Link className="btn btn-primary" href="/api/auth/login-gov">
            Try Login.gov again
          </Link>
        </li>
        <li>
          <Link className="btn btn-ghost" href="/api/auth/id-me">
            Sign in with ID.me
          </Link>
        </li>
        <li>
          <Link className="btn btn-ghost" href="/">
            Return home
          </Link>
        </li>
      </ul>
      <p className="mt-10 text-sm text-[color:var(--color-muted,theme(colors.slate.600))]">
        Account help:{' '}
        <a
          className="underline underline-offset-2"
          href="https://www.login.gov/help/"
          rel="noopener noreferrer"
          target="_blank"
        >
          Login.gov Help Center
        </a>
        . Agency partners: Partner Support (not published as a public phone number on this app).
      </p>
    </main>
  );
}
