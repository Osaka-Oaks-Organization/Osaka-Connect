'use client';

import Link from 'next/link';
import { Suspense, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

type SessionInfo = {
  ok: boolean;
  person_id?: string;
  display_name?: string | null;
  verified_email?: string;
  roles?: string[];
  plane?: string;
  idp?: string;
};

function OktaDashboardContent() {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const searchParams = useSearchParams();
  const redirectUrl = searchParams.get('redirect');

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => r.json())
      .then((data) => {
        setSession(data);
        setLoading(false);

        // Auto-redirect to Okta dashboard if redirect param is present and user is authenticated
        if (data.ok && redirectUrl) {
          window.location.href = redirectUrl;
        }
      })
      .catch(() => {
        setSession({ ok: false });
        setLoading(false);
      });
  }, [redirectUrl]);

  if (loading) {
    return (
      <div className="container mx-auto py-12">
        <div className="text-center">Loading...</div>
      </div>
    );
  }

  if (!session?.ok) {
    return (
      <div className="container mx-auto py-12">
        <Card className="max-w-md mx-auto">
          <CardHeader>
            <CardTitle>Access Denied</CardTitle>
            <CardDescription>You must be logged in to view this page.</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild>
              <Link href="/api/auth/okta">Login with Okta</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-12 space-y-8">
      {/* Welcome Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold">Okta Workforce Dashboard</h1>
        <p className="text-muted-foreground">Welcome back, {session.display_name || 'User'}</p>
      </div>

      {/* Session Information */}
      <Card>
        <CardHeader>
          <CardTitle>Session Information</CardTitle>
          <CardDescription>Your current Okta session details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-medium text-muted-foreground">Person ID</p>
              <p className="font-mono text-sm">{session.person_id}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Email</p>
              <p className="text-sm">{session.verified_email || 'N/A'}</p>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Identity Provider</p>
              <Badge variant="outline">{session.idp?.toUpperCase() || 'OKTA'}</Badge>
            </div>
            <div>
              <p className="text-sm font-medium text-muted-foreground">Plane</p>
              <Badge>{session.plane || 'workforce'}</Badge>
            </div>
          </div>

          {session.roles && session.roles.length > 0 && (
            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">Roles</p>
              <div className="flex gap-2 flex-wrap">
                {session.roles.map((role) => (
                  <Badge key={role} variant="secondary">
                    {role}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>Navigate to workforce tools and resources</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/staff">
              <span className="font-semibold">Staff Console</span>
              <span className="text-sm text-muted-foreground">Manage memberships & users</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/staff/shipments">
              <span className="font-semibold">Shipment Tracking</span>
              <span className="text-sm text-muted-foreground">Track veteran shipments</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/admin">
              <span className="font-semibold">Admin Panel</span>
              <span className="text-sm text-muted-foreground">System administration</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/portal/va-services">
              <span className="font-semibold">VA Services</span>
              <span className="text-sm text-muted-foreground">Veteran benefits & forms</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/about">
              <span className="font-semibold">About</span>
              <span className="text-sm text-muted-foreground">Learn more about us</span>
            </Link>
          </Button>

          <Button asChild variant="outline" className="h-auto flex-col items-start p-4">
            <Link href="/">
              <span className="font-semibold">Home</span>
              <span className="text-sm text-muted-foreground">Return to homepage</span>
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Logout */}
      <div className="flex justify-center">
        <Button asChild variant="destructive">
          <Link href="/api/auth/logout">Sign Out</Link>
        </Button>
      </div>
    </div>
  );
}

export default function OktaDashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="container mx-auto py-12">
          <div className="text-center">Loading...</div>
        </div>
      }
    >
      <OktaDashboardContent />
    </Suspense>
  );
}
