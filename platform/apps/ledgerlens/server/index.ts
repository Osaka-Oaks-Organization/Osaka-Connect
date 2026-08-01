import cors from 'cors';
import express from 'express';
import type { DashboardData, Transaction } from '../src/types.js';
import calendarRouter from './routes/calendar.js';
import plaidRouter from './routes/plaid.js';

const app = express();
const port = Number(process.env.API_PORT ?? 3002);
app.use(cors());
app.use(express.json());

const transactions: Transaction[] = [
  { id: 'tx-1', merchant: 'Northstar Studio', category: 'Design', date: 'Jul 30, 2026', amount: -1240, status: 'Completed' },
  { id: 'tx-2', merchant: 'Acme Consulting', category: 'Income', date: 'Jul 29, 2026', amount: 4800, status: 'Completed' },
  { id: 'tx-3', merchant: 'Cloud Systems', category: 'Software', date: 'Jul 28, 2026', amount: -184.5, status: 'Pending' },
  { id: 'tx-4', merchant: 'Juniper Workspace', category: 'Office', date: 'Jul 26, 2026', amount: -320, status: 'Completed' },
  { id: 'tx-5', merchant: 'Brightline Media', category: 'Income', date: 'Jul 24, 2026', amount: 2250, status: 'Completed' },
];

const dashboard: DashboardData = { balance: 24840.5, income: 8420, spending: 5176.24, savingsRate: 38.5, monthlyCashflow: [3200, 4300, 3700, 5100, 4600, 6200], transactions: transactions.slice(0, 3) };

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));
app.get('/api/dashboard', (_req, res) => res.json(dashboard));
app.get('/api/transactions', (_req, res) => res.json(transactions));
app.get('/api/transactions/:id', (req, res) => {
  const transaction = transactions.find(item => item.id === req.params.id);
  if (!transaction) return res.status(404).json({ message: 'Transaction not found' });
  return res.json(transaction);
});

app.use('/api/calendar', calendarRouter);
app.use('/api/plaid', plaidRouter);

app.listen(port, () => console.log(`LedgerLens API listening on http://localhost:${port}`));
