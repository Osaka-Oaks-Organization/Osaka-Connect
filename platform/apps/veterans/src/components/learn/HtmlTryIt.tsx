'use client';

import { useState } from 'react';

/** Client-side HTML try-it — sandboxed iframe, no network. */
export function HtmlTryIt({ initial }: { initial: string }) {
  const [source, setSource] = useState(initial);
  const [preview, setPreview] = useState(initial);

  return (
    <div className="learn-tryit" style={{ display: 'grid', gap: '0.75rem', marginTop: '1rem' }}>
      <div
        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 8 }}
      >
        <strong style={{ fontSize: '0.9rem' }}>Try it</strong>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setPreview(source)}>
          Run
        </button>
      </div>
      <textarea
        value={source}
        onChange={(e) => setSource(e.target.value)}
        spellCheck={false}
        aria-label="HTML source"
        rows={12}
        style={{
          width: '100%',
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: '0.8rem',
          padding: '0.75rem',
          borderRadius: 8,
          border: '1px solid var(--fog)',
          background: 'var(--paper)',
          color: 'var(--ink)',
        }}
      />
      <iframe
        title="HTML preview"
        sandbox=""
        srcDoc={preview}
        style={{
          width: '100%',
          minHeight: 220,
          border: '1px solid var(--fog)',
          borderRadius: 8,
          background: '#fff',
        }}
      />
      <p className="muted" style={{ margin: 0, fontSize: '0.8rem' }}>
        Preview is sandboxed (no scripts). Original Osaka Oaks examples — not third-party tutorial
        copy.
      </p>
    </div>
  );
}
