/**
 * App Router map — keep ≤4 clicks from `/`.
 * File path under `app/` = URL (Next.js App Router rules).
 */
export const ROUTES = {
  home: '/',
  learn: '/learn',
  lessons: '/lessons',
  practice: '/practice',
  dictionary: '/dictionary',
  sensei: '/sensei',
  games: '/games',
  gamesKana: '/games/kana',
  gamesMatch: '/games/match',
  curriculum: '/curriculum',
  curriculumUnit: (slug: string) => `/curriculum/${slug}`,
  word: '/word',
  apiWeather: '/api/weather',
  apiSmoke: '/api/smoke',
  apiLineAuth: '/api/auth/line',
  apiLineWebhook: '/api/line/webhook',
} as const;

export const NAV_PRIMARY: {
  href: string;
  labelKey:
    | 'navLearn'
    | 'navLessons'
    | 'navPractice'
    | 'navDictionary'
    | 'navSensei'
    | 'navGames'
    | 'navCurriculum';
}[] = [
  { href: ROUTES.learn, labelKey: 'navLearn' },
  { href: ROUTES.lessons, labelKey: 'navLessons' },
  { href: ROUTES.practice, labelKey: 'navPractice' },
  { href: ROUTES.dictionary, labelKey: 'navDictionary' },
  { href: ROUTES.sensei, labelKey: 'navSensei' },
  { href: ROUTES.games, labelKey: 'navGames' },
  { href: ROUTES.curriculum, labelKey: 'navCurriculum' },
];
