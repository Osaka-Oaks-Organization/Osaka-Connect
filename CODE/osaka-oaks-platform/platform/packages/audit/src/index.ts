export interface AuditLog {
  userId: string;
  action: string;
  resource: string;
  timestamp: Date;
}

export function logAudit(log: AuditLog): void {
  console.log('[AUDIT]', log);
}
