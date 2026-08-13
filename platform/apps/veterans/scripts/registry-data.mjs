/**
 * ESM mirror of route registry for Node CI (check-depth).
 * Keep in sync with src/routes/registry.ts
 */
export const ROUTES = [
  { id: 'home', path: '/', label: 'Home', inNav: true },
  {
    id: 'capabilities',
    path: '/capabilities',
    label: 'Capabilities',
    inNav: true,
    children: [
      { id: 'cap.cloud', path: '/capabilities/cloud-migration', label: 'Cloud', inNav: true },
      { id: 'cap.cyber', path: '/capabilities/cybersecurity', label: 'Cyber', inNav: true },
      { id: 'cap.data', path: '/capabilities/data-analytics', label: 'Data', inNav: true },
      { id: 'cap.modern', path: '/capabilities/app-modernization', label: 'Modernization', inNav: true },
    ],
  },
  { id: 'govcon', path: '/government-contracting', label: 'Government Contracting', inNav: true },
  { id: 'vehicles', path: '/contract-vehicles', label: 'Contract Vehicles', inFooter: true },
  { id: 'past_performance', path: '/past-performance', label: 'Past Performance', inNav: true },
  { id: 'teaming', path: '/small-business', label: 'Teaming', inNav: true },
  { id: 'capability_statement', path: '/capability-statement', label: 'Capability Statement', inFooter: true },
  { id: 'certifications', path: '/certifications', label: 'Certifications', inFooter: true },
  { id: 'about', path: '/about', label: 'About', inNav: true },
  { id: 'careers', path: '/careers', label: 'Careers', inFooter: true },
  { id: 'insights', path: '/insights', label: 'Insights', inNav: true },
  { id: 'learn', path: '/learn', label: 'Learning', inFooter: true, children: [
    { id: 'learn.html', path: '/learn/html', label: 'HTML', inFooter: true },
    { id: 'learn.sql', path: '/learn/sql', label: 'SQL', inFooter: true },
    { id: 'learn.java', path: '/learn/java', label: 'Java', inFooter: true },
    { id: 'learn.design', path: '/learn/design', label: 'Design', inFooter: true },
  ]},
  { id: 'contact', path: '/contact', label: 'Contact', inNav: true },
  { id: 'accessibility', path: '/accessibility', label: 'Accessibility', inFooter: true },
  { id: 'privacy', path: '/privacy', label: 'Privacy', inFooter: true },
  { id: 'terms', path: '/terms', label: 'Terms', inFooter: true },
  { id: 'sitemap', path: '/sitemap', label: 'Sitemap', inFooter: true },
  { id: 'vc.dashboard', path: '/dashboard', label: 'Dashboard', inNav: true },
  { id: 'vc.claims', path: '/claims', label: 'Claims', inNav: true },
  { id: 'vc.benefits', path: '/benefits', label: 'Benefits', inNav: true },
  { id: 'vc.history', path: '/service-history', label: 'Service history', inNav: true },
  { id: 'vc.profile', path: '/profile', label: 'Profile', inNav: true },
  { id: 'track', path: '/track', label: 'Track shipment', inFooter: true },
  {
    id: 'staff',
    path: '/staff',
    label: 'Staff Portal',
    inNav: true,
    roles: ['staff', 'admin'],
    children: [
      {
        id: 'staff.shipments',
        path: '/staff/shipments',
        label: 'Shipments',
        inFooter: true,
        roles: ['staff', 'admin'],
      },
    ],
  },
  { id: 'admin', path: '/admin', label: 'Administration', inNav: true, roles: ['admin'] },
];

export const FLAT = (function walk(nodes, acc = []) {
  for (const n of nodes) {
    acc.push(n);
    if (n.children) walk(n.children, acc);
  }
  return acc;
})(ROUTES);
