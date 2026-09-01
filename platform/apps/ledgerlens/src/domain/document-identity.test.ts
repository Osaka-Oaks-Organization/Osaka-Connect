import { describe, expect, it } from 'vitest';
import {
  composeOcrLineLabel,
  parseDocumentIdentity,
} from './document-identity';

const COMCAST = `
COMCAST
Xfinity Account Statement
Billed to: Jane Q Smith
Account number 8493 12 001
Amount due $142.33
`;

const PAYSTUB = `
U.S. DEPARTMENT OF VETERANS AFFAIRS
Earnings Statement
Employee: John Smith
REGULAR PAY $2,139.20
FEDERAL TAX $143.30
`;

describe('document identity', () => {
  it('pulls vendor, billing name, and title from a utility bill header', () => {
    const id = parseDocumentIdentity({
      text: COMCAST,
      filename: 'Comcast_Bill_Aug.pdf',
    });
    expect(id.vendor).toMatch(/Comcast/i);
    expect(id.billingName).toMatch(/Jane Q Smith/i);
    expect(id.title).toMatch(/Statement/i);
    expect(id.confidence).toBeGreaterThan(0.6);
  });

  it('pulls employer and employee from a paystub header', () => {
    const id = parseDocumentIdentity({ text: PAYSTUB });
    expect(id.vendor).toMatch(/Veterans Affairs/i);
    expect(id.billingName).toBe('John Smith');
    expect(id.title).toMatch(/Earnings Statement/i);
  });

  it('uses Adobe header lines when flattened text is noisy', () => {
    const id = parseDocumentIdentity({
      text: 'REGULAR PAY $2,139.20 DEDUCTIONS $845.98',
      headerLines: ['Duke Energy', 'Electric Bill', 'Bill to: Maya Chen'],
    });
    expect(id.vendor).toMatch(/Duke Energy/i);
    expect(id.billingName).toBe('Maya Chen');
    expect(id.title).toMatch(/Duke Energy/i);
  });

  it('prefixes line labels with vendor', () => {
    expect(composeOcrLineLabel('Net pay', 'VA')).toBe('VA · Net pay');
    expect(composeOcrLineLabel('Paystub amount', 'Comcast')).toBe('Comcast');
    expect(composeOcrLineLabel('Comcast internet', 'Comcast')).toBe('Comcast internet');
  });

  it('reads a flattened OCR blob with no newlines', () => {
    const id = parseDocumentIdentity({
      text: 'COMCAST Xfinity Account Statement Billed to: Jane Q Smith Account number 8493 12 001 Amount due $142.33',
    });
    expect(id.vendor).toMatch(/Comcast/i);
    expect(id.billingName).toMatch(/Jane Q Smith/i);
    expect(id.title).toMatch(/Statement/i);
  });

  it('title-cases ALL CAPS billed-to and last-name-first', () => {
    const caps = parseDocumentIdentity({
      text: 'DUKE ENERGY\nElectric Bill\nBILLED TO: JANE Q SMITH\nAmount due $88.10',
    });
    expect(caps.vendor).toMatch(/Duke Energy/i);
    expect(caps.billingName).toBe('Jane Q Smith');

    const lastFirst = parseDocumentIdentity({
      text: 'Verizon\nWireless Bill\nAccount name: SMITH, MAYA L\nAmount due $60.00',
    });
    expect(lastFirst.billingName).toBe('Maya L Smith');
  });
});
