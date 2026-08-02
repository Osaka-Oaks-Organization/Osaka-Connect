/**
 * Entity layer — individual / joint / business.
 * One selected entity_id scopes every credit, banking, and tax screen.
 */

export type EntityType = 'individual' | 'joint' | 'business';

export type DomainCode = 'credit' | 'banking' | 'tax';

export type BusinessForm =
  | 'sole_proprietorship'
  | 'single_member_llc'
  | 'multi_member_llc'
  | 'partnership'
  | 's_corporation'
  | 'c_corporation'
  | 'nonprofit'
  | 'trust'
  | 'estate';

export type LedgerEntity = {
  id: string;
  entityKey: string;
  entityType: EntityType;
  displayName: string;
  shortLabel?: string;
  subtitle: string;
  domains: DomainCode[];
  businessForm?: BusinessForm;
  filingStatus?: string;
  sortOrder: number;
  isActive: boolean;
};

export type DomainMeta = {
  code: DomainCode;
  keyCode: string;
  title: string;
  description: string;
  href: string;
};

export const DOMAIN_META: Record<DomainCode, DomainMeta> = {
  credit: {
    code: 'credit',
    keyCode: 'CRD',
    title: 'Credit reports',
    description: 'Tradelines, payment history, inquiries, disputes',
    href: '/workspace/credit',
  },
  banking: {
    code: 'banking',
    keyCode: 'BNK',
    title: 'Bank statements',
    description: 'Accounts, transactions, reconciliation',
    href: '/workspace/documents',
  },
  tax: {
    code: 'tax',
    keyCode: 'TAX',
    title: 'Tax records',
    description: 'Returns, forms, payments, notices',
    href: '/workspace/tax',
  },
};

/** Which domains apply to each entity type. */
export const ENTITY_DOMAIN_RULES: Record<EntityType, DomainCode[]> = {
  individual: ['credit', 'banking', 'tax'],
  joint: ['credit', 'banking', 'tax'],
  /** Consumer FCRA files are personal — business starts with banking + tax. */
  business: ['banking', 'tax'],
};

export const SEED_ENTITIES: LedgerEntity[] = [
  {
    id: 'e1',
    entityKey: 'IND-0001',
    entityType: 'individual',
    displayName: 'Personal',
    subtitle: 'Individual filer',
    domains: ENTITY_DOMAIN_RULES.individual,
    sortOrder: 0,
    isActive: true,
  },
  {
    id: 'e2',
    entityKey: 'JNT-0001',
    entityType: 'joint',
    displayName: 'Household',
    subtitle: 'Married filing jointly · 2 parties',
    domains: ENTITY_DOMAIN_RULES.joint,
    filingStatus: 'mfj',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'e3',
    entityKey: 'BIZ-0001',
    entityType: 'business',
    displayName: 'Osaka Oaks LLC',
    subtitle: 'Single-member LLC · TX',
    domains: ENTITY_DOMAIN_RULES.business,
    businessForm: 'single_member_llc',
    sortOrder: 2,
    isActive: true,
  },
];

export type DrillRecord = {
  key: string;
  title: string;
  sub: string;
  meta: string;
  tag: { text: string; tone: 'ok' | 'warn' | 'bad' };
};

export type DrillItem = {
  key: string;
  title: string;
  sub: string;
  val: string;
  neg?: boolean;
  fields: Record<string, string>;
};

/** Demo catalog until Neon entity tables are wired. */
export const DEMO_RECORDS: Record<string, DrillRecord[]> = {
  'e1:credit': [
    {
      key: 'EXP-2026-07',
      title: 'Experian consumer disclosure',
      sub: 'Pulled Jul 12, 2026',
      meta: '14 tradelines',
      tag: { text: '2 need review', tone: 'warn' },
    },
    {
      key: 'TU-2026-07',
      title: 'TransUnion consumer disclosure',
      sub: 'Pulled Jul 12, 2026',
      meta: '13 tradelines',
      tag: { text: 'reconciled', tone: 'ok' },
    },
  ],
  'e1:banking': [
    {
      key: 'CHK-2026-07',
      title: 'Checking ••••4821',
      sub: 'Jul 1 – Jul 31, 2026',
      meta: '47 transactions',
      tag: { text: 'balanced', tone: 'ok' },
    },
    {
      key: 'CHK-2026-06',
      title: 'Checking ••••4821',
      sub: 'Jun 1 – Jun 30, 2026',
      meta: '52 transactions',
      tag: { text: 'balanced', tone: 'ok' },
    },
  ],
  'e1:tax': [
    {
      key: '1040-2025',
      title: 'Form 1040',
      sub: 'Tax year 2025',
      meta: 'Filed Apr 9, 2026',
      tag: { text: 'accepted', tone: 'ok' },
    },
  ],
  'e2:credit': [
    {
      key: 'EXP-2026-07-A',
      title: 'Experian — party A',
      sub: 'Pulled Jul 12, 2026',
      meta: '14 tradelines',
      tag: { text: '2 need review', tone: 'warn' },
    },
    {
      key: 'EXP-2026-07-B',
      title: 'Experian — party B',
      sub: 'Pulled Jul 12, 2026',
      meta: '9 tradelines',
      tag: { text: 'reconciled', tone: 'ok' },
    },
  ],
  'e2:banking': [
    {
      key: 'JCHK-2026-07',
      title: 'Joint checking ••••7702',
      sub: 'Jul 1 – Jul 31, 2026',
      meta: '88 transactions',
      tag: { text: 'balanced', tone: 'ok' },
    },
  ],
  'e2:tax': [
    {
      key: '1040-2025-MFJ',
      title: 'Form 1040 (MFJ)',
      sub: 'Tax year 2025',
      meta: 'Filed Apr 9, 2026',
      tag: { text: 'accepted', tone: 'ok' },
    },
  ],
  'e3:banking': [
    {
      key: 'BCHK-2026-07',
      title: 'Business checking ••••5990',
      sub: 'Jul 1 – Jul 31, 2026',
      meta: '31 transactions',
      tag: { text: 'off by $18.40', tone: 'bad' },
    },
  ],
  'e3:tax': [
    {
      key: 'SCHC-2025',
      title: 'Schedule C',
      sub: 'Tax year 2025',
      meta: 'Filed Apr 9, 2026',
      tag: { text: 'accepted', tone: 'ok' },
    },
    {
      key: '941-2026Q2',
      title: 'Form 941',
      sub: 'Q2 2026',
      meta: 'Due Jul 31, 2026',
      tag: { text: 'not filed', tone: 'warn' },
    },
  ],
};

export const DEMO_ITEMS: Record<string, DrillItem[]> = {
  'EXP-2026-07': [
    {
      key: 'TL-0007',
      title: 'NAVY FEDERAL CU',
      sub: 'Auto loan · opened May 2022',
      val: '$41,259.08',
      fields: {
        Account: '••••5990',
        Type: 'Auto loan',
        Responsibility: 'Individual',
        Status: 'Open · current',
        'Date opened': '2022-05-14',
        DOFD: '—',
        Balance: '$41,259.08',
        'Monthly payment': '$684.25',
        Source: 'p.8 · conf 0.97',
      },
    },
    {
      key: 'TL-0011',
      title: 'CAPITAL ONE',
      sub: 'Credit card · 30 days late Mar 2026',
      val: '$2,140.00',
      neg: true,
      fields: {
        Account: '••••3318',
        Type: 'Credit card',
        Responsibility: 'Individual',
        Status: 'Open · 30 days late',
        'Date opened': '2019-11-02',
        DOFD: '2026-03-01',
        Balance: '$2,140.00',
        'Credit limit': '$4,500.00',
        Utilization: '47.6%',
        Source: 'p.11 · conf 0.91',
      },
    },
  ],
  'CHK-2026-07': [
    {
      key: 'TXN-0014',
      title: 'ACH DEBIT ABC UTIL PAYMENT',
      sub: 'Posted Jul 18',
      val: '−$184.21',
      neg: true,
      fields: {
        'Posted date': '2026-07-18',
        'Transaction date': '2026-07-17',
        Direction: 'Debit',
        Amount: '$184.21',
        Type: 'ACH debit',
        'Running balance': '$4,281.17',
        Reference: '071726',
        Source: 'p.2 · conf 0.96',
      },
    },
    {
      key: 'TXN-0015',
      title: 'DIRECT DEP PAYROLL',
      sub: 'Posted Jul 19',
      val: '$3,412.88',
      fields: {
        'Posted date': '2026-07-19',
        Direction: 'Credit',
        Amount: '$3,412.88',
        Type: 'Payroll deposit',
        'Running balance': '$7,694.05',
        Source: 'p.2 · conf 0.99',
      },
    },
  ],
  'BCHK-2026-07': [
    {
      key: 'TXN-0031',
      title: 'ADOBE SUBSCRIPTION',
      sub: 'Posted Jul 8 · missing receipt',
      val: '−$59.99',
      neg: true,
      fields: {
        'Posted date': '2026-07-08',
        Direction: 'Debit',
        Amount: '$59.99',
        'Expense category': 'Software',
        'Business use': '100%',
        Receipt: 'Not attached',
        Source: 'p.1 · conf 0.94',
      },
    },
  ],
};

export function recordsFor(entityId: string, domain: DomainCode): DrillRecord[] {
  return DEMO_RECORDS[`${entityId}:${domain}`] ?? [];
}

export function itemsFor(recordKey: string): DrillItem[] {
  return DEMO_ITEMS[recordKey] ?? [];
}

export function maskAccountNumber(value: string): string {
  const digits = value.replace(/\D/g, '');
  return digits.length > 4 ? `•••• ${digits.slice(-4)}` : value;
}
