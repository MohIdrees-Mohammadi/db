import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';

export const useAllowedPages = () => {
  const { user } = useAuth();

  const { data: allowedPages, isLoading } = useQuery({
    queryKey: ['org-allowed-pages', user?.id],
    queryFn: async (): Promise<string[] | null> => {
      if (!user?.id) return null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!profile?.organization_id) return null;
      const { data: org } = await supabase
        .from('organizations')
        .select('features')
        .eq('id', profile.organization_id)
        .maybeSingle();
      return (org?.features as any)?.allowed_pages || null;
    },
    enabled: !!user?.id,
  });

  // If allowedPages is null, it means no restrictions (all pages allowed)
  const hasPage = (pagePath: string): boolean => {
    if (!allowedPages) return true;
    return allowedPages.includes(pagePath);
  };

  return { allowedPages, isLoading, hasPage };
};
