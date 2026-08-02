/**
 * IRS Form W-2: Wage and Tax Statement
 * Tax Year 2026
 * 
 * Official Form: https://www.irs.gov/pub/irs-pdf/fw2.pdf
 * Instructions: https://www.irs.gov/pub/irs-pdf/iw2w3.pdf
 * MeF Schema: ReturnDataW2.xsd
 */

export interface W2FormDefinition {
  formNumber: string;
  formName: string;
  taxYear: number;
  revision?: string;
  
  aliases: string[];
  identifyingText: string[];
  
  fields: W2FieldDefinition[];
  
  expectedPages: number;
  mefSchema: string;
}

export interface W2FieldDefinition {
  fieldName: string;
  boxNumber?: string;
  boxLabel: string;
  
  valueType: 'money' | 'text' | 'ssn' | 'ein' | 'state_code' | 'code';
  
  // Expected location on page (normalized 0-1 coordinates)
  expectedRegion?: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  
  required: boolean;
  
  // Validation rules
  minValue?: number;
  maxValue?: number;
  pattern?: RegExp;
  
  // IRS MeF XML element name
  mefElement: string;
  
  // Related fields for cross-validation
  relatedFields?: string[];
  
  // Common OCR errors to handle
  ocrSubstitutions?: Record<string, string>;
}

export const W2_2026: W2FormDefinition = {
  formNumber: 'W-2',
  formName: 'Wage and Tax Statement',
  taxYear: 2026,
  revision: 'Rev. 2026',
  
  aliases: [
    'Form W-2',
    'W2',
    'Wage and Tax Statement',
    'W-2 Wage and Tax Statement'
  ],
  
  identifyingText: [
    'Wage and Tax Statement',
    'Form W-2',
    'Copy B—To Be Filed With Employee\'s FEDERAL Tax Return',
    'Department of the Treasury—Internal Revenue Service',
    'OMB No. 1545-0008'
  ],
  
  expectedPages: 1,
  mefSchema: 'ReturnDataW2.xsd',
  
  fields: [
    // Box a: Employee's Social Security Number
    {
      fieldName: 'employeeSSN',
      boxNumber: 'a',
      boxLabel: 'Employee\'s social security number',
      valueType: 'ssn',
      required: true,
      pattern: /^\d{3}-\d{2}-\d{4}$/,
      mefElement: 'SSN',
      expectedRegion: { x: 0.05, y: 0.12, width: 0.25, height: 0.04 },
      ocrSubstitutions: {
        'O': '0',
        'l': '1',
        'I': '1',
        'S': '5',
        'B': '8'
      }
    },
    
    // Box b: Employer Identification Number (EIN)
    {
      fieldName: 'employerEIN',
      boxNumber: 'b',
      boxLabel: 'Employer identification number (EIN)',
      valueType: 'ein',
      required: true,
      pattern: /^\d{2}-\d{7}$/,
      mefElement: 'EmployerEIN',
      expectedRegion: { x: 0.35, y: 0.12, width: 0.25, height: 0.04 }
    },
    
    // Box c: Employer's name, address, and ZIP code
    {
      fieldName: 'employerName',
      boxNumber: 'c',
      boxLabel: 'Employer\'s name',
      valueType: 'text',
      required: true,
      mefElement: 'EmployerName',
      expectedRegion: { x: 0.05, y: 0.18, width: 0.55, height: 0.10 }
    },
    
    // Box d: Control number
    {
      fieldName: 'controlNumber',
      boxNumber: 'd',
      boxLabel: 'Control number',
      valueType: 'text',
      required: false,
      mefElement: 'ControlNumber',
      expectedRegion: { x: 0.65, y: 0.12, width: 0.30, height: 0.04 }
    },
    
    // Box e: Employee's name
    {
      fieldName: 'employeeName',
      boxNumber: 'e',
      boxLabel: 'Employee\'s first name and initial, Last name, Suff.',
      valueType: 'text',
      required: true,
      mefElement: 'EmployeeName',
      expectedRegion: { x: 0.05, y: 0.30, width: 0.55, height: 0.06 }
    },
    
    // Box f: Employee's address and ZIP code
    {
      fieldName: 'employeeAddress',
      boxNumber: 'f',
      boxLabel: 'Employee\'s address and ZIP code',
      valueType: 'text',
      required: true,
      mefElement: 'EmployeeAddress',
      expectedRegion: { x: 0.05, y: 0.37, width: 0.55, height: 0.10 }
    },
    
    // Box 1: Wages, tips, other compensation
    {
      fieldName: 'wagesTipsOtherCompensation',
      boxNumber: '1',
      boxLabel: 'Wages, tips, other compensation',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'WagesAmt',
      expectedRegion: { x: 0.05, y: 0.50, width: 0.20, height: 0.06 },
      relatedFields: ['socialSecurityWages', 'medicareWagesAndTips']
    },
    
    // Box 2: Federal income tax withheld
    {
      fieldName: 'federalIncomeTaxWithheld',
      boxNumber: '2',
      boxLabel: 'Federal income tax withheld',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'FederalIncomeTaxWithheldAmt',
      expectedRegion: { x: 0.27, y: 0.50, width: 0.20, height: 0.06 }
    },
    
    // Box 3: Social security wages
    {
      fieldName: 'socialSecurityWages',
      boxNumber: '3',
      boxLabel: 'Social security wages',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'SocialSecurityWagesAmt',
      expectedRegion: { x: 0.49, y: 0.50, width: 0.20, height: 0.06 },
      relatedFields: ['wagesTipsOtherCompensation']
    },
    
    // Box 4: Social security tax withheld
    {
      fieldName: 'socialSecurityTaxWithheld',
      boxNumber: '4',
      boxLabel: 'Social security tax withheld',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'SocialSecurityTaxWithheldAmt',
      expectedRegion: { x: 0.71, y: 0.50, width: 0.20, height: 0.06 }
    },
    
    // Box 5: Medicare wages and tips
    {
      fieldName: 'medicareWagesAndTips',
      boxNumber: '5',
      boxLabel: 'Medicare wages and tips',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'MedicareWagesAndTipsAmt',
      expectedRegion: { x: 0.05, y: 0.58, width: 0.20, height: 0.06 },
      relatedFields: ['wagesTipsOtherCompensation']
    },
    
    // Box 6: Medicare tax withheld
    {
      fieldName: 'medicareTaxWithheld',
      boxNumber: '6',
      boxLabel: 'Medicare tax withheld',
      valueType: 'money',
      required: true,
      minValue: 0,
      mefElement: 'MedicareTaxWithheldAmt',
      expectedRegion: { x: 0.27, y: 0.58, width: 0.20, height: 0.06 }
    },
    
    // Box 7: Social security tips
    {
      fieldName: 'socialSecurityTips',
      boxNumber: '7',
      boxLabel: 'Social security tips',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'SocialSecurityTipsAmt',
      expectedRegion: { x: 0.49, y: 0.58, width: 0.20, height: 0.06 }
    },
    
    // Box 8: Allocated tips
    {
      fieldName: 'allocatedTips',
      boxNumber: '8',
      boxLabel: 'Allocated tips',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'AllocatedTipsAmt',
      expectedRegion: { x: 0.71, y: 0.58, width: 0.20, height: 0.06 }
    },
    
    // Box 10: Dependent care benefits
    {
      fieldName: 'dependentCareBenefits',
      boxNumber: '10',
      boxLabel: 'Dependent care benefits',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'DependentCareBenefitsAmt',
      expectedRegion: { x: 0.27, y: 0.66, width: 0.20, height: 0.06 }
    },
    
    // Box 11: Nonqualified plans
    {
      fieldName: 'nonqualifiedPlans',
      boxNumber: '11',
      boxLabel: 'Nonqualified plans',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'NonqualifiedPlansAmt',
      expectedRegion: { x: 0.49, y: 0.66, width: 0.20, height: 0.06 }
    },
    
    // Box 12: Codes (a-d, multiple entries)
    {
      fieldName: 'box12Codes',
      boxNumber: '12',
      boxLabel: 'See instructions for box 12',
      valueType: 'code',
      required: false,
      mefElement: 'EmployerInfoGrp',
      expectedRegion: { x: 0.05, y: 0.74, width: 0.42, height: 0.12 }
    },
    
    // Box 13: Statutory employee, Retirement plan, Third-party sick pay
    {
      fieldName: 'statutoryEmployee',
      boxNumber: '13',
      boxLabel: 'Statutory employee',
      valueType: 'text',
      required: false,
      mefElement: 'StatutoryEmployeeInd',
      expectedRegion: { x: 0.49, y: 0.74, width: 0.42, height: 0.04 }
    },
    
    // Box 14: Other
    {
      fieldName: 'otherInfo',
      boxNumber: '14',
      boxLabel: 'Other',
      valueType: 'text',
      required: false,
      mefElement: 'OtherDeductionsBenefitsGrp',
      expectedRegion: { x: 0.05, y: 0.87, width: 0.86, height: 0.06 }
    },
    
    // Box 15: State, Employer's state ID number
    {
      fieldName: 'state',
      boxNumber: '15',
      boxLabel: 'State',
      valueType: 'state_code',
      required: false,
      mefElement: 'StateAbbreviationCd',
      expectedRegion: { x: 0.05, y: 0.94, width: 0.10, height: 0.04 }
    },
    
    // Box 16: State wages, tips, etc.
    {
      fieldName: 'stateWages',
      boxNumber: '16',
      boxLabel: 'State wages, tips, etc.',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'StateWagesAmt',
      expectedRegion: { x: 0.27, y: 0.94, width: 0.20, height: 0.04 }
    },
    
    // Box 17: State income tax
    {
      fieldName: 'stateIncomeTax',
      boxNumber: '17',
      boxLabel: 'State income tax',
      valueType: 'money',
      required: false,
      minValue: 0,
      mefElement: 'StateIncomeTaxAmt',
      expectedRegion: { x: 0.49, y: 0.94, width: 0.20, height: 0.04 }
    }
  ]
};

/**
 * Business rules for W-2 validation
 */
export const W2_BUSINESS_RULES = [
  {
    code: 'W2_BOX3_MAX',
    message: 'Social Security wages (Box 3) cannot exceed total wages (Box 1)',
    validate: (data: Record<string, any>) => {
      const box1 = parseFloat(data.wagesTipsOtherCompensation || '0');
      const box3 = parseFloat(data.socialSecurityWages || '0');
      return box3 <= box1 + 0.01; // Allow small rounding
    }
  },
  {
    code: 'W2_BOX5_MAX',
    message: 'Medicare wages (Box 5) cannot exceed total wages (Box 1)',
    validate: (data: Record<string, any>) => {
      const box1 = parseFloat(data.wagesTipsOtherCompensation || '0');
      const box5 = parseFloat(data.medicareWagesAndTips || '0');
      return box5 <= box1 + 0.01;
    }
  },
  {
    code: 'W2_BOX2_REASONABLE',
    message: 'Federal tax withheld (Box 2) exceeds 37% maximum rate',
    validate: (data: Record<string, any>) => {
      const box1 = parseFloat(data.wagesTipsOtherCompensation || '0');
      const box2 = parseFloat(data.federalIncomeTaxWithheld || '0');
      return box2 <= box1 * 0.40; // Allow slightly above max rate
    }
  },
  {
    code: 'W2_BOX4_CALCULATION',
    message: 'Social Security tax (Box 4) does not match 6.2% of wages (Box 3)',
    validate: (data: Record<string, any>) => {
      const box3 = parseFloat(data.socialSecurityWages || '0');
      const box4 = parseFloat(data.socialSecurityTaxWithheld || '0');
      const expected = Math.min(box3, 168600) * 0.062; // 2026 wage base limit
      return Math.abs(box4 - expected) <= 1.00; // $1 tolerance
    }
  },
  {
    code: 'W2_BOX6_CALCULATION',
    message: 'Medicare tax (Box 6) does not match 1.45% of wages (Box 5)',
    validate: (data: Record<string, any>) => {
      const box5 = parseFloat(data.medicareWagesAndTips || '0');
      const box6 = parseFloat(data.medicareTaxWithheld || '0');
      const expected = box5 * 0.0145;
      return Math.abs(box6 - expected) <= 1.00;
    }
  }
];
