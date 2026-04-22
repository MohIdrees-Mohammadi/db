import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface SaleItem {
  productId: string;
  quantity: number;
  price: number;
  discount: number;
}

export interface Customer {
  id: string;
  name: string;
  phone: string | null;
}

export interface Sale {
  id: string;
  invoice_number: string;
  customer_id: string | null;
  items: SaleItem[];
  total_amount: number;
  discount: number;
  payment_type: 'cash' | 'installment';
  guarantor_id: string | null;
  installment_months: number | null;
  paid_amount: number;
  remaining_amount: number;
  date: string;
  status: 'completed' | 'returned' | 'partial-return';
  created_at: string;
  updated_at: string;
  customer?: Customer | null;
}

export const useSales = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['sales', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('sales')
        .select(`
          *,
          customer:customers(id, name, phone)
        `)
        .order('date', { ascending: false });
      
      if (error) throw error;
      return data as unknown as Sale[];
    },
    enabled: !!user,
  });
};

export const useAddSale = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (sale: Omit<Sale, 'id' | 'created_at' | 'updated_at'>) => {
      // 1. Create the sale record
      const { data, error } = await supabase
        .from('sales')
        .insert([{ 
          invoice_number: sale.invoice_number,
          customer_id: sale.customer_id,
          items: JSON.parse(JSON.stringify(sale.items)),
          total_amount: sale.total_amount,
          discount: sale.discount,
          payment_type: sale.payment_type,
          guarantor_id: sale.guarantor_id,
          installment_months: sale.installment_months,
          paid_amount: sale.paid_amount,
          remaining_amount: sale.remaining_amount,
          date: sale.date,
          status: sale.status,
          user_id: user?.id 
        }])
        .select()
        .single();
      
      if (error) throw error;

      // 2. Update product quantities (reduce stock)
      for (const item of sale.items) {
        // Get current product quantity
        const { data: product, error: productError } = await supabase
          .from('products')
          .select('quantity')
          .eq('id', item.productId)
          .single();
        
        if (productError) {
          console.error('Error fetching product:', productError);
          continue;
        }
        
        const newQuantity = Math.max(0, (product?.quantity || 0) - item.quantity);
        
        const { error: updateError } = await supabase
          .from('products')
          .update({ quantity: newQuantity })
          .eq('id', item.productId);
        
        if (updateError) {
          console.error('Error updating product quantity:', updateError);
        }
      }

      // 3. Update customer's total_purchases count
      if (sale.customer_id) {
        const { data: customer, error: customerError } = await supabase
          .from('customers')
          .select('total_purchases')
          .eq('id', sale.customer_id)
          .single();
        
        if (!customerError && customer) {
          const newTotalPurchases = (customer.total_purchases || 0) + 1;
          
          await supabase
            .from('customers')
            .update({ total_purchases: newTotalPurchases })
            .eq('id', sale.customer_id);
        }
      }

      return data;
    },
    onSuccess: () => {
      // Invalidate all related queries to refresh data
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('فروش با موفقیت ثبت شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت فروش', { description: error.message });
    },
  });
};

export const useUpdateSaleStatus = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Sale['status'] }) => {
      const { error } = await supabase
        .from('sales')
        .update({ status })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
    },
    onError: (error) => {
      toast.error('خطا در بروزرسانی وضعیت', { description: error.message });
    },
  });
};

export const useDeleteSale = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('sales')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      queryClient.invalidateQueries({ queryKey: ['products'] });
      queryClient.invalidateQueries({ queryKey: ['customers'] });
      toast.success('فاکتور با موفقیت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف فاکتور', { description: error.message });
    },
  });
};
