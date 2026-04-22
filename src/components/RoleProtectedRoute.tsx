import { Navigate, useLocation } from 'react-router-dom';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

interface RoleProtectedRouteProps {
  children: React.ReactNode;
}

const RoleProtectedRoute = ({ children }: RoleProtectedRouteProps) => {
  const { canAccess, isLoading } = useRoleAccess();
  const { user } = useAuth();
  const location = useLocation();

  const { data: orgFeatures, isLoading: orgLoading } = useQuery({
    queryKey: ['org-allowed-pages', user?.id],
    queryFn: async () => {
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

  if (isLoading || orgLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!canAccess(location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  // Check org-level page restrictions
  if (orgFeatures && !orgFeatures.includes(location.pathname)) {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

export default RoleProtectedRoute;
