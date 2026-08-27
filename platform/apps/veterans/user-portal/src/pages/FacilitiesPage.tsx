import { useEffect, useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { MapPin, Navigation, Phone, ExternalLink, AlertCircle } from 'lucide-react';

type VAFacility = {
  id: string;
  attributes: {
    name: string;
    facility_type: string;
    lat: number;
    long: number;
    address?: {
      physical?: {
        city: string;
        state: string;
        zip?: string;
        address_1?: string;
      };
    };
    phone?: {
      main?: string;
    };
  };
};

type FacilitiesResponse = {
  ok: boolean;
  data?: VAFacility[];
  source?: string;
  hint?: string;
  query?: { lat: string; long: string; type: string };
  error?: string;
};

export function FacilitiesPage() {
  const [data, setData] = useState<FacilitiesResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/va/facilities', { credentials: 'include' })
      .then((r) => r.json())
      .then(setData)
      .catch(() => setData({ ok: false, error: 'Failed to fetch facilities' }))
      .finally(() => setLoading(false));
  }, []);

  if (!data?.ok && !loading) {
    return (
      <div className="space-y-4 animate-fade-up">
        <Card className="bg-white/90 border-amber-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertCircle className="h-5 w-5 text-amber-600" />
              VA Facilities
            </CardTitle>
            <CardDescription>
              {data?.error || 'Please sign in to find VA facilities'}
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

  const facilities = data?.data || [];

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">VA Facilities</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Medical centers and clinics near you
            {data?.source === 'demo' && ' (Demo data)'}
          </p>
        </div>
        <Badge variant="accent">
          <MapPin className="mr-1 h-3 w-3" />
          {facilities.length} nearby
        </Badge>
      </div>

      {data?.hint && (
        <Card className="bg-amber-50 border-amber-200">
          <CardContent className="py-4 text-sm text-amber-900">{data.hint}</CardContent>
        </Card>
      )}

      {data?.query && (
        <Card className="bg-white/90">
          <CardHeader>
            <CardTitle className="text-base">Search location</CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-3 text-sm">
            <Badge variant="outline">
              <Navigation className="mr-1 h-3 w-3" />
              {data.query.lat}, {data.query.long}
            </Badge>
            <Badge variant="outline">Type: {data.query.type}</Badge>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <Card className="bg-white/90">
          <CardContent className="py-8 text-center text-sm text-muted-foreground">
            Loading facilities...
          </CardContent>
        </Card>
      ) : facilities.length === 0 ? (
        <Card className="bg-white/90">
          <CardContent className="py-8 text-center">
            <MapPin className="mx-auto h-12 w-12 text-muted-foreground/50" />
            <p className="mt-3 text-sm font-medium">No facilities found</p>
            <p className="mt-1 text-xs text-muted-foreground">
              Try adjusting your search location
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {facilities.map((facility, i) => (
            <Card
              key={facility.id}
              className="animate-fade-up bg-white/90"
              style={{ animationDelay: `${i * 60}ms` }}
            >
              <CardHeader>
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <CardTitle className="text-lg">{facility.attributes.name}</CardTitle>
                    <CardDescription className="text-xs">
                      {facility.attributes.facility_type.replace(/_/g, ' ')}
                    </CardDescription>
                  </div>
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50">
                    <MapPin className="h-5 w-5 text-blue-600" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {facility.attributes.address?.physical && (
                  <div className="flex items-start gap-2 text-sm">
                    <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground" />
                    <div className="text-muted-foreground">
                      {facility.attributes.address.physical.address_1 && (
                        <div>{facility.attributes.address.physical.address_1}</div>
                      )}
                      <div>
                        {facility.attributes.address.physical.city},{' '}
                        {facility.attributes.address.physical.state}
                        {facility.attributes.address.physical.zip &&
                          ` ${facility.attributes.address.physical.zip}`}
                      </div>
                    </div>
                  </div>
                )}

                {facility.attributes.phone?.main && (
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-4 w-4 shrink-0" />
                    <a
                      href={`tel:${facility.attributes.phone.main}`}
                      className="hover:text-primary hover:underline"
                    >
                      {facility.attributes.phone.main}
                    </a>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
                  <Badge variant="outline">
                    Coordinates: {facility.attributes.lat.toFixed(4)},{' '}
                    {facility.attributes.long.toFixed(4)}
                  </Badge>
                </div>

                <div className="flex flex-wrap gap-2">
                  <Button asChild size="sm" variant="default">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${facility.attributes.lat},${facility.attributes.long}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <Navigation className="mr-1 h-3 w-3" />
                      Get directions
                    </a>
                  </Button>
                  <Button asChild size="sm" variant="outline">
                    <a
                      href={`https://www.va.gov/find-locations/facility/${facility.id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ExternalLink className="mr-1 h-3 w-3" />
                      View details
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
