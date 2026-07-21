'use client';

import { FormEvent, useEffect, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { senseiReply } from '@/lib/sensei';

type Msg = { role: 'user' | 'sensei'; text: string };

export default function SenseiPage() {
  const { tr, locale } = useLocale();
  const [input, setInput] = useState('');
  const [msgs, setMsgs] = useState<Msg[]>([]);

  useEffect(() => {
    setMsgs((m) => {
      if (m.length === 0) return [{ role: 'sensei', text: tr('senseiWelcome') }];
      if (m.length === 1 && m[0]?.role === 'sensei') {
        return [{ role: 'sensei', text: tr('senseiWelcome') }];
      }
      return m;
    });
  }, [tr, locale]);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    const reply = senseiReply(text, locale);
    setMsgs((m) => [
      ...m,
      { role: 'user', text },
      { role: 'sensei', text: reply },
    ]);
    setInput('');
  }

  return (
    <AppShell>
      <div className="page">
        <h1>{tr('navSensei')}</h1>
        <p className="page-lead">{tr('cardSenseiDesc')}</p>
        <div className="chat" aria-live="polite">
          {msgs.map((m, i) => (
            <div key={`${m.role}-${i}`} className={`bubble ${m.role}`}>
              {m.text}
            </div>
          ))}
        </div>
        <form className="chat-form" onSubmit={onSubmit}>
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={tr('senseiPlaceholder')}
            aria-label={tr('senseiPlaceholder')}
          />
          <button type="submit" className="btn btn-primary">
            {tr('senseiSend')}
          </button>
        </form>
      </div>
    </AppShell>
  );
}
