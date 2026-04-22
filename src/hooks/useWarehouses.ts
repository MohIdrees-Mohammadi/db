import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Warehouse {
  id: string;
  name: string;
  type: 'central' | 'branch' | 'mobile' | 'storage';
  created_at: string;
  updated_at: string;
}

export const useWarehouses = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['warehouses', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('warehouses')
        .select('*')
        .order('created_at', { ascending: true });
      
      if (error) throw error;
      return data as Warehouse[];
    },
    enabled: !!user,
  });
};

export const useAddWarehouse = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (warehouse: { name: string; type: 'central' | 'branch' | 'mobile' | 'storage' }) => {
      const { data, error } = await supabase
        .from('warehouses')
        .insert([{ ...warehouse, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success('انبار با موفقیت اضافه شد');
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن انبار', { description: error.message });
    },
  });
};

export const useDeleteWarehouse = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('warehouses')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['warehouses'] });
      toast.success('انبار با موفقیت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف انبار', { description: error.message });
    },
  });
};
