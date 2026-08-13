export type CarrierType = 'usps' | 'fedex' | 'ups';

export type NormalizedStatus =
  'label_created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception';

export interface TrackingEvent {
  timestamp: string;
  status: NormalizedStatus;
  statusSummary: string;
  location: string;
  rawEventCode?: string;
}

export interface TrackingResult {
  trackingNumber: string;
  carrier: CarrierType;
  status: NormalizedStatus;
  statusSummary: string;
  estimatedDelivery?: string;
  events: TrackingEvent[];
  fetchedAt: string;
}

export interface CarrierAdapter {
  carrier: CarrierType;
  track(trackingNumber: string): Promise<TrackingResult>;
}
