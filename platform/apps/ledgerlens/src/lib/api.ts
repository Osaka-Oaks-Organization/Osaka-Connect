import type { DashboardData, Transaction } from '../types';

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`/api${path}`, init);
  if (!response.ok) throw new Error(`Request failed (${response.status})`);
  return response.json() as Promise<T>;
}

export const api = {
  dashboard: () => request<DashboardData>('/dashboard'),
  transactions: () => request<Transaction[]>('/transactions'),
  health: () => request<{ status: string }>('/health'),
};
