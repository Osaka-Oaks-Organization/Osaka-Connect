import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { FileText, Search, ExternalLink, AlertCircle } from 'lucide-react';

type VAForm = {
  id: string;
  attributes: {
    form_name: string;
    title: string;
    url: string;
  };
};

type FormsResponse = {
  ok: boolean;
  data?: VAForm[];
  source?: string;
  hint?: string;
  error?: string;
};

export function FormsPage() {
  const [data, setData] = useState<FormsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchInput, setSearchInput] = useState('');

  useEffect(() => {
    const url = searchQuery ? `/api/va/forms?q=${encodeURIComponent(searchQuery)}` : '/api/va/forms';
    fetch(url, { credentials: 'include' })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ ok: false, error: 'Failed to fetch forms' }))
      .finally(() => setLoading(false));
  }, [searchQuery]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSearchQuery(searchInput.trim());
  };

  if (!data?.ok && !loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90 border-amber-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              VA Forms
            </CardTitle>
            <CardDescription>
              {data?.error || 'Please sign in to browse VA forms'}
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

  const forms = data?.data || [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">VA Forms</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Browse and start VA benefit forms
            {data?.source === 'demo' && ' (Demo data)'}
          </p>
        </div>
        <Badge variant="accent">
          <FileText className="mr-1 h-3 w-3" />
          {forms.length} forms
        </Badge>
      </div>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Search forms</CardTitle>
          {data?.hint && (
            <CardDescription className="text-xs text-amber-700">{data.hint}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                placeholder="Search by form number or title (e.g., 526, 10-10EZ)"
                className="w-full rounded-md border border-border bg-background py-2 pl-10 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>
            <Button type="submit" disabled={loading}>
              {loading ? 'Searching...' : 'Search'}
            </Button>
          </form>
        </CardContent>
      </Card>

      {loading ? (
        <Card className="bg-white/90">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Loading forms...
          </CardContent>
        </Card>
      ) : forms.length === 0 ? (
        <Card className="bg-white/90">
          <CardContent className="py-8 text-center">
            <FileText className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium">No forms found</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try a different search term or browse all forms
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {forms.map((form, i) => (
            <Card
              key={form.id}
              className="animate-fade-up bg-white/90"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="font-mono text-xs">
                        {form.attributes.form_name}
                      </Badge>
                    </div>
                    <CardTitle className="text-lg">{form.attributes.title}</CardTitle>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <FileText className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="default">
                    <a href={form.attributes.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="mr-1 h-3 w-3" />
                      View form details
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a href={form.attributes.url} target="_blank" rel="noopener noreferrer">
                      Start application
                    </a>
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
