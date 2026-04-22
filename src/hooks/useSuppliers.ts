import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Supplier {
  id: string;
  name: string;
  company: string | null;
  phone: string | null;
  total_purchases: number;
  total_amount: number;
  created_at: string;
  updated_at: string;
}

export const useSuppliers = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['suppliers', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('suppliers')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Supplier[];
    },
    enabled: !!user,
  });
};

export const useAddSupplier = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (supplier: { name: string; company?: string; phone?: string }) => {
      const { data, error } = await supabase
        .from('suppliers')
        .insert([{ ...supplier, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('تأمین‌کننده با موفقیت اضافه شد');
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن تأمین‌کننده', { description: error.message });
    },
  });
};

export const useDeleteSupplier = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('suppliers')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('تأمین‌کننده با موفقیت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف تأمین‌کننده', { description: error.message });
    },
  });
};
