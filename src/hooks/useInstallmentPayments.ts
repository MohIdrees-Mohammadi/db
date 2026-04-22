import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface InstallmentPayment {
  id: string;
  user_id: string;
  sale_id: string;
  amount: number;
  payment_date: string;
  due_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const useInstallmentPayments = (saleId?: string) => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['installment_payments', saleId, user?.id],
    queryFn: async () => {
      let query = supabase
        .from('installment_payments')
        .select('*')
        .eq('user_id', user!.id)
        .order('payment_date', { ascending: true });
      
      if (saleId) {
        query = query.eq('sale_id', saleId);
      }
      
      const { data, error } = await query;
      
      if (error) throw error;
      return data as InstallmentPayment[];
    },
    enabled: !!user,
  });
};

export const useAddInstallmentPayment = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (payment: Omit<InstallmentPayment, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      // 1. Create the payment record
      const { data, error } = await supabase
        .from('installment_payments')
        .insert([{ 
          ...payment,
          user_id: user?.id 
        }])
        .select()
        .single();
      
      if (error) throw error;

      // 2. Update the sale's paid_amount and remaining_amount
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .select('paid_amount, remaining_amount')
        .eq('id', payment.sale_id)
        .single();
      
      if (saleError) throw saleError;

      const newPaidAmount = Number(sale.paid_amount) + Number(payment.amount);
      const newRemainingAmount = Math.max(0, Number(sale.remaining_amount) - Number(payment.amount));

      const { error: updateError } = await supabase
        .from('sales')
        .update({ 
          paid_amount: newPaidAmount,
          remaining_amount: newRemainingAmount 
        })
        .eq('id', payment.sale_id);
      
      if (updateError) throw updateError;

      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['installment_payments'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('پرداخت با موفقیت ثبت شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت پرداخت', { description: error.message });
    },
  });
};

export const useDeleteInstallmentPayment = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async ({ paymentId, saleId, amount }: { paymentId: string; saleId: string; amount: number }) => {
      // 1. Delete the payment
      const { error } = await supabase
        .from('installment_payments')
        .delete()
        .eq('id', paymentId);
      
      if (error) throw error;

      // 2. Update the sale's paid_amount and remaining_amount
      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .select('paid_amount, remaining_amount, total_amount')
        .eq('id', saleId)
        .single();
      
      if (saleError) throw saleError;

      const newPaidAmount = Math.max(0, Number(sale.paid_amount) - amount);
      const newRemainingAmount = Number(sale.total_amount) - newPaidAmount;

      const { error: updateError } = await supabase
        .from('sales')
        .update({ 
          paid_amount: newPaidAmount,
          remaining_amount: newRemainingAmount 
        })
        .eq('id', saleId);
      
      if (updateError) throw updateError;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['installment_payments'] });
      queryClient.invalidateQueries({ queryKey: ['sales'] });
      toast.success('پرداخت حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف پرداخت', { description: error.message });
    },
  });
};
