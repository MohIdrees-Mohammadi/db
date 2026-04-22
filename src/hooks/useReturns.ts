import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface ReturnItem {
  productId: string;
  quantity: number;
}

export interface Return {
  id: string;
  sale_id: string | null;
  items: ReturnItem[];
  refund_amount: number;
  date: string;
  created_at: string;
  updated_at: string;
}

export const useReturns = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['returns', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('returns')
        .select('*')
        .eq('user_id', user!.id)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data as unknown as Return[];
    },
    enabled: !!user,
  });
};

export const useAddReturn = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (returnItem: Omit<Return, 'id' | 'created_at' | 'updated_at'>) => {
      if (!user?.id) {
        throw new Error('User not authenticated');
      }

      // Insert return record
      const { data, error } = await supabase
        .from('returns')
        .insert([{ 
          sale_id: returnItem.sale_id,
          items: JSON.parse(JSON.stringify(returnItem.items)),
          refund_amount: returnItem.refund_amount,
          date: returnItem.date,
          user_id: user.id,
        }])
        .select()
        .single();
      
      if (error) throw error;

      // Restore inventory for each returned item
      for (const item of returnItem.items) {
        // Get current quantity
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('quantity')
          .eq('id', item.productId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (productError) throw productError;
        if (!product) {
          throw new Error(`Product not found or not accessible: ${item.productId}`);
        }

        // Increase quantity by returned amount
        const newQuantity = (product.quantity || 0) + item.quantity;
        const { data: updatedRows, error: updateError } = await supabase
          .from('products')
          .update({ quantity: newQuantity })
          .eq('id', item.productId)
          .eq('user_id', user.id)
          .select('id');

        if (updateError) throw updateError;
        if (!updatedRows || updatedRows.length === 0) {
          throw new Error(`Failed to update inventory for product: ${item.productId}`);
        }
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['returns'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('برگشت با موفقیت ثبت شد و موجودی انبار بروزرسانی شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت برگشت', { description: error.message });
    },
  });
};
