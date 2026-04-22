import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
  passport: string | null;
  total_purchases: number;
  debt: number;
  guarantor_id: string | null;
  created_at: string;
  updated_at: string;
}

export const useCustomers = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['customers', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Customer[];
    },
    enabled: !!user,
  });
};

export const useAddCustomer = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (customer: { name: string; phone?: string; passport?: string; guarantor_id?: string }) => {
      const { data, error } = await supabase
        .from('customers')
        .insert([{ ...customer, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('مشتری با موفقیت اضافه شد');
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن مشتری', { description: error.message });
    },
  });
};

export const useDeleteCustomer = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('مشتری با موفقیت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف مشتری', { description: error.message });
    },
  });
};

export const useUpdateCustomerDebt = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, debt }: { id: string; debt: number }) => {
      const { error } = await supabase
        .from('customers')
        .update({ debt })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['customers'] });
    },
    onError: (error) => {
      toast.error('خطا در بروزرسانی بدهی', { description: error.message });
    },
  });
};
