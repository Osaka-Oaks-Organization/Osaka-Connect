/** Normalized shipment tracking — shared by public /track and staff console. */

export type CarrierId = 'usps' | 'fedex' | 'ups';

export type NormalizedStatus =
  'label_created' | 'in_transit' | 'out_for_delivery' | 'delivered' | 'exception' | 'unknown';

export type NormalizedTrackingEvent = {
  timestamp: string;
  status: NormalizedStatus;
  statusSummary: string;
  location: string;
  rawEventCode?: string;
};

export type NormalizedTrackingResult = {
  trackingNumber: string;
  carrier: CarrierId;
  status: NormalizedStatus;
  statusSummary: string;
  estimatedDelivery?: string;
  events: NormalizedTrackingEvent[];
  fetchedAt: string;
  /** true when CARRIER_* credentials missing — UI still works */
  demo?: boolean;
  source?: 'live' | 'cache' | 'demo';
};

export const STATUS_LABEL: Record<NormalizedStatus, string> = {
  label_created: 'Label created',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
  exception: 'Exception',
  unknown: 'Status unknown',
};
