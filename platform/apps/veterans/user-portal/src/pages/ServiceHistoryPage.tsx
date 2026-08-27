import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { History, Shield, Award, Calendar, AlertCircle } from 'lucide-react';

export function ServiceHistoryPage() {
  const apiBase = import.meta.env.VITE_APP_URL || 'http://localhost:3003';

  return (
    <div className="space-y-6 animate-fade-up max-w-3xl">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Service history</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Review your military service periods and records
          </p>
        </div>
        <Badge variant="accent">
          <History className="mr-1 h-3 w-3" />
          Records
        </Badge>
      </div>

      <Card className="bg-blue-50 border-blue-200">
        <CardContent className="flex items-start gap-3 py-4">
          <AlertCircle className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-sm">
            <p className="font-semibold text-blue-900">
              Service history requires verified identity
            </p>
            <p className="text-blue-700">
              Military service records and eligibility information require IAL2 authentication
              through the Veteran Service History API. Sign in with Login.gov to access your
              complete service records.
            </p>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Available service information</CardTitle>
          <CardDescription>What you can access with verified identity</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
              <Calendar className="mt-0.5 h-5 w-5 text-blue-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Service periods</p>
                <p className="text-xs text-muted-foreground">
                  Active duty start and end dates, branch of service
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
              <Shield className="mt-0.5 h-5 w-5 text-green-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Discharge status</p>
                <p className="text-xs text-muted-foreground">
                  Character of service and separation reason
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
              <Award className="mt-0.5 h-5 w-5 text-amber-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Decorations & awards</p>
                <p className="text-xs text-muted-foreground">
                  Military honors and service medals
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3 rounded-md border border-border/70 bg-muted/40 p-3">
              <History className="mt-0.5 h-5 w-5 text-purple-600 shrink-0" />
              <div className="space-y-1">
                <p className="text-sm font-semibold">Deployment history</p>
                <p className="text-xs text-muted-foreground">
                  Combat zones and overseas service
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Access your service records</CardTitle>
          <CardDescription>Sign in to view your complete military history</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-muted-foreground">
            The Veteran Service History API provides verified military service information
            directly from VA records. This requires Identity Assurance Level 2 (IAL2)
            authentication.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="accent">
              <a href={`${apiBase}/api/auth/login-gov`}>
                <Shield className="mr-2 h-4 w-4" />
                Sign in with Login.gov
              </a>
            </Button>
            <Button asChild variant="outline">
              <a href={`${apiBase}/service-history`}>
                View on main portal
              </a>
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Need help?</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 text-sm">
          <div className="space-y-1">
            <p className="font-semibold">Can't access your records?</p>
            <p className="text-muted-foreground">
              Contact the VA at 1-800-827-1000 (TTY: 711) or visit your local VA office for
              assistance with service record verification.
            </p>
          </div>
          <div className="space-y-1">
            <p className="font-semibold">Request DD-214</p>
            <p className="text-muted-foreground">
              You can request a copy of your DD-214 through the National Archives or eVetRecs
              system.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
