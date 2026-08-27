export type AccountKind = 'depository' | 'credit' | 'loan' | 'investment';

export type BalanceRow = {
  type: AccountKind;
  currentBal: number;
};

export function netWorthFromAccounts(accounts: BalanceRow[]): number {
  let assets = 0;
  let liabilities = 0;
  for (const a of accounts) {
    const bal = a.currentBal ?? 0;
    if (a.type === 'credit' || a.type === 'loan') {
      liabilities += Math.abs(bal);
    } else {
      assets += bal;
    }
  }
  return assets - liabilities;
}

export type GoalProgress = {
  targetAmount: number;
  currentBalance: number;
  targetDate: string;
  ratio: number;
  remaining: number;
  onTrack: boolean;
};

export function goalProgress(input: {
  targetAmount: number;
  currentBalance: number;
  targetDate: string;
  today?: Date;
}): GoalProgress {
  const ratio =
    input.targetAmount === 0 ? 0 : Math.max(0, input.currentBalance) / input.targetAmount;
  const remaining = input.targetAmount - input.currentBalance;
  const today = input.today ?? new Date();
  const target = new Date(`${input.targetDate}T00:00:00`);
  const onTrack = remaining <= 0 || target.getTime() >= today.getTime();
  return {
    targetAmount: input.targetAmount,
    currentBalance: input.currentBalance,
    targetDate: input.targetDate,
    ratio,
    remaining,
    onTrack,
  };
}
