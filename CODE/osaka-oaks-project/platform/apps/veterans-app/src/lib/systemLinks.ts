/**
 * Canonical system links for Osaka Oaks / VeteransConnect.
 * Prefer `/home#fragment` for landing sections and path routes for app pages.
 */
export const systemLinks = {
  home: '/home#home',
  about: '/home#about',
  services: '/home#services',
  cyber: '/home#cyber',
  consulting: '/home#consulting',
  global: '/home#global',
  compliance: '/home#compliance',
  portal: '/home#portal',
  insights: '/home#insights',
  film: '/home#capability-film',
  leadership: '/home#leadership',
  japanese: '/home#japanese-services',
  industries: '/home#industries',
  capabilities: '/home#capabilities',
  simple: '/home#simple-by-design',
  contact: '/home#contact',
  dashboard: '/dashboard',
  claims: '/claims',
  benefits: '/benefits',
  serviceHistory: '/service-history',
  profile: '/profile',
  smoke: '/smoke',
  login: '/login',
  veteransPortal: '/veterans-portal',
} as const

export type SystemLinkKey = keyof typeof systemLinks
