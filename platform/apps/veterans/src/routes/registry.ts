export type Role = 'veteran' | 'staff' | 'admin';
export type Plane = 'public' | 'veteran' | 'staff';
export type NavGroup = 'main' | 'portal' | 'internal';

export type RouteNode = {
  id: string;
  path: string;
  label: string;
  group?: string;
  roles?: string[];
  plane?: Plane;
  icon?: string;
  inNav?: boolean;
  /** Counted as one click from any page (footer / utility links) */
  inFooter?: boolean;
  keywords?: string[];
  children?: RouteNode[];
};

/** Single source of truth for GovCon + product + workforce navigation. */
export const ROUTES: RouteNode[] = [
  {
    id: 'home',
    path: '/',
    label: 'Home',
    inNav: true,
    keywords: ['index', 'overview', 'landing', 'govcon', 'osaka'],
  },
  {
    id: 'capabilities',
    path: '/capabilities',
    label: 'Capabilities',
    group: 'Services',
    inNav: true,
    keywords: ['cloud', 'devsecops', 'cybersecurity', 'identity', 'data', 'ai'],
    children: [
      {
        id: 'cap.cloud',
        path: '/capabilities/cloud-migration',
        label: 'Cloud & Platform Engineering',
        inNav: true,
        keywords: ['aws', 'govcloud', 'azure', 'kubernetes', 'terraform'],
      },
      {
        id: 'cap.cyber',
        path: '/capabilities/cybersecurity',
        label: 'Cybersecurity & Zero Trust',
        inNav: true,
        keywords: ['nist', 'cmmc', 'sprs', 'iam', 'okta', 'auth'],
      },
      {
        id: 'cap.data',
        path: '/capabilities/data-analytics',
        label: 'Data Engineering & AI',
        inNav: true,
        keywords: ['rag', 'postgres', 'neon', 'vector', 'analytics'],
      },
      {
        id: 'cap.modern',
        path: '/capabilities/app-modernization',
        label: 'App Modernization',
        inNav: true,
        keywords: ['legacy', 'strangler', 'migration', 'apis'],
      },
    ],
  },
  {
    id: 'vehicles',
    path: '/contract-vehicles',
    label: 'Contract Vehicles',
    group: 'Contracting',
    inNav: false,
    inFooter: true,
    keywords: ['gsa', 'mas', 'idiq', 'gwac', 'sins', 'teaming'],
  },
  {
    id: 'govcon',
    path: '/government-contracting',
    label: 'Government Contracting',
    group: 'Contracting',
    inNav: true,
    keywords: ['uei', 'cage', 'sam', 'naics', 'vendor', 'verification', 'co'],
  },
  {
    id: 'past_performance',
    path: '/past-performance',
    label: 'Past Performance',
    group: 'Contracting',
    inNav: true,
    keywords: ['cpars', 'experience', 'personnel'],
  },
  {
    id: 'teaming',
    path: '/small-business',
    label: 'Teaming',
    group: 'Contracting',
    inNav: true,
    keywords: ['subcontractor', 'prime', 'sdvosb', 'teaming'],
  },
  {
    id: 'capability_statement',
    path: '/capability-statement',
    label: 'Capability Statement',
    inNav: false,
    inFooter: true,
    keywords: ['pdf', 'download', 'uei', 'cage', 'naics'],
  },
  {
    id: 'certifications',
    path: '/certifications',
    label: 'Certifications & Compliance',
    group: 'Contracting',
    inNav: false,
    inFooter: true,
    keywords: ['sdvosb', 'nist', 'cmmc', '889', 'sbom', '508'],
  },
  {
    id: 'about',
    path: '/about',
    label: 'About',
    group: 'Company',
    inNav: true,
    keywords: ['founders', 'leadership', 'melvin', 'shaun', 'spiller', 'coombs'],
  },
  {
    id: 'careers',
    path: '/careers',
    label: 'Careers',
    group: 'Company',
    inNav: false,
    inFooter: true,
    keywords: ['jobs', 'clearance', 'remote'],
  },
  {
    id: 'insights',
    path: '/insights',
    label: 'Insights',
    group: 'Company',
    inNav: true,
    keywords: ['blog', 'articles', 'seo', 'devsecops'],
  },
  {
    id: 'contact',
    path: '/contact',
    label: 'Contact',
    inNav: true,
    keywords: ['capture', 'teaming', 'bd', 'procurement'],
  },
  {
    id: 'accessibility',
    path: '/accessibility',
    label: 'Accessibility',
    inFooter: true,
    keywords: ['508', 'wcag', 'vpat', 'a11y'],
  },
  {
    id: 'privacy',
    path: '/privacy',
    label: 'Privacy',
    inFooter: true,
    keywords: ['policy', 'pii'],
  },
  {
    id: 'terms',
    path: '/terms',
    label: 'Terms',
    inFooter: true,
    keywords: ['legal'],
  },
  {
    id: 'sitemap',
    path: '/sitemap',
    label: 'Sitemap',
    inFooter: true,
    keywords: ['map', 'pages', 'index'],
  },
  {
    id: 'vc.dashboard',
    path: '/dashboard',
    label: 'Dashboard',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['veteran', 'claims', 'status'],
  },
  {
    id: 'vc.claims',
    path: '/claims',
    label: 'Claims',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['benefits', 'va', 'claim'],
  },
  {
    id: 'vc.benefits',
    path: '/benefits',
    label: 'Benefits',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['letters', 'deposits'],
  },
  {
    id: 'vc.forms',
    path: '/forms',
    label: 'VA Forms',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['forms', '526', 'pdf'],
  },
  {
    id: 'vc.facilities',
    path: '/facilities',
    label: 'Facilities',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['clinic', 'hospital', 'va facility'],
  },
  {
    id: 'vc.history',
    path: '/service-history',
    label: 'Service history',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['mos', 'deployments', 'rating'],
  },
  {
    id: 'vc.profile',
    path: '/profile',
    label: 'Profile',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['person_id', 'identity'],
  },
  {
    id: 'vc.apis',
    path: '/api-services',
    label: 'API Keys & Vault',
    group: 'VeteransConnect',
    inNav: true,
    keywords: ['va', 'lighthouse', 'keys', 'spacexai', 'sam', 'datagov'],
  },
  {
    id: 'track',
    path: '/track',
    label: 'Track shipment',
    group: 'Platform',
    inFooter: true,
    keywords: ['usps', 'fedex', 'ups', 'shipping', 'package'],
  },
  {
    id: 'learn',
    path: '/learn',
    label: 'Learning',
    group: 'Platform',
    inFooter: true,
    keywords: ['tutorials', 'html', 'sql', 'java', 'postgres', 'a11y', '508'],
    children: [
      {
        id: 'learn.html',
        path: '/learn/html',
        label: 'HTML & accessibility',
        inFooter: true,
        keywords: ['508', 'forms', 'semantics'],
      },
      {
        id: 'learn.sql',
        path: '/learn/sql',
        label: 'SQL & Postgres',
        inFooter: true,
        keywords: ['neon', 'rls', 'joins'],
      },
      {
        id: 'learn.java',
        path: '/learn/java',
        label: 'Java literacy',
        inFooter: true,
        keywords: ['oop', 'collections'],
      },
      {
        id: 'learn.design',
        path: '/learn/design',
        label: 'Tokens & contrast',
        inFooter: true,
        keywords: ['wcag', 'color', 'tokens'],
      },
    ],
  },
  {
    id: 'staff',
    path: '/staff',
    label: 'Staff Portal',
    group: 'Internal',
    inNav: true,
    roles: ['staff', 'admin'],
    keywords: ['internal', 'workforce'],
    children: [
      {
        id: 'staff.shipments',
        path: '/staff/shipments',
        label: 'Shipments',
        roles: ['staff', 'admin'],
        inNav: true,
        keywords: ['tracking', 'usps', 'fedex', 'ups', 'ops', 'shipping'],
      },
    ],
  },
  {
    id: 'admin',
    path: '/admin',
    label: 'Administration',
    group: 'Internal',
    inNav: true,
    roles: ['admin'],
    keywords: ['okta', 'rbac', 'users'],
  },
];

export const FLAT: RouteNode[] = (function walk(
  nodes: RouteNode[],
  acc: RouteNode[] = []
): RouteNode[] {
  for (const n of nodes) {
    acc.push(n);
    if (n.children) walk(n.children, acc);
  }
  return acc;
})(ROUTES);

const byId = new Map(FLAT.map((r) => [r.id, r]));

export function path(id: string, params?: Record<string, string>): string {
  const node = byId.get(id);
  if (!node) throw new Error(`[Route Registry] Unknown route id: "${id}"`);
  return node.path.replace(/:(\w+)/g, (_, key) => {
    const val = params?.[key];
    if (!val) throw new Error(`[Route Registry] Missing param "${key}" for route "${id}"`);
    return encodeURIComponent(val);
  });
}

/** Primary chrome order for COs — Home | Capabilities | Gov Contracting | Past Perf | Teaming | About | Insights | Contact */
export const PRIMARY_NAV_IDS = [
  'home',
  'capabilities',
  'govcon',
  'past_performance',
  'teaming',
  'about',
  'insights',
  'contact',
] as const;

export function navItems(roles: string[] = []): RouteNode[] {
  const can = (r: RouteNode) => !r.roles || r.roles.some((role) => roles.includes(role));
  return ROUTES.filter((r) => r.inNav && can(r)).map((r) => ({
    ...r,
    children: r.children?.filter((c) => c.inNav && can(c)),
  }));
}

export function primaryNav(roles: string[] = []) {
  const can = (r: RouteNode) => !r.roles || r.roles.some((role) => roles.includes(role));
  return PRIMARY_NAV_IDS.map((id) => byId.get(id)).filter((r): r is RouteNode =>
    Boolean(r && can(r))
  );
}

export function breadcrumbTrail(pathname: string): { to: string; label: string }[] {
  const segs = pathname.split('/').filter(Boolean);
  if (segs.length === 0) return [{ to: '/', label: 'Home' }];
  return [
    { to: '/', label: 'Home' },
    ...segs.map((_, i) => {
      const p = '/' + segs.slice(0, i + 1).join('/');
      const match =
        FLAT.find((r) => r.path === p) ??
        FLAT.find((r) => new RegExp('^' + r.path.replace(/:\w+/g, '[^/]+') + '$').test(p));
      return { to: p, label: match?.label ?? decodeURIComponent(segs[i]) };
    }),
  ];
}

// ── Auth system helpers ────────────────────────────────────

export function hasAnyRole(
  userRoles: readonly Role[] = [],
  required: readonly Role[] = []
): boolean {
  if (required.length === 0) return true;
  return required.some((r) => userRoles.includes(r));
}

export function navFor(
  userRoles: readonly Role[] = [],
  group: NavGroup | string
): readonly RouteNode[] {
  return FLAT.filter(
    (r) => r.group === group && r.inNav && hasAnyRole(userRoles, (r.roles as Role[]) || [])
  );
}

export function landingFor(userRoles: readonly Role[] = []): string {
  if (userRoles.includes('admin')) return path('admin');
  if (userRoles.includes('staff')) return path('staff');
  if (userRoles.includes('veteran')) return path('vc.dashboard');
  return path('home');
}
