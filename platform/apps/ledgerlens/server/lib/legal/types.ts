export interface Authority {
  id: string;
  citation: string;
  heading: string;
  text: string;
  jurisdiction: string;
  authority_type: string;
  source_url: string;
  source_system: string;
  verbatim: boolean;
  effective_from?: string;
  popular_name?: string;
}

export interface AuthorityCorpus {
  corpus_version: string;
  pins: {
    [key: string]: {
      source: string;
      note: string;
      release_point?: string;
      as_of?: string;
      url: string;
    };
  };
  authorities: Authority[];
}

export interface Fact {
  key: string;
  label: string;
  asserted: boolean;
  evidence_prompt?: string;
}

export interface Finding {
  rule_code: string;
  tradeline_id: string;
  headline: string;
  computed: Record<string, any>;
  authority_ids: string[];
  missing_facts: Fact[];
  evidence_needed: string[];
  letter_eligible: boolean;
  severity: 'info' | 'review' | 'actionable';
}

export interface Rule {
  code: string;
  topic: string;
  authority_ids: string[];
  required_facts: Fact[];
  evaluate: (tradeline: Tradeline, today: Date) => Record<string, any> | null;
  headline: (computed: Record<string, any>) => string;
  evidence: string[];
  rule_version: string;
  reviewed_by_counsel: boolean;
}

export interface Tradeline {
  id: string;
  creditor?: string;
  account_mask?: string;
  record_type?: string;
  balance?: number;
  credit_limit?: number;
  dofd?: Date;
  date_opened?: Date;
  last_activity?: Date;
  filed_on?: Date;
  is_derogatory?: boolean;
  status?: string;
  bureau_values?: {
    [bureau: string]: {
      balance?: number;
      date_opened?: Date;
      dofd?: Date;
      status?: string;
    };
  };
}

export interface Explanation {
  version: string;
  plain: string;
  when_it_matters: string;
}

export interface ExplainedAuthority {
  citation: string;
  heading: string;
  plain?: string;
  when_it_matters?: string;
  explanation_version?: string;
  verbatim_text?: string;
  source_url: string;
  content_hash: string;
}
