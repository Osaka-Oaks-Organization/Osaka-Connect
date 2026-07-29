import { z } from 'zod';

export interface VAOAuthConfig {
  baseUrl: string;
  clientId: string;
  clientSecret: string;
  scopes: string[];
  tokenEndpoint?: string;
}

export interface VAApiKeyConfig {
  baseUrl: string;
  apiKey: string;
}

export interface VARequestContext {
  personId: string;
  assuranceLevel?: 'high' | 'very_high';
  veteranIcn?: string;
}

export const BenefitsClaimSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z.object({
    claimType: z.string(),
    claimDate: z.string(),
    status: z.string(),
    phase: z.number().optional(),
    updatedAt: z.string(),
  }),
});

export type BenefitsClaim = z.infer<typeof BenefitsClaimSchema>;

export const DirectDepositSchema = z.object({
  accountNumber: z.string(),
  accountType: z.enum(['Checking', 'Savings']),
  financialInstitutionName: z.string(),
  financialInstitutionRoutingNumber: z.string(),
});

export type DirectDeposit = z.infer<typeof DirectDepositSchema>;

export const VALetterSchema = z.object({
  letterType: z.string(),
  name: z.string(),
  description: z.string(),
});

export type VALetter = z.infer<typeof VALetterSchema>;

export const AppealStatusSchema = z.object({
  id: z.string(),
  type: z.string(),
  attributes: z.object({
    status: z.string(),
    type: z.string(),
    updatedAt: z.string(),
    events: z.array(z.object({
      type: z.string(),
      date: z.string(),
    })),
  }),
});

export type AppealStatus = z.infer<typeof AppealStatusSchema>;

export const ServiceHistorySchema = z.object({
  serviceHistory: z.array(z.object({
    branchOfService: z.string(),
    beginDate: z.string(),
    endDate: z.string().optional(),
    dischargeType: z.string().optional(),
  })),
});

export type ServiceHistory = z.infer<typeof ServiceHistorySchema>;

export const VAFormSchema = z.object({
  id: z.string(),
  attributes: z.object({
    formName: z.string(),
    url: z.string(),
    title: z.string(),
    firstIssuedOn: z.string().optional(),
    lastRevisionOn: z.string().optional(),
  }),
});

export type VAForm = z.infer<typeof VAFormSchema>;
