import { redirect } from 'next/navigation';

/** Canonical user-portal entry — citizen dashboard. */
export default function PortalIndexPage() {
  redirect('/dashboard');
}
