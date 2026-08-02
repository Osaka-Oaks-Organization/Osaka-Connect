/**
 * Credit Health Estimator
 * 
 * Educational estimate based on FICO scoring factors:
 * - Payment history (35%)
 * - Utilization (30%)
 * - Age of credit (15%)
 * - New credit (10%)
 * - Credit mix (10%)
 * 
 * NOT an official FICO score - for educational purposes only
 */

import type { Tradeline } from '../parsers/credit-report-parser';

export interface CreditHealthEstimate {
  scoreRange: { min: number; max: number };
  scoreQuality: 'poor' | 'fair' | 'good' | 'very_good' | 'excellent';
  factors: {
    paymentHistory: { score: number; weight: number; description: string };
    utilization: { score: number; weight: number; description: string };
    age: { score: number; weight: number; description: string };
    newCredit: { score: number; weight: number; description: string };
    mix: { score: number; weight: number; description: string };
  };
  flags: {
    type: 'positive' | 'negative' | 'neutral';
    message: string;
    impact: 'high' | 'medium' | 'low';
  }[];
  recommendations: string[];
  disclaimer: string;
}

export class CreditHealthEstimator {
  static readonly DISCLAIMER =
    'Directional estimate only — not an official FICO® Score or consumer report. ' +
    'Real bureau scores require FCRA permissible purpose and a bureau/reseller contract (e.g. Array, Experian).';

  static estimate(tradelines: Tradeline[]): CreditHealthEstimate {
    const factors = {
      paymentHistory: this.scorePaymentHistory(tradelines),
      utilization: this.scoreUtilization(tradelines),
      age: this.scoreAge(tradelines),
      newCredit: this.scoreNewCredit(tradelines),
      mix: this.scoreMix(tradelines)
    };

    // Weighted score calculation
    const weightedScore =
      factors.paymentHistory.score * factors.paymentHistory.weight +
      factors.utilization.score * factors.utilization.weight +
      factors.age.score * factors.age.weight +
      factors.newCredit.score * factors.newCredit.weight +
      factors.mix.score * factors.mix.weight;

    const midpoint = Math.round(weightedScore);
    const range = 60; // ±30 point range

    const scoreRange = {
      min: Math.max(300, midpoint - range / 2),
      max: Math.min(850, midpoint + range / 2)
    };

    const scoreQuality = this.getScoreQuality(midpoint);
    const flags = this.generateFlags(tradelines, factors);
    const recommendations = this.generateRecommendations(tradelines, factors);

    return {
      scoreRange,
      scoreQuality,
      factors,
      flags,
      recommendations,
      disclaimer: this.DISCLAIMER
    };
  }

  private static scorePaymentHistory(tradelines: Tradeline[]): {
    score: number;
    weight: number;
    description: string;
  } {
    const weight = 0.35;

    if (tradelines.length === 0) {
      return {
        score: 650,
        weight,
        description: 'No payment history available'
      };
    }

    // Count late payments and derogatory accounts
    let totalPayments = 0;
    let latePayments = 0;
    let chargeOffs = 0;
    let collections = 0;

    for (const t of tradelines) {
      totalPayments += t.paymentHistory.length;

      for (const payment of t.paymentHistory) {
        if (payment.status !== 'current') {
          latePayments++;
        }
      }

      if (t.accountStatus === 'charge_off') chargeOffs++;
      if (t.accountStatus === 'collection') collections++;
    }

    const latePaymentRatio = totalPayments > 0 ? latePayments / totalPayments : 0;

    // Score calculation
    let score = 850;

    // Deduct for late payments
    if (latePaymentRatio > 0) {
      score -= Math.min(200, latePaymentRatio * 400);
    }

    // Deduct for charge-offs (major negative)
    score -= chargeOffs * 100;

    // Deduct for collections
    score -= collections * 80;

    score = Math.max(300, Math.min(850, score));

    let description = '';
    if (latePaymentRatio === 0 && chargeOffs === 0 && collections === 0) {
      description = '100/100 — No past-due flags on linked liabilities';
    } else if (latePaymentRatio < 0.1) {
      description = `${Math.round((1 - latePaymentRatio) * 100)}/100 — Few late payments detected`;
    } else {
      description = `${Math.round((1 - latePaymentRatio) * 100)}/100 — Multiple late payments or derogatory marks`;
    }

    return { score, weight, description };
  }

  private static scoreUtilization(tradelines: Tradeline[]): {
    score: number;
    weight: number;
    description: string;
  } {
    const weight = 0.30;

    const revolvingAccounts = tradelines.filter(
      t => t.accountType === 'credit_card' || t.balanceType === 'revolving'
    );

    if (revolvingAccounts.length === 0) {
      return {
        score: 700,
        weight,
        description: 'No revolving accounts'
      };
    }

    let totalBalance = 0;
    let totalLimit = 0;

    for (const account of revolvingAccounts) {
      totalBalance += account.balance || 0;
      totalLimit += account.creditLimit || 0;
    }

    if (totalLimit === 0) {
      return {
        score: 700,
        weight,
        description: 'Credit limits not reported'
      };
    }

    const utilizationPct = (totalBalance / totalLimit) * 100;

    // FICO heavily penalizes high utilization
    let score = 850;
    if (utilizationPct > 90) {
      score = 550;
    } else if (utilizationPct > 75) {
      score = 600;
    } else if (utilizationPct > 50) {
      score = 680;
    } else if (utilizationPct > 30) {
      score = 750;
    } else if (utilizationPct > 10) {
      score = 820;
    } else {
      score = 850;
    }

    const description = `${utilizationPct.toFixed(0)}% · $${totalBalance.toLocaleString()} / $${totalLimit.toLocaleString()} revolving`;

    return { score, weight, description };
  }

  private static scoreAge(tradelines: Tradeline[]): {
    score: number;
    weight: number;
    description: string;
  } {
    const weight = 0.15;

    if (tradelines.length === 0) {
      return {
        score: 650,
        weight,
        description: 'No accounts found'
      };
    }

    const now = new Date();
    let totalAgeMonths = 0;
    let count = 0;

    for (const t of tradelines) {
      if (t.openedDate) {
        const opened = new Date(t.openedDate);
        const ageMonths = (now.getTime() - opened.getTime()) / (1000 * 60 * 60 * 24 * 30);
        totalAgeMonths += ageMonths;
        count++;
      }
    }

    if (count === 0) {
      return {
        score: 700,
        weight,
        description: 'Account ages not available'
      };
    }

    const avgAgeMonths = totalAgeMonths / count;
    const avgAgeYears = avgAgeMonths / 12;

    // Score based on average age
    let score = 650;
    if (avgAgeYears < 1) {
      score = 650;
    } else if (avgAgeYears < 3) {
      score = 700;
    } else if (avgAgeYears < 7) {
      score = 760;
    } else if (avgAgeYears < 10) {
      score = 800;
    } else {
      score = 850;
    }

    const description = `${Math.round((avgAgeMonths / count) * 100) / 100}/100 — Avg account age ~${avgAgeYears.toFixed(1)} years`;

    return { score, weight, description };
  }

  private static scoreNewCredit(tradelines: Tradeline[]): {
    score: number;
    weight: number;
    description: string;
  } {
    const weight = 0.10;

    const now = new Date();
    const sixMonthsAgo = new Date(now.getTime() - 6 * 30 * 24 * 60 * 60 * 1000);

    const recentAccounts = tradelines.filter(t => {
      if (!t.openedDate) return false;
      const opened = new Date(t.openedDate);
      return opened > sixMonthsAgo;
    });

    let score = 800;
    if (recentAccounts.length === 0) {
      score = 800;
    } else if (recentAccounts.length === 1) {
      score = 750;
    } else if (recentAccounts.length === 2) {
      score = 700;
    } else {
      score = 650;
    }

    const description = `${100 - recentAccounts.length * 10}/100 — ${recentAccounts.length === 0 ? 'No new-account flags' : `${recentAccounts.length} account(s) opened in last 6 months`}`;

    return { score, weight, description };
  }

  private static scoreMix(tradelines: Tradeline[]): {
    score: number;
    weight: number;
    description: string;
  } {
    const weight = 0.10;

    const types = new Set(tradelines.map(t => t.accountType));
    const typeCount = types.size;

    const typesArray = Array.from(types);
    const hasRevolving = typesArray.some(t => t === 'credit_card' || t === 'revolving');
    const hasInstallment = typesArray.some(t => ['auto_loan', 'mortgage', 'student_loan', 'installment'].includes(t));

    let score = 700;
    if (typeCount >= 3 && hasRevolving && hasInstallment) {
      score = 800;
    } else if (typeCount >= 2) {
      score = 750;
    } else {
      score = 700;
    }

    const typesList = typesArray.join(', ').replace(/_/g, ' ');
    const description = `${Math.min(100, typeCount * 33)}/100 — ${typeCount} liability type(s): ${typesList}`;

    return { score, weight, description };
  }

  private static getScoreQuality(score: number): 'poor' | 'fair' | 'good' | 'very_good' | 'excellent' {
    if (score >= 800) return 'excellent';
    if (score >= 740) return 'very_good';
    if (score >= 670) return 'good';
    if (score >= 580) return 'fair';
    return 'poor';
  }

  private static generateFlags(
    tradelines: Tradeline[],
    factors: CreditHealthEstimate['factors']
  ): CreditHealthEstimate['flags'] {
    const flags: CreditHealthEstimate['flags'] = [];

    // Check for positive factors
    if (factors.paymentHistory.score >= 800) {
      flags.push({
        type: 'positive',
        message: 'No past-due flags on linked liabilities',
        impact: 'high'
      });
    }

    if (factors.utilization.score >= 800) {
      flags.push({
        type: 'positive',
        message: 'Low credit utilization (under 30%)',
        impact: 'high'
      });
    }

    // Check for negative factors
    const chargeOffs = tradelines.filter(t => t.accountStatus === 'charge_off').length;
    if (chargeOffs > 0) {
      flags.push({
        type: 'negative',
        message: `${chargeOffs} charge-off account(s) detected`,
        impact: 'high'
      });
    }

    const collections = tradelines.filter(t => t.accountStatus === 'collection').length;
    if (collections > 0) {
      flags.push({
        type: 'negative',
        message: `${collections} collection account(s) detected`,
        impact: 'high'
      });
    }

    const highUtilization = tradelines.filter(t => {
      if (!t.creditLimit || !t.balance) return false;
      return (t.balance / t.creditLimit) > 0.75;
    });

    if (highUtilization.length > 0) {
      flags.push({
        type: 'negative',
        message: `${highUtilization.length} account(s) with high utilization (>75%)`,
        impact: 'medium'
      });
    }

    return flags;
  }

  private static generateRecommendations(
    tradelines: Tradeline[],
    factors: CreditHealthEstimate['factors']
  ): string[] {
    const recommendations: string[] = [];

    // Payment history recommendations
    if (factors.paymentHistory.score < 700) {
      recommendations.push('Make all payments on time going forward — payment history is 35% of your score');
      recommendations.push('Set up autopay for minimum payments to avoid future late payments');
    }

    // Utilization recommendations
    if (factors.utilization.score < 750) {
      recommendations.push('Pay down credit card balances to below 30% of limits');
      recommendations.push('Consider requesting credit limit increases (without new hard inquiries)');
    }

    // Age recommendations
    if (factors.age.score < 700) {
      recommendations.push('Keep older accounts open to maintain average account age');
    }

    // New credit recommendations
    if (factors.newCredit.score < 700) {
      recommendations.push('Avoid opening new accounts for the next 6-12 months');
    }

    // Mix recommendations
    if (factors.mix.score < 750 && tradelines.length < 3) {
      recommendations.push('Consider diversifying credit mix (installment + revolving) over time');
    }

    return recommendations;
  }
}
