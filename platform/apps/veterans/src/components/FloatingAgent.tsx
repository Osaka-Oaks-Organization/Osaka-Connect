'use client';

import Link from 'next/link';
import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { COMPANY } from '@/lib/company';

const QUICK = [
  { href: '/capabilities', label: 'Capabilities' },
  { href: '/government-contracting', label: 'Contracting data' },
  { href: '/capability-statement', label: 'Capability statement' },
  { href: '/small-business', label: 'Teaming' },
  { href: '/contact', label: 'Contact capture' },
] as const;

const SYSTEM = `You are a concise site assistant for ${COMPANY.legalName} (${COMPANY.brandName}), an IT services firm. Product: ${COMPANY.productName}.
Answer only from public marketing facts: cloud/DevSecOps/identity/data/app modernization; serves federal, defense, state/local, healthcare, commercial; location ${COMPANY.location}; Active SAM.gov registration (UEI: ${COMPANY.uei}, CAGE: ${COMPANY.cage}, exp. ${COMPANY.samExpires}); do not invent certifications, contract vehicles, past performance numbers, or clearance for the company.
If unsure, direct the user to /capability-statement, /government-contracting, or /contact.
Refuse classified, CUI, procurement-sensitive, medical, or PII questions. Keep replies under 120 words.`;

type Msg = { role: 'user' | 'assistant'; text: string };

export function FloatingAgent() {
  const panelId = useId();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([
    {
      role: 'assistant',
      text: 'Ask about capabilities, contracting identifiers, or teaming. Do not share CUI or sensitive opportunity details here.',
    },
  ]);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const chatRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (chatRef.current) {
      chatRef.current.scrollTop = chatRef.current.scrollHeight;
    }
  }, [msgs, busy]);

  async function send(e?: FormEvent) {
    e?.preventDefault();
    const prompt = input.trim();
    if (!prompt || busy) return;
    setInput('');
    setMsgs((m) => [...m, { role: 'user', text: prompt }]);
    setBusy(true);
    try {
      const res = await fetch('/api/llm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt, system: SYSTEM }),
      });
      const data = (await res.json()) as { ok?: boolean; text?: string; error?: string };
      if (!res.ok || !data.text) {
        throw new Error(data.error ?? `Assistant unavailable (${res.status})`);
      }
      setMsgs((m) => [...m, { role: 'assistant', text: data.text! }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Assistant unavailable';
      setMsgs((m) => [
        ...m,
        {
          role: 'assistant',
          text: `${message}. Use the quick links below, or open Contact for a human capture response.`,
        },
      ]);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`float-agent${open ? ' open' : ''}`}>
      {open ? (
        <div
          id={panelId}
          className="float-panel"
          ref={panelRef}
          role="dialog"
          aria-label="Site assistant"
        >
          <div className="float-panel-head">
            <div>
              <strong>Site assistant</strong>
              <p className="muted float-sub">Public info only · not for CUI</p>
            </div>
            <button
              type="button"
              className="icon-btn"
              onClick={() => setOpen(false)}
              aria-label="Close assistant"
            >
              ×
            </button>
          </div>

          <ul className="float-quick">
            {QUICK.map((q) => (
              <li key={q.href}>
                <Link href={q.href} onClick={() => setOpen(false)}>
                  {q.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="float-chat" ref={chatRef} aria-live="polite">
            {msgs.map((m, i) => (
              <div key={`${m.role}-${i}`} className={`float-msg ${m.role}`}>
                {m.text}
              </div>
            ))}
          </div>

          <form className="float-form" onSubmit={send}>
            <label className="sr-only" htmlFor={`${panelId}-input`}>
              Ask the site assistant
            </label>
            <textarea
              id={`${panelId}-input`}
              ref={inputRef}
              rows={2}
              value={input}
              onChange={(ev) => setInput(ev.target.value)}
              placeholder="e.g. What NAICS codes do you use?"
              disabled={busy}
              maxLength={2000}
            />
            <button type="submit" className="btn btn-primary" disabled={busy || !input.trim()}>
              {busy ? '…' : 'Send'}
            </button>
          </form>
        </div>
      ) : null}

      <button
        type="button"
        className="float-btn"
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={open ? 'Close site assistant' : 'Open site assistant'}
        onClick={() => setOpen((v) => !v)}
      >
        <span className="float-glyph" aria-hidden>
          {open ? '×' : 'AI'}
        </span>
      </button>
    </div>
  );
}
