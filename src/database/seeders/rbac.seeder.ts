import { DataSource } from 'typeorm';
import { Permission } from '../../modules/rbac/entities/permission.entity';
import { Role } from '../../modules/rbac/entities/role.entity';
import { RolePermission } from '../../modules/rbac/entities/role-permission.entity';

const ROLES: { code: string; name: string }[] = [
  { code: 'CANDIDATE', name: 'Candidate' },
  { code: 'COMPANY_ADMIN', name: 'Company Admin' },
  { code: 'COLLEGE_ADMIN', name: 'College Admin' },
  { code: 'SUPER_ADMIN', name: 'Super Admin' },
];

const PERMISSIONS: { code: string; name: string }[] = [
  { code: 'users:read', name: 'Read users' },
  { code: 'users:write', name: 'Write users' },
  { code: 'companies:read', name: 'Read companies' },
  { code: 'companies:write', name: 'Write companies' },
  { code: 'colleges:read', name: 'Read colleges' },
  { code: 'colleges:write', name: 'Write colleges' },
  { code: 'interviews:read', name: 'Read interviews' },
  { code: 'interviews:write', name: 'Write interviews' },
  { code: 'reports:read', name: 'Read reports' },
  { code: 'reports:write', name: 'Write reports' },
  { code: 'payments:read', name: 'Read payments' },
  { code: 'payments:write', name: 'Write payments' },
  { code: 'media:read', name: 'Read media' },
  { code: 'media:write', name: 'Write media' },
  { code: 'candidates:read', name: 'Read candidate profile' },
  { code: 'candidates:write', name: 'Write candidate profile' },
  { code: 'admin', name: 'Full admin access' },
];

const ROLE_PERMISSIONS: Record<string, string[]> = {
  CANDIDATE: ['users:read', 'interviews:read', 'interviews:write', 'reports:read', 'media:read', 'media:write', 'candidates:read', 'candidates:write'],
  COMPANY_ADMIN: [
    'users:read',
    'users:write',
    'companies:read',
    'companies:write',
    'interviews:read',
    'interviews:write',
    'reports:read',
    'reports:write',
    'media:read',
    'media:write',
  ],
  COLLEGE_ADMIN: [
    'users:read',
    'users:write',
    'colleges:read',
    'colleges:write',
    'interviews:read',
    'reports:read',
    'media:read',
    'media:write',
  ],
  SUPER_ADMIN: ['admin'],
};

export async function runRbacSeeder(dataSource: DataSource): Promise<void> {
  const permRepo = dataSource.getRepository(Permission);
  const roleRepo = dataSource.getRepository(Role);
  const rpRepo = dataSource.getRepository(RolePermission);

  // Seed roles (create if not exist)
  for (const { code, name } of ROLES) {
    let role = await roleRepo.findOne({ where: { code } });
    if (!role) {
      role = roleRepo.create({ code, name });
      await roleRepo.save(role);
    }
  }

  // Seed permissions (create if not exist)
  for (const { code, name } of PERMISSIONS) {
    let perm = await permRepo.findOne({ where: { code } });
    if (!perm) {
      perm = permRepo.create({ code, name });
      await permRepo.save(perm);
    }
  }

  const permissions = await permRepo.find();
  const permByCode = new Map(permissions.map((p) => [p.code, p]));

  const roles = await roleRepo.find();
  const roleByCode = new Map(roles.map((r) => [r.code, r]));

  await rpRepo.clear();

  for (const [roleCode, permCodes] of Object.entries(ROLE_PERMISSIONS)) {
    const role = roleByCode.get(roleCode);
    if (!role) continue;
    for (const permCode of permCodes) {
      const perm = permByCode.get(permCode);
      if (!perm) continue;
      await rpRepo.save(rpRepo.create({ roleId: role.id, permissionId: perm.id }));
    }
  }
}
