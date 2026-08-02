'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { DomainCode } from '@/domain/entity';
import type { BoundingBox } from '@/domain/document-layers';

type Props = {
  entityKey: string;
  domain?: DomainCode;
  hint?: string;
};

/**
 * Client-side upload + PDF canvas preview scaffold.
 * Blob stays local until extract; overlays use normalized 0–1 boxes.
 */
export function DocumentUploadPreview({ entityKey, domain, hint }: Props) {
  const [file, setFile] = useState<File | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [pageCount, setPageCount] = useState(0);
  const [page, setPage] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [highlight, setHighlight] = useState<BoundingBox | null>({
    x: 0.08,
    y: 0.21,
    width: 0.84,
    height: 0.04,
  });
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    return () => {
      if (blobUrl) URL.revokeObjectURL(blobUrl);
    };
  }, [blobUrl]);

  const renderPage = useCallback(
    async (url: string, pageNum: number) => {
      setBusy(true);
      setError(null);
      try {
        const pdfjs = await import('pdfjs-dist');
        // Use CDN worker compatible with installed pdfjs major when possible
        pdfjs.GlobalWorkerOptions.workerSrc = `https://unpkg.com/pdfjs-dist@${pdfjs.version}/build/pdf.worker.min.mjs`;
        const doc = await pdfjs.getDocument({ url }).promise;
        setPageCount(doc.numPages);
        const p = await doc.getPage(Math.min(pageNum, doc.numPages));
        const viewport = p.getViewport({ scale: 1.25 });
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;
        canvas.width = viewport.width;
        canvas.height = viewport.height;
        const task = p.render({
          canvasContext: ctx,
          viewport,
          canvas,
        } as Parameters<typeof p.render>[0]);
        await task.promise;
      } catch (e) {
        setError(
          e instanceof Error
            ? e.message
            : 'Could not render PDF in the browser',
        );
      } finally {
        setBusy(false);
      }
    },
    [],
  );

  useEffect(() => {
    if (blobUrl) void renderPage(blobUrl, page);
  }, [blobUrl, page, renderPage]);

  function onFiles(list: FileList | null) {
    const f = list?.[0];
    if (!f) return;
    if (!f.name.toLowerCase().endsWith('.pdf') && f.type !== 'application/pdf') {
      setError('PDF only for preview scaffold');
      return;
    }
    if (blobUrl) URL.revokeObjectURL(blobUrl);
    const url = URL.createObjectURL(f);
    setFile(f);
    setBlobUrl(url);
    setPage(1);
    setError(null);
  }

  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    onFiles(e.dataTransfer.files);
  }

  return (
    <div className="entity-preview panel" style={{ marginTop: '1.25rem' }}>
      <h2 style={{ marginTop: 0, fontSize: '1.05rem' }}>
        Upload &amp; preview
      </h2>
      <p className="muted" style={{ marginTop: 0 }}>
        {hint ??
          'Local Blob URL first — extract when ready. Highlights use normalized coordinates.'}
      </p>
      <p className="muted" style={{ fontSize: '0.82rem' }}>
        Scope: <strong>{entityKey}</strong>
        {domain ? ` / ${domain}` : ''}
      </p>

      <div
        className="entity-drop"
        onDragOver={(e) => e.preventDefault()}
        onDrop={onDrop}
      >
        <input
          type="file"
          accept="application/pdf,.pdf"
          onChange={(e) => onFiles(e.target.files)}
        />
        <span>Drop PDF or choose file</span>
      </div>

      {error ? <p style={{ color: 'var(--danger)' }}>{error}</p> : null}
      {busy ? <p className="muted">Rendering…</p> : null}
      {file ? (
        <p className="muted">
          {file.name} · {(file.size / 1024).toFixed(0)} KB
          {pageCount ? ` · ${pageCount} page(s)` : ''}
        </p>
      ) : null}

      {blobUrl ? (
        <div className="entity-preview-layout">
          <div className="entity-preview-canvas-wrap" ref={wrapRef}>
            <canvas ref={canvasRef} className="entity-preview-canvas" />
            {highlight ? (
              <div
                className="entity-bbox"
                style={{
                  left: `${highlight.x * 100}%`,
                  top: `${highlight.y * 100}%`,
                  width: `${highlight.width * 100}%`,
                  height: `${highlight.height * 100}%`,
                }}
                title="Sample highlight (normalized %)"
              />
            ) : null}
          </div>
          <div className="entity-preview-side">
            <div className="cta-row">
              <button
                type="button"
                className="btn"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Prev
              </button>
              <span className="muted">
                Page {page}
                {pageCount ? ` / ${pageCount}` : ''}
              </span>
              <button
                type="button"
                className="btn"
                disabled={pageCount > 0 && page >= pageCount}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </button>
            </div>
            <label className="muted">
              <input
                type="checkbox"
                checked={Boolean(highlight)}
                onChange={(e) =>
                  setHighlight(
                    e.target.checked
                      ? { x: 0.08, y: 0.21, width: 0.84, height: 0.04 }
                      : null,
                  )
                }
              />{' '}
              Show sample bounding box
            </label>
            <p className="muted" style={{ fontSize: '0.8rem' }}>
              Layers: Document → Statement/Report → Account → Line item →
              Insights. Balances, deposits, fees, and running totals stay
              separate — never one amount dump.
            </p>
            <a className="btn btn-primary" href="/workspace/documents">
              Continue in Documents
            </a>
          </div>
        </div>
      ) : null}
    </div>
  );
}
