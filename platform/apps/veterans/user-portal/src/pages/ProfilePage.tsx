import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { User, Mail, Shield, Clock, AlertCircle } from 'lucide-react';

type UserSession = {
  ok: boolean;
  display_name?: string | null;
  verified_email?: string | null;
  assurance_level?: string;
  plane?: string;
  roles?: string[];
  person_id?: string;
};

export function ProfilePage() {
  const [data, setData] = useState<UserSession | null>(null);
  const [loading, setLoading] = useState(true);
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';

  useEffect(() => {
    fetch('/api/auth/me', { credentials: 'include' })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ ok: false }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Loading your profile...</CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  if (!data?.ok) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90 border-amber-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              Profile
            </CardTitle>
            <CardDescription>Please sign in to view your profile</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Sign in with Login.gov or Okta to access your profile and manage your VA account
              settings.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button asChild variant="accent">
                <a href={`${apiBase}/api/auth/login-gov`}>Sign in with Login.gov</a>
              </Button>
              <Button asChild variant="outline">
                <a href={`${apiBase}/api/auth/okta`}>Sign in with Okta</a>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-up max-w-2xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Your profile</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Manage your account and preferences
          </p>
        </div>
        <Badge variant="accent">
          <User className="mr-1 h-3 w-3" />
          Signed in
        </Badge>
      </div>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Personal information</CardTitle>
          <CardDescription>Your identity and contact details</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
              <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
              <div className="flex-1 space-y-1">
                <p className="text-xs font-semibold text-muted-foreground">Display name</p>
                <p className="text-sm font-medium">
                  {data.display_name || data.verified_email || 'Not set'}
                </p>
              </div>
            </div>

            {data.verified_email && (
              <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
                <Mail className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">Email</p>
                  <p className="text-sm font-medium">{data.verified_email}</p>
                  <Badge variant="default" className="mt-1 text-xs">
                    Verified
                  </Badge>
                </div>
              </div>
            )}

            {data.person_id && (
              <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
                <Shield className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">Person ID</p>
                  <p className="font-mono text-xs text-muted-foreground">{data.person_id}</p>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Security & access</CardTitle>
          <CardDescription>Your authentication level and permissions</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            {data.assurance_level && (
              <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
                <Shield className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">
                    Identity assurance level
                  </p>
                  <p className="text-sm font-medium">{data.assurance_level}</p>
                </div>
              </div>
            )}

            {data.plane && (
              <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
                <User className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground">Account type</p>
                  <p className="text-sm font-medium capitalize">{data.plane}</p>
                </div>
              </div>
            )}

            {data.roles && data.roles.length > 0 && (
              <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
                <Shield className="mt-0.5 h-5 w-5 text-muted-foreground" />
                <div className="flex-1 space-y-2">
                  <p className="text-xs font-semibold text-muted-foreground">Roles</p>
                  <div className="flex flex-wrap gap-1">
                    {data.roles.map((role) => (
                      <Badge key={role} variant="outline" className="text-xs">
                        {role}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Account actions</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button asChild variant="outline" size="sm">
            <a href={`${apiBase}/profile`}>Manage preferences</a>
          </Button>
          <Button asChild variant="outline" size="sm">
            <a href={`${apiBase}/api/auth/logout`}>
              Sign out
            </a>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}
