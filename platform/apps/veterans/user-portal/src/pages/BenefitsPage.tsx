import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Shield, Heart, GraduationCap, Home, AlertCircle } from 'lucide-react';

type VAService = {
  id: string;
  service_name: string;
  service_slug: string;
  description: string;
  status: string;
  requires_ial2: boolean;
  requires_oauth: boolean;
  environment: string;
};

type ServicesResponse = {
  ok: boolean;
  services?: VAService[];
  count?: number;
  error?: string;
};

const SERVICE_ICONS: Record<string, React.ElementType> = {
  'benefits-claims': Shield,
  'clinical-health-fhir': Heart,
  'veteran-service-history': GraduationCap,
  'address-validation': Home,
};

export function BenefitsPage() {
  const [data, setData] = useState<ServicesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/va/services', { credentials: 'include' })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ ok: false, error: 'Failed to fetch benefits' }))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle>Benefits</CardTitle>
            <CardDescription>Loading your available benefits...</CardDescription>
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
              Benefits
            </CardTitle>
            <CardDescription>
              {data?.error || 'Unable to load benefits at this time'}
            </CardDescription>
          </CardHeader>
        </Card>
      </div>
    );
  }

  const services = data.services || [];
  const benefitServices = services.filter(
    (s) =>
      s.service_slug.includes('benefits') ||
      s.service_slug.includes('claims') ||
      s.service_slug.includes('appeals')
  );
  const healthServices = services.filter((s) => s.service_slug.includes('health'));
  const educationServices = services.filter((s) => s.service_slug.includes('education'));

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Your benefits</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {services.length} VA services available
          </p>
        </div>
        <Badge variant="accent">
          <CheckCircle2 className="mr-1 h-3 w-3" />
          {services.filter((s) => s.status === 'active').length} Active
        </Badge>
      </div>

      {benefitServices.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">Disability & Compensation</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {benefitServices.map((service, i) => {
              const Icon = SERVICE_ICONS[service.service_slug] || Shield;
              return (
                <Card
                  key={service.id}
                  className="animate-fade-up bg-white/90"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50">
                          <Icon className="h-5 w-5 text-blue-600" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{service.service_name}</CardTitle>
                          <CardDescription className="text-xs">
                            {service.environment}
                          </CardDescription>
                        </div>
                      </div>
                      {service.status === 'active' && (
                        <Badge variant="default" className="text-xs">
                          Active
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{service.description}</p>
                    {service.requires_ial2 && (
                      <Badge variant="outline" className="mt-2 text-xs">
                        Requires IAL2
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {healthServices.length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">Health & Medical</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {healthServices.map((service, i) => {
              const Icon = SERVICE_ICONS[service.service_slug] || Heart;
              return (
                <Card
                  key={service.id}
                  className="animate-fade-up bg-white/90"
                  style={{ animationDelay: `${i * 60}ms` }}
                >
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-green-50">
                          <Icon className="h-5 w-5 text-green-600" />
                        </div>
                        <div>
                          <CardTitle className="text-base">{service.service_name}</CardTitle>
                          <CardDescription className="text-xs">
                            {service.environment}
                          </CardDescription>
                        </div>
                      </div>
                      {service.status === 'active' && (
                        <Badge variant="default" className="text-xs">
                          Active
                        </Badge>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{service.description}</p>
                    {service.requires_ial2 && (
                      <Badge variant="outline" className="mt-2 text-xs">
                        Requires IAL2
                      </Badge>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {services.filter(
        (s) => !benefitServices.includes(s) && !healthServices.includes(s)
      ).length > 0 && (
        <section className="space-y-3">
          <h3 className="text-lg font-semibold">Other Services</h3>
          <div className="grid gap-4 md:grid-cols-2">
            {services
              .filter((s) => !benefitServices.includes(s) && !healthServices.includes(s))
              .map((service, i) => {
                const Icon = SERVICE_ICONS[service.service_slug] || CheckCircle2;
                return (
                  <Card
                    key={service.id}
                    className="animate-fade-up bg-white/90"
                    style={{ animationDelay: `${i * 60}ms` }}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50">
                            <Icon className="h-5 w-5 text-slate-600" />
                          </div>
                          <div>
                            <CardTitle className="text-base">{service.service_name}</CardTitle>
                            <CardDescription className="text-xs">
                              {service.environment}
                            </CardDescription>
                          </div>
                        </div>
                        {service.status === 'active' && (
                          <Badge variant="default" className="text-xs">
                            Active
                          </Badge>
                        )}
                      </div>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{service.description}</p>
                      {service.requires_ial2 && (
                        <Badge variant="outline" className="mt-2 text-xs">
                          Requires IAL2
                        </Badge>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
          </div>
        </section>
      )}
    </div>
  );
}
