import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Camera {
  id: string;
  user_id: string;
  organization_id: string | null;
  name: string;
  stream_url: string;
  location: string | null;
  category: string;
  is_active: boolean;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export const useCameras = () => {
  const { user } = useAuth();

  const query = useQuery({
    queryKey: ['cameras'],
    queryFn: async (): Promise<Camera[]> => {
      const { data, error } = await supabase
        .from('cameras')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []) as Camera[];
    },
    enabled: !!user,
  });

  const queryClient = useQueryClient();

  const addCamera = useMutation({
    mutationFn: async (camera: Omit<Camera, 'id' | 'user_id' | 'organization_id' | 'created_at' | 'updated_at'>) => {
      if (!user) throw new Error('Not authenticated');
      const { data, error } = await supabase
        .from('cameras')
        .insert({ ...camera, user_id: user.id })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cameras'] });
      toast.success('کمره با موفقیت اضافه شد');
    },
    onError: () => toast.error('خطا در اضافه کردن کمره'),
  });

  const updateCamera = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Camera> & { id: string }) => {
      const { data, error } = await supabase
        .from('cameras')
        .update(updates)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cameras'] });
      toast.success('کمره بروزرسانی شد');
    },
    onError: () => toast.error('خطا در بروزرسانی کمره'),
  });

  const deleteCamera = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('cameras').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cameras'] });
      toast.success('کمره حذف شد');
    },
    onError: () => toast.error('خطا در حذف کمره'),
  });

  return { ...query, addCamera, updateCamera, deleteCamera };
};
