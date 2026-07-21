async function checkProfile(): Promise<{ ok: boolean; detail: string }> {
  const base = process.env.PROFILE_SERVICE_URL;
  if (!base) return { ok: false, detail: 'PROFILE_SERVICE_URL unset' };
  try {
    const res = await fetch(`${base.replace(/\/$/, '')}/health`, {
      cache: 'no-store',
    });
    const body = await res.text();
    return { ok: res.ok, detail: `${res.status} ${body}` };
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : String(e) };
  }
}

export default async function Page() {
  const profile = await checkProfile();
  const firebaseProject =
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? '(unset)';

  return (
    <main>
      <h1>VeteransConnect — full-stack smoke</h1>
      <p>Citizen plane: Login.gov / ID.me → Profile Service (IAL2) → person_id</p>
      <ul>
        <li>
          Profile Service:{' '}
          <strong style={{ color: profile.ok ? 'green' : 'crimson' }}>
            {profile.ok ? 'UP' : 'DOWN'}
          </strong>{' '}
          <code>{profile.detail}</code>
        </li>
        <li>
          Firebase project: <code>{firebaseProject}</code>
        </li>
      </ul>
      <p>
        API smoke: <a href="/api/smoke">/api/smoke</a>
      </p>
    </main>
  );
}
