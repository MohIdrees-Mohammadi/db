import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface PurchaseItem {
  productId: string;
  quantity: number;
  costPrice: number;
}

export interface Supplier {
  id: string;
  name: string;
  phone: string | null;
}

export interface Purchase {
  id: string;
  supplier_id: string | null;
  items: PurchaseItem[];
  total_amount: number;
  paid_amount: number;
  date: string;
  created_at: string;
  updated_at: string;
  supplier?: Supplier | null;
}

export const usePurchases = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['purchases', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('purchases')
        .select(`
          *,
          supplier:suppliers(id, name, phone)
        `)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data as unknown as Purchase[];
    },
    enabled: !!user,
  });
};

export const useAddPurchase = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (purchase: Omit<Purchase, 'id' | 'created_at' | 'updated_at'>) => {
      // First, insert the purchase record
      const { data, error } = await supabase
        .from('purchases')
        .insert([{ 
          supplier_id: purchase.supplier_id,
          items: JSON.parse(JSON.stringify(purchase.items)),
          total_amount: purchase.total_amount,
          paid_amount: purchase.paid_amount,
          date: purchase.date,
          user_id: user?.id 
        }])
        .select()
        .single();
      
      if (error) throw error;
      
      // Then, update product quantities for each item
      for (const item of purchase.items) {
        // Get current product quantity
        const { data: productData, error: fetchError } = await supabase
          .from('products')
          .select('quantity, cost_price')
          .eq('id', item.productId)
          .single();
        
        if (fetchError) {
          console.error('Error fetching product:', fetchError);
          continue;
        }
        
        // Update product quantity (add purchased quantity) and cost price
        const newQuantity = (productData?.quantity || 0) + item.quantity;
        const { error: updateError } = await supabase
          .from('products')
          .update({ 
            quantity: newQuantity,
            cost_price: item.costPrice // Update cost price to latest purchase price
          })
          .eq('id', item.productId);
        
        if (updateError) {
          console.error('Error updating product quantity:', updateError);
        }
      }
      
      // Update supplier stats
      if (purchase.supplier_id) {
        const { data: supplierData } = await supabase
          .from('suppliers')
          .select('total_purchases, total_amount')
          .eq('id', purchase.supplier_id)
          .single();
        
        if (supplierData) {
          await supabase
            .from('suppliers')
            .update({
              total_purchases: (supplierData.total_purchases || 0) + 1,
              total_amount: (supplierData.total_amount || 0) + purchase.total_amount,
            })
            .eq('id', purchase.supplier_id);
        }
      }
      
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['suppliers'] });
      toast.success('خرید با موفقیت ثبت شد و موجودی انبار بروزرسانی شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت خرید', { description: error.message });
    },
  });
};

export const useUpdatePurchasePayment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ purchaseId, newPaidAmount }: { purchaseId: string; newPaidAmount: number }) => {
      const { data, error } = await supabase
        .from('purchases')
        .update({ paid_amount: newPaidAmount })
        .eq('id', purchaseId)
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['purchases'] });
      toast.success('پرداخت با موفقیت ثبت شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت پرداخت', { description: error.message });
    },
  });
};
