/**
 * CASL abilities for UI gating (UX only — server RBAC is authoritative).
 */
import { AbilityBuilder, createMongoAbility, type MongoAbility } from '@casl/ability';
import type { AppRole } from './auth-okta';
import { can, type Action } from './rbac';

type Subjects = 'all' | 'Case' | 'Profile' | 'Admin' | 'Staff';

export type AppAbility = MongoAbility<[Action | 'manage', Subjects]>;

export function buildAbility(roles: AppRole[] | undefined | null): AppAbility {
  const { can: allow, build } = new AbilityBuilder<AppAbility>(createMongoAbility);

  if (can(roles, 'read:own_profile')) allow('read:own_profile', 'Profile');
  if (can(roles, 'read:cases')) allow('read:cases', 'Case');
  if (can(roles, 'write:cases')) allow('write:cases', 'Case');
  if (can(roles, 'manage:users')) allow('manage:users', 'Staff');
  if (can(roles, 'access:admin')) allow('access:admin', 'Admin');

  return build();
}
