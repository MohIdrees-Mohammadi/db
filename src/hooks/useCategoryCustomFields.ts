import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface CategoryCustomField {
  id: string;
  category_id: string;
  field_name: string;
  field_type: 'NUMBER' | 'TEXT';
  user_id: string;
  created_at: string;
  updated_at: string;
}

export const useCategoryCustomFields = (categoryId?: string) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['category_custom_fields', categoryId],
    queryFn: async () => {
      let query = supabase
        .from('category_custom_fields')
        .select('*')
        .order('created_at', { ascending: true });
      
      if (categoryId) {
        query = query.eq('category_id', categoryId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as CategoryCustomField[];
    },
    enabled: !!user,
  });
};

export const useAddCategoryCustomFields = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (fields: { category_id: string; field_name: string; field_type: 'NUMBER' | 'TEXT' }[]) => {
      const fieldsWithUserId = fields.map(f => ({ ...f, user_id: user?.id }));
      
      const { data, error } = await supabase
        .from('category_custom_fields')
        .insert(fieldsWithUserId)
        .select();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['category_custom_fields'] });
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن فیلدها', { description: error.message });
    },
  });
};

export const useDeleteCategoryCustomField = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('category_custom_fields')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['category_custom_fields'] });
    },
    onError: (error) => {
      toast.error('خطا در حذف فیلد', { description: error.message });
    },
  });
};
