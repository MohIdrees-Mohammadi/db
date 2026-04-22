import { useState } from 'react';
import { useProfiles, useUserRoles, useUserManagement, useIsAdmin, AppRole } from '@/hooks/useUserRoles';
import { useAuth } from '@/hooks/useAuth';
import { useOrgLimits } from '@/hooks/useOrgLimits';
import { formatNumber } from '@/lib/formatters';
import { supabase } from '@/integrations/supabase/client';
import { 
  Users as UsersIcon, 
  Shield, 
  ShoppingCart, 
  Package, 
  Search, 
  UserPlus,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Mail,
  Lock,
  User,
  Phone,
  Trash2,
  Edit3,
  ToggleLeft,
  ToggleRight,
  UserX,
  UserCheck,
  Calendar
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from 'sonner';
import { useQueryClient } from '@tanstack/react-query';

const ROLE_CONFIG: Record<AppRole, { label: string; labelFa: string; icon: typeof Shield; colorClass: string; bgClass: string }> = {
  admin: {
    label: 'Admin',
    labelFa: 'مدیر سیستم',
    icon: Shield,
    colorClass: 'text-primary',
    bgClass: 'bg-primary/10 border-primary/20',
  },
  sales: {
    label: 'Sales',
    labelFa: 'بخش فروشات',
    icon: ShoppingCart,
    colorClass: 'text-success',
    bgClass: 'bg-success/10 border-success/20',
  },
  storekeeper: {
    label: 'Storekeeper',
    labelFa: 'مدیریت انبار',
    icon: Package,
    colorClass: 'text-warning',
    bgClass: 'bg-warning/10 border-warning/20',
  },
};

const Users = () => {
  const { user } = useAuth();
  const { data: profiles = [], isLoading: profilesLoading } = useProfiles();
  const { data: userRoles = [], isLoading: rolesLoading } = useUserRoles();
  const { isAdmin } = useIsAdmin();
  const { updateRole, updateProfile, deleteUser, isDeleting } = useUserManagement();
  const queryClient = useQueryClient();
  const { data: orgLimits } = useOrgLimits();

  const isUserLimitReached = orgLimits != null && orgLimits.currentUsers >= orgLimits.maxUsers;
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [roleFilter, setRoleFilter] = useState<'all' | AppRole>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<{ userId: string; name: string } | null>(null);
  
  // New user form state
  const [newUser, setNewUser] = useState({
    email: '',
    password: '',
    displayName: '',
    phone: '',
    role: 'sales' as AppRole
  });

  const isLoading = profilesLoading || rolesLoading;

  const getUserRole = (userId: string): AppRole | null => {
    const role = userRoles.find(r => r.user_id === userId);
    return role?.role || null;
  };

  // Filter profiles
  const filteredProfiles = profiles.filter(profile => {
    const matchesSearch = profile.display_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.phone?.includes(searchTerm);
    const matchesStatus = statusFilter === 'all' || 
      (statusFilter === 'active' && profile.is_active) || 
      (statusFilter === 'inactive' && !profile.is_active);
    const userRole = getUserRole(profile.user_id);
    const matchesRole = roleFilter === 'all' || userRole === roleFilter;
    return matchesSearch && matchesStatus && matchesRole;
  });

  const roleCounts = {
    total: profiles.length,
    admin: userRoles.filter(r => r.role === 'admin').length,
    sales: userRoles.filter(r => r.role === 'sales').length,
    storekeeper: userRoles.filter(r => r.role === 'storekeeper').length,
  };

  const handleRoleChange = (userId: string, newRole: AppRole) => {
    updateRole({ userId, role: newRole }, {
      onSuccess: () => toast.success('نقش کاربر با موفقیت تغییر کرد'),
      onError: () => toast.error('خطا در تغییر نقش کاربر'),
    });
  };

  const handleToggleActive = (userId: string, isActive: boolean) => {
    updateProfile({ userId, updates: { is_active: !isActive } }, {
      onSuccess: () => toast.success(isActive ? 'کاربر غیرفعال شد' : 'کاربر فعال شد'),
      onError: () => toast.error('خطا در تغییر وضعیت کاربر'),
    });
  };

  const handleDeleteUser = () => {
    if (!deleteTarget) return;
    deleteUser(deleteTarget.userId, {
      onSuccess: () => {
        toast.success(`کاربر "${deleteTarget.name}" با موفقیت حذف شد`);
        setDeleteTarget(null);
      },
      onError: () => toast.error('خطا در حذف کاربر'),
    });
  };

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isUserLimitReached) {
      toast.error(`سقف تعداد کاربران (${orgLimits?.maxUsers}) پر شده است. برای افزایش با مدیریت تماس بگیرید.`);
      return;
    }
    if (!newUser.email || !newUser.password || !newUser.displayName) {
      toast.error('لطفاً تمام فیلدهای ضروری را پر کنید');
      return;
    }
    if (newUser.password.length < 6) {
      toast.error('رمز عبور باید حداقل ۶ کاراکتر باشد');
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
        },
      });
      if (response.error) throw new Error(response.error.message || 'خطا در ایجاد کاربر');
      if (response.data?.error) throw new Error(response.data.error);
      queryClient.invalidateQueries({ queryKey: ['profiles'] });
      queryClient.invalidateQueries({ queryKey: ['user-roles'] });
      toast.success('کاربر جدید با موفقیت ایجاد شد');
      setIsDialogOpen(false);
      setNewUser({ email: '', password: '', displayName: '', phone: '', role: 'sales' });
    } catch (error: any) {
      console.error('Error creating user:', error);
      const msg = error.message || '';
      // Translate common errors to Persian
      if (msg.includes('already been registered') || msg.includes('already exists')) {
        toast.error('این ایمیل قبلاً ثبت شده است. لطفاً ایمیل دیگری وارد کنید.');
      } else if (msg.includes('سقف تعداد کاربران')) {
        toast.error(`سقف کاربران سازمان شما پر شده است (${orgLimits?.currentUsers}/${orgLimits?.maxUsers}). برای افزایش با پشتیبانی تماس بگیرید.`);
      } else if (msg.includes('invalid') && msg.includes('email')) {
        toast.error('فرمت ایمیل وارد شده صحیح نیست.');
      } else if (msg.includes('weak') || msg.includes('password')) {
        toast.error('رمز عبور ضعیف است. لطفاً رمز قوی‌تری انتخاب کنید.');
      } else {
        toast.error(msg || 'خطا در ایجاد کاربر');
      }
    } finally {
      setIsCreating(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="loading-spinner" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-6xl mx-auto" dir="rtl">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-3xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground shadow-primary">
            <UsersIcon size={26} />
          </div>
          <div>
            <h1 className="text-2xl font-black text-foreground">مدیریت کاربران</h1>
            <p className="text-sm text-muted-foreground mt-0.5">کنترل امنیت و مدیریت حساب‌های کاربری تیم</p>
          </div>
        </div>
        {isAdmin && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <button className="btn-enterprise-primary w-full sm:w-auto" disabled={isUserLimitReached}
                title={isUserLimitReached ? `سقف کاربران (${orgLimits?.maxUsers}) پر شده` : ''}>
                <UserPlus size={18} />
                {isUserLimitReached ? `سقف کاربران پر (${orgLimits?.currentUsers}/${orgLimits?.maxUsers})` : 'ثبت کاربر جدید'}
              </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md max-w-[calc(100vw-2rem)] mx-auto">
              <DialogHeader>
                <DialogTitle className="text-lg font-bold flex items-center gap-2">
                  <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                    <UserPlus className="w-5 h-5 text-primary" />
                  </div>
                  ایجاد کاربر جدید
                </DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="space-y-4 mt-4">
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">نام و نام خانوادگی *</label>
                  <div className="relative">
                    <User className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input type="text" placeholder="محمد احمدی" value={newUser.displayName}
                      onChange={(e) => setNewUser(prev => ({ ...prev, displayName: e.target.value }))}
                      className="input-enterprise pr-10 w-full" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">ایمیل *</label>
                  <div className="relative">
                    <Mail className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input type="email" placeholder="user@example.com" value={newUser.email}
                      onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                      className="input-enterprise pr-10 w-full" dir="ltr" required />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">رمز عبور *</label>
                  <div className="relative">
                    <Lock className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input type="password" placeholder="حداقل ۶ کاراکتر" value={newUser.password}
                      onChange={(e) => setNewUser(prev => ({ ...prev, password: e.target.value }))}
                      className="input-enterprise pr-10 w-full" dir="ltr" required minLength={6} />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">شماره تماس</label>
                  <div className="relative">
                    <Phone className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <input type="tel" placeholder="0700000000" value={newUser.phone}
                      onChange={(e) => setNewUser(prev => ({ ...prev, phone: e.target.value }))}
                      className="input-enterprise pr-10 w-full" dir="ltr" />
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-bold text-foreground">نقش و سطح دسترسی *</label>
                  <Select value={newUser.role} onValueChange={(value: AppRole) => setNewUser(prev => ({ ...prev, role: value }))}>
                    <SelectTrigger className="w-full h-12 rounded-xl border-2 border-border bg-background">
                      <SelectValue placeholder="انتخاب نقش" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                        <SelectItem key={key} value={key}>
                          <div className="flex items-center gap-2">
                            <config.icon size={16} className={config.colorClass} />
                            <span>{config.labelFa}</span>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex gap-3 pt-4">
                  <button type="button" onClick={() => setIsDialogOpen(false)}
                    className="flex-1 py-3 px-4 rounded-xl border-2 border-border bg-background hover:bg-muted transition-colors font-bold">
                    انصراف
                  </button>
                  <button type="submit" disabled={isCreating} className="flex-1 btn-enterprise-primary justify-center">
                    {isCreating ? <><Loader2 className="animate-spin" size={18} /> در حال ایجاد...</> : <><CheckCircle2 size={18} /> ایجاد کاربر</>}
                  </button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'کل پرسنل', count: roleCounts.total, color: 'text-foreground', icon: UsersIcon, bg: 'bg-muted/50' },
          { label: 'مدیران ارشد', count: roleCounts.admin, color: 'text-primary', icon: Shield, bg: 'bg-primary/5' },
          { label: 'بخش فروشات', count: roleCounts.sales, color: 'text-success', icon: ShoppingCart, bg: 'bg-success/5' },
          { label: 'مدیریت انبار', count: roleCounts.storekeeper, color: 'text-warning', icon: Package, bg: 'bg-warning/5' },
        ].map((stat, i) => (
          <div key={i} className={`glass-card p-4 flex items-center gap-3 ${stat.bg}`}>
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${stat.color} bg-background border border-border`}>
              <stat.icon size={18} />
            </div>
            <div>
              <p className="text-xs font-medium text-muted-foreground">{stat.label}</p>
              <p className={`text-2xl font-black tabular-nums ${stat.color}`}>{formatNumber(stat.count)}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <input type="text" placeholder="جستجوی نام یا تلفن..." value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)} className="input-enterprise pr-10 w-full" />
          </div>
          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as any)}>
            <SelectTrigger className="w-full sm:w-40 h-11 rounded-xl border-2 border-border bg-background">
              <SelectValue placeholder="همه نقش‌ها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه نقش‌ها</SelectItem>
              {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                <SelectItem key={key} value={key}>
                  <div className="flex items-center gap-2">
                    <config.icon size={14} className={config.colorClass} />
                    {config.labelFa}
                  </div>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as any)}>
            <SelectTrigger className="w-full sm:w-36 h-11 rounded-xl border-2 border-border bg-background">
              <SelectValue placeholder="همه وضعیت‌ها" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه وضعیت‌ها</SelectItem>
              <SelectItem value="active">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-success" /> فعال</div>
              </SelectItem>
              <SelectItem value="inactive">
                <div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-muted-foreground" /> غیرفعال</div>
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* User Cards (mobile + desktop) */}
      <div className="grid gap-3">
        {filteredProfiles.length === 0 ? (
          <div className="glass-card p-12 text-center">
            <UsersIcon size={48} className="mx-auto mb-4 text-muted-foreground/40" />
            <p className="text-muted-foreground font-medium">هیچ کاربری یافت نشد</p>
            {(searchTerm || statusFilter !== 'all' || roleFilter !== 'all') && (
              <button onClick={() => { setSearchTerm(''); setStatusFilter('all'); setRoleFilter('all'); }}
                className="mt-3 text-sm text-primary font-bold hover:underline">
                پاک کردن فیلترها
              </button>
            )}
          </div>
        ) : (
          filteredProfiles.map((profile) => {
            const role = getUserRole(profile.user_id);
            const roleConfig = role ? ROLE_CONFIG[role] : null;
            const RoleIcon = roleConfig?.icon || UsersIcon;
            const isCurrentUser = profile.user_id === user?.id;

            return (
              <div key={profile.id} className="glass-card p-4 sm:p-5 hover:border-primary/20 transition-all duration-200 group">
                <div className="flex items-center gap-4">
                  {/* Avatar */}
                  <div className={`w-12 h-12 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center font-black text-lg sm:text-xl flex-shrink-0 border-2 transition-all ${
                    roleConfig ? `${roleConfig.bgClass} ${roleConfig.colorClass}` : 'bg-muted border-border text-foreground'
                  }`}>
                    {profile.display_name?.charAt(0).toUpperCase() || 'U'}
                  </div>

                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="font-bold text-foreground text-base truncate">
                        {profile.display_name || 'کاربر'}
                      </p>
                      {isCurrentUser && (
                        <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary text-[10px] font-bold">شما</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 mt-1 text-xs text-muted-foreground">
                      {profile.phone && (
                        <span className="flex items-center gap-1">
                          <Phone size={12} />
                          <span dir="ltr">{profile.phone}</span>
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar size={12} />
                        {new Date(profile.created_at).toLocaleDateString('fa-IR')}
                      </span>
                    </div>
                  </div>

                  {/* Role Badge */}
                  <div className="hidden sm:flex items-center">
                    {roleConfig ? (
                      <div className={`inline-flex items-center gap-2 px-3 py-2 rounded-xl border ${roleConfig.bgClass} ${roleConfig.colorClass}`}>
                        <RoleIcon size={15} />
                        <span className="font-bold text-sm">{roleConfig.labelFa}</span>
                      </div>
                    ) : (
                      <span className="text-xs text-muted-foreground bg-muted px-3 py-2 rounded-xl">بدون نقش</span>
                    )}
                  </div>

                  {/* Status */}
                  <div className="hidden md:flex items-center">
                    {profile.is_active ? (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-success/5 border border-success/20">
                        <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                        <span className="text-success font-bold text-xs">فعال</span>
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-muted border border-border">
                        <span className="w-2 h-2 rounded-full bg-muted-foreground" />
                        <span className="text-muted-foreground font-medium text-xs">غیرفعال</span>
                      </div>
                    )}
                  </div>

                  {/* Actions */}
                  {isAdmin && !isCurrentUser && (
                    <div className="flex items-center gap-1 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                      {/* Role change dropdown */}
                      <Select
                        value={role || ''}
                        onValueChange={(value: AppRole) => handleRoleChange(profile.user_id, value)}
                      >
                        <SelectTrigger className="w-9 h-9 p-0 border-0 bg-transparent hover:bg-primary/10 rounded-xl [&>svg]:hidden justify-center">
                          <Edit3 size={16} className="text-primary" />
                        </SelectTrigger>
                        <SelectContent align="end">
                          {Object.entries(ROLE_CONFIG).map(([key, config]) => (
                            <SelectItem key={key} value={key} disabled={role === key}>
                              <div className="flex items-center gap-2">
                                <config.icon size={14} className={config.colorClass} />
                                {config.labelFa}
                              </div>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>

                      {/* Toggle active */}
                      <button
                        onClick={() => handleToggleActive(profile.user_id, profile.is_active)}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                          profile.is_active 
                            ? 'hover:bg-warning/10 text-warning' 
                            : 'hover:bg-success/10 text-success'
                        }`}
                        title={profile.is_active ? 'غیرفعال کردن' : 'فعال کردن'}
                      >
                        {profile.is_active ? <ToggleRight size={16} /> : <ToggleLeft size={16} />}
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => setDeleteTarget({ userId: profile.user_id, name: profile.display_name || 'کاربر' })}
                        className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-destructive/10 text-destructive transition-colors"
                        title="حذف کاربر"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  )}
                </div>

                {/* Mobile-only role & status row */}
                <div className="flex items-center gap-2 mt-3 sm:hidden">
                  {roleConfig ? (
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[11px] font-bold ${roleConfig.bgClass} ${roleConfig.colorClass}`}>
                      <RoleIcon size={12} />
                      {roleConfig.labelFa}
                    </span>
                  ) : (
                    <span className="text-[11px] text-muted-foreground bg-muted px-2.5 py-1 rounded-lg">بدون نقش</span>
                  )}
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                    profile.is_active ? 'bg-success/10 text-success' : 'bg-muted text-muted-foreground'
                  }`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${profile.is_active ? 'bg-success' : 'bg-muted-foreground'}`} />
                    {profile.is_active ? 'فعال' : 'غیرفعال'}
                  </span>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle className="flex items-center gap-3 text-destructive">
              <div className="w-10 h-10 rounded-xl bg-destructive/10 flex items-center justify-center">
                <UserX size={20} className="text-destructive" />
              </div>
              حذف کاربر
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base leading-7">
              آیا مطمئن هستید که می‌خواهید کاربر <span className="font-bold text-foreground">"{deleteTarget?.name}"</span> را حذف کنید؟
              <br />
              <span className="text-destructive font-medium">این عمل غیرقابل بازگشت است.</span>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-row-reverse gap-3 sm:gap-3">
            <AlertDialogCancel className="flex-1 rounded-xl border-2">انصراف</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDeleteUser}
              disabled={isDeleting}
              className="flex-1 rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 size={16} className="animate-spin ml-2" /> : <Trash2 size={16} className="ml-2" />}
              حذف کاربر
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default Users;
