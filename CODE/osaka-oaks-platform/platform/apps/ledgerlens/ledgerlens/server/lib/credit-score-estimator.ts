/**
 * Credit Score Estimator
 * 
 * Educational credit health score based on publicly available FICO factor weights.
 * 
 * NOT A REAL FICO SCORE - This is an educational estimate only.
 * 
 * Based on FICO's published category weights:
 * - Payment history: 35%
 * - Amounts owed (utilization): 30%
 * - Length of credit history: 15%
 * - New credit: 10%
 * - Credit mix: 10%
 */

import { Tradeline, CreditInquiry, PublicRecord } from './parsers/credit-report-parser';

export interface CreditProfileMetrics {
  // Accounts
  totalAccounts: number;
  openAccounts: number;
  closedAccounts: number;
  
  // Utilization
  revolvingBalance: number;
  revolvingLimit: number;
  utilizationOverall: number;
  highestCardUtilization: number;
  
  // Payment history
  onTimePaymentRatio?: number;
  late30Count: number;
  late60Count: number;
  late90PlusCount: number;
  
  // Derogatory
  collectionCount: number;
  chargeOffCount: number;
  bankruptcyCount: number;
  publicRecordCount: number;
  
  // Age
  oldestAccountAgeMonths: number;
  averageAccountAgeMonths: number;
  
  // Inquiries
  hardInquiries6Months: number;
  hardInquiries12Months: number;
  
  // Mix
  installmentAccounts: number;
  revolvingAccounts: number;
  mortgageAccounts: number;
  
  // Completeness
  reportCompleteness: number;
}

export interface CategoryScore {
  category: string;
  weight: number;
  score: number; // 0-100
  rating: 'excellent' | 'good' | 'fair' | 'poor' | 'needs_attention';
  description: string;
  factors: string[];
}

export interface CreditScoreEstimate {
  estimatedRange: [number, number]; // e.g. [660, 700]
  midpoint: number;
  confidence: 'high' | 'moderate' | 'low';
  rating: 'excellent' | 'very_good' | 'good' | 'fair' | 'poor';
  categoryScores: CategoryScore[];
  metrics: CreditProfileMetrics;
  recommendations: string[];
  disclaimer: string;
}

export class CreditScoreEstimator {
  /**
   * Calculate educational credit score estimate
   */
  static estimate(
    tradelines: Tradeline[],
    inquiries: CreditInquiry[],
    publicRecords: PublicRecord[]
  ): CreditScoreEstimate {
    const metrics = this.calculateMetrics(tradelines, inquiries, publicRecords);
    const categoryScores = this.scorecategories(metrics);
    
    // Weighted score (300-850 scale)
    let weightedScore = 0;
    for (const cat of categoryScores) {
      weightedScore += (cat.score / 100) * cat.weight * 550; // 550 = 850-300
    }
    const midpoint = Math.round(300 + weightedScore);
    
    // Add uncertainty range based on completeness
    const uncertainty = Math.round((1 - metrics.reportCompleteness) * 40);
    const estimatedRange: [number, number] = [
      Math.max(300, midpoint - uncertainty),
      Math.min(850, midpoint + uncertainty),
    ];
    
    // Determine confidence
    const confidence = metrics.reportCompleteness > 0.9 ? 'high' :
                      metrics.reportCompleteness > 0.7 ? 'moderate' : 'low';
    
    // Overall rating
    const rating = this.getRating(midpoint);
    
    // Generate recommendations
    const recommendations = this.generateRecommendations(categoryScores, metrics);
    
    return {
      estimatedRange,
      midpoint,
      confidence,
      rating,
      categoryScores,
      metrics,
      recommendations,
      disclaimer: 'This is an educational estimate based on FICO's published factor weights. It is not an official FICO Score or lender score. Actual scores may vary significantly based on scoring model, bureau data, and your complete credit profile.',
    };
  }
  
  /**
   * Calculate what-if scenarios
   */
  static whatIf(
    current: CreditScoreEstimate,
    scenario: {
      payOffAccount?: string; // tradeline ID
      reduceBalanceTo?: { accountId: string; newBalance: number };
      removeInquiries?: number;
      markAccountPaid?: string;
    },
    tradelines: Tradeline[],
    inquiries: CreditInquiry[],
    publicRecords: PublicRecord[]
  ): CreditScoreEstimate {
    // Clone tradelines for modification
    const modifiedTradelines = JSON.parse(JSON.stringify(tradelines)) as Tradeline[];
    let modifiedInquiries = [...inquiries];
    
    // Apply scenario
    if (scenario.payOffAccount) {
      const account = modifiedTradelines.find(t => t.id === scenario.payOffAccount);
      if (account) {
        account.balance = 0;
        account.accountStatus = 'paid';
      }
    }
    
    if (scenario.reduceBalanceTo) {
      const account = modifiedTradelines.find(t => t.id === scenario.reduceBalanceTo!.accountId);
      if (account) {
        account.balance = scenario.reduceBalanceTo.newBalance;
      }
    }
    
    if (scenario.removeInquiries) {
      modifiedInquiries = inquiries.slice(scenario.removeInquiries);
    }
    
    if (scenario.markAccountPaid) {
      const account = modifiedTradelines.find(t => t.id === scenario.markAccountPaid);
      if (account) {
        account.accountStatus = 'paid';
        account.balance = 0;
      }
    }
    
    // Recalculate score
    return this.estimate(modifiedTradelines, modifiedInquiries, publicRecords);
  }
  
  private static calculateMetrics(
    tradelines: Tradeline[],
    inquiries: CreditInquiry[],
    publicRecords: PublicRecord[]
  ): CreditProfileMetrics {
    const openAccounts = tradelines.filter(t => t.accountStatus === 'open');
    const closedAccounts = tradelines.filter(t => t.accountStatus === 'closed');
    
    // Revolving accounts
    const revolvingAccounts = tradelines.filter(t =>
      t.accountType === 'credit_card' || t.accountType === 'line_of_credit'
    );
    
    const revolvingBalance = revolvingAccounts.reduce((sum, t) => sum + (t.balance || 0), 0);
    const revolvingLimit = revolvingAccounts.reduce((sum, t) => sum + (t.creditLimit || 0), 0);
    const utilizationOverall = revolvingLimit > 0 ? (revolvingBalance / revolvingLimit) : 0;
    
    const highestCardUtilization = Math.max(
      ...revolvingAccounts.map(t =>
        t.creditLimit && t.creditLimit > 0 ? (t.balance || 0) / t.creditLimit : 0
      ),
      0
    );
    
    // Late payments
    const late30Count = tradelines.filter(t => t.paymentStatus === 'late_30').length;
    const late60Count = tradelines.filter(t => t.paymentStatus === 'late_60').length;
    const late90PlusCount = tradelines.filter(t =>
      t.paymentStatus === 'late_90' || t.paymentStatus === 'late_120'
    ).length;
    
    // Derogatory
    const collectionCount = tradelines.filter(t => t.accountStatus === 'collection').length;
    const chargeOffCount = tradelines.filter(t => t.accountStatus === 'charge_off').length;
    const bankruptcyCount = publicRecords.filter(r => r.type === 'bankruptcy').length;
    
    // Account age
    const now = new Date();
    const accountAges = tradelines
      .filter(t => t.openedDate)
      .map(t => {
        const opened = new Date(t.openedDate!);
        return (now.getTime() - opened.getTime()) / (1000 * 60 * 60 * 24 * 30);
      });
    
    const oldestAccountAgeMonths = accountAges.length > 0 ? Math.max(...accountAges) : 0;
    const averageAccountAgeMonths = accountAges.length > 0
      ? accountAges.reduce((a, b) => a + b, 0) / accountAges.length
      : 0;
    
    // Inquiries
    const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);
    const twelveMonthsAgo = new Date(now.getTime() - 12 * 30 * 24 * 60 * 60 * 1000);
    
    const hardInquiries6Months = inquiries.filter(i =>
      i.inquiryType === 'hard' && new Date(i.inquiryDate) >= sixMonthsAgo
    ).length;
    
    const hardInquiries12Months = inquiries.filter(i =>
      i.inquiryType === 'hard' && new Date(i.inquiryDate) >= twelveMonthsAgo
    ).length;
    
    // Account mix
    const installmentAccounts = tradelines.filter(t =>
      t.accountType === 'installment' || t.accountType === 'auto_loan' || t.accountType === 'student_loan'
    ).length;
    
    const mortgageAccounts = tradelines.filter(t => t.accountType === 'mortgage').length;
    
    // Report completeness
    const hasBalances = tradelines.filter(t => t.balance !== undefined).length;
    const hasLimits = revolvingAccounts.filter(t => t.creditLimit !== undefined).length;
    const hasDates = tradelines.filter(t => t.openedDate).length;
    
    const reportCompleteness = tradelines.length > 0
      ? (hasBalances + hasLimits + hasDates) / (tradelines.length * 3)
      : 0.5;
    
    return {
      totalAccounts: tradelines.length,
      openAccounts: openAccounts.length,
      closedAccounts: closedAccounts.length,
      revolvingBalance,
      revolvingLimit,
      utilizationOverall,
      highestCardUtilization,
      late30Count,
      late60Count,
      late90PlusCount,
      collectionCount,
      chargeOffCount,
      bankruptcyCount,
      publicRecordCount: publicRecords.length,
      oldestAccountAgeMonths,
      averageAccountAgeMonths,
      hardInquiries6Months,
      hardInquiries12Months,
      installmentAccounts,
      revolvingAccounts: revolvingAccounts.length,
      mortgageAccounts,
      reportCompleteness,
    };
  }
  
  private static scoreCategories(metrics: CreditProfileMetrics): CategoryScore[] {
    return [
      this.scorePaymentHistory(metrics),
      this.scoreUtilization(metrics),
      this.scoreAccountAge(metrics),
      this.scoreNewCredit(metrics),
      this.scoreCreditMix(metrics),
    ];
  }
  
  private static scorePaymentHistory(metrics: CreditProfileMetrics): CategoryScore {
    let score = 100;
    const factors: string[] = [];
    
    // Deduct for late payments
    score -= metrics.late30Count * 15;
    score -= metrics.late60Count * 25;
    score -= metrics.late90PlusCount * 40;
    
    // Deduct heavily for derogatory marks
    score -= metrics.collectionCount * 50;
    score -= metrics.chargeOffCount * 50;
    score -= metrics.bankruptcyCount * 100;
    
    score = Math.max(0, score);
    
    if (metrics.late30Count > 0) factors.push(`${metrics.late30Count} account(s) 30 days late`);
    if (metrics.late60Count > 0) factors.push(`${metrics.late60Count} account(s) 60+ days late`);
    if (metrics.late90PlusCount > 0) factors.push(`${metrics.late90PlusCount} account(s) 90+ days late`);
    if (metrics.collectionCount > 0) factors.push(`${metrics.collectionCount} collection account(s)`);
    if (metrics.chargeOffCount > 0) factors.push(`${metrics.chargeOffCount} charge-off(s)`);
    if (metrics.bankruptcyCount > 0) factors.push(`${metrics.bankruptcyCount} bankruptcy filing(s)`);
    
    if (factors.length === 0) {
      factors.push('No negative payment history detected');
    }
    
    const rating = score >= 90 ? 'excellent' :
                  score >= 70 ? 'good' :
                  score >= 50 ? 'fair' :
                  score >= 30 ? 'poor' : 'needs_attention';
    
    return {
      category: 'Payment History',
      weight: 0.35,
      score,
      rating,
      description: `${score}/100 - Payment history accounts for 35% of FICO scores`,
      factors,
    };
  }
  
  private static scoreUtilization(metrics: CreditProfileMetrics): CategoryScore {
    let score = 100;
    const factors: string[] = [];
    
    const utilPct = Math.round(metrics.utilizationOverall * 100);
    
    // Utilization scoring (industry standard thresholds)
    if (metrics.utilizationOverall <= 0.10) {
      score = 100;
      factors.push(`Excellent utilization: ${utilPct}%`);
    } else if (metrics.utilizationOverall <= 0.30) {
      score = 85;
      factors.push(`Good utilization: ${utilPct}%`);
    } else if (metrics.utilizationOverall <= 0.50) {
      score = 65;
      factors.push(`Fair utilization: ${utilPct}% - consider paying down balances`);
    } else if (metrics.utilizationOverall <= 0.75) {
      score = 40;
      factors.push(`High utilization: ${utilPct}% - significantly affecting score`);
    } else {
      score = 20;
      factors.push(`Very high utilization: ${utilPct}% - major negative impact`);
    }
    
    if (metrics.highestCardUtilization > 0.9) {
      factors.push('At least one card near maximum limit');
      score -= 10;
    }
    
    const rating = score >= 85 ? 'excellent' :
                  score >= 65 ? 'good' :
                  score >= 40 ? 'fair' :
                  score >= 20 ? 'poor' : 'needs_attention';
    
    return {
      category: 'Amounts Owed (Utilization)',
      weight: 0.30,
      score: Math.max(0, score),
      rating,
      description: `${Math.round(metrics.utilizationOverall * 100)}% utilization - Utilization accounts for 30% of FICO scores`,
      factors,
    };
  }
  
  private static scoreAccountAge(metrics: CreditProfileMetrics): CategoryScore {
    let score = 50;
    const factors: string[] = [];
    
    const avgYears = Math.round(metrics.averageAccountAgeMonths / 12);
    const oldestYears = Math.round(metrics.oldestAccountAgeMonths / 12);
    
    // Average age
    if (metrics.averageAccountAgeMonths >= 84) score += 30; // 7+ years
    else if (metrics.averageAccountAgeMonths >= 60) score += 25; // 5+ years
    else if (metrics.averageAccountAgeMonths >= 36) score += 15; // 3+ years
    else score += 5;
    
    // Oldest account
    if (metrics.oldestAccountAgeMonths >= 120) score += 20; // 10+ years
    else if (metrics.oldestAccountAgeMonths >= 84) score += 15; // 7+ years
    else if (metrics.oldestAccountAgeMonths >= 60) score += 10; // 5+ years
    else score += 5;
    
    factors.push(`Average account age: ${avgYears} years`);
    factors.push(`Oldest account: ${oldestYears} years`);
    
    const rating = score >= 85 ? 'excellent' :
                  score >= 65 ? 'good' :
                  score >= 45 ? 'fair' : 'poor';
    
    return {
      category: 'Length of Credit History',
      weight: 0.15,
      score: Math.min(100, score),
      rating,
      description: `${avgYears} years average - Credit history length accounts for 15% of FICO scores`,
      factors,
    };
  }
  
  private static scoreNewCredit(metrics: CreditProfileMetrics): CategoryScore {
    let score = 100;
    const factors: string[] = [];
    
    // Deduct for inquiries
    score -= metrics.hardInquiries6Months * 10;
    score -= metrics.hardInquiries12Months * 5;
    
    if (metrics.hardInquiries6Months > 0) {
      factors.push(`${metrics.hardInquiries6Months} hard inquiries in past 6 months`);
    }
    if (metrics.hardInquiries12Months > 0) {
      factors.push(`${metrics.hardInquiries12Months} hard inquiries in past 12 months`);
    }
    
    if (factors.length === 0) {
      factors.push('No recent hard inquiries');
    }
    
    score = Math.max(0, score);
    
    const rating = score >= 85 ? 'excellent' :
                  score >= 65 ? 'good' :
                  score >= 45 ? 'fair' : 'poor';
    
    return {
      category: 'New Credit',
      weight: 0.10,
      score,
      rating,
      description: `${metrics.hardInquiries6Months} recent inquiries - New credit accounts for 10% of FICO scores`,
      factors,
    };
  }
  
  private static scoreCreditMix(metrics: CreditProfileMetrics): CategoryScore {
    let score = 50;
    const factors: string[] = [];
    
    const hasRevolving = metrics.revolvingAccounts > 0;
    const hasInstallment = metrics.installmentAccounts > 0;
    const hasMortgage = metrics.mortgageAccounts > 0;
    
    if (hasRevolving) {
      score += 20;
      factors.push(`${metrics.revolvingAccounts} revolving account(s)`);
    }
    if (hasInstallment) {
      score += 20;
      factors.push(`${metrics.installmentAccounts} installment account(s)`);
    }
    if (hasMortgage) {
      score += 10;
      factors.push(`${metrics.mortgageAccounts} mortgage(s)`);
    }
    
    if (!hasRevolving && !hasInstallment) {
      factors.push('Limited credit mix');
    }
    
    const rating = score >= 85 ? 'excellent' :
                  score >= 65 ? 'good' :
                  score >= 45 ? 'fair' : 'poor';
    
    return {
      category: 'Credit Mix',
      weight: 0.10,
      score: Math.min(100, score),
      rating,
      description: `Credit mix accounts for 10% of FICO scores`,
      factors,
    };
  }
  
  private static getRating(score: number): 'excellent' | 'very_good' | 'good' | 'fair' | 'poor' {
    if (score >= 800) return 'excellent';
    if (score >= 740) return 'very_good';
    if (score >= 670) return 'good';
    if (score >= 580) return 'fair';
    return 'poor';
  }
  
  private static generateRecommendations(
    categoryScores: CategoryScore[],
    metrics: CreditProfileMetrics
  ): string[] {
    const recommendations: string[] = [];
    
    // Payment history
    const paymentScore = categoryScores.find(c => c.category === 'Payment History');
    if (paymentScore && paymentScore.score < 70) {
      recommendations.push('Priority: Address any past-due accounts immediately');
      if (metrics.collectionCount > 0) {
        recommendations.push(`Work with collectors to resolve ${metrics.collectionCount} collection account(s)`);
      }
    }
    
    // Utilization
    if (metrics.utilizationOverall > 0.30) {
      const targetPaydown = Math.round(metrics.revolvingBalance - (metrics.revolvingLimit * 0.30));
      recommendations.push(`Pay down revolving balances by $${targetPaydown.toLocaleString()} to reach 30% utilization`);
    }
    
    // Age
    if (metrics.averageAccountAgeMonths < 36) {
      recommendations.push('Keep older accounts open to improve average age');
    }
    
    // Inquiries
    if (metrics.hardInquiries6Months > 3) {
      recommendations.push('Limit new credit applications for the next 6 months');
    }
    
    // Mix
    if (metrics.revolvingAccounts === 0 && metrics.installmentAccounts === 0) {
      recommendations.push('Consider opening a secured credit card to establish credit mix');
    }
    
    return recommendations;
  }
}
