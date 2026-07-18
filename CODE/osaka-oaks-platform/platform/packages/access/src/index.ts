export interface AccessPolicy {
  canRead: (userId: string, resource: string) => boolean;
  canWrite: (userId: string, resource: string) => boolean;
}

export function createAccessPolicy(): AccessPolicy {
  return {
    canRead: () => false,
    canWrite: () => false,
  };
}
