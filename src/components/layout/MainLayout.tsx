import { useState, useEffect } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import VLogo from '@/components/VLogo';
import { useRoleAccess } from '@/hooks/useRoleAccess';
import { formatAfghanDateFull } from '@/lib/formatters';
import { supabase } from '@/integrations/supabase/client';
import { useQuery } from '@tanstack/react-query';
import StockNotifications from '@/components/StockNotifications';
import {
  Camera,
  LayoutDashboard, 
  Package, 
  Tags, 
  Download, 
  Users, 
  ShoppingCart, 
  RotateCcw, 
  Receipt, 
  UserCheck, 
  Building2, 
  BarChart3,
  User,
  Menu,
  X,
  LogOut,
  ChevronLeft,
  ChevronRight,
  Shield,
  Store,
  Settings,
  Star,
  Gem,
  Crown,
  Zap,
  Briefcase,
  Coffee,
  Heart,
  PanelRightClose,
  PanelRightOpen,
  type LucideIcon,
} from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { toast } from 'sonner';

interface NavGroup {
  label: string;
  items: {
    path: string;
    label: string;
    icon: React.ElementType;
  }[];
}

const navGroups: NavGroup[] = [
  {
    label: 'داشبورد',
    items: [
      { path: '/dashboard', label: 'پیشخوان', icon: LayoutDashboard },
    ]
  },
  {
    label: 'مدیریت انبار',
    items: [
      { path: '/inventory', label: 'موجودی انبار', icon: Package },
      { path: '/categories', label: 'دسته‌بندی‌ها', icon: Tags },
    ]
  },
  {
    label: 'معاملات',
    items: [
      { path: '/purchases', label: 'خرید کالا (واردات)', icon: Download },
      { path: '/suppliers', label: 'تأمین‌کنندگان', icon: Building2 },
      { path: '/sales', label: 'فروشات (صادرات)', icon: ShoppingCart },
      { path: '/returns', label: 'مدیریت برگشت', icon: RotateCcw },
    ]
  },
  {
    label: 'افراد',
    items: [
      { path: '/customers', label: 'مشتریان', icon: Users },
      { path: '/guarantors', label: 'ضامنین', icon: UserCheck },
    ]
  },
  {
    label: 'مالی',
    items: [
      { path: '/expenses', label: 'مصارف روزانه', icon: Receipt },
      { path: '/accounts', label: 'حساب همسایه‌ها', icon: Store },
      { path: '/reports', label: 'گزارشات مالی', icon: BarChart3 },
    ]
  },
  {
    label: 'منابع انسانی',
    items: [
      { path: '/hr/employees', label: 'کارمندان', icon: Briefcase },
      { path: '/hr/attendance', label: 'حاضری', icon: Coffee },
      { path: '/hr/payroll', label: 'حقوق و دستمزد', icon: Gem },
    ]
  },
  {
    label: 'امنیت',
    items: [
      { path: '/cctv', label: 'مانیتورینگ CCTV', icon: Camera },
    ]
  },
  {
    label: 'سیستم',
    items: [
      { path: '/users', label: 'مدیریت کاربران', icon: Shield },
    ]
  },
];

const PROFILE_ICON_MAP: Record<string, LucideIcon> = {
  user: User, store: Store, shopping: ShoppingCart, package: Package,
  chart: BarChart3, shield: Shield, star: Star, gem: Gem,
  crown: Crown, zap: Zap, briefcase: Briefcase, coffee: Coffee, heart: Heart,
};

const MainLayout = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const { canAccess, role } = useRoleAccess();
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => 
    localStorage.getItem('sidebar-collapsed') === 'true'
  );
  const [sidebarTheme, setSidebarTheme] = useState<string>(() => 
    localStorage.getItem('sidebar-theme') || 'dark'
  );

  // Persist collapsed state
  useEffect(() => {
    localStorage.setItem('sidebar-collapsed', String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  // Apply sidebar theme class to root and listen for changes
  useEffect(() => {
    if (sidebarTheme === 'light') {
      document.documentElement.classList.add('sidebar-light');
    } else {
      document.documentElement.classList.remove('sidebar-light');
    }
  }, [sidebarTheme]);

  // Listen for sidebar theme changes from Settings page
  useEffect(() => {
    const handleStorage = () => {
      setSidebarTheme(localStorage.getItem('sidebar-theme') || 'dark');
    };
    window.addEventListener('storage', handleStorage);
    const interval = setInterval(() => {
      const current = localStorage.getItem('sidebar-theme') || 'dark';
      if (current !== sidebarTheme) setSidebarTheme(current);
    }, 500);
    return () => {
      window.removeEventListener('storage', handleStorage);
      clearInterval(interval);
    };
  }, [sidebarTheme]);

  const { data: profile } = useQuery({
    queryKey: ['profile', user?.id],
    queryFn: async () => {
      if (!user?.id) return null;
      const { data } = await supabase
        .from('profiles')
        .select('shop_logo_url, display_name, profile_icon, organization_id')
        .eq('user_id', user.id)
        .maybeSingle();
      return data;
    },
    enabled: !!user?.id,
  });

  const { data: organization } = useQuery({
    queryKey: ['organization', profile?.organization_id],
    queryFn: async () => {
      if (!profile?.organization_id) return null;
      const { data } = await supabase
        .from('organizations')
        .select('name, features')
        .eq('id', profile.organization_id)
        .maybeSingle();
      return data;
    },
    enabled: !!profile?.organization_id,
  });

  // Get allowed pages from org features
  const allowedPages: string[] | null = (organization?.features as any)?.allowed_pages || null;

  // Close sidebar on route change (mobile)
  useEffect(() => {
    setIsSidebarOpen(false);
  }, [location.pathname]);

  // Prevent body scroll when sidebar is open on mobile
  useEffect(() => {
    if (isSidebarOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isSidebarOpen]);

  const currentDate = formatAfghanDateFull();

  const handleLogout = async () => {
    await signOut();
    toast.success('خروج موفقیت‌آمیز');
    navigate('/login');
  };

  // Find current page label
  const currentPageLabel = navGroups
    .flatMap(g => g.items)
    .find(item => item.path === location.pathname)?.label || 'پیشخوان';

  return (
    <div className="min-h-screen flex w-full bg-background">
      {/* Mobile Overlay */}
      {isSidebarOpen && (
        <div 
          className="lg:hidden fixed inset-0 bg-foreground/60 backdrop-blur-sm z-40 transition-opacity duration-300"
          onClick={() => setIsSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar - Right Side */}
      <aside 
        className={`
          fixed lg:sticky top-0 right-0 z-50 
          ${isSidebarCollapsed ? 'lg:w-[60px]' : 'w-[280px] sm:w-72'} h-screen 
          glass-card-dark rounded-none 
          transition-all duration-300 ease-out
          ${isSidebarOpen ? 'translate-x-0 w-[280px] sm:w-72' : 'translate-x-full lg:translate-x-0'}
          flex flex-col
          will-change-transform
        `}
      >
      {/* Logo & Collapse Toggle */}
        <div className={`border-b border-sidebar-border flex-shrink-0 ${isSidebarCollapsed && !isSidebarOpen ? 'p-2' : 'p-4 sm:p-5'}`}>
          <div className="flex items-center justify-between gap-2">
            {(!isSidebarCollapsed || isSidebarOpen) && <VLogo size={40} light={sidebarTheme === 'dark'} />}
            {isSidebarCollapsed && !isSidebarOpen && (
              <div className="w-full flex justify-center">
                <VLogo size={32} light={sidebarTheme === 'dark'} iconOnly />
              </div>
            )}
            {/* Close button - mobile only */}
            <button 
              onClick={() => setIsSidebarOpen(false)}
              className="lg:hidden p-2 rounded-xl bg-sidebar-accent text-sidebar-foreground hover:bg-sidebar-accent/80 transition-colors"
              aria-label="بستن منو"
            >
              <X size={20} />
            </button>
            {/* Collapse toggle - desktop only */}
            {(!isSidebarCollapsed || isSidebarOpen) && (
              <button
                onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
                className="hidden lg:flex p-2 rounded-xl bg-sidebar-accent/60 text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all"
                aria-label="جمع کردن منو"
              >
                <PanelRightClose size={16} />
              </button>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className={`flex-1 overflow-y-auto scrollbar-hide overscroll-contain ${isSidebarCollapsed && !isSidebarOpen ? 'px-1.5 py-2' : 'p-3 sm:p-4'}`}>
          {/* Expand button when collapsed */}
          {isSidebarCollapsed && !isSidebarOpen && (
            <div className="mb-2">
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => setIsSidebarCollapsed(false)}
                    className="w-full p-2 rounded-lg text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all flex items-center justify-center"
                    aria-label="باز کردن منو"
                  >
                    <PanelRightOpen size={18} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left">باز کردن منو</TooltipContent>
              </Tooltip>
            </div>
          )}

          {navGroups.map((group, groupIndex) => {
            const filteredItems = group.items.filter(item => {
              if (!canAccess(item.path)) return false;
              // If org has allowed_pages set, filter by it (dashboard always allowed)
              if (allowedPages && item.path !== '/dashboard' && !allowedPages.includes(item.path)) return false;
              return true;
            });
            if (filteredItems.length === 0) return null;
            return (
              <div key={group.label} className={groupIndex > 0 ? (isSidebarCollapsed && !isSidebarOpen ? 'mt-1' : 'mt-3 sm:mt-4') : ''}>
                {/* Group Label */}
                {(!isSidebarCollapsed || isSidebarOpen) && (
                  <p className="px-3 py-2 text-[10px] sm:text-xs font-medium text-sidebar-foreground/35 uppercase tracking-wider">
                    {group.label}
                  </p>
                )}
                {isSidebarCollapsed && !isSidebarOpen && groupIndex > 0 && (
                  <div className="my-1 mx-2 border-t border-sidebar-border/20" />
                )}
                
                {/* Group Items */}
                <div className={`${isSidebarCollapsed && !isSidebarOpen ? 'space-y-0.5' : 'space-y-0.5 sm:space-y-1'}`}>
                  {filteredItems.map((item) => {
                    const itemPath = item.path.split('?')[0];
                    const itemSearch = item.path.includes('?') ? '?' + item.path.split('?')[1] : '';
                    const isActive = itemSearch 
                      ? location.pathname === itemPath && location.search === itemSearch
                      : location.pathname === item.path && !location.search;
                    const Icon = item.icon;
                    
                    if (isSidebarCollapsed && !isSidebarOpen) {
                      return (
                        <Tooltip key={item.path} delayDuration={0}>
                          <TooltipTrigger asChild>
                            <Link
                              to={item.path}
                              className={`
                                flex items-center justify-center w-full p-2 rounded-lg transition-all duration-200
                                ${isActive 
                                  ? 'bg-primary/20 text-primary' 
                                  : 'text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground'
                                }
                              `}
                            >
                              <Icon size={18} strokeWidth={isActive ? 2.5 : 1.8} />
                            </Link>
                          </TooltipTrigger>
                          <TooltipContent side="left" className="font-medium text-xs">
                            {item.label}
                          </TooltipContent>
                        </Tooltip>
                      );
                    }
                    
                    return (
                      <Link
                        key={item.path}
                        to={item.path}
                        className={`${isActive ? 'nav-item-active' : 'nav-item'} min-h-[44px] sm:min-h-0`}
                      >
                        <Icon size={18} strokeWidth={isActive ? 2.5 : 2} />
                        <span className="text-sm">{item.label}</span>
                        {isActive && <ChevronLeft size={16} className="mr-auto opacity-60" />}
                      </Link>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </nav>

        {/* User Info */}
        <div className={`border-t border-sidebar-border flex-shrink-0 ${isSidebarCollapsed && !isSidebarOpen ? 'p-1.5' : 'p-3 sm:p-4'}`}>
          {isSidebarCollapsed && !isSidebarOpen ? (
            <div className="flex flex-col items-center gap-1">
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <Link to="/settings" className="w-full p-2 rounded-lg text-sidebar-foreground/50 hover:bg-sidebar-accent hover:text-sidebar-foreground transition-all flex items-center justify-center">
                    <Settings size={18} />
                  </Link>
                </TooltipTrigger>
                <TooltipContent side="left">تنظیمات</TooltipContent>
              </Tooltip>
              <Tooltip delayDuration={0}>
                <TooltipTrigger asChild>
                  <button 
                    onClick={handleLogout}
                    className="w-full p-2 rounded-lg text-destructive/70 hover:bg-destructive/10 hover:text-destructive transition-all flex items-center justify-center"
                  >
                    <LogOut size={18} />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left">خروج از حساب</TooltipContent>
              </Tooltip>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 sm:w-11 sm:h-11 rounded-xl bg-gradient-to-br from-primary/30 to-primary/10 flex items-center justify-center text-primary font-black text-sm border border-primary/20 flex-shrink-0">
                {user?.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-sidebar-foreground text-sm truncate">{user?.email || 'کاربر'}</p>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                  <span className="text-xs text-success font-medium">آنلاین</span>
                </div>
              </div>
              <button 
                onClick={handleLogout}
                className="p-2 sm:p-2.5 rounded-xl bg-destructive/10 text-destructive hover:bg-destructive/20 transition-colors flex-shrink-0"
                title="خروج"
              >
                <LogOut size={18} />
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 w-full">
        {/* Header */}
        <header className="sticky top-0 z-40 bg-card/95 backdrop-blur-xl border-b border-border/50 px-3 sm:px-4 lg:px-6 py-3 sm:py-3.5">
          <div className="flex items-center justify-between gap-2">
            {/* Right side - Mobile menu & Breadcrumb */}
            <div className="flex items-center gap-2 sm:gap-4 min-w-0 flex-1">
              {/* Mobile menu button */}
              <button
                onClick={() => setIsSidebarOpen(true)}
                className="lg:hidden p-2.5 rounded-xl bg-foreground text-background hover:bg-foreground/90 transition-colors flex-shrink-0 touch-manipulation"
                aria-label="منوی ناوبری"
              >
                <Menu size={20} />
              </button>
              
              <div className="section-divider hidden sm:block flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-[10px] sm:text-xs font-medium text-primary/80 uppercase tracking-wider">مدیریت هوشمند</p>
                <h2 className="text-sm sm:text-base lg:text-lg font-semibold text-foreground tracking-tight truncate">
                  {currentPageLabel}
                </h2>
              </div>
            </div>

            {/* Left side - User & Notifications */}
            <div className="flex items-center gap-2 sm:gap-3 lg:gap-4 flex-shrink-0">
              <div className="hidden md:block text-left">
                <p className="text-sm font-bold text-foreground">{currentDate}</p>
                <p className="text-xs text-muted-foreground">کابل، افغانستان</p>
              </div>
              
              <StockNotifications />
              
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="w-9 h-9 sm:w-10 sm:h-10 lg:w-11 lg:h-11 rounded-xl bg-gradient-to-br from-primary to-primary-glow text-primary-foreground flex items-center justify-center font-bold shadow-primary hover:shadow-lg transition-all hover:scale-105 flex-shrink-0 overflow-hidden">
                    {profile?.shop_logo_url ? (
                      <img src={profile.shop_logo_url} alt="پروفایل" className="w-full h-full object-cover" />
                    ) : (() => {
                      const ProfileIcon = PROFILE_ICON_MAP[(profile as any)?.profile_icon] || User;
                      return <ProfileIcon size={16} className="sm:w-[18px] sm:h-[18px]" />;
                    })()}
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-72 bg-card border-border shadow-2xl z-50 p-0 overflow-hidden rounded-2xl">
                  {/* Profile Header */}
                  <div className="p-5 bg-gradient-to-br from-primary/10 to-primary-glow/5 border-b border-border/60">
                    <div className="flex items-center gap-3.5">
                      <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary to-primary-glow text-primary-foreground flex items-center justify-center font-bold shadow-primary overflow-hidden flex-shrink-0 ring-2 ring-primary/20">
                        {profile?.shop_logo_url ? (
                          <img src={profile.shop_logo_url} alt="پروفایل" className="w-full h-full object-cover" />
                        ) : (() => {
                          const ProfileIcon = PROFILE_ICON_MAP[(profile as any)?.profile_icon] || User;
                          return <ProfileIcon size={22} />;
                        })()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-black text-foreground truncate">{profile?.display_name || 'کاربر'}</p>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{user?.email}</p>
                        <div className="flex items-center gap-1.5 mt-1.5">
                          <span className="w-2 h-2 rounded-full bg-success animate-pulse" />
                          <span className="text-[11px] text-success font-semibold">آنلاین</span>
                        </div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="p-2 space-y-0.5">
                    <DropdownMenuItem onClick={() => navigate('/settings')} className="group gap-3.5 cursor-pointer rounded-xl py-3 px-3.5 hover:!bg-primary/10 focus:!bg-primary/10 transition-all duration-300 ease-out">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 group-hover:bg-primary/20 group-hover:scale-110 flex items-center justify-center flex-shrink-0 transition-all duration-300">
                        <User size={17} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-foreground group-hover:text-primary transition-colors duration-300">پروفایل من</p>
                        <p className="text-[11px] text-muted-foreground">ویرایش اطلاعات شخصی</p>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/settings')} className="group gap-3.5 cursor-pointer rounded-xl py-3 px-3.5 hover:!bg-primary/10 focus:!bg-primary/10 transition-all duration-300 ease-out">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 group-hover:bg-primary/20 group-hover:scale-110 flex items-center justify-center flex-shrink-0 transition-all duration-300">
                        <Settings size={17} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-foreground group-hover:text-primary transition-colors duration-300">تنظیمات</p>
                        <p className="text-[11px] text-muted-foreground">واحدها، رمز عبور و آیکون</p>
                      </div>
                    </DropdownMenuItem>
                    <DropdownMenuItem onClick={() => navigate('/reports')} className="group gap-3.5 cursor-pointer rounded-xl py-3 px-3.5 hover:!bg-primary/10 focus:!bg-primary/10 transition-all duration-300 ease-out">
                      <div className="w-9 h-9 rounded-xl bg-primary/10 group-hover:bg-primary/20 group-hover:scale-110 flex items-center justify-center flex-shrink-0 transition-all duration-300">
                        <BarChart3 size={17} className="text-primary" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold text-foreground group-hover:text-primary transition-colors duration-300">گزارشات مالی</p>
                        <p className="text-[11px] text-muted-foreground">مشاهده وضعیت مالی</p>
                      </div>
                    </DropdownMenuItem>
                  </div>
                  
                  <div className="p-2 pt-0 border-t border-border/40 mt-1">
                    <DropdownMenuItem onClick={handleLogout} className="group gap-3.5 cursor-pointer rounded-xl py-3 px-3.5 text-destructive focus:text-destructive mt-1.5 hover:!bg-destructive/10 focus:!bg-destructive/10 transition-all duration-300 ease-out">
                      <div className="w-9 h-9 rounded-xl bg-destructive/10 group-hover:bg-destructive/20 group-hover:scale-110 flex items-center justify-center flex-shrink-0 transition-all duration-300">
                        <LogOut size={17} className="text-destructive" />
                      </div>
                      <div>
                        <p className="text-[13px] font-bold group-hover:translate-x-0.5 transition-transform duration-300">خروج از حساب</p>
                        <p className="text-[11px] opacity-70">پایان نشست فعلی</p>
                      </div>
                    </DropdownMenuItem>
                  </div>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-4 lg:p-6 xl:p-8 overflow-x-hidden" key={location.pathname}>
          <div className="animate-fade-in">
            <Outlet />
          </div>
        </main>
      </div>
    </div>
  );
};

export default MainLayout;
