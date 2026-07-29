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
  tools: '/tools',
  apiWeather: '/api/weather',
  apiSmoke: '/api/smoke',
  apiMe: '/api/me',
  apiProgress: '/api/progress',
  apiLineAuth: '/api/auth/line',
  apiLineWebhook: '/api/line/webhook',
} as const;

export type NavLabelKey =
  | 'navLearn'
  | 'navLessons'
  | 'navPractice'
  | 'navDictionary'
  | 'navSensei'
  | 'navGames'
  | 'navCurriculum'
  | 'navWord'
  | 'navPlay'
  | 'navStudy'
  | 'navTools'
  | 'navKanaGame'
  | 'navMatchGame'
  | 'navTools';

/** Compact top links always visible */
export const NAV_TOP: { href: string; labelKey: NavLabelKey }[] = [
  { href: ROUTES.learn, labelKey: 'navLearn' },
  { href: ROUTES.games, labelKey: 'navGames' },
  { href: ROUTES.curriculum, labelKey: 'navCurriculum' },
];

/** Dropdown groups for study / play / tools */
export const NAV_DROPDOWNS: {
  id: string;
  labelKey: NavLabelKey;
  items: { href: string; labelKey: NavLabelKey; icon: string }[];
}[] = [
  {
    id: 'study',
    labelKey: 'navStudy',
    items: [
      { href: ROUTES.lessons, labelKey: 'navLessons', icon: '文' },
      { href: ROUTES.practice, labelKey: 'navPractice', icon: '練' },
      { href: ROUTES.curriculum, labelKey: 'navCurriculum', icon: '道' },
      { href: ROUTES.word, labelKey: 'navWord', icon: '語' },
    ],
  },
  {
    id: 'play',
    labelKey: 'navPlay',
    items: [
      { href: ROUTES.games, labelKey: 'navGames', icon: '遊' },
      { href: ROUTES.gamesKana, labelKey: 'navKanaGame', icon: 'あ' },
      { href: ROUTES.gamesMatch, labelKey: 'navMatchGame', icon: '対' },
    ],
  },
  {
    id: 'tools',
    labelKey: 'navTools',
    items: [
      { href: ROUTES.dictionary, labelKey: 'navDictionary', icon: '辞' },
      { href: ROUTES.sensei, labelKey: 'navSensei', icon: '先' },
      { href: ROUTES.tools, labelKey: 'navTools', icon: '工' },
    ],
  },
];

/** Flat primary list (legacy / floating menus) */
export const NAV_PRIMARY: {
  href: string;
  labelKey: NavLabelKey;
}[] = [
  { href: ROUTES.learn, labelKey: 'navLearn' },
  { href: ROUTES.lessons, labelKey: 'navLessons' },
  { href: ROUTES.practice, labelKey: 'navPractice' },
  { href: ROUTES.dictionary, labelKey: 'navDictionary' },
  { href: ROUTES.sensei, labelKey: 'navSensei' },
  { href: ROUTES.games, labelKey: 'navGames' },
  { href: ROUTES.curriculum, labelKey: 'navCurriculum' },
];
