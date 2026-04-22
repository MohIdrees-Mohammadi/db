import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface SupplierReturnItem {
  productId: string;
  quantity: number;
  reason: string;
}

export interface SupplierReturn {
  id: string;
  supplier_id: string | null;
  purchase_id: string | null;
  items: SupplierReturnItem[];
  reason: string;
  total_amount: number;
  date: string;
  created_at: string;
  updated_at: string;
}

export const useSupplierReturns = () => {
  const { user } = useAuth();

  return useQuery({
    queryKey: ['supplier_returns', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('supplier_returns')
        .select('*')
        .eq('user_id', user!.id)
        .order('date', { ascending: false });

      if (error) throw error;
      return data as unknown as SupplierReturn[];
    },
    enabled: !!user,
  });
};

export const useAddSupplierReturn = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();

  return useMutation({
    mutationFn: async (returnData: {
      supplier_id: string;
      purchase_id?: string | null;
      items: SupplierReturnItem[];
      reason: string;
      total_amount: number;
      date: string;
    }) => {
      if (!user?.id) throw new Error('User not authenticated');

      const { data, error } = await supabase
        .from('supplier_returns')
        .insert([{
          supplier_id: returnData.supplier_id,
          purchase_id: returnData.purchase_id || null,
          items: JSON.parse(JSON.stringify(returnData.items)),
          reason: returnData.reason,
          total_amount: returnData.total_amount,
          date: returnData.date,
          user_id: user.id,
        }])
        .select()
        .single();

      if (error) throw error;

      // Deduct inventory for each returned item
      for (const item of returnData.items) {
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('quantity')
          .eq('id', item.productId)
          .eq('user_id', user.id)
          .maybeSingle();

        if (productError) throw productError;
        if (!product) throw new Error(`Product not found: ${item.productId}`);

        const newQuantity = Math.max(0, (product.quantity || 0) - item.quantity);
        const { error: updateError } = await supabase
          .from('products')
          .update({ quantity: newQuantity })
          .eq('id', item.productId)
          .eq('user_id', user.id);

        if (updateError) throw updateError;
      }

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['supplier_returns'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      toast.success('برگشت به تأمین‌کننده با موفقیت ثبت شد و موجودی انبار کاهش یافت');
    },
    onError: (error) => {
      toast.error('خطا در ثبت برگشت به تأمین‌کننده', { description: error.message });
    },
  });
};
