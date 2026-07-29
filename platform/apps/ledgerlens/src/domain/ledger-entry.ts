export interface LedgerEntry {
  entry_id: string;
  person_id: string;
  entry_type: 'va_deposit' | 'va_letter' | 'va_claim' | 'manual';
  amount?: number;
  currency: string;
  description: string;
  source_reference?: string;
  created_at: Date;
  updated_at: Date;
  metadata: Record<string, unknown>;
}

export interface CreateLedgerEntryInput {
  person_id: string;
  entry_type: LedgerEntry['entry_type'];
  amount?: number;
  currency: string;
  description: string;
  source_reference?: string;
  metadata?: Record<string, unknown>;
}

export interface LedgerRepository {
  createEntry(input: CreateLedgerEntryInput): Promise<LedgerEntry>;
  getEntriesByPerson(personId: string): Promise<LedgerEntry[]>;
  getEntryById(entryId: string): Promise<LedgerEntry | null>;
}
