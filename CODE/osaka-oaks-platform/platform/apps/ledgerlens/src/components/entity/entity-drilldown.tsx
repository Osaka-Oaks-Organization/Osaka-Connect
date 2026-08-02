'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import {
  DEMO_ITEMS,
  DEMO_RECORDS,
  DOMAIN_META,
  type DomainCode,
  type DrillItem,
  type DrillRecord,
} from '@/domain/entity';
import { useEntity } from './entity-provider';
import { DocumentUploadPreview } from '@/components/documents/document-upload-preview';

function KeyChip({
  text,
  type,
  ghost,
}: {
  text: string;
  type?: 'individual' | 'joint' | 'business';
  ghost?: boolean;
}) {
  return (
    <span
      className={`entity-key${ghost ? ' entity-key--ghost' : ''}`}
      data-t={type}
    >
      {text}
    </span>
  );
}

export function EntityDrilldown() {
  const {
    entities,
    entity,
    setEntityId,
    domain,
    setDomain,
    recordKey,
    setRecordKey,
    itemKey,
    setItemKey,
  } = useEntity();
  const [menuOpen, setMenuOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    document.documentElement.dataset.entityType = entity.entityType;
  }, [entity.entityType]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!pickerRef.current?.contains(e.target as Node)) setMenuOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setMenuOpen(false);
    }
    document.addEventListener('click', onDoc);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('click', onDoc);
      document.removeEventListener('keydown', onKey);
    };
  }, []);

  const pathSegs: Array<{ label: string; go?: () => void }> = [
    {
      label: entity.entityKey,
      go: () => {
        setDomain(null);
      },
    },
  ];
  if (domain) {
    pathSegs.push({
      label: DOMAIN_META[domain].keyCode,
      go: () => setRecordKey(null),
    });
  }
  if (recordKey) {
    pathSegs.push({
      label: recordKey,
      go: () => setItemKey(null),
    });
  }
  if (itemKey) pathSegs.push({ label: itemKey });

  const groups: Array<{ type: typeof entity.entityType; label: string }> = [
    { type: 'individual', label: 'Individual' },
    { type: 'joint', label: 'Joint' },
    { type: 'business', label: 'Business' },
  ];

  return (
    <div className="entity-shell">
      <div className="entity-bar">
        <div className="entity-bar-in">
          <div className="entity-brand">Entity scope</div>
          <div className="entity-picker" ref={pickerRef}>
            <button
              type="button"
              className="entity-picker-btn"
              aria-haspopup="listbox"
              aria-expanded={menuOpen}
              onClick={(e) => {
                e.stopPropagation();
                setMenuOpen((o) => !o);
              }}
            >
              <KeyChip text={entity.entityKey} type={entity.entityType} />
              <span className="entity-picker-nm">{entity.displayName}</span>
              <span className="entity-picker-car">▾</span>
            </button>
            {menuOpen ? (
              <div className="entity-menu" role="listbox" aria-label="Choose entity">
                {groups.map((g) => {
                  const list = entities.filter((e) => e.entityType === g.type);
                  if (!list.length) return null;
                  return (
                    <div key={g.type}>
                      <div className="entity-menu-h">{g.label}</div>
                      {list.map((e) => (
                        <button
                          key={e.id}
                          type="button"
                          className="entity-opt"
                          role="option"
                          aria-selected={e.id === entity.id}
                          onClick={() => {
                            setEntityId(e.id);
                            setMenuOpen(false);
                          }}
                        >
                          <KeyChip text={e.entityKey} type={e.entityType} />
                          <span style={{ minWidth: 0 }}>
                            <span className="entity-opt-nm">{e.displayName}</span>
                            <br />
                            <span className="entity-opt-sub">{e.subtitle}</span>
                          </span>
                        </button>
                      ))}
                    </div>
                  );
                })}
              </div>
            ) : null}
          </div>
        </div>
      </div>

      <nav className="entity-path" aria-label="Location">
        {pathSegs.map((s, i) => (
          <span key={`${s.label}-${i}`} className="entity-path-seg">
            {i > 0 ? <span className="entity-path-sep">/</span> : null}
            {s.go ? (
              <button type="button" onClick={s.go}>
                {s.label}
              </button>
            ) : (
              <span className="entity-path-now">{s.label}</span>
            )}
          </span>
        ))}
      </nav>

      {!domain ? (
        <EntityHome />
      ) : !recordKey ? (
        <DomainList domain={domain} />
      ) : !itemKey ? (
        <RecordList domain={domain} recordKey={recordKey} />
      ) : (
        <ItemDetail recordKey={recordKey} itemKey={itemKey} />
      )}
    </div>
  );
}

function EntityHome() {
  const { entity, setDomain } = useEntity();

  return (
    <>
      <h1 className="entity-h1">{entity.displayName}</h1>
      <p className="entity-lede">{entity.subtitle}</p>
      <div className="entity-grid">
        {(Object.keys(DOMAIN_META) as DomainCode[]).map((code) => {
          const d = DOMAIN_META[code];
          const on = entity.domains.includes(code);
          const n = (DEMO_RECORDS[`${entity.id}:${code}`] || []).length;
          return (
            <button
              key={code}
              type="button"
              className="entity-card"
              disabled={!on}
              onClick={() => on && setDomain(code)}
            >
              <div className="entity-card-top">
                <KeyChip text={d.keyCode} ghost />
                <span className="entity-card-t">{d.title}</span>
                <span className="entity-card-n">
                  {on
                    ? `${n} ${n === 1 ? 'record' : 'records'}`
                    : 'not applicable'}
                </span>
              </div>
              <div className="entity-card-d">
                {on
                  ? d.description
                  : 'Consumer credit files are personal, not business.'}
              </div>
            </button>
          );
        })}
      </div>
      <DocumentUploadPreview
        entityKey={entity.entityKey}
        hint="Drop a PDF here — preview stays local until you run extract. Parsed values keep source page + box for drill-down."
      />
    </>
  );
}

function DomainList({ domain }: { domain: DomainCode }) {
  const { entity, setRecordKey } = useEntity();
  const meta = DOMAIN_META[domain];
  const list = DEMO_RECORDS[`${entity.id}:${domain}`] || [];

  return (
    <>
      <h1 className="entity-h1">{meta.title}</h1>
      <p className="entity-lede">
        {entity.displayName} · {list.length}{' '}
        {list.length === 1 ? 'record' : 'records'}
      </p>
      <div className="entity-actions">
        <Link href={meta.href} className="btn btn-primary">
          Open full {meta.title.toLowerCase()} workspace
        </Link>
      </div>
      {list.length ? (
        <div className="entity-rows">
          {list.map((r) => (
            <RecordRow key={r.key} record={r} onOpen={() => setRecordKey(r.key)} />
          ))}
        </div>
      ) : (
        <div className="entity-empty">
          No {meta.title.toLowerCase()} yet. Upload a PDF to get started.
        </div>
      )}
      <DocumentUploadPreview
        entityKey={entity.entityKey}
        domain={domain}
        hint={`Upload into ${entity.entityKey} / ${meta.keyCode}`}
      />
    </>
  );
}

function RecordRow({
  record,
  onOpen,
}: {
  record: DrillRecord;
  onOpen: () => void;
}) {
  return (
    <button type="button" className="entity-row" onClick={onOpen}>
      <KeyChip text={record.key} ghost />
      <span className="entity-row-m">
        <span className="entity-row-t">{record.title}</span>
        <span className="entity-row-s">
          {record.sub} · {record.meta}
        </span>
      </span>
      <span className={`entity-tag entity-tag--${record.tag.tone}`}>
        {record.tag.text}
      </span>
      <span className="entity-chev">›</span>
    </button>
  );
}

function RecordList({
  domain,
  recordKey,
}: {
  domain: DomainCode;
  recordKey: string;
}) {
  const { entity, setItemKey } = useEntity();
  const list = DEMO_ITEMS[recordKey] || [];
  const rec = (DEMO_RECORDS[`${entity.id}:${domain}`] || []).find(
    (r) => r.key === recordKey,
  );

  return (
    <>
      <h1 className="entity-h1">{rec?.title ?? recordKey}</h1>
      <p className="entity-lede">
        {rec ? `${rec.sub} · ${rec.meta}` : ''}
      </p>
      {list.length ? (
        <div className="entity-rows">
          {list.map((i) => (
            <button
              key={i.key}
              type="button"
              className="entity-row"
              onClick={() => setItemKey(i.key)}
            >
              <KeyChip text={i.key} ghost />
              <span className="entity-row-m">
                <span className="entity-row-t">{i.title}</span>
                <span className="entity-row-s">{i.sub}</span>
              </span>
              <span className={`entity-row-v${i.neg ? ' entity-row-v--neg' : ''}`}>
                {i.val}
              </span>
              <span className="entity-chev">›</span>
            </button>
          ))}
        </div>
      ) : (
        <div className="entity-empty">Nothing parsed from this record yet.</div>
      )}
    </>
  );
}

function ItemDetail({
  recordKey,
  itemKey,
}: {
  recordKey: string;
  itemKey: string;
}) {
  const { entity, domain } = useEntity();
  const it = (DEMO_ITEMS[recordKey] || []).find((x) => x.key === itemKey) as
    | DrillItem
    | undefined;
  if (!it || !domain) return null;
  const path = `${entity.entityKey} / ${DOMAIN_META[domain].keyCode} / ${recordKey} / ${it.key}`;

  return (
    <>
      <h1 className="entity-h1">{it.title}</h1>
      <p className="entity-lede">{it.sub}</p>
      <div className="entity-detail">
        <dl className="entity-dl">
          {Object.entries(it.fields).map(([k, v]) => (
            <div key={k} className="entity-dl-row">
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <div className="entity-note">
          Full key path: <strong>{path}</strong>. Every stored value should
          trace to a page and bounding box on the source PDF — keep raw, parser,
          and user-confirmed values separate.
        </div>
      </div>
    </>
  );
}
