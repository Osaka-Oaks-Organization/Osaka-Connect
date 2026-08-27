import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Truck, Package, CheckCircle2, Clock, AlertCircle, Search } from 'lucide-react';

type Shipment = {
  tracking_number: string;
  carrier: string;
  status: string;
  estimated_delivery?: string;
  current_location?: string;
  events?: Array<{
    timestamp: string;
    location: string;
    description: string;
  }>;
};

type TrackResponse = {
  ok: boolean;
  shipment?: Shipment;
  carriers_configured?: Record<string, boolean>;
  error?: string;
  hint?: string;
};

export function TrackPage() {
  const [data, setData] = useState<TrackResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState('');
  const [carrier, setCarrier] = useState<'usps' | 'fedex' | 'ups'>('usps');

  const handleTrack = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!trackingNumber.trim()) return;

    setLoading(true);
    try {
      const url = `/api/track?tracking_number=${encodeURIComponent(trackingNumber)}&carrier=${carrier}`;
      const response = await fetch(url, { credentials: 'include' });
      const result = await response.json();
      setData(result);
    } catch {
      setData({ ok: false, error: 'Failed to track shipment' });
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status?: string) => {
    if (!status) return <Package className="h-4 w-4" />;
    const s = status.toLowerCase();
    if (s.includes('delivered')) return <CheckCircle2 className="h-4 w-4 text-green-600" />;
    if (s.includes('transit') || s.includes('progress'))
      return <Truck className="h-4 w-4 text-blue-600" />;
    if (s.includes('pending')) return <Clock className="h-4 w-4 text-amber-600" />;
    return <Package className="h-4 w-4 text-muted-foreground" />;
  };

  return (
    <div className="space-y-6 animate-fade-up">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground">Track shipment</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Follow prosthetic and supply shipments
          </p>
        </div>
        <Badge variant="accent">
          <Truck className="mr-1 h-3 w-3" />
          Tracking
        </Badge>
      </div>

      <Card className="bg-white/90">
        <CardHeader>
          <CardTitle className="text-lg">Enter tracking information</CardTitle>
          <CardDescription>Track packages from USPS, FedEx, or UPS</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleTrack} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="tracking-number" className="text-sm font-medium">
                Tracking number
              </label>
              <input
                id="tracking-number"
                type="text"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                placeholder="Enter tracking number (e.g., 9400111899223156785421)"
                className="w-full rounded-md border border-border bg-background px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
                required
              />
            </div>

            <div className="space-y-2">
              <label htmlFor="carrier" className="text-sm font-medium">
                Carrier
              </label>
              <select
                id="carrier"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value as 'usps' | 'fedex' | 'ups')}
                className="w-full rounded-md border border-border bg-background px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
              >
                <option value="usps">USPS</option>
                <option value="fedex">FedEx</option>
                <option value="ups">UPS</option>
              </select>
            </div>

            <Button type="submit" disabled={loading} className="w-full">
              <Search className="mr-2 h-4 w-4" />
              {loading ? 'Tracking...' : 'Track shipment'}
            </Button>
          </form>

          {data?.carriers_configured && (
            <div className="mt-4 space-y-2 rounded-md bg-slate-50 p-3 text-xs">
              <p className="font-semibold">Carrier configuration:</p>
              <div className="flex flex-wrap gap-2">
                {Object.entries(data.carriers_configured).map(([c, configured]) => (
                  <Badge key={c} variant={configured ? 'default' : 'outline'}>
                    {c.toUpperCase()}: {configured ? 'Configured' : 'Not configured'}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {data && !data.ok && (
        <Card className="bg-white/90 border-red-200">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700">
              <AlertCircle className="h-5 w-5" />
              Tracking error
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            <p className="text-sm text-red-600">{data.error}</p>
            {data.hint && <p className="text-xs text-muted-foreground">{data.hint}</p>}
          </CardContent>
        </Card>
      )}

      {data?.ok && data.shipment && (
        <div className="space-y-4">
          <Card className="animate-fade-up bg-white/90">
            <CardHeader>
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <CardTitle className="text-lg">Shipment details</CardTitle>
                  <CardDescription className="font-mono text-xs">
                    {data.shipment.tracking_number}
                  </CardDescription>
                </div>
                <Badge variant="accent">{data.shipment.carrier.toUpperCase()}</Badge>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2">
                {getStatusIcon(data.shipment.status)}
                <span className="font-medium">{data.shipment.status}</span>
              </div>

              {data.shipment.estimated_delivery && (
                <div className="rounded-md bg-blue-50 p-3 text-sm">
                  <p className="font-semibold text-blue-900">Estimated delivery</p>
                  <p className="mt-1 text-blue-700">{data.shipment.estimated_delivery}</p>
                </div>
              )}

              {data.shipment.current_location && (
                <div className="text-sm">
                  <p className="font-semibold">Current location</p>
                  <p className="mt-1 text-muted-foreground">{data.shipment.current_location}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {data.shipment.events && data.shipment.events.length > 0 && (
            <Card className="animate-fade-up bg-white/90" style={{ animationDelay: '60ms' }}>
              <CardHeader>
                <CardTitle className="text-lg">Tracking history</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {data.shipment.events.map((event, i) => (
                    <div
                      key={i}
                      className="flex gap-3 border-l-2 border-border pl-4 pb-4 last:pb-0"
                    >
                      <div className="space-y-1">
                        <p className="text-sm font-medium">{event.description}</p>
                        <p className="text-xs text-muted-foreground">{event.location}</p>
                        <p className="text-xs text-muted-foreground">
                          {new Date(event.timestamp).toLocaleString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
