import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Clock, CheckCircle2, AlertCircle } from 'lucide-react';

type BenefitCase = {
  case_id: string;
  case_type: string;
  status: string;
  description?: string;
  created_at: string;
  updated_at: string;
};

type CasesResponse = {
  ok: boolean;
  cases?: BenefitCase[];
  error?: string;
};

export function ClaimsPage() {
  const [data, setData] = useState<CasesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/cases', { credentials: 'include' })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ ok: false, error: 'Failed to fetch claims' }))
      .finally(() => setLoading(false));
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-green-600" />;
      case 'pending':
        return <Clock className="h-4 w-4 text-amber-600" />;
      default:
        return <AlertCircle className="h-4 w-4 text-blue-600" />;
    }
  };

  const getStatusVariant = (status: string): 'default' | 'accent' | 'outline' => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'default';
      case 'pending':
        return 'accent';
      default:
        return 'outline';
    }
  };

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Claims</CardTitle>
            <CardDescription>Loading your benefit claims...</CardDescription>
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
              Claims
            </CardTitle>
            <CardDescription>
              {data?.error || 'Please sign in to view your claims'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="accent">
              <a href="http://localhost:3003/api/auth/login-gov">Sign in with Login.gov</a>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const cases = data.cases || [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Your claims</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {cases.length} {cases.length === 1 ? 'claim' : 'claims'} on record
          </p>
        </div>
        <Badge variant="accent">
          <FileText className="mr-1 h-3 w-3" />
          Active
        </Badge>
      </div>

      {cases.length === 0 ? (
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>No claims found</CardTitle>
            <CardDescription>You don't have any benefit claims on file</CardDescription>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline">
              <a href="/forms">Start a new claim</a>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {cases.map((claim, i) => (
            <Card
              key={claim.case_id}
              className="animate-fade-up bg-white/90"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <CardHeader>
                <div className="flex items-start justify-between">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">
                      {claim.case_type || 'Benefit Claim'}
                    </CardTitle>
                    <CardDescription className="font-mono text-xs">
                      Case #{claim.case_id}
                    </CardDescription>
                  </div>
                  <Badge variant={getStatusVariant(claim.status)}>
                    {getStatusIcon(claim.status)}
                    <span className="ml-1">{claim.status}</span>
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {claim.description && (
                  <p className="text-sm text-muted-foreground">{claim.description}</p>
                )}
                <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
                  <span>Filed: {new Date(claim.created_at).toLocaleDateString()}</span>
                  <span>Updated: {new Date(claim.updated_at).toLocaleDateString()}</span>
                </div>
                <Button size="sm" variant="outline">
                  View details
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
