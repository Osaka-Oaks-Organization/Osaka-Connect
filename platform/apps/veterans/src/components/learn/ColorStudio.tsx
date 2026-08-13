'use client';

import { useMemo, useState } from 'react';

/** Relative luminance for sRGB 0–255 channels (WCAG). */
function luminance(r: number, g: number, b: number) {
  const lin = [r, g, b].map((c) => {
    const s = c / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
}

function hexToRgb(hex: string): { r: number; g: number; b: number } | null {
  const h = hex.replace('#', '').trim();
  if (!/^[0-9a-fA-F]{6}$/.test(h)) return null;
  return {
    r: parseInt(h.slice(0, 2), 16),
    g: parseInt(h.slice(2, 4), 16),
    b: parseInt(h.slice(4, 6), 16),
  };
}

function contrastRatio(fg: string, bg: string): number | null {
  const a = hexToRgb(fg);
  const b = hexToRgb(bg);
  if (!a || !b) return null;
  const L1 = luminance(a.r, a.g, a.b);
  const L2 = luminance(b.r, b.g, b.b);
  const lighter = Math.max(L1, L2);
  const darker = Math.min(L1, L2);
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Design studio — contrast checker + CSS variable export snippet.
 * Client-only; no third-party color APIs.
 */
export function ColorStudio() {
  const [fg, setFg] = useState('#0f1c2e');
  const [bg, setBg] = useState('#eef2f6');
  const ratio = useMemo(() => contrastRatio(fg, bg), [fg, bg]);
  const aa = ratio != null && ratio >= 4.5;
  const aaa = ratio != null && ratio >= 7;

  const tokenSnippet = `:root {\n  --ink: ${fg};\n  --paper: ${bg};\n}`;

  return (
    <div className="panel" style={{ marginTop: '1rem', padding: '1rem' }}>
      <h3 style={{ marginTop: 0, fontSize: '1rem' }}>Contrast & token studio</h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))',
          gap: '0.75rem',
        }}
      >
        <label>
          Foreground (ink)
          <input
            type="color"
            value={fg}
            onChange={(e) => setFg(e.target.value)}
            aria-label="Foreground color"
            style={{ display: 'block', width: '100%', height: 40, marginTop: 4 }}
          />
          <input
            value={fg}
            onChange={(e) => setFg(e.target.value)}
            aria-label="Foreground hex"
            style={{ width: '100%', marginTop: 4 }}
          />
        </label>
        <label>
          Background (paper)
          <input
            type="color"
            value={bg}
            onChange={(e) => setBg(e.target.value)}
            aria-label="Background color"
            style={{ display: 'block', width: '100%', height: 40, marginTop: 4 }}
          />
          <input
            value={bg}
            onChange={(e) => setBg(e.target.value)}
            aria-label="Background hex"
            style={{ width: '100%', marginTop: 4 }}
          />
        </label>
      </div>

      <div
        style={{
          marginTop: '0.85rem',
          padding: '1rem',
          borderRadius: 8,
          background: bg,
          color: fg,
          border: '1px solid var(--fog)',
        }}
      >
        Sample text on this pair — check readability by eye and ratio.
      </div>

      <p style={{ marginTop: '0.75rem' }}>
        Contrast ratio: <strong>{ratio != null ? ratio.toFixed(2) : '—'}:1</strong>
        {' · '}
        <span style={{ color: aa ? 'var(--ok)' : 'var(--danger)' }}>AA {aa ? 'pass' : 'fail'}</span>
        {' · '}
        <span style={{ color: aaa ? 'var(--ok)' : 'var(--muted-text)' }}>
          AAA {aaa ? 'pass' : 'fail'}
        </span>
      </p>

      <pre
        style={{
          margin: '0.5rem 0 0',
          padding: '0.75rem',
          fontSize: '0.8rem',
          overflow: 'auto',
          background: 'var(--paper)',
          borderRadius: 8,
          border: '1px solid var(--fog)',
        }}
      >
        {tokenSnippet}
      </pre>
      <p className="muted" style={{ fontSize: '0.8rem', marginBottom: 0 }}>
        Aim for ≥4.5:1 for body text (WCAG AA). Matches credentials-strip lessons on this site.
      </p>
    </div>
  );
}
