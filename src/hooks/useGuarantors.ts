import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Guarantor {
  id: string;
  name: string;
  phone: string | null;
  relation: string | null;
  created_at: string;
  updated_at: string;
}

export const useGuarantors = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['guarantors', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('guarantors')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as Guarantor[];
    },
    enabled: !!user,
  });
};

export const useAddGuarantor = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (guarantor: { name: string; phone?: string; relation?: string }) => {
      const { data, error } = await supabase
        .from('guarantors')
        .insert([{ ...guarantor, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guarantors'] });
      toast.success('ضامن با موفقیت اضافه شد');
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن ضامن', { description: error.message });
    },
  });
};

export const useDeleteGuarantor = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('guarantors')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['guarantors'] });
      toast.success('ضامن با موفقیت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف ضامن', { description: error.message });
    },
  });
};
