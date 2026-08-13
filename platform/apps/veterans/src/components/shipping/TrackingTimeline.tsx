import { STATUS_LABEL, type NormalizedTrackingResult } from '@/domain/shipping/types';

export function TrackingTimeline({ shipment }: { shipment: NormalizedTrackingResult }) {
  const events = [...shipment.events].reverse();

  return (
    <div>
      <div
        className="panel"
        style={{
          padding: '1.25rem',
          marginBottom: '1rem',
          borderLeft: '4px solid var(--gold)',
        }}
      >
        <p className="muted" style={{ margin: 0, fontSize: '0.8rem', textTransform: 'uppercase' }}>
          {shipment.carrier.toUpperCase()}
          {shipment.demo ? ' · demo data' : shipment.source === 'cache' ? ' · cached' : ''}
        </p>
        <h2 style={{ margin: '0.25rem 0', fontSize: '1.5rem' }}>{STATUS_LABEL[shipment.status]}</h2>
        <p style={{ margin: 0 }}>{shipment.statusSummary}</p>
        <p className="muted" style={{ margin: '0.5rem 0 0', fontSize: '0.85rem' }}>
          <code>{shipment.trackingNumber}</code>
          {shipment.estimatedDelivery ? ` · ETA ${shipment.estimatedDelivery}` : ''}
        </p>
      </div>

      <ol
        className="panel"
        style={{
          listStyle: 'none',
          margin: 0,
          padding: '1.25rem 1.25rem 1.25rem 1.75rem',
          borderLeft: '2px solid var(--fog)',
        }}
      >
        {events.length === 0 ? (
          <li className="muted">No scan events yet.</li>
        ) : (
          events.map((e, i) => (
            <li
              key={`${e.timestamp}-${i}`}
              style={{
                position: 'relative',
                paddingBottom: i === events.length - 1 ? 0 : '1.25rem',
              }}
            >
              <span
                aria-hidden
                style={{
                  position: 'absolute',
                  left: '-1.55rem',
                  top: '0.35rem',
                  width: 10,
                  height: 10,
                  borderRadius: '50%',
                  background: i === 0 ? 'var(--gold)' : 'var(--fog)',
                }}
              />
              <time dateTime={e.timestamp} className="muted" style={{ fontSize: '0.85rem' }}>
                {new Date(e.timestamp).toLocaleString()}
              </time>
              <p style={{ margin: '0.2rem 0', fontWeight: 600 }}>{e.statusSummary}</p>
              <p className="muted" style={{ margin: 0, fontSize: '0.9rem' }}>
                {e.location}
              </p>
            </li>
          ))
        )}
      </ol>
    </div>
  );
}
