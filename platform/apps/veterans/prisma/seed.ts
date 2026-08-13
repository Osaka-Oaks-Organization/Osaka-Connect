/**
 * Seed permission catalog + default role links.
 * Run: DATABASE_URL=... pnpm db:seed
 */
import { PrismaClient, AppRole } from '@prisma/client';

const prisma = new PrismaClient();

const PERMS: { key: string; description: string; roles: AppRole[] }[] = [
  { key: 'profile.read', description: 'Read own app profile', roles: ['user', 'staff', 'admin'] },
  {
    key: 'profile.write',
    description: 'Update own app profile',
    roles: ['user', 'staff', 'admin'],
  },
  { key: 'cases.read', description: 'Read benefit cases', roles: ['user', 'staff', 'admin'] },
  { key: 'cases.write', description: 'Create/update cases', roles: ['user', 'staff', 'admin'] },
  { key: 'memberships.read', description: 'List app memberships', roles: ['staff', 'admin'] },
  { key: 'memberships.manage', description: 'Manage memberships', roles: ['admin'] },
  { key: 'admin.access', description: 'Access admin console', roles: ['admin'] },
];

async function main() {
  const org = await prisma.organization.upsert({
    where: { slug: 'osaka-oaks' },
    create: { slug: 'osaka-oaks', name: 'Osaka Oaks LLC', kind: 'internal' },
    update: {},
  });
  console.log('org', org.slug);

  for (const p of PERMS) {
    const perm = await prisma.permission.upsert({
      where: { key: p.key },
      create: { key: p.key, description: p.description },
      update: { description: p.description },
    });
    for (const role of p.roles) {
      await prisma.rolePermission.upsert({
        where: { role_permissionId: { role, permissionId: perm.id } },
        create: { role, permissionId: perm.id },
        update: {},
      });
    }
  }
  console.log(`seeded ${PERMS.length} permissions`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
