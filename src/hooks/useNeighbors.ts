import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Neighbor {
  id: string;
  user_id: string;
  name: string;
  shop_name: string | null;
  phone: string | null;
  created_at: string;
  updated_at: string;
}

export interface NeighborTransaction {
  id: string;
  user_id: string;
  neighbor_id: string;
  transaction_type: 'borrowed' | 'lent';
  item_description: string;
  quantity: number;
  unit_price: number;
  total_value: number;
  status: 'active' | 'settled';
  settled_at: string | null;
  date: string;
  created_at: string;
  updated_at: string;
  neighbor?: Neighbor;
}

export const useNeighbors = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['neighbors', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('neighbors')
        .select('*')
        .order('name', { ascending: true });
      
      if (error) throw error;
      return data as Neighbor[];
    },
    enabled: !!user,
  });
};

export const useAddNeighbor = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (neighbor: Omit<Neighbor, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('neighbors')
        .insert([{ ...neighbor, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighbors'] });
      toast.success('همسایه جدید اضافه شد');
    },
    onError: (error) => {
      toast.error('خطا در اضافه کردن همسایه', { description: error.message });
    },
  });
};

export const useNeighborTransactions = () => {
  const { user } = useAuth();
  
  return useQuery({
    queryKey: ['neighbor_transactions', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('neighbor_transactions')
        .select(`
          *,
          neighbor:neighbors(*)
        `)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data as NeighborTransaction[];
    },
    enabled: !!user,
  });
};

export const useAddNeighborTransaction = () => {
  const queryClient = useQueryClient();
  const { user } = useAuth();
  
  return useMutation({
    mutationFn: async (transaction: {
      neighbor_id: string;
      transaction_type: 'borrowed' | 'lent';
      item_description: string;
      quantity: number;
      unit_price: number;
      date?: string;
    }) => {
      const { data, error } = await supabase
        .from('neighbor_transactions')
        .insert([{ ...transaction, user_id: user?.id }])
        .select()
        .single();
      
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighbor_transactions'] });
      toast.success('تراکنش ثبت شد');
    },
    onError: (error) => {
      toast.error('خطا در ثبت تراکنش', { description: error.message });
    },
  });
};

export const useSettleTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('neighbor_transactions')
        .update({ status: 'settled', settled_at: new Date().toISOString() })
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighbor_transactions'] });
      toast.success('تراکنش تصفیه شد');
    },
    onError: (error) => {
      toast.error('خطا در تصفیه تراکنش', { description: error.message });
    },
  });
};

export const useDeleteNeighborTransaction = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from('neighbor_transactions')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['neighbor_transactions'] });
      toast.success('تراکنش حذف شد');
    },
    onError: (error) => {
      toast.error('خطا در حذف تراکنش', { description: error.message });
    },
  });
};
