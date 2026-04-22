import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useUserManagement, useProfiles, useUserRoles, AppRole } from '@/hooks/useUserRoles';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2, Plus, Settings, LogOut, Users, Shield, ShoppingCart, Package,
  Mail, Lock, Phone, User, CheckCircle2, Loader2, MoreVertical, Trash2
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from '@/components/ui/select';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

const OrgAdminDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();
  const { updateRole } = useUserManagement();
  
  const [showCreateUserDialog, setShowCreateUserDialog] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    displayName: '',
    phone: '',
    role: 'sales' as AppRole,
  });

  // Get current user's organization
  const { data: currentProfile } = useQuery({
    queryKey: ['current-profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!user?.id,
  });

  // Get organization details
  const { data: organization, isLoading: orgLoading } = useQuery({
    queryKey: ['org-details', currentProfile?.organization_id],
    queryFn: async () => {
      if (!currentProfile?.organization_id) return null;
      const { data, error } = await supabase
        .from('organizations')
        .select('*')
        .eq('id', currentProfile.organization_id)
        .single();
      if (error) throw error;
      return data;
    },
    enabled: !!currentProfile?.organization_id,
  });

  // Get organization members
  const { data: members = [], isLoading: membersLoading } = useQuery({
    queryKey: ['org-members', currentProfile?.organization_id],
    queryFn: async () => {
      if (!currentProfile?.organization_id) return [];
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('organization_id', currentProfile.organization_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: !!currentProfile?.organization_id,
  });

  // Get user roles
  const { data: userRoles = [] } = useQuery({
    queryKey: ['user-roles'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('user_roles')
        .select('*');
      if (error) throw error;
      return data;
    },
  });

  const getUserRole = (userId: string) => {
    return userRoles.find(r => r.user_id === userId)?.role || null;
  };

  // Delete user mutation
  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      await supabase.from('user_roles').delete().eq('user_id', userId);
      const { error } = await supabase.from('profiles').delete().eq('user_id', userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      toast.success('کاربر با موفقیت حذف شد');
    },
    onError: () => {
      toast.error('خطا در حذف کاربر');
    },
  });

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentProfile?.organization_id) {
      toast.error('سازمان یافت نشد');
      return;
    }

    setIsCreating(true);
    try {
      const response = await supabase.functions.invoke('create-user', {
        body: {
          email: newUser.email,
          password: newUser.password,
          displayName: newUser.displayName,
          phone: newUser.phone,
          role: newUser.role,
          organizationId: currentProfile.organization_id,
        },
      });

      if (response.error) throw new Error(response.error.message);
      if (response.data?.error) throw new Error(response.data.error);

      queryClient.invalidateQueries({ queryKey: ['org-members'] });
      toast.success('کاربر جدید با موفقیت ایجاد شد');
      setShowCreateUserDialog(false);
      setNewUser({ email: '', password: '', displayName: '', phone: '', role: 'sales' });
    } catch (error: any) {
      toast.error(error.message || 'خطا در ایجاد کاربر');
    } finally {
      setIsCreating(false);
    }
  };

  const handleLogout = async () => {
    await signOut();
    navigate('/login');
  };

  const getRoleColor = (role: string | null) => {
    switch (role) {
      case 'admin':
        return { label: 'مدیر', color: 'bg-primary/10 text-primary border-primary/20', icon: Shield };
      case 'sales':
        return { label: 'فروشات', color: 'bg-success/10 text-success border-success/20', icon: ShoppingCart };
      case 'storekeeper':
        return { label: 'انباردار', color: 'bg-warning/10 text-warning border-warning/20', icon: Package };
      default:
        return { label: 'کاربر', color: 'bg-muted text-muted-foreground', icon: User };
    }
  };

  if (orgLoading || membersLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4" dir="rtl">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">در حال بارگیری...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5" dir="rtl">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-card/80 backdrop-blur-xl border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center">
              <Building2 className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h1 className="text-lg font-black text-foreground">{organization?.name}</h1>
              <p className="text-xs text-muted-foreground">مدیریت کاربران</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleLogout}
              className="p-2 rounded-lg hover:bg-destructive/10 text-destructive transition-colors"
              title="خروج"
            >
              <LogOut className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h2 className="text-2xl font-black text-foreground">کاربران</h2>
            <p className="text-muted-foreground text-sm">مدیریت کاربران سازمان</p>
          </div>
          <Dialog open={showCreateUserDialog} onOpenChange={setShowCreateUserDialog}>
            <button
              onClick={() => setShowCreateUserDialog(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-primary to-indigo-600 text-white rounded-xl font-bold hover:shadow-lg transition-all"
            >
              <Plus className="w-5 h-5" />
              کاربر جدید
            </button>

            <DialogContent dir="rtl" className="max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <Plus className="w-5 h-5 text-primary" />
                  </div>
                  کاربر جدید
                </DialogTitle>
              </DialogHeader>

              <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">نام و نام خانوادگی</label>
                  <input
                    type="text"
                    placeholder="محمد احمدی"
                    value={newUser.displayName}
                    onChange={(e) => setNewUser(prev => ({ ...prev, displayName: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary focus:bg-background transition-all outline-none"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">ایمیل</label>
                  <input
                    type="email"
                    placeholder="user@example.com"
                    value={newUser.email}
                    onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary focus:bg-background transition-all outline-none"
                    dir="ltr"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">رمز عبور</label>
                  <input
                    type="password"
                    placeholder="حداقل ۶ کاراکتر"
                    value={newUser.password}
                    onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary focus:bg-background transition-all outline-none"
                    dir="ltr"
                    required
                    minLength={6}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">شماره تماس</label>
                  <input
                    type="tel"
                    placeholder="0700000000"
                    value={newUser.phone}
                    onChange={(e) => setNewUser(prev => ({ ...prev, phone: e.target.value }))}
                    className="w-full h-12 px-4 rounded-xl bg-muted/50 border-2 border-transparent focus:border-primary focus:bg-background transition-all outline-none"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">نقش</label>
                  <Select
                    value={newUser.role}
                    onValueChange={(value: AppRole) => setNewUser(prev => ({ ...prev, role: value }))}
                  >
                    <SelectTrigger className="w-full h-12">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="sales">فروشات</SelectItem>
                      <SelectItem value="storekeeper">انباردار</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setShowCreateUserDialog(false)}
                    className="flex-1"
                  >
                    انصراف
                  </Button>
                  <Button
                    type="submit"
                    disabled={isCreating}
                    className="flex-1"
                  >
                    {isCreating ? 'در حال ایجاد...' : 'ایجاد'}
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        {/* Members List */}
        <div className="grid gap-4">
          {members.map((member) => {
            const role = getUserRole(member.user_id);
            const roleInfo = getRoleColor(role);
            const RoleIcon = roleInfo.icon;
            const isCurrentUser = member.user_id === user?.id;

            return (
              <div
                key={member.id}
                className="bg-card border-2 border-border rounded-xl p-5 hover:border-primary/50 transition-all flex items-center justify-between"
              >
                <div className="flex items-center gap-4 flex-1">
                  <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center font-bold text-primary">
                    {member.display_name?.charAt(0).toUpperCase() || 'U'}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-bold text-foreground">{member.display_name}</p>
                      {isCurrentUser && <span className="text-xs text-muted-foreground">(شما)</span>}
                    </div>
                    <p className="text-sm text-muted-foreground">{member.phone || 'شماره ثبت نشده'}</p>
                    <div className="mt-2">
                      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-sm font-bold border ${roleInfo.color}`}>
                        <RoleIcon className="w-4 h-4" />
                        {roleInfo.label}
                      </span>
                    </div>
                  </div>
                </div>

                {!isCurrentUser && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <button className="p-2 hover:bg-muted rounded-lg transition-colors">
                        <MoreVertical className="w-5 h-5 text-muted-foreground" />
                      </button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => deleteUserMutation.mutate(member.user_id)}
                        className="text-destructive"
                      >
                        <Trash2 className="w-4 h-4 ml-2" />
                        حذف کاربر
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};

export default OrgAdminDashboard;
