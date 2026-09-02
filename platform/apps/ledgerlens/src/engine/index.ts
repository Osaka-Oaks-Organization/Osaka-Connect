export type { CategoryKind, StatementTxn, RecurringStream, CardSnapshot } from './types';
export { toCents, toDate, normalizeDescription, dedupeKey, centsToUsd } from './money';
export { reconcile, classifyFailure } from './reconcile';
export type { ReconcileRow, ReconcileResult } from './reconcile';
export { Categorizer, classifyDescription, RULES_VERSION } from './categorize';
export { SEED_RULES } from './rules';
export {
  detectCadence,
  monthlyEquivalent,
  buildStreams,
  cashflowMatrix,
  scorecard,
  payoffPlan,
} from './matrix';
export {
  projectCashflow,
  runway,
  projectUtilization,
  monthsToThreshold,
} from './forecast';
export {
  BASES,
  REFUSED,
  validateClaim,
  generateLetter,
  acceptNarrative,
  EvidenceError,
} from './letters';
export { LADDERS, REGISTRY, EXCLUDED, enabledRungs, adobeTransactionsFor } from './providers';
export { parseAdobeStructuredTables, statementHeaderFields } from './adobe-tables';
export { parseStatementLines } from './parse-statement';
export { runStatementPipeline } from './pipeline';
export { engineAvailable, engineExtract, engineIngest, enginePost } from './sidecar';
export { applyJsonLogic } from './jsonlogic';
export {
  evaluateInsights,
  evaluateRule,
  EMERGENCY_FUND_THIN,
  SEED_INSIGHT_RULES,
} from './insights';
export type { InsightResult, InsightRule, MatrixPeriod } from './insights';
export {
  percentileDisc50,
  requiredMonthlyCents,
  runwayMonthsLabel,
  runwayBarFill,
} from './insight-math';
export { detectContributions, dollarsToCents, projectGoal } from './goals';
export type { GoalProjection } from './goals';
