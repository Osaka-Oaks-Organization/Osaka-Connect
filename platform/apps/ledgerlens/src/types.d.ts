export type TransactionStatus = 'Completed' | 'Pending';
export interface Transaction {
    id: string;
    merchant: string;
    category: string;
    date: string;
    amount: number;
    status: TransactionStatus;
}
export interface DashboardData {
    balance: number;
    income: number;
    spending: number;
    savingsRate: number;
    monthlyCashflow: number[];
    transactions: Transaction[];
}
