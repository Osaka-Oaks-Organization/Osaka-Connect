'use client';

import { useLocale } from '@/components/LocaleProvider';
import { useLearner } from '@/components/LearnerProvider';
import { LineLoginButton } from '@/components/LineLoginButton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function ProfileBadge() {
  const { tr, locale } = useLocale();
  const { loading, signedIn, profile, personId, signInDemo, signOut, refresh } =
    useLearner();

  if (loading) {
    return <Badge className="opacity-70">{tr('loading')}</Badge>;
  }

  if (!signedIn) {
    return (
      <div className="profile-badge flex flex-wrap items-center gap-2">
        <LineLoginButton
          onSuccess={() => {
            void refresh();
          }}
        />
        <Button type="button" variant="outline" size="sm" onClick={() => void signInDemo()}>
          {locale === 'ja' ? 'デモで入る' : 'Demo login'}
        </Button>
      </div>
    );
  }

  const name =
    profile?.display_name ||
    (locale === 'ja' ? '学習者' : 'Learner');

  return (
    <div className="profile-badge flex flex-wrap items-center gap-2">
      <Badge className="border-sea/40 bg-sea/10 text-sea">
        {name}
      </Badge>
      <span className="sr-only">person_id {personId}</span>
      <Button type="button" variant="ghost" size="sm" onClick={() => void signOut()}>
        {locale === 'ja' ? 'ログアウト' : 'Sign out'}
      </Button>
    </div>
  );
}
