export interface CustomClaims {
  role?: string;
  org?: string;
}

export function validateClaims(claims: any): claims is CustomClaims {
  return typeof claims === 'object';
}
