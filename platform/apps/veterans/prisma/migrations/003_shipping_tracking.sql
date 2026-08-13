-- ============================================
-- Shipping Tracking Schema
-- Version: 003
-- Date: 2026-08-04
-- Purpose: USPS/FedEx/UPS tracking for benefits documents
-- ============================================

-- ============================================
-- Carriers
-- ============================================

CREATE TABLE shipping_carriers (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code            TEXT NOT NULL UNIQUE CHECK (code IN ('usps', 'fedex', 'ups', 'amazon')),
  name            TEXT NOT NULL,
  api_endpoint    TEXT NOT NULL,
  sandbox_endpoint TEXT,
  is_active       BOOLEAN DEFAULT TRUE,
  rate_limit_per_sec INTEGER DEFAULT 10,
  rate_limit_per_day INTEGER,
  metadata        JSONB DEFAULT '{}',
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_shipping_carriers_code ON shipping_carriers(code);
CREATE INDEX idx_shipping_carriers_active ON shipping_carriers(is_active) WHERE is_active = true;

-- ============================================
-- Tracking Records
-- ============================================

CREATE TABLE shipping_tracking (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_number TEXT NOT NULL,
  carrier_id      UUID NOT NULL REFERENCES shipping_carriers(id) ON DELETE RESTRICT,
  
  -- Associations
  user_id         UUID REFERENCES users(id) ON DELETE SET NULL,
  organization_id UUID REFERENCES organizations(id) ON DELETE SET NULL,
  case_id         UUID, -- FK to benefit cases (flexible, no constraint)
  
  -- Status (normalized across all carriers)
  status          TEXT NOT NULL CHECK (status IN (
    'pre_transit',
    'in_transit',
    'out_for_delivery',
    'delivered',
    'exception',
    'returned',
    'cancelled',
    'unknown'
  )),
  status_detail   TEXT,
  status_category TEXT, -- Carrier's original status category
  
  -- Timestamps
  shipped_at      TIMESTAMPTZ,
  estimated_delivery TIMESTAMPTZ,
  delivered_at    TIMESTAMPTZ,
  
  -- Current location
  current_city    TEXT,
  current_state   TEXT,
  current_zip     TEXT,
  current_country TEXT DEFAULT 'US',
  
  -- Destination
  destination_name TEXT,
  destination_city TEXT,
  destination_state TEXT,
  destination_zip TEXT,
  destination_country TEXT DEFAULT 'US',
  
  -- Metadata
  description     TEXT, -- "VA Benefits Award Letter", "Medical Equipment", etc.
  reference_number TEXT, -- Internal reference (case number, order ID)
  weight_lbs      NUMERIC(10, 2),
  service_type    TEXT, -- "Priority Mail", "Ground", "Express"
  
  -- Raw carrier data (full response)
  carrier_raw_data JSONB,
  
  -- Polling metadata
  last_checked_at TIMESTAMPTZ DEFAULT NOW(),
  check_count     INTEGER DEFAULT 0,
  auto_poll       BOOLEAN DEFAULT TRUE, -- Stop polling after delivery
  
  -- Audit
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  updated_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(tracking_number, carrier_id)
);

CREATE INDEX idx_shipping_tracking_number ON shipping_tracking(tracking_number);
CREATE INDEX idx_shipping_tracking_user ON shipping_tracking(user_id) WHERE user_id IS NOT NULL;
CREATE INDEX idx_shipping_tracking_org ON shipping_tracking(organization_id) WHERE organization_id IS NOT NULL;
CREATE INDEX idx_shipping_tracking_case ON shipping_tracking(case_id) WHERE case_id IS NOT NULL;
CREATE INDEX idx_shipping_tracking_status ON shipping_tracking(status);
CREATE INDEX idx_shipping_tracking_delivery ON shipping_tracking(estimated_delivery DESC) WHERE estimated_delivery IS NOT NULL;
CREATE INDEX idx_shipping_tracking_exceptions ON shipping_tracking(status) WHERE status = 'exception';
CREATE INDEX idx_shipping_tracking_poll ON shipping_tracking(last_checked_at) WHERE auto_poll = true AND status NOT IN ('delivered', 'returned', 'cancelled');

CREATE TRIGGER update_shipping_tracking_updated_at BEFORE UPDATE ON shipping_tracking
FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================
-- Tracking Events (Scan History)
-- ============================================

CREATE TABLE shipping_events (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id     UUID NOT NULL REFERENCES shipping_tracking(id) ON DELETE CASCADE,
  
  -- Event data
  event_timestamp TIMESTAMPTZ NOT NULL,
  event_type      TEXT NOT NULL, -- 'pickup', 'in_transit', 'delivered', 'exception'
  event_code      TEXT, -- Carrier-specific code (e.g., 'DL' for delivered)
  description     TEXT NOT NULL,
  
  -- Location
  city            TEXT,
  state           TEXT,
  zip_code        TEXT,
  country         TEXT DEFAULT 'US',
  facility_name   TEXT, -- "Memphis Distribution Center"
  
  -- Additional context
  signature_name  TEXT, -- Who signed for delivery
  is_exception    BOOLEAN DEFAULT FALSE,
  exception_type  TEXT, -- 'weather', 'address', 'damaged', etc.
  
  -- Raw carrier event data
  carrier_raw     JSONB,
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(tracking_id, event_timestamp, event_type, event_code)
);

CREATE INDEX idx_shipping_events_tracking ON shipping_events(tracking_id);
CREATE INDEX idx_shipping_events_timestamp ON shipping_events(event_timestamp DESC);
CREATE INDEX idx_shipping_events_type ON shipping_events(event_type);
CREATE INDEX idx_shipping_events_exceptions ON shipping_events(is_exception) WHERE is_exception = true;

-- ============================================
-- Carrier Token Cache
-- ============================================

CREATE TABLE shipping_carrier_tokens (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  carrier_id      UUID NOT NULL REFERENCES shipping_carriers(id) ON DELETE CASCADE,
  
  access_token    TEXT NOT NULL,
  token_type      TEXT DEFAULT 'Bearer',
  expires_at      TIMESTAMPTZ NOT NULL,
  scope           TEXT, -- 'tracking shipping labels'
  
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(carrier_id)
);

CREATE INDEX idx_carrier_tokens_expires ON shipping_carrier_tokens(carrier_id, expires_at);

-- Auto-cleanup expired tokens
CREATE INDEX idx_carrier_tokens_cleanup ON shipping_carrier_tokens(expires_at) WHERE expires_at < NOW();

-- ============================================
-- Notifications (optional)
-- ============================================

CREATE TABLE shipping_notifications (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tracking_id     UUID NOT NULL REFERENCES shipping_tracking(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  
  notification_type TEXT NOT NULL CHECK (notification_type IN (
    'status_change',
    'out_for_delivery',
    'delivered',
    'exception',
    'delayed'
  )),
  
  channel         TEXT NOT NULL CHECK (channel IN ('email', 'sms', 'push', 'in_app')),
  status          TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'sent', 'failed')),
  
  -- Content
  subject         TEXT,
  message         TEXT,
  
  sent_at         TIMESTAMPTZ,
  created_at      TIMESTAMPTZ DEFAULT NOW(),
  
  UNIQUE(tracking_id, user_id, notification_type)
);

CREATE INDEX idx_shipping_notifications_user ON shipping_notifications(user_id);
CREATE INDEX idx_shipping_notifications_tracking ON shipping_notifications(tracking_id);
CREATE INDEX idx_shipping_notifications_pending ON shipping_notifications(status) WHERE status = 'pending';

-- ============================================
-- Helper Functions
-- ============================================

-- Auto-cleanup old tracking (keep last 90 days of delivered, 30 days of cancelled)
CREATE OR REPLACE FUNCTION cleanup_old_tracking()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM shipping_tracking
  WHERE (delivered_at < NOW() - INTERVAL '90 days')
    OR (status = 'cancelled' AND updated_at < NOW() - INTERVAL '30 days');
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Get user's active shipments
CREATE OR REPLACE FUNCTION user_active_shipments(p_user_id UUID)
RETURNS TABLE(
  tracking_number TEXT,
  carrier TEXT,
  status TEXT,
  estimated_delivery TIMESTAMPTZ,
  description TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    st.tracking_number,
    sc.name as carrier,
    st.status,
    st.estimated_delivery,
    st.description
  FROM shipping_tracking st
  JOIN shipping_carriers sc ON sc.id = st.carrier_id
  WHERE st.user_id = p_user_id
    AND st.status NOT IN ('delivered', 'returned', 'cancelled')
  ORDER BY st.estimated_delivery ASC NULLS LAST;
END;
$$ LANGUAGE plpgsql;

-- Get exception queue (for staff console)
CREATE OR REPLACE FUNCTION get_exception_queue(p_organization_id UUID DEFAULT NULL)
RETURNS TABLE(
  tracking_number TEXT,
  carrier TEXT,
  status_detail TEXT,
  days_stuck INTEGER,
  user_email TEXT,
  last_location TEXT
) AS $$
BEGIN
  RETURN QUERY
  SELECT
    st.tracking_number,
    sc.name as carrier,
    st.status_detail,
    EXTRACT(DAY FROM NOW() - st.last_checked_at)::INTEGER as days_stuck,
    u.email as user_email,
    CONCAT_WS(', ', st.current_city, st.current_state) as last_location
  FROM shipping_tracking st
  JOIN shipping_carriers sc ON sc.id = st.carrier_id
  LEFT JOIN users u ON u.id = st.user_id
  WHERE st.status = 'exception'
    AND (p_organization_id IS NULL OR st.organization_id = p_organization_id)
  ORDER BY st.last_checked_at ASC;
END;
$$ LANGUAGE plpgsql;

-- Update tracking status and trigger notifications
CREATE OR REPLACE FUNCTION update_tracking_status()
RETURNS TRIGGER AS $$
BEGIN
  -- Auto-disable polling if package is in terminal state
  IF NEW.status IN ('delivered', 'returned', 'cancelled') THEN
    NEW.auto_poll := FALSE;
  END IF;
  
  -- If status changed to delivered, set timestamp
  IF NEW.status = 'delivered' AND OLD.status != 'delivered' THEN
    NEW.delivered_at := COALESCE(NEW.delivered_at, NOW());
  END IF;
  
  -- Create notification if status is important
  IF NEW.status IN ('out_for_delivery', 'delivered', 'exception') AND NEW.user_id IS NOT NULL THEN
    INSERT INTO shipping_notifications (tracking_id, user_id, notification_type, channel, message)
    VALUES (
      NEW.id,
      NEW.user_id,
      NEW.status,
      'in_app',
      format('Your package %s: %s', NEW.tracking_number, NEW.status_detail)
    )
    ON CONFLICT (tracking_id, user_id, notification_type) DO NOTHING;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_tracking_status
BEFORE UPDATE ON shipping_tracking
FOR EACH ROW
WHEN (OLD.status IS DISTINCT FROM NEW.status)
EXECUTE FUNCTION update_tracking_status();

-- ============================================
-- Seed Data
-- ============================================

INSERT INTO shipping_carriers (code, name, api_endpoint, sandbox_endpoint, rate_limit_per_sec, rate_limit_per_day) VALUES
  ('usps', 'USPS', 'https://apis.usps.com', 'https://apis-tem.usps.com', 10, NULL),
  ('fedex', 'FedEx', 'https://apis.fedex.com', 'https://apis-sandbox.fedex.com', 5, 1000),
  ('ups', 'UPS', 'https://onlinetools.ups.com', 'https://wwwcie.ups.com', 10, NULL)
ON CONFLICT (code) DO NOTHING;

-- ============================================
-- Permissions
-- ============================================

INSERT INTO permissions (resource, action, description) VALUES
  ('shipping', 'read', 'View shipment tracking information'),
  ('shipping', 'create', 'Add tracking numbers'),
  ('shipping', 'admin', 'Manage all shipments and carrier settings')
ON CONFLICT (resource, action) DO NOTHING;

-- Grant tracking permissions to all authenticated users
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('customer', 'support', 'staff', 'admin')
  AND p.resource = 'shipping'
  AND p.action IN ('read', 'create')
ON CONFLICT DO NOTHING;

-- Grant admin permissions to admins
INSERT INTO role_permissions (role_id, permission_id)
SELECT r.id, p.id
FROM roles r
CROSS JOIN permissions p
WHERE r.name IN ('admin', 'super_admin')
  AND p.resource = 'shipping'
  AND p.action = 'admin'
ON CONFLICT DO NOTHING;

-- ============================================
-- Indexes for Analytics
-- ============================================

-- Delivery performance by carrier
CREATE INDEX idx_shipping_delivery_stats ON shipping_tracking(carrier_id, status, delivered_at) 
WHERE delivered_at IS NOT NULL;

-- Exception analysis
CREATE INDEX idx_shipping_exception_analysis ON shipping_events(event_type, is_exception, event_timestamp)
WHERE is_exception = true;

COMMIT;

-- ============================================
-- Usage Examples
-- ============================================

-- Schedule daily cleanup (using pg_cron if available)
-- SELECT cron.schedule('cleanup-old-tracking', '0 3 * * *', 'SELECT cleanup_old_tracking()');

-- Get user's active shipments
-- SELECT * FROM user_active_shipments('user-uuid-here');

-- Get exception queue for staff
-- SELECT * FROM get_exception_queue();

-- Carrier performance report
-- SELECT 
--   sc.name as carrier,
--   COUNT(*) as total_shipments,
--   AVG(EXTRACT(EPOCH FROM (delivered_at - shipped_at))/86400) as avg_delivery_days,
--   COUNT(*) FILTER (WHERE status = 'exception') as exceptions
-- FROM shipping_tracking st
-- JOIN shipping_carriers sc ON sc.id = st.carrier_id
-- WHERE delivered_at > NOW() - INTERVAL '30 days'
-- GROUP BY sc.name;
