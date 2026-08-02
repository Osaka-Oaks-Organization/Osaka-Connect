'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useSession } from 'next-auth/react';
import { WorkspaceShell } from '@/components/ledger-ui';
import { useEntity } from '@/components/entity/entity-provider';
import { TAX_LABEL_OPTIONS, type TaxAnalysis, type TaxField } from '@/domain/tax-document';

const COLORS: Record<string, string> = {
  identity: '#7457d9',
  income: '#16865c',
  withholding: '#b76b14',
  expense: '#b33b50',
  tax: '#8b4bb3',
  date: '#2878a8',
  reference: '#59636e',
};

export function TaxWorkspace() {
  const { status } = useSession();
  const { entity } = useEntity();
  const [analysis, setAnalysis] = useState<TaxAnalysis | null>(null);
  const [filename, setFilename] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [merchant, setMerchant] = useState('');
  const [address, setAddress] = useState('');
  const [locationResult, setLocationResult] = useState<string | null>(null);

  async function upload(file: File | null) {
    if (!file) return;
    if (status !== 'authenticated') {
      window.location.href = '/login?callbackUrl=/workspace/tax';
      return;
    }
    setBusy(true);
    setError(null);
    setFilename(file.name);
    try {
      const body = new FormData();
      body.set('file', file);
      body.set('mode', 'auto');
      const res = await fetch('/api/pdf/extract', { method: 'POST', body });
      const data = (await res.json()) as {
        ok?: boolean;
        error?: string;
        taxAnalysis?: TaxAnalysis | null;
      };
      if (!res.ok || !data.ok) throw new Error(data.error ?? 'Tax document extraction failed');
      if (!data.taxAnalysis)
        throw new Error(
          'This file was not confidently classified as a tax document. Review it in Documents.',
        );
      setAnalysis(data.taxAnalysis);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed');
    } finally {
      setBusy(false);
    }
  }

  function updateField(id: string, patch: Partial<TaxField>) {
    setAnalysis((prev) =>
      prev
        ? { ...prev, fields: prev.fields.map((f) => (f.id === id ? { ...f, ...patch } : f)) }
        : prev,
    );
  }

  async function verifyLocation(useDevice: boolean) {
    if (status !== 'authenticated') return;
    setLocationResult('Checking…');
    let coords: { latitude: number; longitude: number; accuracy: number } | undefined;
    if (useDevice) {
      try {
        coords = await new Promise((resolve, reject) =>
          navigator.geolocation.getCurrentPosition(
            (p) =>
              resolve({
                latitude: p.coords.latitude,
                longitude: p.coords.longitude,
                accuracy: p.coords.accuracy,
              }),
            reject,
            { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
          ),
        );
      } catch {
        setLocationResult('Device location was not shared. You can verify the address without it.');
        return;
      }
    }
    const res = await fetch('/api/location/verify', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: merchant, address, country: 'US', deviceLocation: coords }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      result?: { status?: string; candidates?: Array<{ formattedAddress: string }> };
      error?: string;
    };
    setLocationResult(
      data.result?.candidates?.[0]?.formattedAddress ??
        data.error ??
        data.result?.status ??
        'No match',
    );
  }

  return (
    <WorkspaceShell title="Tax — documents, evidence & review">
      <p className="muted">
        Scoped to <strong>{entity.entityKey}</strong> · {entity.displayName}. Parser suggestions
        never become confirmed tax facts until you review them.
      </p>
      <div className="docs-grid">
        <section className="panel">
          <h2>Upload tax evidence</h2>
          <p className="muted">
            W-2, 1099-NEC/INT/DIV, Form 1040, Schedule C, receipts, invoices, and IRS notices. PDF
            only · 25 MB maximum.
          </p>
          <label className="btn btn-primary">
            {busy ? 'Extracting…' : 'Choose tax PDF'}
            <input
              type="file"
              accept="application/pdf,.pdf"
              hidden
              disabled={busy}
              onChange={(e) => void upload(e.target.files?.[0] ?? null)}
            />
          </label>
          {filename ? <p>{filename}</p> : null}
          {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
        </section>
        <section className="panel">
          <h2>Workflow</h2>
          <ol>
            <li>Extract and identify the form</li>
            <li>Map boxes and lines</li>
            <li>Confirm colored labels</li>
            <li>Link evidence and reconcile</li>
            <li>Export reviewed values</li>
          </ol>
          <Link href="/workspace/documents" className="btn">
            Open all documents
          </Link>
        </section>
      </div>

      {analysis ? (
        <section className="panel" style={{ marginTop: '1rem' }}>
          <h2>
            {analysis.formLabel} {analysis.taxYear ?? '— year needs review'}
          </h2>
          {analysis.warnings.map((w) => (
            <p key={w} style={{ color: 'var(--warning)' }}>
              {w}
            </p>
          ))}
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Label</th>
                  <th>Box/line</th>
                  <th>Autofill</th>
                  <th>Confidence</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {analysis.fields.map((field) => (
                  <tr key={field.id}>
                    <td>
                      <select
                        value={field.key}
                        onChange={(e) => {
                          const option = TAX_LABEL_OPTIONS.find((o) => o.key === e.target.value);
                          if (option)
                            updateField(field.id, {
                              key: option.key,
                              label: option.label,
                              category: option.category,
                              boxNumber: option.boxNumber,
                              reviewStatus: 'edited',
                            });
                        }}
                        style={{ borderLeft: `6px solid ${COLORS[field.category]}`, maxWidth: 290 }}
                      >
                        {TAX_LABEL_OPTIONS.map((o) => (
                          <option value={o.key} key={o.key}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>
                      {field.boxNumber
                        ? `Box ${field.boxNumber}`
                        : field.lineNumber
                          ? `Line ${field.lineNumber}`
                          : '—'}
                    </td>
                    <td>
                      <input
                        value={String(field.normalizedValue ?? '')}
                        onChange={(e) =>
                          updateField(field.id, {
                            normalizedValue: e.target.value,
                            reviewStatus: 'edited',
                          })
                        }
                      />
                    </td>
                    <td>{Math.round(field.confidence * 100)}%</td>
                    <td>
                      <select
                        value={field.reviewStatus}
                        onChange={(e) =>
                          updateField(field.id, {
                            reviewStatus: e.target.value as TaxField['reviewStatus'],
                          })
                        }
                      >
                        <option value="unreviewed">Needs review</option>
                        <option value="confirmed">Confirmed</option>
                        <option value="edited">Edited</option>
                        <option value="ignored">Ignored</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="cta-row">
            {analysis.systemLinks.map((l) => (
              <a className="btn" href={l.href} target="_blank" rel="noreferrer" key={l.href}>
                {l.label} ↗
              </a>
            ))}
          </div>
          <p className="muted">{analysis.disclaimer}</p>
        </section>
      ) : null}

      <section className="panel" style={{ marginTop: '1rem' }}>
        <h2>Verify merchant or evidence location</h2>
        <p className="muted">
          Address matching shows that a place likely exists; it does not prove a transaction
          occurred there. Device location is requested only when you press the opt-in button and is
          not stored.
        </p>
        <div className="cta-row">
          <input
            aria-label="Merchant name"
            placeholder="Company or merchant"
            value={merchant}
            onChange={(e) => setMerchant(e.target.value)}
          />
          <input
            aria-label="Address"
            placeholder="Street, city, state ZIP"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            style={{ minWidth: 300 }}
          />
          <button className="btn" onClick={() => void verifyLocation(false)}>
            Verify address
          </button>
          <button className="btn" onClick={() => void verifyLocation(true)}>
            Use device location once
          </button>
        </div>
        {locationResult ? <p>{locationResult}</p> : null}
      </section>
    </WorkspaceShell>
  );
}
