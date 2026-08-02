import { describe, it, expect } from 'vitest';
import { evaluate, authorityStore } from '../legal-engine';
import { generateDisputeLetter, LetterGateError } from '../letter-generator';
import type { Tradeline } from '../types';

describe('Legal Engine', () => {
  describe('FCRA_OBSOLETE_COLLECTION', () => {
    it('should detect obsolete collection accounts', () => {
      const tradeline: Tradeline = {
        id: 'test_1',
        creditor: 'Portfolio Recovery',
        account_mask: '1234',
        is_derogatory: true,
        dofd: new Date('2017-01-01'),
        balance: 1000
      };

      const findings = evaluate([tradeline], {
        test_1: { dofd_correct: true }
      });

      expect(findings).toHaveLength(1);
      expect(findings[0].rule_code).toBe('FCRA_OBSOLETE_COLLECTION');
      expect(findings[0].computed.elapsed).toBe(true);
      expect(findings[0].letter_eligible).toBe(true);
      expect(findings[0].severity).toBe('actionable');
    });

    it('should not be letter-eligible without assertions', () => {
      const tradeline: Tradeline = {
        id: 'test_2',
        is_derogatory: true,
        dofd: new Date('2017-01-01')
      };

      const findings = evaluate([tradeline], {});

      expect(findings[0].letter_eligible).toBe(false);
      expect(findings[0].missing_facts).toHaveLength(1);
      expect(findings[0].missing_facts[0].key).toBe('dofd_correct');
    });
  });

  describe('FCRA_POSSIBLE_REAGING', () => {
    it('should detect re-aging when DOFD is after last activity', () => {
      const tradeline: Tradeline = {
        id: 'test_3',
        creditor: 'Test Creditor',
        is_derogatory: true,
        dofd: new Date('2020-03-01'),
        last_activity: new Date('2020-01-01')
      };

      const findings = evaluate([tradeline], {
        test_3: {
          account_is_mine: true,
          actual_dofd: '2019-12-15'
        }
      });

      const reagingFinding = findings.find(f => f.rule_code === 'FCRA_POSSIBLE_REAGING');
      expect(reagingFinding).toBeDefined();
      expect(reagingFinding?.computed.gap_days).toBeGreaterThan(0);
      expect(reagingFinding?.letter_eligible).toBe(true);
    });
  });

  describe('EDU_UTILIZATION', () => {
    it('should calculate utilization percentage', () => {
      const tradeline: Tradeline = {
        id: 'test_4',
        balance: 800,
        credit_limit: 1000
      };

      const findings = evaluate([tradeline], {});

      const utilizationFinding = findings.find(f => f.rule_code === 'EDU_UTILIZATION');
      expect(utilizationFinding).toBeDefined();
      expect(utilizationFinding?.computed.utilization_pct).toBe(80);
      expect(utilizationFinding?.letter_eligible).toBe(false);
      expect(utilizationFinding?.severity).toBe('info');
    });

    it('should not trigger for low utilization', () => {
      const tradeline: Tradeline = {
        id: 'test_5',
        balance: 200,
        credit_limit: 1000
      };

      const findings = evaluate([tradeline], {});

      const utilizationFinding = findings.find(f => f.rule_code === 'EDU_UTILIZATION');
      expect(utilizationFinding).toBeUndefined();
    });
  });

  describe('Authority Store', () => {
    it('should retrieve authorities by ID', () => {
      const auth = authorityStore.get('usc-15-1681c-a-4');
      expect(auth.citation).toBe('15 U.S.C. § 1681c(a)(4)');
      expect(auth.verbatim).toBe(true);
    });

    it('should compute content hash', () => {
      const auth = authorityStore.get('usc-15-1681c-a-4');
      const hash = authorityStore.contentHash(auth);
      expect(hash).toHaveLength(16);
    });
  });
});

describe('Letter Generator', () => {
  describe('Safety Gates', () => {
    it('should block letters with banned phrases', () => {
      expect(() => {
        generateDisputeLetter({
          consumer_name: 'Test User',
          consumer_address: '123 Test St',
          consumer_city_state_zip: 'Test City, TX 12345',
          recipient_key: 'experian',
          items: [
            {
              creditor: 'Test Creditor',
              account_mask: '1234',
              field_disputed: 'balance',
              reported_value: '1000',
              factual_basis: 'They violated federal law',
              citations: ['15 U.S.C. § 1681i'],
              evidence: []
            }
          ]
        });
      }).toThrow(LetterGateError);
    });

    it('should block letters without factual basis', () => {
      expect(() => {
        generateDisputeLetter({
          consumer_name: 'Test User',
          consumer_address: '123 Test St',
          consumer_city_state_zip: 'Test City, TX 12345',
          recipient_key: 'experian',
          items: [
            {
              creditor: 'Test Creditor',
              account_mask: '1234',
              field_disputed: 'balance',
              reported_value: '1000',
              factual_basis: '',
              citations: ['15 U.S.C. § 1681i'],
              evidence: []
            }
          ]
        });
      }).toThrow(LetterGateError);
    });

    it('should block letters without citations', () => {
      expect(() => {
        generateDisputeLetter({
          consumer_name: 'Test User',
          consumer_address: '123 Test St',
          consumer_city_state_zip: 'Test City, TX 12345',
          recipient_key: 'experian',
          items: [
            {
              creditor: 'Test Creditor',
              account_mask: '1234',
              field_disputed: 'balance',
              reported_value: '1000',
              factual_basis: 'I reviewed my records and this is incorrect',
              citations: [],
              evidence: []
            }
          ]
        });
      }).toThrow(LetterGateError);
    });

    it('should generate valid letter with proper inputs', () => {
      const letter = generateDisputeLetter({
        consumer_name: 'John Doe',
        consumer_address: '123 Main Street',
        consumer_city_state_zip: 'Austin, TX 78701',
        recipient_key: 'experian',
        report_number: 'ABC123',
        items: [
          {
            creditor: 'Test Creditor',
            account_mask: '1234',
            field_disputed: 'Date of first delinquency',
            reported_value: '2018-01-15',
            user_stated_value: '2017-11-01',
            factual_basis: 'I have reviewed my bank statements and the last payment was made on November 30, 2017.',
            citations: ['15 U.S.C. § 1681c(a)(4)'],
            evidence: ['Bank statements November-December 2017']
          }
        ],
        enclosures: ['Copy of credit report', 'Bank statements']
      });

      expect(letter).toContain('John Doe');
      expect(letter).toContain('Experian');
      expect(letter).toContain('Test Creditor');
      expect(letter).toContain('15 U.S.C. § 1681c(a)(4)');
      expect(letter).toContain('Bank statements November-December 2017');
      expect(letter).not.toContain('violated');
      expect(letter).not.toContain('must delete');
    });
  });
});
