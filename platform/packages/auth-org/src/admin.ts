export interface AdminAuth {
  setCustomClaims(uid: string, claims: Record<string, any>): Promise<void>;
}
