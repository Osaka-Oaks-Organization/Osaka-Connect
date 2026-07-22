'use client';

import Link from 'next/link';
import { AppShell } from '@/components/AppShell';

const SAMPLE = [
  { id: 'case-501', veteran: 'Person …a1', topic: 'Claim status question' },
  { id: 'case-502', veteran: 'Person …b2', topic: 'Letter request' },
  { id: 'case-503', veteran: 'Person …c3', topic: 'Deposit inquiry' },
];

export default function CasesPage() {
  return (
    <AppShell title="Cases">
      <p className="muted">Staff queue — replace with Firestore / case DB later.</p>
      <div className="panel">
        <table>
          <thead>
            <tr>
              <th>ID</th>
              <th>Veteran</th>
              <th>Topic</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {SAMPLE.map((c) => (
              <tr key={c.id}>
                <td>{c.id}</td>
                <td>{c.veteran}</td>
                <td>{c.topic}</td>
                <td>
                  <Link href={`/cases/${c.id}`}>Open</Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </AppShell>
  );
}
