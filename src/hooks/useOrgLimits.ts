import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

interface OrgLimits {
  maxUsers: number;
  maxProducts: number | null;
  maxWarehouses: number | null;
  currentUsers: number;
  currentProducts: number;
  currentWarehouses: number;
  orgId: string | null;
}

export const useOrgLimits = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['org-limits', user?.id],
    queryFn: async (): Promise<OrgLimits> => {
      // Get user's org id
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('user_id', user!.id)
        .single();

      const orgId = profile?.organization_id;
      if (!orgId) {
        return { maxUsers: 1, maxProducts: null, maxWarehouses: null, currentUsers: 0, currentProducts: 0, currentWarehouses: 0, orgId: null };
      }

      // Fetch org limits and current counts in parallel
      const [orgRes, usersRes, productsRes, warehousesRes] = await Promise.all([
        supabase.from('organizations').select('max_users, max_products, max_warehouses').eq('id', orgId).single(),
        supabase.from('profiles').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
        supabase.from('products').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
        supabase.from('warehouses').select('id', { count: 'exact', head: true }).eq('organization_id', orgId),
      ]);

      return {
        maxUsers: orgRes.data?.max_users ?? 1,
        maxProducts: orgRes.data?.max_products ?? null,
        maxWarehouses: orgRes.data?.max_warehouses ?? null,
        currentUsers: usersRes.count ?? 0,
        currentProducts: productsRes.count ?? 0,
        currentWarehouses: warehousesRes.count ?? 0,
        orgId,
      };
    },
    enabled: !!user,
  });
};
