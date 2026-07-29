'use client';

import { useMemo, useState } from 'react';
import { AppShell } from '@/components/AppShell';
import { useLocale } from '@/components/LocaleProvider';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { answersMatch, learning } from '@/lib/learning';

export default function ToolsPage() {
  const { locale } = useLocale();
  const [text, setText] = useState('konnichiwa');
  const [quiz, setQuiz] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const converted = useMemo(
    () => ({
      hira: learning.toHiragana(text),
      kata: learning.toKatakana(text),
      roma: learning.toRomaji(text),
    }),
    [text],
  );

  function check() {
    const ok =
      answersMatch('ありがとう', quiz) || answersMatch('arigatou', quiz);
    setFeedback(
      ok
        ? locale === 'ja'
          ? '正解！'
          : 'Correct!'
        : locale === 'ja'
          ? 'もう一度'
          : 'Try again',
    );
  }

  return (
    <AppShell>
      <div className="page">
        <h1>{locale === 'ja' ? '学習ツール' : 'Learning tools'}</h1>
        <p className="page-lead">
          {locale === 'ja'
            ? 'ローマ字・ひらがな・カタカナ変換とクイズ（wanakana）。'
            : 'Romaji ↔ kana conversion and drills powered by wanakana.'}
        </p>

        <Tabs defaultValue="convert">
          <TabsList>
            <TabsTrigger value="convert">
              {locale === 'ja' ? '変換' : 'Convert'}
            </TabsTrigger>
            <TabsTrigger value="drill">
              {locale === 'ja' ? 'ドリル' : 'Drill'}
            </TabsTrigger>
          </TabsList>
          <TabsContent value="convert">
            <label className="muted" htmlFor="convert-input">
              {locale === 'ja' ? '入力' : 'Input'}
            </label>
            <Input
              id="convert-input"
              className="mt-2 max-w-md"
              value={text}
              onChange={(e) => setText(e.target.value)}
            />
            <ul className="unit-list" style={{ marginTop: '1rem' }}>
              <li className="panel">
                <strong>Hiragana</strong>
                <div>{converted.hira || '—'}</div>
              </li>
              <li className="panel">
                <strong>Katakana</strong>
                <div>{converted.kata || '—'}</div>
              </li>
              <li className="panel">
                <strong>Romaji</strong>
                <div>{converted.roma || '—'}</div>
              </li>
            </ul>
          </TabsContent>
          <TabsContent value="drill">
            <p className="page-lead">
              {locale === 'ja'
                ? '「ありがとう」を日本語またはローマ字で書いてください。'
                : 'Type “thank you” in Japanese (ありがとう) or romaji (arigatou).'}
            </p>
            <Input
              className="max-w-md"
              value={quiz}
              onChange={(e) => setQuiz(e.target.value)}
              placeholder="ありがとう / arigatou"
            />
            <div className="cta-row" style={{ marginTop: '0.75rem' }}>
              <button type="button" className="btn btn-primary" onClick={check}>
                {locale === 'ja' ? 'チェック' : 'Check'}
              </button>
            </div>
            {feedback ? <p className="score">{feedback}</p> : null}
          </TabsContent>
        </Tabs>
      </div>
    </AppShell>
  );
}
