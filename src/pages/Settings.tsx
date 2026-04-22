import { useState, useEffect } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useUnits, useAddUnit, useUpdateUnit, useDeleteUnit } from '@/hooks/useUnits';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Settings as SettingsIcon, Plus, Trash2, Edit3, Save, X, Lock, Mail, User, Image, Ruler, Loader2, Store, ShoppingCart, Package, BarChart3, Shield, Heart, Star, Gem, Crown, Zap, Briefcase, Coffee, Sun, Moon, Palette, ChevronLeft, Eye, EyeOff } from 'lucide-react';
import HelpGuide from '@/components/HelpGuide';

type SettingsTab = 'profile' | 'units' | 'appearance';

const Settings = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const { data: units = [], isLoading: unitsLoading } = useUnits();
  const addUnitMutation = useAddUnit();
  const updateUnitMutation = useUpdateUnit();
  const deleteUnitMutation = useDeleteUnit();

  const [activeTab, setActiveTab] = useState<SettingsTab>('profile');

  // Units state
  const [newUnitName, setNewUnitName] = useState('');
  const [editingUnitId, setEditingUnitId] = useState<string | null>(null);
  const [editingUnitName, setEditingUnitName] = useState('');

  // Profile state
  const [displayName, setDisplayName] = useState('');
  const [phone, setPhone] = useState('');
  const [profileLoading, setProfileLoading] = useState(true);

  // Password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Email state
  const [newEmail, setNewEmail] = useState('');

  // Logo state
  const [shopLogoUrl, setShopLogoUrl] = useState('');
  const [profileIcon, setProfileIcon] = useState('');
  
  // Sidebar theme state
  const [sidebarTheme, setSidebarTheme] = useState(() => 
    localStorage.getItem('sidebar-theme') || 'dark'
  );

  const PROFILE_ICONS = [
    { id: 'user', icon: User, label: 'کاربر' },
    { id: 'store', icon: Store, label: 'فروشگاه' },
    { id: 'shopping', icon: ShoppingCart, label: 'خرید' },
    { id: 'package', icon: Package, label: 'بسته' },
    { id: 'chart', icon: BarChart3, label: 'نمودار' },
    { id: 'shield', icon: Shield, label: 'امنیت' },
    { id: 'star', icon: Star, label: 'ستاره' },
    { id: 'gem', icon: Gem, label: 'الماس' },
    { id: 'crown', icon: Crown, label: 'تاج' },
    { id: 'zap', icon: Zap, label: 'برق' },
    { id: 'briefcase', icon: Briefcase, label: 'کیف' },
    { id: 'coffee', icon: Coffee, label: 'قهوه' },
    { id: 'heart', icon: Heart, label: 'قلب' },
  ];

  const TABS = [
    { id: 'profile' as SettingsTab, label: 'پروفایل و حساب', icon: User, description: 'اطلاعات شخصی، ایمیل و رمز عبور' },
    { id: 'units' as SettingsTab, label: 'واحدهای اندازه‌گیری', icon: Ruler, description: 'مدیریت واحدهای محصولات' },
    { id: 'appearance' as SettingsTab, label: 'ظاهر و شخصی‌سازی', icon: Palette, description: 'آیکون، لوگو و تم سایدبار' },
  ];

  // Load profile
  useEffect(() => {
    if (!user) return;
    const loadProfile = async () => {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();
      if (data) {
        setDisplayName(data.display_name || '');
        setPhone(data.phone || '');
        setShopLogoUrl((data as any).shop_logo_url || '');
        setProfileIcon((data as any).profile_icon || '');
      }
      setProfileLoading(false);
    };
    loadProfile();
  }, [user]);

  // Handlers
  const handleAddUnit = async () => {
    const trimmed = newUnitName.trim();
    if (!trimmed) return;
    try {
      await addUnitMutation.mutateAsync(trimmed);
      setNewUnitName('');
      toast.success('واحد جدید اضافه شد');
    } catch { toast.error('خطا در افزودن واحد'); }
  };

  const handleUpdateUnit = async (id: string) => {
    const trimmed = editingUnitName.trim();
    if (!trimmed) return;
    try {
      await updateUnitMutation.mutateAsync({ id, name: trimmed });
      setEditingUnitId(null);
      toast.success('واحد ویرایش شد');
    } catch { toast.error('خطا در ویرایش واحد'); }
  };

  const handleDeleteUnit = async (id: string) => {
    try {
      await deleteUnitMutation.mutateAsync(id);
      toast.success('واحد حذف شد');
    } catch { toast.error('خطا در حذف واحد'); }
  };

  const handleUpdateProfile = async () => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ display_name: displayName.trim(), phone: phone.trim() } as any)
        .eq('user_id', user.id);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      toast.success('پروفایل بروزرسانی شد');
    } catch { toast.error('خطا در بروزرسانی پروفایل'); }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 6) { toast.error('رمز عبور حداقل ۶ کاراکتر باشد'); return; }
    if (newPassword !== confirmPassword) { toast.error('رمز عبور مطابقت ندارد'); return; }
    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) throw error;
      setNewPassword('');
      setConfirmPassword('');
      toast.success('رمز عبور تغییر یافت');
    } catch { toast.error('خطا در تغییر رمز عبور'); }
  };

  const handleChangeEmail = async () => {
    if (!newEmail.trim()) return;
    try {
      const { error } = await supabase.auth.updateUser({ email: newEmail.trim() });
      if (error) throw error;
      toast.success('ایمیل تأیید به آدرس جدید ارسال شد');
      setNewEmail('');
    } catch { toast.error('خطا در تغییر ایمیل'); }
  };

  const handleUpdateLogo = async () => {
    if (!user) return;
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ shop_logo_url: shopLogoUrl.trim() } as any)
        .eq('user_id', user.id);
      if (error) throw error;
      toast.success('آیکون پنل بروزرسانی شد');
    } catch { toast.error('خطا در بروزرسانی آیکون'); }
  };

  if (profileLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto" dir="rtl">
      {/* Page Header */}
      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-3xl bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground shadow-primary">
          <SettingsIcon size={26} />
        </div>
        <div>
          <h1 className="text-2xl font-black text-foreground">تنظیمات</h1>
          <p className="text-sm text-muted-foreground mt-0.5">مدیریت حساب، واحدها و شخصی‌سازی پنل</p>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="grid grid-cols-3 gap-3 mb-8">
        {TABS.map((tab) => {
          const TabIcon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative flex flex-col items-center gap-2 p-4 rounded-2xl border-2 transition-all duration-300 group ${
                isActive
                  ? 'border-primary bg-primary/8 shadow-primary'
                  : 'border-border bg-card hover:border-primary/30 hover:shadow-sm'
              }`}
            >
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center transition-all ${
                isActive
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary'
              }`}>
                <TabIcon size={20} />
              </div>
              <span className={`text-sm font-bold transition-colors ${isActive ? 'text-primary' : 'text-foreground'}`}>
                {tab.label}
              </span>
              <span className="text-[11px] text-muted-foreground leading-tight text-center hidden sm:block">
                {tab.description}
              </span>
              {isActive && (
                <div className="absolute -bottom-[2px] left-1/2 -translate-x-1/2 w-12 h-1 bg-primary rounded-full" />
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="animate-fade-in">
        {/* ===== PROFILE TAB ===== */}
        {activeTab === 'profile' && (
          <div className="space-y-6">
            {/* Profile Info */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <User size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">اطلاعات پروفایل</h2>
                  <p className="text-xs text-muted-foreground">نام نمایشی و شماره تماس خود را ویرایش کنید</p>
                </div>
              </div>
              <div className="grid sm:grid-cols-2 gap-4 mb-4">
                <div className="form-group">
                  <label className="form-label">نام کاربری</label>
                  <input type="text" value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="input-enterprise" placeholder="نام نمایشی خود را وارد کنید" />
                </div>
                <div className="form-group">
                  <label className="form-label">شماره تماس</label>
                  <input type="text" value={phone} onChange={(e) => setPhone(e.target.value)} className="input-enterprise" placeholder="شماره تماس" />
                </div>
              </div>
              <button onClick={handleUpdateProfile} className="btn-enterprise flex items-center gap-2">
                <Save size={16} /> ذخیره تغییرات
              </button>
            </div>

            {/* Change Email */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Mail size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">تغییر ایمیل</h2>
                  <p className="text-xs text-muted-foreground">
                    ایمیل فعلی: <span className="font-mono text-foreground bg-muted px-2 py-0.5 rounded-md text-[11px]">{user?.email}</span>
                  </p>
                </div>
              </div>
              <div className="form-group max-w-md mb-4">
                <label className="form-label">ایمیل جدید</label>
                <input type="email" value={newEmail} onChange={(e) => setNewEmail(e.target.value)} className="input-enterprise" placeholder="ایمیل جدید خود را وارد کنید" />
              </div>
              <button onClick={handleChangeEmail} disabled={!newEmail.trim()} className="btn-enterprise flex items-center gap-2">
                <Mail size={16} /> تغییر ایمیل
              </button>
            </div>

            {/* Change Password */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-warning/10 flex items-center justify-center">
                  <Lock size={18} className="text-warning" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">تغییر رمز عبور</h2>
                  <p className="text-xs text-muted-foreground">رمز عبور جدید حداقل ۶ کاراکتر باشد</p>
                </div>
              </div>
              <div className="space-y-3 max-w-md mb-4">
                <div className="form-group">
                  <label className="form-label">رمز عبور جدید</label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="input-enterprise !pl-10"
                      placeholder="حداقل ۶ کاراکتر"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">تکرار رمز عبور</label>
                  <div className="relative">
                    <input
                      type={showConfirmPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="input-enterprise !pl-10"
                      placeholder="تکرار رمز عبور جدید"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                </div>
                {newPassword && confirmPassword && newPassword !== confirmPassword && (
                  <p className="text-xs text-destructive font-medium">رمز عبور مطابقت ندارد</p>
                )}
              </div>
              <button
                onClick={handleChangePassword}
                disabled={!newPassword || !confirmPassword || newPassword !== confirmPassword}
                className="btn-enterprise flex items-center gap-2"
              >
                <Lock size={16} /> تغییر رمز عبور
              </button>
            </div>
          </div>
        )}

        {/* ===== UNITS TAB ===== */}
        {activeTab === 'units' && (
          <div className="glass-card p-6 space-y-5">
            <div className="flex items-center gap-3 mb-1">
              <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                <Ruler size={18} className="text-primary" />
              </div>
              <div>
                <h2 className="text-base font-bold text-foreground">مدیریت واحدها</h2>
                <p className="text-xs text-muted-foreground">واحدهای پیش‌فرض سیستم و واحدهای سفارشی خود را مدیریت کنید</p>
              </div>
            </div>

            {/* Default units */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">واحدهای پیش‌فرض</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {units.filter(u => u.isDefault).map((unit) => (
                  <span
                    key={unit.id}
                    className="px-4 py-2 rounded-xl bg-gradient-to-br from-primary/5 to-primary/10 text-primary text-sm font-bold border border-primary/15 shadow-xs"
                  >
                    {unit.name}
                  </span>
                ))}
              </div>
            </div>

            {/* Divider */}
            <div className="border-t border-border" />

            {/* Add custom unit */}
            <div>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-1.5 h-1.5 rounded-full bg-success" />
                <p className="text-xs font-bold text-muted-foreground uppercase tracking-wider">واحد سفارشی جدید</p>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newUnitName}
                  onChange={(e) => setNewUnitName(e.target.value)}
                  placeholder="مثلاً: گالن، قوطی، پاکت ..."
                  className="input-enterprise flex-1"
                  onKeyDown={(e) => e.key === 'Enter' && handleAddUnit()}
                />
                <button
                  onClick={handleAddUnit}
                  disabled={!newUnitName.trim() || addUnitMutation.isPending}
                  className="btn-enterprise px-5 flex items-center gap-2"
                >
                  {addUnitMutation.isPending ? <Loader2 size={16} className="animate-spin" /> : <Plus size={16} />}
                  افزودن
                </button>
              </div>
            </div>

            {/* Custom units list */}
            {unitsLoading ? (
              <div className="flex justify-center py-8"><Loader2 className="w-6 h-6 animate-spin text-primary" /></div>
            ) : units.filter(u => !u.isDefault).length > 0 && (
              <div className="grid gap-2">
                {units.filter(u => !u.isDefault).map((unit) => (
                  <div key={unit.id} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 border border-border hover:border-primary/30 transition-all duration-200 group">
                    {editingUnitId === unit.id ? (
                      <>
                        <input
                          type="text"
                          value={editingUnitName}
                          onChange={(e) => setEditingUnitName(e.target.value)}
                          className="input-enterprise flex-1 !py-1.5"
                          autoFocus
                          onKeyDown={(e) => e.key === 'Enter' && handleUpdateUnit(unit.id)}
                        />
                        <button onClick={() => handleUpdateUnit(unit.id)} className="p-2 rounded-lg bg-success/10 text-success hover:bg-success/20 transition-colors">
                          <Save size={16} />
                        </button>
                        <button onClick={() => setEditingUnitId(null)} className="p-2 rounded-lg bg-muted text-muted-foreground hover:bg-muted/80 transition-colors">
                          <X size={16} />
                        </button>
                      </>
                    ) : (
                      <>
                        <div className="w-2 h-2 rounded-full bg-success/60 flex-shrink-0" />
                        <span className="flex-1 font-semibold text-foreground">{unit.name}</span>
                        <div className="flex gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => { setEditingUnitId(unit.id); setEditingUnitName(unit.name); }}
                            className="p-2 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                          >
                            <Edit3 size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteUnit(unit.id)}
                            className="p-2 rounded-lg bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ===== APPEARANCE TAB ===== */}
        {activeTab === 'appearance' && (
          <div className="space-y-6">
            {/* Profile Icon Picker */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-accent/50 flex items-center justify-center">
                  <Star size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">آیکون پروفایل</h2>
                  <p className="text-xs text-muted-foreground">یک آیکون برای نمایش در هدر انتخاب کنید</p>
                </div>
              </div>
              <div className="grid grid-cols-5 sm:grid-cols-7 md:grid-cols-9 gap-2">
                {PROFILE_ICONS.map((item) => {
                  const IconComp = item.icon;
                  const isSelected = profileIcon === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={async () => {
                        setProfileIcon(item.id);
                        if (!user) return;
                        try {
                          await supabase
                            .from('profiles')
                            .update({ profile_icon: item.id } as any)
                            .eq('user_id', user.id);
                          queryClient.invalidateQueries({ queryKey: ['profile'] });
                          toast.success('آیکون پروفایل بروزرسانی شد');
                        } catch { toast.error('خطا در بروزرسانی آیکون'); }
                      }}
                      className={`flex flex-col items-center gap-1 p-2.5 rounded-xl border-2 transition-all duration-200 ${
                        isSelected 
                          ? 'border-primary bg-primary/10 text-primary shadow-sm scale-105' 
                          : 'border-transparent bg-muted/40 text-muted-foreground hover:border-primary/30 hover:text-foreground hover:bg-muted/60'
                      }`}
                    >
                      <IconComp size={20} />
                      <span className="text-[10px] font-medium">{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Admin Panel Logo */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Image size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">لوگوی پنل مدیریت</h2>
                  <p className="text-xs text-muted-foreground">لینک تصویر لوگو یا آیکون پنل مدیریت</p>
                </div>
              </div>
              <div className="flex gap-4 items-end mb-4">
                <div className="form-group flex-1 !mb-0">
                  <label className="form-label">لینک تصویر</label>
                  <input type="url" value={shopLogoUrl} onChange={(e) => setShopLogoUrl(e.target.value)} className="input-enterprise" placeholder="https://example.com/logo.png" dir="ltr" />
                </div>
                {shopLogoUrl && (
                  <div className="w-14 h-14 rounded-xl border-2 border-border overflow-hidden flex-shrink-0 bg-muted/50 flex items-center justify-center">
                    <img src={shopLogoUrl} alt="Preview" className="w-full h-full object-contain p-1" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                  </div>
                )}
              </div>
              <button onClick={handleUpdateLogo} className="btn-enterprise flex items-center gap-2">
                <Save size={16} /> ذخیره لوگو
              </button>
            </div>

            {/* Sidebar Theme */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <Palette size={18} className="text-primary" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground">رنگ منوی کناری</h2>
                  <p className="text-xs text-muted-foreground">رنگ پس‌زمینه سایدبار را تغییر دهید</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 max-w-xs">
                <button
                  onClick={() => {
                    setSidebarTheme('dark');
                    localStorage.setItem('sidebar-theme', 'dark');
                    document.documentElement.classList.remove('sidebar-light');
                  }}
                  className={`flex flex-col items-center gap-2.5 p-5 rounded-2xl border-2 transition-all duration-300 ${
                    sidebarTheme === 'dark'
                      ? 'border-primary bg-primary/8 shadow-primary'
                      : 'border-border bg-card hover:border-primary/30'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    sidebarTheme === 'dark' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    <Moon size={20} />
                  </div>
                  <span className={`text-sm font-bold ${sidebarTheme === 'dark' ? 'text-primary' : 'text-foreground'}`}>تاریک</span>
                </button>
                <button
                  onClick={() => {
                    setSidebarTheme('light');
                    localStorage.setItem('sidebar-theme', 'light');
                    document.documentElement.classList.add('sidebar-light');
                  }}
                  className={`flex flex-col items-center gap-2.5 p-5 rounded-2xl border-2 transition-all duration-300 ${
                    sidebarTheme === 'light'
                      ? 'border-primary bg-primary/8 shadow-primary'
                      : 'border-border bg-card hover:border-primary/30'
                  }`}
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                    sidebarTheme === 'light' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                  }`}>
                    <Sun size={20} />
                  </div>
                  <span className={`text-sm font-bold ${sidebarTheme === 'light' ? 'text-primary' : 'text-foreground'}`}>روشن</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Help Guide */}
      <div className="mt-8">
        <HelpGuide />
      </div>
    </div>
  );
};

export default Settings;
