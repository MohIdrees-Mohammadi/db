import { Navigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import HostingSuspendedScreen from './HostingSuspendedScreen';

interface ProtectedRouteProps {
  children: React.ReactNode;
}

const ProtectedRoute = ({ children }: ProtectedRouteProps) => {
  const { user, loading } = useAuth();

  // Check if user's organization hosting is active
  const { data: hostingStatus, isLoading: hostingLoading } = useQuery({
    queryKey: ['hosting-status', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data: profile } = await supabase
        .from('profiles')
        .select('organization_id')
        .eq('user_id', user.id)
        .maybeSingle();
      if (!profile?.organization_id) return { active: true }; // no org = super admin or unassigned

      const { data: org } = await supabase
        .from('organizations')
        .select('hosting_active, hosting_expires_at, domain_active, domain_expires_at, is_active')
        .eq('id', profile.organization_id)
        .maybeSingle();
      if (!org) return { active: true };

      // Check if hosting has expired
      const now = new Date();
      const hostingExpired = org.hosting_expires_at && new Date(org.hosting_expires_at) < now;
      const domainExpired = org.domain_expires_at && new Date(org.domain_expires_at) < now;

      const isActive = org.is_active && org.hosting_active && !hostingExpired && org.domain_active && !domainExpired;
      return { active: isActive };
    },
    enabled: !!user?.id,
    staleTime: 60000,
  });

  if (loading || hostingLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (hostingStatus && !hostingStatus.active) {
    return <HostingSuspendedScreen />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
