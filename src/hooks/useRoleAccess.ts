import { useCurrentUserRole, AppRole } from './useUserRoles';

// Define which routes each role can access
const ROLE_ROUTES: Record<AppRole, string[]> = {
  admin: [
    '/', '/inventory', '/categories', '/purchases', '/suppliers',
    '/sales', '/returns', '/expenses', '/customers', '/guarantors',
    '/accounts', '/users', '/reports', '/reports/details', '/settings',
    '/hr/employees', '/hr/attendance', '/hr/payroll', '/cctv',
  ],
  sales: [
    '/', '/sales', '/returns', '/customers', '/guarantors', '/settings',
  ],
  storekeeper: [
    '/', '/inventory', '/categories', '/purchases', '/suppliers', '/settings',
  ],
};

export const useRoleAccess = () => {
  const { data: role, isLoading } = useCurrentUserRole();

  const allowedRoutes = role ? ROLE_ROUTES[role] : [];

  const canAccess = (path: string): boolean => {
    if (!role) return false;
    if (role === 'admin') return true;
    return allowedRoutes.includes(path);
  };

  return { role, isLoading, allowedRoutes, canAccess };
};
