import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';

export interface Unit {
  id: string;
  name: string;
  user_id: string;
  created_at: string;
  updated_at: string;
  isDefault?: boolean;
}

// Standard default units available to all tenants
const DEFAULT_UNITS: Unit[] = [
  { id: 'default-adad', name: 'عدد', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-karton', name: 'کارتن', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-kilo', name: 'کیلو', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-meter', name: 'متر', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-liter', name: 'لیتر', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-joft', name: 'جفت', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-basta', name: 'بسته', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-ton', name: 'تن', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-sheet', name: 'ورق', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
  { id: 'default-roll', name: 'رول', user_id: 'system', created_at: '', updated_at: '', isDefault: true },
];

export const getDefaultUnits = () => DEFAULT_UNITS;

export const useUnits = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['units', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('units' as any)
        .select('*')
        .order('created_at', { ascending: true });
      if (error) throw error;
      const dbUnits = ((data || []) as unknown as Unit[]).map(u => ({ ...u, isDefault: false }));
      // Merge: defaults first, then user's custom units (skip DB units that match default names)
      const defaultNames = new Set(DEFAULT_UNITS.map(u => u.name));
      const customUnits = dbUnits.filter(u => !defaultNames.has(u.name));
      return [...DEFAULT_UNITS, ...customUnits];
    },
    enabled: !!user,
  });
};

// Returns only unit names for dropdowns
export const useUnitNames = () => {
  const { data: units = [] } = useUnits();
  return units.map(u => u.name);
};

export const useAddUnit = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  return useMutation({
    mutationFn: async (name: string) => {
      const { data, error } = await supabase
        .from('units' as any)
        .insert({ name, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  });
};

export const useUpdateUnit = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, name }: { id: string; name: string }) => {
      const { error } = await supabase
        .from('units' as any)
        .update({ name } as any)
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  });
};

export const useDeleteUnit = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('units' as any)
        .delete()
        .eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['units'] }),
  });
};
