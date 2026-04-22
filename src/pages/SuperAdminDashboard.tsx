import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Building2, Plus, Trash2, Ban, Check, LogOut, Settings,
  BarChart3, Users, Globe, Lock, Eye, EyeOff, Crown,
  ArrowRight, Phone, Mail, MapPin, Receipt, Edit, Database,
  AlertTriangle, Package, Warehouse, ShoppingCart, CreditCard, FileText,
  ChevronLeft, ChevronRight, LayoutDashboard, PanelLeftClose, PanelLeft,
  LayoutGrid, Camera, Briefcase, Coffee, Gem, Store, RotateCcw, Tags, Download, UserCheck, Shield
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { cn } from '@/lib/utils';
import LandingCMSInline from '@/components/LandingCMSInline';

interface Organization {
  id: string;
  name: string;
  logo_url: string | null;
  is_active: boolean;
  subscription_plan: string;
  max_users: number;
  max_products: number | null;
  max_warehouses: number | null;
  features: any;
  notes: string | null;
  contact_email: string | null;
  contact_phone: string | null;
  address: string | null;
  billing_info: any;
  hosting_active: boolean;
  hosting_expires_at: string | null;
  domain_active: boolean;
  domain_expires_at: string | null;
  invoice_header: any;
  created_at: string;
  updated_at: string;
}

const ALL_PAGES = [
  { path: '/dashboard', label: 'پیشخوان', icon: LayoutDashboard, group: 'داشبورد' },
  { path: '/inventory', label: 'موجودی انبار', icon: Package, group: 'مدیریت انبار' },
  { path: '/categories', label: 'دسته‌بندی‌ها', icon: Tags, group: 'مدیریت انبار' },
  { path: '/purchases', label: 'خرید کالا (واردات)', icon: Download, group: 'معاملات' },
  { path: '/suppliers', label: 'تأمین‌کنندگان', icon: Building2, group: 'معاملات' },
  { path: '/sales', label: 'فروشات (صادرات)', icon: ShoppingCart, group: 'معاملات' },
  { path: '/returns', label: 'مدیریت برگشت', icon: RotateCcw, group: 'معاملات' },
  { path: '/customers', label: 'مشتریان', icon: Users, group: 'افراد' },
  { path: '/guarantors', label: 'ضامنین', icon: UserCheck, group: 'افراد' },
  { path: '/expenses', label: 'مصارف روزانه', icon: Receipt, group: 'مالی' },
  { path: '/accounts', label: 'حساب همسایه‌ها', icon: Store, group: 'مالی' },
  { path: '/reports', label: 'گزارشات مالی', icon: BarChart3, group: 'مالی' },
  { path: '/hr/employees', label: 'کارمندان', icon: Briefcase, group: 'منابع انسانی' },
  { path: '/hr/attendance', label: 'حاضری', icon: Coffee, group: 'منابع انسانی' },
  { path: '/hr/payroll', label: 'حقوق و دستمزد', icon: Gem, group: 'منابع انسانی' },
  { path: '/cctv', label: 'مانیتورینگ CCTV', icon: Camera, group: 'امنیت' },
  { path: '/users', label: 'مدیریت کاربران', icon: Shield, group: 'سیستم' },
];

const DATA_TABLES = [
  { key: 'products', label: 'محصولات', icon: Package },
  { key: 'categories', label: 'دسته‌بندی‌ها', icon: FileText },
  { key: 'sales', label: 'فروش‌ها', icon: ShoppingCart },
  { key: 'purchases', label: 'خرید‌ها', icon: CreditCard },
  { key: 'customers', label: 'مشتریان', icon: Users },
  { key: 'suppliers', label: 'تأمین‌کنندگان', icon: Building2 },
  { key: 'expenses', label: 'مخارج', icon: Receipt },
  { key: 'warehouses', label: 'انبارها', icon: Warehouse },
];

type SidebarSection = 'overview' | 'organizations' | 'overdue' | 'analytics' | 'landing-cms' | 'settings';

const SIDEBAR_ITEMS: { key: SidebarSection; label: string; icon: any; group: string }[] = [
  { key: 'overview', label: 'نمای کلی', icon: LayoutDashboard, group: 'اصلی' },
  { key: 'organizations', label: 'سازمان‌ها', icon: Building2, group: 'اصلی' },
  { key: 'overdue', label: 'پرداخت نشده‌ها', icon: AlertTriangle, group: 'اصلی' },
  { key: 'analytics', label: 'آمار و تحلیل', icon: BarChart3, group: 'گزارشات' },
  { key: 'landing-cms', label: 'صفحه لندینگ', icon: Globe, group: 'مدیریت' },
  { key: 'settings', label: 'تنظیمات', icon: Settings, group: 'مدیریت' },
];

const SuperAdminDashboard = () => {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const queryClient = useQueryClient();

  // Sidebar
  const [activeSection, setActiveSection] = useState<SidebarSection>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  // UI State
  const [selectedOrg, setSelectedOrg] = useState<Organization | null>(null);
  const [showCreateOrgDialog, setShowCreateOrgDialog] = useState(false);
  const [showEditOrgDialog, setShowEditOrgDialog] = useState(false);
  const [showDeleteOrgConfirm, setShowDeleteOrgConfirm] = useState(false);
  const [showWipeDataConfirm, setShowWipeDataConfirm] = useState<string | null>(null);
  const [orgDetailTab, setOrgDetailTab] = useState('info');

  // Create form state
  const [newOrgName, setNewOrgName] = useState('');
  const [newOrgLogo, setNewOrgLogo] = useState<File | null>(null);
  const [newOrgPlan, setNewOrgPlan] = useState('restricted');
  const [newOrgMaxUsers, setNewOrgMaxUsers] = useState(5);
  const [newOrgMaxProducts, setNewOrgMaxProducts] = useState<number | null>(null);
  const [newOrgMaxWarehouses, setNewOrgMaxWarehouses] = useState<number | null>(1);
  const [newOrgNotes, setNewOrgNotes] = useState('');
  const [newOrgContactEmail, setNewOrgContactEmail] = useState('');
  const [newOrgContactPhone, setNewOrgContactPhone] = useState('');
  const [newOrgAddress, setNewOrgAddress] = useState('');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');

  // Edit form state
  const [editName, setEditName] = useState('');
  const [editPlan, setEditPlan] = useState('');
  const [editMaxUsers, setEditMaxUsers] = useState(1);
  const [editMaxProducts, setEditMaxProducts] = useState<number | null>(null);
  const [editMaxWarehouses, setEditMaxWarehouses] = useState<number | null>(null);
  const [editNotes, setEditNotes] = useState('');
  const [editContactEmail, setEditContactEmail] = useState('');
  const [editContactPhone, setEditContactPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editBillingInfo, setEditBillingInfo] = useState('');
  const [editLogo, setEditLogo] = useState<File | null>(null);

  // User management state
  const [editingUser, setEditingUser] = useState<any>(null);
  const [editUserEmail, setEditUserEmail] = useState('');
  const [editUserPassword, setEditUserPassword] = useState('');
  const [isUpdatingUser, setIsUpdatingUser] = useState(false);


  const [editHostingActive, setEditHostingActive] = useState(true);
  const [editHostingExpires, setEditHostingExpires] = useState('');
  const [editDomainActive, setEditDomainActive] = useState(true);
  const [editDomainExpires, setEditDomainExpires] = useState('');

  // Invoice header state
  const [editInvoiceCompanyName, setEditInvoiceCompanyName] = useState('');
  const [editInvoiceCompanyNameEn, setEditInvoiceCompanyNameEn] = useState('');
  const [editInvoiceSlogan, setEditInvoiceSlogan] = useState('');
  const [editInvoiceSloganEn, setEditInvoiceSloganEn] = useState('');
  const [editInvoicePhones, setEditInvoicePhones] = useState('');
  const [editInvoiceEmail, setEditInvoiceEmail] = useState('');
  const [editInvoiceAddress, setEditInvoiceAddress] = useState('');
  const [editInvoiceLogo, setEditInvoiceLogo] = useState<File | null>(null);

  // PIN state
  const [newPIN, setNewPIN] = useState('');
  const [showNewPIN, setShowNewPIN] = useState(false);

  // Drill-down state
  type DrillDownType = 'totalOrgs' | 'activeOrgs' | 'inactiveOrgs' | 'totalUsers' | 'totalProducts' | 'totalRevenue' | null;
  const [activeDrillDown, setActiveDrillDown] = useState<DrillDownType>(null);
  const [drillDownSearch, setDrillDownSearch] = useState('');
  const [drillDownPlanFilter, setDrillDownPlanFilter] = useState<string>('all');

  useEffect(() => {
    let mounted = true;
    const checkSuperAdmin = async () => {
      if (!user?.id) return;
      const { data } = await supabase.from('user_roles').select('role').eq('user_id', user.id).single();
      if (mounted && data?.role !== 'super_admin') navigate('/login');
    };
    checkSuperAdmin();
    return () => { mounted = false; };
  }, [user, navigate]);

  const { data: organizations, isLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: async () => {
      const { data, error } = await supabase.from('organizations').select('*').order('created_at', { ascending: false });
      if (error) throw error;
      return data as Organization[];
    },
  });

  const { data: analyticsData } = useQuery({
    queryKey: ['super-admin-analytics'],
    queryFn: async () => {
      const [orgsRes, profilesRes, productsRes, salesRes] = await Promise.all([
        supabase.from('organizations').select('*', { count: 'exact', head: false }),
        supabase.from('profiles').select('*', { count: 'exact', head: true }),
        supabase.from('products').select('*', { count: 'exact', head: true }),
        supabase.from('sales').select('total_amount'),
      ]);
      const activeOrgs = orgsRes.data?.filter(o => o.is_active).length || 0;
      const totalOrgs = orgsRes.count || 0;
      const totalUsers = profilesRes.count || 0;
      const totalProducts = productsRes.count || 0;
      const totalRevenue = salesRes.data?.reduce((sum, s) => sum + Number(s.total_amount || 0), 0) || 0;
      return { totalOrgs, activeOrgs, inactiveOrgs: totalOrgs - activeOrgs, totalUsers, totalProducts, totalRevenue };
    },
  });

  const { data: orgDataCounts } = useQuery({
    queryKey: ['org-data-counts', selectedOrg?.id],
    queryFn: async () => {
      if (!selectedOrg) return null;
      const counts: Record<string, number> = {};
      for (const table of DATA_TABLES) {
        const { count } = await supabase
          .from(table.key as any)
          .select('*', { count: 'exact', head: true })
          .eq('organization_id', selectedOrg.id);
        counts[table.key] = count || 0;
      }
      return counts;
    },
    enabled: !!selectedOrg,
  });

  const { data: orgUsers, refetch: refetchOrgUsers } = useQuery({
    queryKey: ['org-users-with-emails', selectedOrg?.id],
    queryFn: async () => {
      if (!selectedOrg) return [];
      const { data, error } = await supabase.functions.invoke('manage-user', {
        body: { action: 'get-org-users', organizationId: selectedOrg.id },
      });
      if (error) throw error;
      return data?.users || [];
    },
    enabled: !!selectedOrg,
  });

  // Drill-down detail queries
  const { data: drillDownUsers } = useQuery({
    queryKey: ['drilldown-users'],
    queryFn: async () => {
      const { data } = await supabase.from('profiles').select('id, user_id, display_name, phone, is_active, created_at, organization_id');
      return data || [];
    },
    enabled: activeDrillDown === 'totalUsers',
  });

  const { data: drillDownProducts } = useQuery({
    queryKey: ['drilldown-products'],
    queryFn: async () => {
      const { data } = await supabase.from('products').select('id, name, sku, quantity, sell_price, cost_price, organization_id');
      return data || [];
    },
    enabled: activeDrillDown === 'totalProducts',
  });

  const { data: drillDownSales } = useQuery({
    queryKey: ['drilldown-sales'],
    queryFn: async () => {
      const { data } = await supabase.from('sales').select('id, invoice_number, total_amount, payment_type, date, organization_id');
      return data || [];
    },
    enabled: activeDrillDown === 'totalRevenue',
  });

  // === Mutations ===
  const createOrgMutation = useMutation({
    mutationFn: async () => {
      let logoUrl = null;
      if (newOrgLogo) {
        const fileName = `${Date.now()}-${newOrgLogo.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage.from('app-assets').upload(`org-logos/${fileName}`, newOrgLogo);
        if (uploadError) throw uploadError;
        const { data: publicUrl } = supabase.storage.from('app-assets').getPublicUrl(uploadData.path);
        logoUrl = publicUrl.publicUrl;
      }
      const { data: orgData, error: orgError } = await supabase.from('organizations').insert({
        name: newOrgName, logo_url: logoUrl, subscription_plan: newOrgPlan,
        max_users: newOrgMaxUsers, max_products: newOrgMaxProducts, max_warehouses: newOrgMaxWarehouses,
        notes: newOrgNotes || null, contact_email: newOrgContactEmail || null,
        contact_phone: newOrgContactPhone || null, address: newOrgAddress || null,
      }).select().single();
      if (orgError) throw orgError;
      if (adminEmail && adminPassword && adminName) {
        const { data: fnData, error: fnError } = await supabase.functions.invoke('create-user', {
          body: { email: adminEmail, password: adminPassword, displayName: adminName, role: 'admin', organizationId: orgData.id },
        });
        if (fnError) throw fnError;
        if (fnData?.error) throw new Error(fnData.error);
      }
      return orgData;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      resetCreateForm();
      setShowCreateOrgDialog(false);
      toast.success('سازمان و ادمین با موفقیت ایجاد شد');
    },
    onError: (error: any) => toast.error(error.message || 'خطا در ایجاد سازمان'),
  });

  const editOrgMutation = useMutation({
    mutationFn: async () => {
      if (!selectedOrg) return;
      let logoUrl = selectedOrg.logo_url;
      if (editLogo) {
        const fileName = `${Date.now()}-${editLogo.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage.from('app-assets').upload(`org-logos/${fileName}`, editLogo);
        if (uploadError) throw uploadError;
        const { data: publicUrl } = supabase.storage.from('app-assets').getPublicUrl(uploadData.path);
        logoUrl = publicUrl.publicUrl;
      }
      let billingJson = selectedOrg.billing_info;
      if (editBillingInfo) {
        try { billingJson = JSON.parse(editBillingInfo); } catch { billingJson = { notes: editBillingInfo }; }
      }
      let invoiceLogoUrl = selectedOrg.invoice_header?.logo_url || null;
      if (editInvoiceLogo) {
        const fileName = `${Date.now()}-${editInvoiceLogo.name}`;
        const { data: uploadData, error: uploadError } = await supabase.storage.from('app-assets').upload(`invoice-logos/${fileName}`, editInvoiceLogo);
        if (uploadError) throw uploadError;
        const { data: publicUrl } = supabase.storage.from('app-assets').getPublicUrl(uploadData.path);
        invoiceLogoUrl = publicUrl.publicUrl;
      }
      const invoiceHeader = {
        company_name: editInvoiceCompanyName || null, company_name_en: editInvoiceCompanyNameEn || null,
        slogan: editInvoiceSlogan || null, slogan_en: editInvoiceSloganEn || null,
        phones: editInvoicePhones ? editInvoicePhones.split(',').map((p: string) => p.trim()).filter(Boolean) : [],
        email: editInvoiceEmail || null, address: editInvoiceAddress || null, logo_url: invoiceLogoUrl,
      };
      const { error } = await supabase.from('organizations').update({
        name: editName, subscription_plan: editPlan, max_users: editMaxUsers,
        max_products: editMaxProducts, max_warehouses: editMaxWarehouses,
        notes: editNotes || null, contact_email: editContactEmail || null,
        contact_phone: editContactPhone || null, address: editAddress || null,
        billing_info: billingJson, logo_url: logoUrl,
        hosting_active: editHostingActive, hosting_expires_at: editHostingExpires || null,
        domain_active: editDomainActive, domain_expires_at: editDomainExpires || null,
        invoice_header: invoiceHeader,
      }).eq('id', selectedOrg.id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      setShowEditOrgDialog(false);
      toast.success('سازمان با موفقیت به‌روز شد');
      const updated = organizations?.find(o => o.id === selectedOrg?.id);
      if (updated) setSelectedOrg({ ...updated, name: editName } as any);
    },
    onError: (error: any) => toast.error(error.message || 'خطا'),
  });

  const toggleOrgMutation = useMutation({
    mutationFn: async ({ orgId, isActive }: { orgId: string; isActive: boolean }) => {
      const { error } = await supabase.from('organizations').update({ is_active: !isActive }).eq('id', orgId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      toast.success('وضعیت سازمان به‌روز شد');
    },
  });

  const deleteOrgMutation = useMutation({
    mutationFn: async (orgId: string) => {
      for (const table of DATA_TABLES) {
        await supabase.from(table.key as any).delete().eq('organization_id', orgId);
      }
      await supabase.from('profiles').delete().eq('organization_id', orgId);
      const { error } = await supabase.from('organizations').delete().eq('id', orgId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['organizations'] });
      setSelectedOrg(null);
      setShowDeleteOrgConfirm(false);
      toast.success('سازمان با موفقیت حذف شد');
    },
    onError: (error: any) => toast.error(error.message || 'خطا در حذف سازمان'),
  });

  const wipeTableMutation = useMutation({
    mutationFn: async ({ table, orgId }: { table: string; orgId: string }) => {
      const { error } = await supabase.from(table as any).delete().eq('organization_id', orgId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['org-data-counts'] });
      setShowWipeDataConfirm(null);
      toast.success('داده‌ها با موفقیت حذف شد');
    },
    onError: (error: any) => toast.error(error.message || 'خطا'),
  });

  const updatePINMutation = useMutation({
    mutationFn: async (newPin: string) => {
      const { error } = await supabase.from('super_admin_config').update({ pin_code: newPin })
        .eq('id', (await supabase.from('super_admin_config').select('id').single()).data!.id);
      if (error) throw error;
    },
    onSuccess: () => { setNewPIN(''); toast.success('PIN با موفقیت تغییر کرد'); },
  });

  const resetCreateForm = () => {
    setNewOrgName(''); setNewOrgLogo(null); setNewOrgPlan('restricted');
    setNewOrgMaxUsers(5); setNewOrgMaxProducts(null); setNewOrgMaxWarehouses(1);
    setNewOrgNotes(''); setNewOrgContactEmail(''); setNewOrgContactPhone('');
    setNewOrgAddress(''); setAdminName(''); setAdminEmail(''); setAdminPassword('');
  };

  const openEditDialog = (org: Organization) => {
    setEditName(org.name); setEditPlan(org.subscription_plan); setEditMaxUsers(org.max_users);
    setEditMaxProducts(org.max_products); setEditMaxWarehouses(org.max_warehouses);
    setEditNotes(org.notes || ''); setEditContactEmail(org.contact_email || '');
    setEditContactPhone(org.contact_phone || ''); setEditAddress(org.address || '');
    setEditBillingInfo(org.billing_info && Object.keys(org.billing_info).length > 0 ? JSON.stringify(org.billing_info, null, 2) : '');
    setEditLogo(null); setEditHostingActive(org.hosting_active);
    setEditHostingExpires(org.hosting_expires_at ? org.hosting_expires_at.slice(0, 10) : '');
    setEditDomainActive(org.domain_active);
    setEditDomainExpires(org.domain_expires_at ? org.domain_expires_at.slice(0, 10) : '');
    const ih = org.invoice_header || {};
    setEditInvoiceCompanyName(ih.company_name || ''); setEditInvoiceCompanyNameEn(ih.company_name_en || '');
    setEditInvoiceSlogan(ih.slogan || ''); setEditInvoiceSloganEn(ih.slogan_en || '');
    setEditInvoicePhones((ih.phones || []).join(', ')); setEditInvoiceEmail(ih.email || '');
    setEditInvoiceAddress(ih.address || ''); setEditInvoiceLogo(null);
    setShowEditOrgDialog(true);
  };

  const handleLogout = async () => {
    await signOut();
    sessionStorage.removeItem('super_admin_pin_verified');
    toast.success('خروج موفقیت‌آمیز');
    navigate('/landing');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-4" dir="rtl">
        <div className="text-center">
          <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin mx-auto mb-4" />
          <p className="text-muted-foreground">در حال بارگیری...</p>
        </div>
      </div>
    );
  }

  // ---- Organization Detail View ----
  const ORG_DETAIL_SECTIONS = [
    { key: 'info', label: 'اطلاعات', icon: Building2 },
    { key: 'pages', label: 'صفحات', icon: LayoutGrid },
    { key: 'hosting', label: 'میزبانی', icon: Globe },
    { key: 'invoice', label: 'سربرگ فاکتور', icon: FileText },
    { key: 'users', label: 'کاربران', icon: Users },
    { key: 'data', label: 'مدیریت داده', icon: Database },
    { key: 'billing', label: 'صورتحساب', icon: Receipt },
  ];

  if (selectedOrg) {
    return (
      <div className="min-h-screen bg-background flex" dir="rtl">
        {/* Primary Sidebar (same as main) */}
        <aside className={cn(
          "sticky top-0 h-screen flex flex-col transition-all duration-300 z-40 border-l",
          "w-[72px]",
          "bg-gradient-to-b from-card via-card to-muted/20 border-border/60"
        )}>
          <div className="p-3 pt-5">
            <div className="flex items-center justify-center">
              <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary via-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/25 ring-2 ring-primary/10">
                <Crown className="w-5 h-5 text-primary-foreground" />
              </div>
            </div>
          </div>
          <div className="mx-2 h-px bg-gradient-to-l from-transparent via-border to-transparent" />
          <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-5">
            {[...new Set(SIDEBAR_ITEMS.map(i => i.group))].map(group => (
              <div key={group}>
                <div className="mx-auto w-5 h-px bg-border/40 mb-2" />
                <div className="space-y-1">
                  {SIDEBAR_ITEMS.filter(i => i.group === group).map(item => {
                    const Icon = item.icon;
                    return (
                      <button
                        key={item.key}
                        onClick={() => { setSelectedOrg(null); setActiveSection(item.key); }}
                        className="w-full flex items-center justify-center p-3 rounded-xl text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-all active:scale-[0.97]"
                        title={item.label}
                      >
                        <Icon className="w-[18px] h-[18px]" />
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </nav>
          <div className="mx-2 h-px bg-gradient-to-l from-transparent via-border to-transparent" />
          <div className="p-2.5 space-y-1.5">
            <button onClick={handleLogout} className="w-full flex items-center justify-center p-2.5 rounded-xl text-destructive/80 hover:text-destructive hover:bg-destructive/8 transition-all" title="خروج">
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </aside>

        {/* Secondary Sidebar - Org Detail Navigation */}
        <aside className="sticky top-0 h-screen w-[220px] bg-card border-l border-border/60 flex flex-col z-30">
          {/* Org Header */}
          <div className="p-4 border-b border-border/60">
            <button onClick={() => setSelectedOrg(null)} className="flex items-center gap-2 text-xs text-muted-foreground hover:text-foreground transition-colors mb-3 group">
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
              <span>بازگشت به سازمان‌ها</span>
            </button>
            <div className="flex items-center gap-3">
              {selectedOrg.logo_url ? (
                <img src={selectedOrg.logo_url} alt={selectedOrg.name} className="w-10 h-10 rounded-xl object-cover border border-border" />
              ) : (
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center flex-shrink-0">
                  <Building2 className="w-5 h-5 text-primary" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-sm font-black text-foreground truncate leading-tight">{selectedOrg.name}</h2>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={cn("w-1.5 h-1.5 rounded-full", selectedOrg.is_active ? "bg-emerald-500" : "bg-red-500")} />
                  <span className="text-[10px] text-muted-foreground">
                    {selectedOrg.is_active ? 'فعال' : 'غیرفعال'} · {selectedOrg.subscription_plan === 'restricted' ? 'محدود' : selectedOrg.subscription_plan === 'unlimited' ? 'نامحدود' : 'سازمانی'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Detail Nav */}
          <nav className="flex-1 overflow-y-auto py-3 px-2.5 space-y-1">
            {ORG_DETAIL_SECTIONS.map(section => {
              const Icon = section.icon;
              const isActive = orgDetailTab === section.key;
              return (
                <button
                  key={section.key}
                  onClick={() => setOrgDetailTab(section.key)}
                  className={cn(
                    "w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl transition-all duration-200 text-[13px] relative overflow-hidden",
                    isActive
                      ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 font-bold"
                      : "text-muted-foreground hover:bg-muted/70 hover:text-foreground font-medium active:scale-[0.98]"
                  )}
                >
                  {isActive && <div className="absolute inset-0 bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />}
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  <span className="truncate">{section.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Org Actions */}
          <div className="p-3 border-t border-border/60 space-y-1.5">
            <button
              onClick={() => openEditDialog(selectedOrg)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-all"
            >
              <Edit className="w-3.5 h-3.5" /> ویرایش سازمان
            </button>
            <button
              onClick={() => toggleOrgMutation.mutate({ orgId: selectedOrg.id, isActive: selectedOrg.is_active })}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-muted-foreground hover:bg-muted/70 hover:text-foreground transition-all"
            >
              {selectedOrg.is_active ? <><Ban className="w-3.5 h-3.5" /> غیرفعال کردن</> : <><Check className="w-3.5 h-3.5" /> فعال کردن</>}
            </button>
            <button
              onClick={() => setShowDeleteOrgConfirm(true)}
              className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-destructive/80 hover:bg-destructive/8 hover:text-destructive transition-all"
            >
              <Trash2 className="w-3.5 h-3.5" /> حذف سازمان
            </button>
          </div>
        </aside>

        {/* Main Content */}
        <main className="flex-1 min-h-screen overflow-y-auto">
          <header className="sticky top-0 z-20 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
            <h2 className="text-xl font-black text-foreground">
              {ORG_DETAIL_SECTIONS.find(s => s.key === orgDetailTab)?.label}
            </h2>
            <p className="text-xs text-muted-foreground mt-0.5">{selectedOrg.name}</p>
          </header>

          <div className="p-6 space-y-6">
            {/* Info */}
            {orgDetailTab === 'info' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-foreground flex items-center gap-2"><Building2 className="w-4 h-4 text-primary" /> اطلاعات سازمان</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex justify-between"><span className="text-muted-foreground">پلن:</span><span className="font-semibold">{selectedOrg.subscription_plan === 'restricted' ? 'محدود' : selectedOrg.subscription_plan === 'unlimited' ? 'نامحدود' : 'سازمانی'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">حداکثر کاربران:</span><span className="font-semibold">{selectedOrg.max_users}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">حداکثر محصولات:</span><span className="font-semibold">{selectedOrg.max_products || 'نامحدود'}</span></div>
                    <div className="flex justify-between"><span className="text-muted-foreground">حداکثر انبارها:</span><span className="font-semibold">{selectedOrg.max_warehouses || 'نامحدود'}</span></div>
                    {selectedOrg.notes && <div className="pt-2 border-t border-border"><span className="text-muted-foreground text-xs">یادداشت:</span><p className="text-foreground mt-1">{selectedOrg.notes}</p></div>}
                  </div>
                </div>
                <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                  <h3 className="font-bold text-foreground flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> اطلاعات تماس</h3>
                  <div className="space-y-3 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground"><Mail className="w-4 h-4" /><span>{selectedOrg.contact_email || 'تنظیم نشده'}</span></div>
                    <div className="flex items-center gap-2 text-muted-foreground"><Phone className="w-4 h-4" /><span>{selectedOrg.contact_phone || 'تنظیم نشده'}</span></div>
                    <div className="flex items-center gap-2 text-muted-foreground"><MapPin className="w-4 h-4" /><span>{selectedOrg.address || 'تنظیم نشده'}</span></div>
                  </div>
                </div>
              </div>
            )}

            {/* Pages */}
            {orgDetailTab === 'pages' && (() => {
              const currentFeatures = selectedOrg.features || {};
              const allowedPages: string[] = currentFeatures.allowed_pages || ALL_PAGES.map(p => p.path);
              const groups = [...new Set(ALL_PAGES.map(p => p.group))];
              
              const togglePage = async (path: string) => {
                const newPages = allowedPages.includes(path)
                  ? allowedPages.filter(p => p !== path)
                  : [...allowedPages, path];
                const newFeatures = { ...currentFeatures, allowed_pages: newPages };
                const { error } = await supabase.from('organizations').update({ features: newFeatures }).eq('id', selectedOrg.id);
                if (error) { toast.error('خطا در ذخیره'); return; }
                setSelectedOrg({ ...selectedOrg, features: newFeatures });
                queryClient.invalidateQueries({ queryKey: ['organizations'] });
                toast.success('صفحات به‌روز شد');
              };

              const toggleAll = async (enable: boolean) => {
                const newPages = enable ? ALL_PAGES.map(p => p.path) : [];
                const newFeatures = { ...currentFeatures, allowed_pages: newPages };
                const { error } = await supabase.from('organizations').update({ features: newFeatures }).eq('id', selectedOrg.id);
                if (error) { toast.error('خطا در ذخیره'); return; }
                setSelectedOrg({ ...selectedOrg, features: newFeatures });
                queryClient.invalidateQueries({ queryKey: ['organizations'] });
                toast.success(enable ? 'همه صفحات فعال شد' : 'همه صفحات غیرفعال شد');
              };

              return (
                <div className="space-y-6">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-foreground flex items-center gap-2">
                      <LayoutGrid className="w-5 h-5 text-primary" /> مدیریت صفحات قابل نمایش
                    </h3>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => toggleAll(true)}>فعال کردن همه</Button>
                      <Button variant="outline" size="sm" onClick={() => toggleAll(false)}>غیرفعال کردن همه</Button>
                    </div>
                  </div>
                  <p className="text-sm text-muted-foreground">صفحاتی را که می‌خواهید برای این سازمان قابل دسترسی باشد انتخاب کنید.</p>
                  
                  {groups.map(group => (
                    <div key={group} className="bg-card border border-border rounded-2xl p-5 space-y-3">
                      <h4 className="text-sm font-bold text-foreground/80">{group}</h4>
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                        {ALL_PAGES.filter(p => p.group === group).map(page => {
                          const Icon = page.icon;
                          const isEnabled = allowedPages.includes(page.path);
                          return (
                            <button
                              key={page.path}
                              onClick={() => togglePage(page.path)}
                              className={cn(
                                "flex items-center gap-3 p-3 rounded-xl border-2 transition-all duration-200 text-right",
                                isEnabled
                                  ? "border-primary/40 bg-primary/5 text-foreground"
                                  : "border-border bg-muted/20 text-muted-foreground opacity-60"
                              )}
                            >
                              <div className={cn(
                                "w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0",
                                isEnabled ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                              )}>
                                <Icon className="w-4 h-4" />
                              </div>
                              <span className="text-sm font-medium flex-1">{page.label}</span>
                              <div className={cn(
                                "w-5 h-5 rounded-md border-2 flex items-center justify-center flex-shrink-0",
                                isEnabled ? "border-primary bg-primary" : "border-muted-foreground/30"
                              )}>
                                {isEnabled && <Check className="w-3 h-3 text-primary-foreground" />}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Hosting */}
            {orgDetailTab === 'hosting' && (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className={cn("bg-card border-2 rounded-2xl p-6 space-y-4", selectedOrg.hosting_active ? 'border-emerald-500/30' : 'border-destructive/30')}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-foreground flex items-center gap-2"><Globe className="w-4 h-4 text-primary" /> میزبانی</h3>
                      <span className={cn("px-3 py-1 rounded-full text-xs font-bold", selectedOrg.hosting_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-destructive/15 text-destructive')}>
                        {selectedOrg.hosting_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">تاریخ انقضا:</span>
                        <span className="font-semibold" dir="ltr">{selectedOrg.hosting_expires_at ? new Date(selectedOrg.hosting_expires_at).toLocaleDateString('fa-IR') : 'تنظیم نشده'}</span>
                      </div>
                      {selectedOrg.hosting_expires_at && new Date(selectedOrg.hosting_expires_at) < new Date() && (
                        <div className="flex items-center gap-2 text-destructive text-xs font-bold mt-2"><AlertTriangle className="w-4 h-4" /> میزبانی منقضی شده</div>
                      )}
                    </div>
                  </div>
                  <div className={cn("bg-card border-2 rounded-2xl p-6 space-y-4", selectedOrg.domain_active ? 'border-emerald-500/30' : 'border-destructive/30')}>
                    <div className="flex items-center justify-between">
                      <h3 className="font-bold text-foreground flex items-center gap-2"><Globe className="w-4 h-4 text-primary" /> دامنه</h3>
                      <span className={cn("px-3 py-1 rounded-full text-xs font-bold", selectedOrg.domain_active ? 'bg-emerald-500/15 text-emerald-600' : 'bg-destructive/15 text-destructive')}>
                        {selectedOrg.domain_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </div>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between"><span className="text-muted-foreground">تاریخ انقضا:</span>
                        <span className="font-semibold" dir="ltr">{selectedOrg.domain_expires_at ? new Date(selectedOrg.domain_expires_at).toLocaleDateString('fa-IR') : 'تنظیم نشده'}</span>
                      </div>
                      {selectedOrg.domain_expires_at && new Date(selectedOrg.domain_expires_at) < new Date() && (
                        <div className="flex items-center gap-2 text-destructive text-xs font-bold mt-2"><AlertTriangle className="w-4 h-4" /> دامنه منقضی شده</div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Invoice */}
            {orgDetailTab === 'invoice' && (
              <div className="space-y-6">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2"><FileText className="w-5 h-5 text-primary" /> سربرگ فاکتور</h3>
                {(() => {
                  const ih = selectedOrg.invoice_header || {};
                  const hasData = ih.company_name || ih.logo_url;
                  return hasData ? (
                    <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                      <div className="border border-dashed border-border rounded-xl p-4" dir="rtl">
                        <div className="flex items-center justify-between gap-3">
                          {ih.logo_url && <div className="flex-shrink-0"><img src={ih.logo_url} alt="Logo" className="w-16 h-auto" /></div>}
                          <div className="flex-1 text-center">
                            {ih.company_name && <h2 className="text-lg font-black" style={{ color: '#1e3a5f' }}>{ih.company_name}</h2>}
                            {ih.company_name_en && <p className="text-xs font-bold" style={{ color: '#2563eb' }}>{ih.company_name_en}</p>}
                            {ih.slogan && <p className="text-[9px] mt-1 text-muted-foreground">{ih.slogan}</p>}
                            {ih.slogan_en && <p className="text-[8px] text-muted-foreground/70">{ih.slogan_en}</p>}
                          </div>
                          <div className="flex-shrink-0 text-left text-[9px] space-y-0.5" dir="ltr">
                            {ih.phones?.map((p: string, i: number) => (<div key={i} className="text-muted-foreground">{i === 0 ? '📞 ' : '     '}{p}</div>))}
                            {ih.email && <div className="text-muted-foreground mt-1">📧 {ih.email}</div>}
                          </div>
                        </div>
                        {ih.address && <div className="mt-1.5 py-1 text-center text-[7px] rounded bg-muted/50 text-muted-foreground">📍 {ih.address}</div>}
                      </div>
                    </div>
                  ) : (
                    <div className="bg-card border border-border rounded-2xl p-8 text-center space-y-4">
                      <FileText className="w-10 h-10 text-muted-foreground mx-auto opacity-50" />
                      <p className="text-muted-foreground">سربرگ فاکتور تنظیم نشده</p>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* Users */}
            {orgDetailTab === 'users' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground">کاربران سازمان ({orgUsers?.length || 0})</h3>
                {orgUsers && orgUsers.length > 0 ? (
                  <div className="space-y-3">
                    {orgUsers.map((u: any) => (
                      <div key={u.id} className="bg-card border border-border rounded-2xl p-4">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0 flex-1">
                            <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                              <Users className="w-5 h-5 text-primary" />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="text-sm font-bold text-foreground truncate">{u.display_name || '—'}</p>
                              <div className="flex items-center gap-3 mt-0.5 text-xs text-muted-foreground flex-wrap">
                                <span className="flex items-center gap-1" dir="ltr"><Mail className="w-3 h-3" /> {u.email || '—'}</span>
                                {u.phone && <span className="flex items-center gap-1" dir="ltr"><Phone className="w-3 h-3" /> {u.phone}</span>}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 flex-shrink-0">
                            <span className={cn("px-2 py-0.5 rounded-full text-[10px] font-bold",
                              u.role === 'admin' ? 'bg-primary/10 text-primary' :
                              u.role === 'sales' ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' :
                              'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
                            )}>
                              {u.role === 'admin' ? 'ادمین' : u.role === 'sales' ? 'فروشنده' : u.role === 'storekeeper' ? 'انبار‌دار' : u.role}
                            </span>
                            {u.is_active ?
                              <span className="text-emerald-600 text-[10px] font-bold">فعال</span> :
                              <span className="text-destructive text-[10px] font-bold">غیرفعال</span>
                            }
                            <Button variant="ghost" size="sm" className="h-8 w-8 p-0"
                              onClick={() => { setEditingUser(u); setEditUserEmail(u.email || ''); setEditUserPassword(''); }}>
                              <Edit className="w-3.5 h-3.5" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="bg-card border border-border rounded-2xl p-8 text-center">
                    <Users className="w-10 h-10 text-muted-foreground mx-auto mb-2 opacity-50" />
                    <p className="text-muted-foreground">هیچ کاربری یافت نشد</p>
                  </div>
                )}

                {/* Edit User Dialog */}
                <Dialog open={!!editingUser} onOpenChange={(open) => { if (!open) setEditingUser(null); }}>
                  <DialogContent dir="rtl" className="max-w-md">
                    <DialogHeader>
                      <DialogTitle className="flex items-center gap-2">
                        <Edit className="w-5 h-5 text-primary" />
                        ویرایش کاربر: {editingUser?.display_name}
                      </DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4 py-2">
                      <div>
                        <label className="block text-xs font-bold text-foreground mb-1.5">ایمیل فعلی</label>
                        <div className="relative">
                          <Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                          <Input dir="ltr" type="email" value={editUserEmail} onChange={e => setEditUserEmail(e.target.value)} placeholder="email@example.com" className="h-11 rounded-xl pr-10" />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-foreground mb-1.5">رمز عبور جدید <span className="text-muted-foreground font-normal">(خالی = بدون تغییر)</span></label>
                        <div className="relative">
                          <Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                          <Input dir="ltr" type="password" value={editUserPassword} onChange={e => setEditUserPassword(e.target.value)} placeholder="حداقل ۶ کاراکتر" className="h-11 rounded-xl pr-10" />
                        </div>
                      </div>
                      <div className="flex gap-3 pt-2">
                        <Button variant="outline" onClick={() => setEditingUser(null)} className="flex-1">انصراف</Button>
                        <Button
                          disabled={isUpdatingUser || (!editUserEmail && !editUserPassword)}
                          className="flex-1"
                          onClick={async () => {
                            if (!editingUser) return;
                            setIsUpdatingUser(true);
                            try {
                              // Update email if changed
                              if (editUserEmail && editUserEmail !== editingUser.email) {
                                const { data, error } = await supabase.functions.invoke('manage-user', {
                                  body: { action: 'update-email', userId: editingUser.user_id, newEmail: editUserEmail },
                                });
                                if (error || data?.error) throw new Error(data?.error || error?.message || 'خطا');
                              }
                              // Update password if provided
                              if (editUserPassword && editUserPassword.length >= 6) {
                                const { data, error } = await supabase.functions.invoke('manage-user', {
                                  body: { action: 'update-password', userId: editingUser.user_id, newPassword: editUserPassword },
                                });
                                if (error || data?.error) throw new Error(data?.error || error?.message || 'خطا');
                              }
                              toast.success('اطلاعات کاربر به‌روز شد');
                              setEditingUser(null);
                              refetchOrgUsers();
                            } catch (err: any) {
                              toast.error(err.message || 'خطا در به‌روزرسانی');
                            } finally {
                              setIsUpdatingUser(false);
                            }
                          }}
                        >
                          {isUpdatingUser ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                        </Button>
                      </div>
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            )}

            {/* Data */}
            {orgDetailTab === 'data' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2"><Database className="w-5 h-5 text-primary" /> مدیریت داده‌ها</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {DATA_TABLES.map(table => {
                    const Icon = table.icon;
                    const count = orgDataCounts?.[table.key] ?? '...';
                    return (
                      <div key={table.key} className="bg-card border border-border rounded-2xl p-4 flex flex-col items-center gap-3">
                        <Icon className="w-8 h-8 text-primary/70" />
                        <span className="font-bold text-foreground">{table.label}</span>
                        <span className="text-2xl font-black text-primary">{count}</span>
                        <Button variant="destructive" size="sm" disabled={count === 0 || count === '...'} onClick={() => setShowWipeDataConfirm(table.key)} className="w-full mt-auto rounded-xl">
                          <Trash2 className="w-3 h-3 ml-1" /> حذف همه
                        </Button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Billing */}
            {orgDetailTab === 'billing' && (
              <div className="space-y-4">
                <h3 className="text-lg font-bold text-foreground flex items-center gap-2"><Receipt className="w-5 h-5 text-primary" /> اطلاعات صورتحساب</h3>
                <div className="bg-card border border-border rounded-2xl p-6 space-y-4">
                  {selectedOrg.billing_info && Object.keys(selectedOrg.billing_info).length > 0 ? (
                    <pre dir="ltr" className="text-sm bg-muted/30 p-4 rounded-xl overflow-auto whitespace-pre-wrap font-mono text-foreground">
                      {JSON.stringify(selectedOrg.billing_info, null, 2)}
                    </pre>
                  ) : (
                    <p className="text-muted-foreground text-center py-8">هیچ اطلاعات صورتحسابی ثبت نشده</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </main>

        {/* Delete Org Confirm */}
        <AlertDialog open={showDeleteOrgConfirm} onOpenChange={setShowDeleteOrgConfirm}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="w-5 h-5" /> حذف سازمان</AlertDialogTitle>
              <AlertDialogDescription>آیا مطمئن هستید که می‌خواهید سازمان <strong>{selectedOrg.name}</strong> و تمام داده‌های آن را حذف کنید؟</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2">
              <AlertDialogCancel>انصراف</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90" onClick={() => deleteOrgMutation.mutate(selectedOrg.id)}>
                {deleteOrgMutation.isPending ? 'در حال حذف...' : 'بله، حذف کن'}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Wipe Table Confirm */}
        <AlertDialog open={!!showWipeDataConfirm} onOpenChange={() => setShowWipeDataConfirm(null)}>
          <AlertDialogContent dir="rtl">
            <AlertDialogHeader>
              <AlertDialogTitle className="flex items-center gap-2 text-destructive"><AlertTriangle className="w-5 h-5" /> حذف داده‌ها</AlertDialogTitle>
              <AlertDialogDescription>تمام رکوردهای <strong>{DATA_TABLES.find(t => t.key === showWipeDataConfirm)?.label}</strong> این سازمان حذف خواهد شد.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter className="flex-row-reverse gap-2">
              <AlertDialogCancel>انصراف</AlertDialogCancel>
              <AlertDialogAction className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => showWipeDataConfirm && wipeTableMutation.mutate({ table: showWipeDataConfirm, orgId: selectedOrg.id })}>
                بله، حذف کن
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Edit Org Dialog */}
        <Dialog open={showEditOrgDialog} onOpenChange={setShowEditOrgDialog}>
          <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto">
            <DialogHeader><DialogTitle>ویرایش سازمان</DialogTitle></DialogHeader>
            <div className="space-y-6 py-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-sm text-muted-foreground mb-1">نام سازمان</label><Input value={editName} onChange={e => setEditName(e.target.value)} /></div>
                <div><label className="block text-sm text-muted-foreground mb-1">پلن</label>
                  <select value={editPlan} onChange={e => setEditPlan(e.target.value)} className="w-full h-10 px-3 rounded-md border border-input bg-background text-sm">
                    <option value="restricted">محدود</option><option value="unlimited">نامحدود</option><option value="enterprise">سازمانی</option>
                  </select>
                </div>
                <div><label className="block text-sm text-muted-foreground mb-1">حداکثر کاربران</label><Input type="number" min={1} value={editMaxUsers} onChange={e => setEditMaxUsers(Number(e.target.value))} /></div>
                <div><label className="block text-sm text-muted-foreground mb-1">حداکثر محصولات</label><Input type="number" min={0} value={editMaxProducts ?? ''} onChange={e => setEditMaxProducts(e.target.value ? Number(e.target.value) : null)} placeholder="نامحدود" /></div>
                <div><label className="block text-sm text-muted-foreground mb-1">حداکثر انبارها</label><Input type="number" min={1} value={editMaxWarehouses ?? ''} onChange={e => setEditMaxWarehouses(e.target.value ? Number(e.target.value) : null)} placeholder="نامحدود" /></div>
                <div><label className="block text-sm text-muted-foreground mb-1">لوگو جدید</label><input type="file" accept="image/*" onChange={e => setEditLogo(e.target.files?.[0] || null)} className="w-full text-sm" /></div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Phone className="w-4 h-4 text-primary" /> اطلاعات تماس</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="block text-sm text-muted-foreground mb-1">ایمیل</label><Input type="email" dir="ltr" value={editContactEmail} onChange={e => setEditContactEmail(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">تلفن</label><Input dir="ltr" value={editContactPhone} onChange={e => setEditContactPhone(e.target.value)} /></div>
                  <div className="sm:col-span-2"><label className="block text-sm text-muted-foreground mb-1">آدرس</label><Input value={editAddress} onChange={e => setEditAddress(e.target.value)} /></div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Globe className="w-4 h-4 text-primary" /> میزبانی و دامنه</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3">
                    <label className="text-sm font-medium text-foreground">میزبانی فعال</label>
                    <button type="button" onClick={() => setEditHostingActive(!editHostingActive)}
                      className={cn("w-12 h-6 rounded-full transition-colors relative", editHostingActive ? 'bg-emerald-500' : 'bg-muted-foreground/30')}>
                      <span className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all", editHostingActive ? 'right-0.5' : 'right-[calc(100%-22px)]')} />
                    </button>
                  </div>
                  <div><label className="block text-sm text-muted-foreground mb-1">انقضای میزبانی</label><Input type="date" dir="ltr" value={editHostingExpires} onChange={e => setEditHostingExpires(e.target.value)} /></div>
                  <div className="flex items-center justify-between bg-muted/30 rounded-lg p-3">
                    <label className="text-sm font-medium text-foreground">دامنه فعال</label>
                    <button type="button" onClick={() => setEditDomainActive(!editDomainActive)}
                      className={cn("w-12 h-6 rounded-full transition-colors relative", editDomainActive ? 'bg-emerald-500' : 'bg-muted-foreground/30')}>
                      <span className={cn("absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all", editDomainActive ? 'right-0.5' : 'right-[calc(100%-22px)]')} />
                    </button>
                  </div>
                  <div><label className="block text-sm text-muted-foreground mb-1">انقضای دامنه</label><Input type="date" dir="ltr" value={editDomainExpires} onChange={e => setEditDomainExpires(e.target.value)} /></div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><FileText className="w-4 h-4 text-primary" /> سربرگ فاکتور</h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div><label className="block text-sm text-muted-foreground mb-1">نام شرکت (فارسی)</label><Input value={editInvoiceCompanyName} onChange={e => setEditInvoiceCompanyName(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">نام شرکت (انگلیسی)</label><Input dir="ltr" value={editInvoiceCompanyNameEn} onChange={e => setEditInvoiceCompanyNameEn(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">شعار (فارسی)</label><Input value={editInvoiceSlogan} onChange={e => setEditInvoiceSlogan(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">شعار (انگلیسی)</label><Input dir="ltr" value={editInvoiceSloganEn} onChange={e => setEditInvoiceSloganEn(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">شماره‌های تلفن</label><Input dir="ltr" value={editInvoicePhones} onChange={e => setEditInvoicePhones(e.target.value)} /></div>
                  <div><label className="block text-sm text-muted-foreground mb-1">ایمیل فاکتور</label><Input type="email" dir="ltr" value={editInvoiceEmail} onChange={e => setEditInvoiceEmail(e.target.value)} /></div>
                  <div className="sm:col-span-2"><label className="block text-sm text-muted-foreground mb-1">آدرس فاکتور</label><Input value={editInvoiceAddress} onChange={e => setEditInvoiceAddress(e.target.value)} /></div>
                  <div className="sm:col-span-2"><label className="block text-sm text-muted-foreground mb-1">لوگو فاکتور</label><input type="file" accept="image/*" onChange={e => setEditInvoiceLogo(e.target.files?.[0] || null)} className="w-full text-sm" /></div>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <h4 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Receipt className="w-4 h-4 text-primary" /> صورتحساب</h4>
                <Textarea dir="ltr" rows={5} value={editBillingInfo} onChange={e => setEditBillingInfo(e.target.value)} placeholder='{"plan_price": "500"}' className="font-mono text-sm" />
              </div>
              <div><label className="block text-sm text-muted-foreground mb-1">یادداشت</label><Input value={editNotes} onChange={e => setEditNotes(e.target.value)} /></div>
              <div className="flex gap-3 pt-2">
                <Button variant="outline" onClick={() => setShowEditOrgDialog(false)} className="flex-1">انصراف</Button>
                <Button onClick={() => editOrgMutation.mutate()} disabled={!editName || editOrgMutation.isPending} className="flex-1">
                  {editOrgMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تغییرات'}
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  // ---- MAIN DASHBOARD WITH SIDEBAR ----
  const groups = [...new Set(SIDEBAR_ITEMS.map(i => i.group))];

  return (
    <div className="min-h-screen bg-background flex" dir="rtl">
      {/* Sidebar */}
      <aside className={cn(
        "sticky top-0 h-screen flex flex-col transition-all duration-300 z-40 border-l",
        sidebarCollapsed ? "w-[72px]" : "w-[260px]",
        "bg-gradient-to-b from-card via-card to-muted/20 border-border/60"
      )}>
        {/* Sidebar Header */}
        <div className={cn("p-4", sidebarCollapsed ? "px-3" : "px-5 pt-5 pb-4")}>
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-primary via-primary to-primary/80 flex items-center justify-center shadow-lg shadow-primary/25 flex-shrink-0 ring-2 ring-primary/10">
              <Crown className="w-5 h-5 text-primary-foreground" />
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0">
                <h1 className="text-sm font-black text-foreground truncate leading-tight">سوپر ادمین</h1>
                <p className="text-[10px] text-muted-foreground/70 truncate mt-0.5">مدیریت سیستم</p>
              </div>
            )}
          </div>
        </div>

        {/* Divider */}
        <div className={cn("mx-3 h-px bg-gradient-to-l from-transparent via-border to-transparent", sidebarCollapsed && "mx-2")} />

        {/* Nav Items */}
        <nav className="flex-1 overflow-y-auto py-4 px-2.5 space-y-5">
          {groups.map(group => (
            <div key={group}>
              {!sidebarCollapsed && (
                <p className="text-[10px] font-bold text-muted-foreground/50 uppercase tracking-[0.12em] px-3 mb-2">{group}</p>
              )}
              {sidebarCollapsed && <div className="mx-auto w-5 h-px bg-border/40 mb-2" />}
              <div className="space-y-1">
                {SIDEBAR_ITEMS.filter(i => i.group === group).map(item => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.key;
                  return (
                    <button
                      key={item.key}
                      onClick={() => setActiveSection(item.key)}
                      className={cn(
                        "w-full flex items-center gap-3 rounded-xl transition-all duration-200 relative overflow-hidden",
                        sidebarCollapsed ? "justify-center p-3" : "px-3.5 py-2.5",
                        isActive
                          ? "bg-primary text-primary-foreground shadow-lg shadow-primary/25 scale-[1.01]"
                          : "text-muted-foreground hover:bg-muted/70 hover:text-foreground active:scale-[0.98]"
                      )}
                      title={sidebarCollapsed ? item.label : undefined}
                    >
                      {isActive && (
                        <div className="absolute inset-0 bg-gradient-to-l from-white/10 to-transparent pointer-events-none" />
                      )}
                      <Icon className={cn(
                        "w-[18px] h-[18px] flex-shrink-0 transition-transform",
                        isActive ? "text-primary-foreground" : "group-hover:scale-110"
                      )} />
                      {!sidebarCollapsed && (
                        <span className={cn("text-[13px] font-semibold truncate", isActive && "font-bold")}>{item.label}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Divider */}
        <div className={cn("mx-3 h-px bg-gradient-to-l from-transparent via-border to-transparent", sidebarCollapsed && "mx-2")} />

        {/* Sidebar Footer */}
        <div className="p-2.5 space-y-1.5">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 p-2.5 rounded-xl text-muted-foreground/70 hover:bg-muted/60 hover:text-foreground transition-all active:scale-[0.97]"
          >
            {sidebarCollapsed ? <PanelLeft className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            {!sidebarCollapsed && <span className="text-xs font-medium">جمع کردن</span>}
          </button>
          <button
            onClick={handleLogout}
            className={cn(
              "w-full flex items-center gap-2 rounded-xl text-destructive/80 hover:text-destructive hover:bg-destructive/8 transition-all active:scale-[0.97]",
              sidebarCollapsed ? "justify-center p-2.5" : "px-3.5 py-2.5"
            )}
            title="خروج"
          >
            <LogOut className="w-4 h-4 flex-shrink-0" />
            {!sidebarCollapsed && <span className="text-xs font-semibold">خروج</span>}
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 min-h-screen overflow-y-auto">
        {/* Top Bar */}
        <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-xl border-b border-border px-6 py-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-xl font-black text-foreground">
                {SIDEBAR_ITEMS.find(i => i.key === activeSection)?.label}
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeSection === 'overview' && 'خلاصه‌ای از وضعیت کلی سیستم'}
                {activeSection === 'organizations' && 'مدیریت سازمان‌ها و کاربران'}
                {activeSection === 'overdue' && 'سازمان‌هایی که بسته آنها تمام شده و پرداخت نکرده‌اند'}
                {activeSection === 'analytics' && 'آمار و تحلیل عملکرد'}
                {activeSection === 'landing-cms' && 'مدیریت محتوای صفحه اصلی'}
                {activeSection === 'settings' && 'تنظیمات امنیتی و حساب کاربری'}
              </p>
            </div>
            {activeSection === 'organizations' && (
              <Button onClick={() => setShowCreateOrgDialog(true)} className="flex items-center gap-2 rounded-xl shadow-lg shadow-primary/20">
                <Plus className="w-4 h-4" /> سازمان جدید
              </Button>
            )}
          </div>
        </header>

        <div className="p-6 space-y-6">
          {/* ===== OVERVIEW ===== */}
          {activeSection === 'overview' && (
            <>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[
                  { label: 'کل سازمان‌ها', value: analyticsData?.totalOrgs ?? '...', icon: Building2, gradient: 'from-primary/15 to-primary/5', iconBg: 'bg-primary/10', iconColor: 'text-primary', drillDown: 'totalOrgs' as DrillDownType },
                  { label: 'فعال', value: analyticsData?.activeOrgs ?? '...', icon: Check, gradient: 'from-success/15 to-success/5', iconBg: 'bg-success/10', iconColor: 'text-success', drillDown: 'activeOrgs' as DrillDownType },
                  { label: 'غیرفعال', value: analyticsData?.inactiveOrgs ?? '...', icon: Ban, gradient: 'from-destructive/15 to-destructive/5', iconBg: 'bg-destructive/10', iconColor: 'text-destructive', drillDown: 'inactiveOrgs' as DrillDownType },
                  { label: 'کل کاربران', value: analyticsData?.totalUsers ?? '...', icon: Users, gradient: 'from-accent/30 to-accent/10', iconBg: 'bg-primary/10', iconColor: 'text-primary', drillDown: 'totalUsers' as DrillDownType },
                ].map((card, i) => (
                  <div key={i} onClick={() => { setDrillDownSearch(''); setDrillDownPlanFilter('all'); setActiveDrillDown(card.drillDown); }}
                    className={`bg-gradient-to-br ${card.gradient} border border-border/50 rounded-2xl p-5 hover:shadow-lg hover:scale-[1.02] transition-all cursor-pointer group`}>
                    <div className={`w-10 h-10 rounded-xl ${card.iconBg} flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}>
                      <card.icon className={`w-5 h-5 ${card.iconColor}`} />
                    </div>
                    <p className="text-3xl font-black text-foreground">{card.value}</p>
                    <p className="text-xs text-muted-foreground mt-1 font-medium">{card.label}</p>
                  </div>
                ))}
              </div>

              {/* Quick org list */}
              <div>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-foreground">آخرین سازمان‌ها</h3>
                  <Button variant="ghost" size="sm" onClick={() => setActiveSection('organizations')} className="text-primary text-xs">
                    مشاهده همه <ChevronLeft className="w-3 h-3 mr-1" />
                  </Button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {organizations?.slice(0, 3).map(org => (
                    <div key={org.id} onClick={() => setSelectedOrg(org)}
                      className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer group relative overflow-hidden">
                      <div className={`absolute top-0 left-0 right-0 h-1 ${org.is_active ? 'bg-success' : 'bg-destructive'}`} />
                      <div className="flex items-center gap-3 mb-3 pt-1">
                        {org.logo_url ? (
                          <img src={org.logo_url} alt={org.name} className="w-10 h-10 rounded-xl object-cover border border-border" />
                        ) : (
                          <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                            <Building2 className="w-5 h-5 text-primary" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <h4 className="font-bold text-foreground truncate group-hover:text-primary transition-colors">{org.name}</h4>
                          <span className="text-[10px] text-muted-foreground">{org.subscription_plan === 'restricted' ? 'محدود' : org.subscription_plan === 'unlimited' ? 'نامحدود' : 'سازمانی'}</span>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="bg-muted/30 rounded-lg p-2 text-center">
                          <p className="text-muted-foreground">کاربران</p>
                          <p className="text-lg font-black text-foreground">{org.max_users}</p>
                        </div>
                        <div className="bg-muted/30 rounded-lg p-2 text-center">
                          <p className="text-muted-foreground">محصولات</p>
                          <p className="text-lg font-black text-foreground">{org.max_products || '∞'}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Quick stats */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-card border border-border rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><Package className="w-4 h-4 text-primary" /> منابع</h3>
                  <div className="space-y-3">
                    <div onClick={() => { setDrillDownSearch(''); setDrillDownPlanFilter('all'); setActiveDrillDown('totalProducts'); }}
                      className="flex justify-between items-center cursor-pointer hover:bg-muted/40 rounded-lg px-2 py-1.5 -mx-2 transition-all">
                      <span className="text-sm text-muted-foreground">کل محصولات</span>
                      <span className="font-black text-foreground">{analyticsData?.totalProducts ?? 0}</span>
                    </div>
                    <div onClick={() => { setDrillDownSearch(''); setDrillDownPlanFilter('all'); setActiveDrillDown('totalRevenue'); }}
                      className="flex justify-between items-center cursor-pointer hover:bg-muted/40 rounded-lg px-2 py-1.5 -mx-2 transition-all">
                      <span className="text-sm text-muted-foreground">کل درآمد</span>
                      <span className="font-black text-foreground">{analyticsData?.totalRevenue ? `${Number(analyticsData.totalRevenue).toLocaleString('en-US')} ؋` : '0 ؋'}</span>
                    </div>
                  </div>
                </div>
                {organizations && organizations.length > 0 && (
                  <div className="bg-card border border-border rounded-2xl p-5">
                    <h3 className="text-sm font-bold text-foreground mb-3 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> توزیع پلن‌ها</h3>
                    <div className="space-y-2">
                      {['restricted', 'unlimited', 'enterprise'].map(plan => {
                        const count = organizations.filter(o => o.subscription_plan === plan).length;
                        const pct = organizations.length > 0 ? (count / organizations.length) * 100 : 0;
                        const label = plan === 'restricted' ? 'محدود' : plan === 'unlimited' ? 'نامحدود' : 'سازمانی';
                        const color = plan === 'restricted' ? 'bg-muted-foreground/50' : plan === 'unlimited' ? 'bg-primary' : 'bg-amber-500';
                        return (
                          <div key={plan}>
                            <div className="flex justify-between text-xs mb-1">
                              <span className="font-semibold text-foreground">{label}</span>
                              <span className="text-muted-foreground">{count}</span>
                            </div>
                            <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                              <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}

          {/* ===== ORGANIZATIONS ===== */}
          {activeSection === 'organizations' && (
            <>
              {organizations && organizations.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {organizations.map((org) => (
                    <div key={org.id} onClick={() => setSelectedOrg(org)}
                      className="bg-card border border-border rounded-2xl p-5 hover:border-primary/40 hover:shadow-xl hover:shadow-primary/5 transition-all cursor-pointer group relative overflow-hidden">
                      <div className={`absolute top-0 left-0 right-0 h-1 ${org.is_active ? 'bg-success' : 'bg-destructive'}`} />
                      <div className="flex items-start justify-between mb-4 pt-1">
                        <div className="flex items-center gap-3">
                          {org.logo_url ? (
                            <img src={org.logo_url} alt={org.name} className="w-12 h-12 rounded-xl object-cover border border-border" />
                          ) : (
                            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center">
                              <Building2 className="w-6 h-6 text-primary" />
                            </div>
                          )}
                          <div>
                            <h3 className="font-bold text-foreground group-hover:text-primary transition-colors">{org.name}</h3>
                            <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold mt-1 ${
                              org.subscription_plan === 'enterprise' ? 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400' :
                              org.subscription_plan === 'unlimited' ? 'bg-primary/10 text-primary' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {org.subscription_plan === 'restricted' && '📋 محدود'}
                              {org.subscription_plan === 'unlimited' && '♾️ نامحدود'}
                              {org.subscription_plan === 'enterprise' && '👑 سازمانی'}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-3 text-xs">
                        <div className="bg-muted/30 rounded-lg p-2.5 text-center">
                          <p className="text-muted-foreground">کاربران</p>
                          <p className="text-lg font-black text-foreground mt-0.5">{org.max_users}</p>
                        </div>
                        <div className="bg-muted/30 rounded-lg p-2.5 text-center">
                          <p className="text-muted-foreground">محصولات</p>
                          <p className="text-lg font-black text-foreground mt-0.5">{org.max_products || '∞'}</p>
                        </div>
                      </div>
                      {org.contact_phone && (
                        <div className="flex items-center gap-1.5 mt-3 text-[11px] text-muted-foreground">
                          <Phone className="w-3 h-3" /> <span dir="ltr">{org.contact_phone}</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <div className="bg-card border-2 border-dashed border-border rounded-2xl p-12 text-center">
                  <Building2 className="w-14 h-14 text-muted-foreground/30 mx-auto mb-4" />
                  <p className="text-muted-foreground font-medium">هنوز سازمانی ایجاد نشده</p>
                  <p className="text-xs text-muted-foreground/70 mt-1">از دکمه «سازمان جدید» استفاده کنید</p>
                </div>
              )}
            </>
          )}

          {/* ===== ANALYTICS ===== */}
          {activeSection === 'analytics' && (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {[
                  { label: 'کل سازمان‌ها', value: analyticsData?.totalOrgs ?? 0, icon: Building2, desc: 'سازمان‌های ثبت‌شده', gradient: 'from-primary to-primary/70', drillDown: 'totalOrgs' as DrillDownType },
                  { label: 'کل کاربران', value: analyticsData?.totalUsers ?? 0, icon: Users, desc: 'کاربران فعال', gradient: 'from-emerald-500 to-emerald-600', drillDown: 'totalUsers' as DrillDownType },
                  { label: 'کل محصولات', value: analyticsData?.totalProducts ?? 0, icon: Package, desc: 'محصولات ثبت‌شده', gradient: 'from-amber-500 to-amber-600', drillDown: 'totalProducts' as DrillDownType },
                  { label: 'سازمان‌های فعال', value: analyticsData?.activeOrgs ?? 0, icon: Check, desc: 'در حال فعالیت', gradient: 'from-green-500 to-green-600', drillDown: 'activeOrgs' as DrillDownType },
                  { label: 'سازمان‌های غیرفعال', value: analyticsData?.inactiveOrgs ?? 0, icon: Ban, desc: 'معلق', gradient: 'from-rose-500 to-rose-600', drillDown: 'inactiveOrgs' as DrillDownType },
                  { label: 'کل درآمد', value: analyticsData?.totalRevenue ? `${Number(analyticsData.totalRevenue).toLocaleString('en-US')} ؋` : '0 ؋', icon: CreditCard, desc: 'مجموع فروش‌ها', gradient: 'from-violet-500 to-violet-600', drillDown: 'totalRevenue' as DrillDownType },
                ].map((stat, i) => (
                  <div key={i} onClick={() => { setDrillDownSearch(''); setDrillDownPlanFilter('all'); setActiveDrillDown(stat.drillDown); }}
                    className="bg-card border border-border rounded-2xl p-5 hover:shadow-lg hover:scale-[1.02] transition-all cursor-pointer group">
                    <div className={`w-10 h-10 rounded-xl bg-gradient-to-br ${stat.gradient} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                      <stat.icon className="w-5 h-5 text-white" />
                    </div>
                    <p className="text-2xl font-black text-foreground">{stat.value}</p>
                    <p className="text-sm font-bold text-foreground mt-1">{stat.label}</p>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{stat.desc}</p>
                  </div>
                ))}
              </div>
              {organizations && organizations.length > 0 && (
                <div className="bg-card border border-border rounded-2xl p-5">
                  <h3 className="text-sm font-bold text-foreground mb-4 flex items-center gap-2"><BarChart3 className="w-4 h-4 text-primary" /> توزیع پلن‌ها</h3>
                  <div className="space-y-3">
                    {['restricted', 'unlimited', 'enterprise'].map(plan => {
                      const count = organizations.filter(o => o.subscription_plan === plan).length;
                      const pct = organizations.length > 0 ? (count / organizations.length) * 100 : 0;
                      const label = plan === 'restricted' ? 'محدود' : plan === 'unlimited' ? 'نامحدود' : 'سازمانی';
                      const color = plan === 'restricted' ? 'bg-muted-foreground/50' : plan === 'unlimited' ? 'bg-primary' : 'bg-amber-500';
                      return (
                        <div key={plan}>
                          <div className="flex justify-between text-xs mb-1">
                            <span className="font-semibold text-foreground">{label}</span>
                            <span className="text-muted-foreground">{count} سازمان ({Math.round(pct)}%)</span>
                          </div>
                          <div className="w-full h-2.5 bg-muted rounded-full overflow-hidden">
                            <div className={`h-full ${color} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* ===== OVERDUE / UNPAID ===== */}
          {activeSection === 'overdue' && (() => {
            const now = new Date();
            const overdueOrgs = (organizations || []).filter(org => {
              const expired = org.hosting_expires_at && new Date(org.hosting_expires_at) < now;
              const domainExpired = org.domain_expires_at && new Date(org.domain_expires_at) < now;
              return expired || domainExpired || !org.is_active;
            });
            return (
              <div className="space-y-4">
                <div className="flex items-center gap-3 p-4 rounded-xl border border-destructive/30 bg-destructive/5">
                  <AlertTriangle className="w-5 h-5 text-destructive flex-shrink-0" />
                  <div>
                    <p className="text-sm font-bold text-foreground">{overdueOrgs.length} سازمان با بسته منقضی / پرداخت نشده</p>
                    <p className="text-xs text-muted-foreground">سازمان‌هایی که هاستینگ یا دامنه آنها منقضی شده یا غیرفعال هستند</p>
                  </div>
                </div>
                {overdueOrgs.length === 0 ? (
                  <div className="text-center py-16 text-muted-foreground">
                    <Check className="w-12 h-12 mx-auto mb-3 text-emerald-500" />
                    <p className="text-sm font-medium">همه سازمان‌ها فعال و به‌روز هستند</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {overdueOrgs.map(org => {
                      const hostingExpired = org.hosting_expires_at && new Date(org.hosting_expires_at) < now;
                      const domainExpired = org.domain_expires_at && new Date(org.domain_expires_at) < now;
                      const daysSinceHosting = org.hosting_expires_at ? Math.floor((now.getTime() - new Date(org.hosting_expires_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                      const daysSinceDomain = org.domain_expires_at ? Math.floor((now.getTime() - new Date(org.domain_expires_at).getTime()) / (1000 * 60 * 60 * 24)) : 0;
                      return (
                        <div key={org.id} className="p-4 rounded-xl border border-border bg-card space-y-3 hover:shadow-md transition-shadow">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center flex-shrink-0">
                              <Building2 className="w-5 h-5 text-destructive" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-bold text-foreground truncate">{org.name}</p>
                              <p className="text-[10px] text-muted-foreground">
                                پلن: {org.subscription_plan === 'restricted' ? 'محدود' : org.subscription_plan === 'unlimited' ? 'نامحدود' : org.subscription_plan}
                              </p>
                            </div>
                            <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full",
                              org.is_active ? "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400"
                            )}>
                              {org.is_active ? 'منقضی' : 'غیرفعال'}
                            </span>
                          </div>
                          <div className="space-y-1.5">
                            {hostingExpired && (
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground flex items-center gap-1"><Globe className="w-3 h-3" /> هاستینگ</span>
                                <span className="text-destructive font-bold">{daysSinceHosting} روز پیش منقضی شده</span>
                              </div>
                            )}
                            {domainExpired && (
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground flex items-center gap-1"><Lock className="w-3 h-3" /> دامنه</span>
                                <span className="text-destructive font-bold">{daysSinceDomain} روز پیش منقضی شده</span>
                              </div>
                            )}
                            {org.contact_phone && (
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground flex items-center gap-1"><Phone className="w-3 h-3" /> تماس</span>
                                <span className="text-foreground font-mono">{org.contact_phone}</span>
                              </div>
                            )}
                            {org.contact_email && (
                              <div className="flex items-center justify-between text-xs">
                                <span className="text-muted-foreground flex items-center gap-1"><Mail className="w-3 h-3" /> ایمیل</span>
                                <span className="text-foreground text-[10px]">{org.contact_email}</span>
                              </div>
                            )}
                          </div>
                          <div className="flex gap-2 pt-1">
                            <Button size="sm" variant="outline" className="flex-1 text-xs rounded-lg" onClick={() => { setSelectedOrg(org); setActiveSection('organizations'); }}>
                              <Eye className="w-3 h-3 ml-1" /> مشاهده جزئیات
                            </Button>
                            <Button size="sm" variant="destructive" className="text-xs rounded-lg" onClick={() => {
                              setSelectedOrg(org);
                              // Toggle active status
                              supabase.from('organizations').update({ is_active: !org.is_active }).eq('id', org.id).then(() => {
                                queryClient.invalidateQueries({ queryKey: ['organizations'] });
                                toast.success(org.is_active ? 'سازمان غیرفعال شد' : 'سازمان فعال شد');
                              });
                            }}>
                              <Ban className="w-3 h-3 ml-1" /> {org.is_active ? 'تعلیق' : 'فعال‌سازی'}
                            </Button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })()}

          {/* ===== LANDING CMS ===== */}
          {activeSection === 'landing-cms' && (
            <LandingCMSInline userId={user?.id} />
          )}

          {/* ===== SETTINGS ===== */}
          {activeSection === 'settings' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* PIN */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-amber-600 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">PIN ورود سوپر ادمین</h3>
                    <p className="text-[11px] text-muted-foreground">PIN دسترسی به پنل را تغییر دهید</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="relative">
                    <input type={showNewPIN ? 'text' : 'password'} inputMode="numeric" maxLength={6} value={newPIN}
                      onChange={e => setNewPIN(e.target.value.replace(/\D/g, ''))} placeholder="PIN جدید (6 رقم)"
                      className="w-full h-12 px-4 rounded-xl border-2 border-border bg-background text-center text-xl font-bold tracking-[0.5em] focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all" />
                    <button type="button" onClick={() => setShowNewPIN(!showNewPIN)} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground">
                      {showNewPIN ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>
                  <Button onClick={() => updatePINMutation.mutate(newPIN)} disabled={newPIN.length !== 6 || updatePINMutation.isPending} className="w-full rounded-xl">
                    {updatePINMutation.isPending ? 'در حال ذخیره...' : 'تغییر PIN'}
                  </Button>
                </div>
              </div>

              {/* Account */}
              <div className="bg-card border border-border rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-5">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center">
                    <Crown className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">حساب سوپر ادمین</h3>
                    <p className="text-[11px] text-muted-foreground">اطلاعات حساب شما</p>
                  </div>
                </div>
                <div className="space-y-3 text-sm">
                  <div className="flex items-center justify-between bg-muted/30 rounded-xl p-3">
                    <span className="text-muted-foreground flex items-center gap-2"><Mail className="w-4 h-4" /> ایمیل</span>
                    <span className="font-semibold text-foreground text-xs" dir="ltr">{user?.email || '—'}</span>
                  </div>
                  <div className="flex items-center justify-between bg-muted/30 rounded-xl p-3">
                    <span className="text-muted-foreground flex items-center gap-2"><Crown className="w-4 h-4" /> نقش</span>
                    <span className="font-bold text-primary text-xs">سوپر ادمین</span>
                  </div>
                </div>
              </div>

              {/* Danger Zone */}
              <div className="md:col-span-2 bg-card border-2 border-destructive/20 rounded-2xl p-6">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-destructive to-destructive/70 flex items-center justify-center">
                    <AlertTriangle className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">منطقه خطر</h3>
                    <p className="text-[11px] text-muted-foreground">عملیات‌های حساس و غیرقابل بازگشت</p>
                  </div>
                </div>
                <Button variant="destructive" className="rounded-xl" onClick={handleLogout}>
                  <LogOut className="w-4 h-4 ml-2" /> خروج از حساب
                </Button>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Create Organization Dialog */}
      <Dialog open={showCreateOrgDialog} onOpenChange={(open) => { setShowCreateOrgDialog(open); if (!open) resetCreateForm(); }}>
        <DialogContent dir="rtl" className="max-w-2xl max-h-[90vh] overflow-y-auto p-0">
          <div className="sticky top-0 z-10 bg-card border-b border-border px-6 py-5">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 text-xl">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary/70 flex items-center justify-center shadow-lg shadow-primary/20">
                  <Building2 className="w-5 h-5 text-primary-foreground" />
                </div>
                سازمان جدید
              </DialogTitle>
            </DialogHeader>
          </div>
          <div className="px-6 pb-6 space-y-6">
            {/* Section 1: Org Info */}
            <div className="bg-muted/30 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-primary/10 flex items-center justify-center"><Building2 className="w-3.5 h-3.5 text-primary" /></div>
                اطلاعات سازمان
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-foreground mb-1.5">نام سازمان <span className="text-destructive">*</span></label>
                  <Input value={newOrgName} onChange={e => setNewOrgName(e.target.value)} placeholder="نام کسب و کار" className="h-11 rounded-xl" /></div>
                <div><label className="block text-xs font-bold text-foreground mb-1.5">پلن اشتراک</label>
                  <select value={newOrgPlan} onChange={e => setNewOrgPlan(e.target.value)} className="w-full h-11 px-3 rounded-xl border border-input bg-background text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none transition-all">
                    <option value="restricted">📋 محدود</option><option value="unlimited">♾️ نامحدود</option><option value="enterprise">👑 سازمانی</option>
                  </select></div>
              </div>
            </div>

            {/* Section 2: Limits */}
            <div className="bg-muted/30 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-amber-500/10 flex items-center justify-center"><Package className="w-3.5 h-3.5 text-amber-600" /></div>
                محدودیت منابع
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-card border border-border rounded-xl p-4 text-center space-y-2">
                  <Users className="w-5 h-5 text-primary mx-auto" />
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">کاربران</label>
                  <Input type="number" min={1} value={newOrgMaxUsers} onChange={e => setNewOrgMaxUsers(Number(e.target.value))} className="h-10 rounded-xl text-center text-lg font-black" />
                </div>
                <div className="bg-card border border-border rounded-xl p-4 text-center space-y-2">
                  <Package className="w-5 h-5 text-emerald-500 mx-auto" />
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">محصولات</label>
                  <Input type="number" min={0} value={newOrgMaxProducts ?? ''} onChange={e => setNewOrgMaxProducts(e.target.value ? Number(e.target.value) : null)} placeholder="∞" className="h-10 rounded-xl text-center text-lg font-black" />
                </div>
                <div className="bg-card border border-border rounded-xl p-4 text-center space-y-2">
                  <Warehouse className="w-5 h-5 text-amber-500 mx-auto" />
                  <label className="block text-[10px] font-bold text-muted-foreground uppercase tracking-wider">انبارها</label>
                  <Input type="number" min={1} value={newOrgMaxWarehouses ?? ''} onChange={e => setNewOrgMaxWarehouses(e.target.value ? Number(e.target.value) : null)} placeholder="∞" className="h-10 rounded-xl text-center text-lg font-black" />
                </div>
              </div>
            </div>

            {/* Section 3: Logo */}
            <div className="bg-muted/30 rounded-2xl p-5 space-y-3">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-violet-500/10 flex items-center justify-center"><Building2 className="w-3.5 h-3.5 text-violet-500" /></div>
                لوگو سازمان
              </h3>
              <label className="flex flex-col items-center justify-center gap-3 border-2 border-dashed border-border rounded-xl p-6 cursor-pointer hover:border-primary/40 hover:bg-primary/5 transition-all group">
                {newOrgLogo ? (
                  <div className="flex items-center gap-3">
                    <img src={URL.createObjectURL(newOrgLogo)} alt="Preview" className="w-14 h-14 rounded-xl object-cover border border-border" />
                    <div><p className="text-sm font-bold text-foreground">{newOrgLogo.name}</p><p className="text-[10px] text-muted-foreground">{(newOrgLogo.size / 1024).toFixed(1)} KB</p></div>
                  </div>
                ) : (
                  <>
                    <div className="w-12 h-12 rounded-xl bg-muted flex items-center justify-center group-hover:bg-primary/10 transition-colors">
                      <Plus className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                    </div>
                    <p className="text-xs text-muted-foreground">کلیک کنید یا تصویر را بکشید</p>
                  </>
                )}
                <input type="file" accept="image/*" onChange={e => setNewOrgLogo(e.target.files?.[0] || null)} className="hidden" />
              </label>
            </div>

            {/* Section 4: Contact */}
            <div className="bg-muted/30 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-emerald-500/10 flex items-center justify-center"><Phone className="w-3.5 h-3.5 text-emerald-500" /></div>
                اطلاعات تماس
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-foreground mb-1.5">ایمیل تماس</label>
                  <div className="relative"><Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input type="email" dir="ltr" value={newOrgContactEmail} onChange={e => setNewOrgContactEmail(e.target.value)} placeholder="info@company.com" className="h-11 rounded-xl pr-10" /></div></div>
                <div><label className="block text-xs font-bold text-foreground mb-1.5">تلفن تماس</label>
                  <div className="relative"><Phone className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input dir="ltr" value={newOrgContactPhone} onChange={e => setNewOrgContactPhone(e.target.value)} placeholder="+93..." className="h-11 rounded-xl pr-10" /></div></div>
                <div className="sm:col-span-2"><label className="block text-xs font-bold text-foreground mb-1.5">آدرس</label>
                  <div className="relative"><MapPin className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input value={newOrgAddress} onChange={e => setNewOrgAddress(e.target.value)} placeholder="آدرس دفتر" className="h-11 rounded-xl pr-10" /></div></div>
              </div>
            </div>

            {/* Section 5: Notes */}
            <div><label className="block text-xs font-bold text-foreground mb-1.5">یادداشت</label>
              <Textarea value={newOrgNotes} onChange={e => setNewOrgNotes(e.target.value)} placeholder="توضیحات اضافی (اختیاری)" rows={2} className="rounded-xl resize-none" /></div>

            {/* Section 6: Admin */}
            <div className="bg-gradient-to-br from-primary/5 to-primary/10 border-2 border-primary/20 rounded-2xl p-5 space-y-4">
              <h3 className="text-sm font-black text-foreground flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-primary/20 flex items-center justify-center"><Crown className="w-3.5 h-3.5 text-primary" /></div>
                حساب ادمین سازمان
                <span className="text-[10px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full mr-auto">الزامی</span>
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div><label className="block text-xs font-bold text-foreground mb-1.5">نام ادمین <span className="text-destructive">*</span></label>
                  <div className="relative"><Users className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input value={adminName} onChange={e => setAdminName(e.target.value)} placeholder="نام و نام خانوادگی" className="h-11 rounded-xl pr-10" /></div></div>
                <div><label className="block text-xs font-bold text-foreground mb-1.5">ایمیل ادمین <span className="text-destructive">*</span></label>
                  <div className="relative"><Mail className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input type="email" dir="ltr" value={adminEmail} onChange={e => setAdminEmail(e.target.value)} placeholder="admin@example.com" className="h-11 rounded-xl pr-10" /></div></div>
                <div className="sm:col-span-2"><label className="block text-xs font-bold text-foreground mb-1.5">رمز عبور <span className="text-destructive">*</span></label>
                  <div className="relative"><Lock className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <Input type="password" dir="ltr" value={adminPassword} onChange={e => setAdminPassword(e.target.value)} placeholder="حداقل ۶ کاراکتر" minLength={6} className="h-11 rounded-xl pr-10" /></div></div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 pt-2 sticky bottom-0 bg-card py-4 -mx-6 px-6 border-t border-border">
              <Button variant="outline" onClick={() => { setShowCreateOrgDialog(false); resetCreateForm(); }} className="flex-1 h-12 rounded-xl font-bold">انصراف</Button>
              <Button onClick={() => createOrgMutation.mutate()}
                disabled={!newOrgName || !adminName || !adminEmail || !adminPassword || adminPassword.length < 6 || createOrgMutation.isPending}
                className="flex-1 h-12 rounded-xl font-bold shadow-lg shadow-primary/20">
                {createOrgMutation.isPending ? (
                  <span className="flex items-center gap-2"><div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" /> در حال ایجاد...</span>
                ) : (
                  <span className="flex items-center gap-2"><Plus className="w-4 h-4" /> ایجاد سازمان و ادمین</span>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Drill-Down Dialog */}
      <Dialog open={!!activeDrillDown} onOpenChange={(open) => { if (!open) setActiveDrillDown(null); }}>
        <DialogContent dir="rtl" className="max-w-3xl max-h-[85vh] overflow-hidden flex flex-col p-0">
          <div className="sticky top-0 z-10 bg-card border-b border-border px-6 py-5">
            <DialogHeader>
              <DialogTitle className="flex items-center gap-3 text-lg">
                <div className={cn(
                  "w-10 h-10 rounded-xl flex items-center justify-center shadow-lg",
                  activeDrillDown === 'totalOrgs' && "bg-gradient-to-br from-primary to-primary/70 shadow-primary/20",
                  activeDrillDown === 'activeOrgs' && "bg-gradient-to-br from-green-500 to-green-600 shadow-green-500/20",
                  activeDrillDown === 'inactiveOrgs' && "bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-500/20",
                  activeDrillDown === 'totalUsers' && "bg-gradient-to-br from-emerald-500 to-emerald-600 shadow-emerald-500/20",
                  activeDrillDown === 'totalProducts' && "bg-gradient-to-br from-amber-500 to-amber-600 shadow-amber-500/20",
                  activeDrillDown === 'totalRevenue' && "bg-gradient-to-br from-violet-500 to-violet-600 shadow-violet-500/20",
                )}>
                  {activeDrillDown === 'totalOrgs' && <Building2 className="w-5 h-5 text-white" />}
                  {activeDrillDown === 'activeOrgs' && <Check className="w-5 h-5 text-white" />}
                  {activeDrillDown === 'inactiveOrgs' && <Ban className="w-5 h-5 text-white" />}
                  {activeDrillDown === 'totalUsers' && <Users className="w-5 h-5 text-white" />}
                  {activeDrillDown === 'totalProducts' && <Package className="w-5 h-5 text-white" />}
                  {activeDrillDown === 'totalRevenue' && <CreditCard className="w-5 h-5 text-white" />}
                </div>
                {activeDrillDown === 'totalOrgs' && 'کل سازمان‌ها'}
                {activeDrillDown === 'activeOrgs' && 'سازمان‌های فعال'}
                {activeDrillDown === 'inactiveOrgs' && 'سازمان‌های غیرفعال'}
                {activeDrillDown === 'totalUsers' && 'کل کاربران'}
                {activeDrillDown === 'totalProducts' && 'کل محصولات'}
                {activeDrillDown === 'totalRevenue' && 'کل درآمد'}
              </DialogTitle>
            </DialogHeader>
            {/* Filters */}
            <div className="flex flex-wrap items-center gap-3 mt-4">
              <Input
                placeholder="جستجو..."
                value={drillDownSearch}
                onChange={e => setDrillDownSearch(e.target.value)}
                className="h-9 rounded-xl text-sm w-56"
              />
              {(activeDrillDown === 'totalOrgs' || activeDrillDown === 'activeOrgs' || activeDrillDown === 'inactiveOrgs') && (
                <select
                  value={drillDownPlanFilter}
                  onChange={e => setDrillDownPlanFilter(e.target.value)}
                  className="h-9 px-3 rounded-xl border border-input bg-background text-xs focus:border-primary outline-none transition-all"
                >
                  <option value="all">همه پلن‌ها</option>
                  <option value="restricted">محدود</option>
                  <option value="unlimited">نامحدود</option>
                  <option value="enterprise">سازمانی</option>
                </select>
              )}
            </div>
          </div>

          <div className="overflow-y-auto flex-1 px-6 py-4">
            {/* Organizations drill-down */}
            {(activeDrillDown === 'totalOrgs' || activeDrillDown === 'activeOrgs' || activeDrillDown === 'inactiveOrgs') && (() => {
              const filtered = (organizations || [])
                .filter(o => activeDrillDown === 'activeOrgs' ? o.is_active : activeDrillDown === 'inactiveOrgs' ? !o.is_active : true)
                .filter(o => drillDownPlanFilter === 'all' || o.subscription_plan === drillDownPlanFilter)
                .filter(o => !drillDownSearch || o.name.toLowerCase().includes(drillDownSearch.toLowerCase()) || (o.contact_email || '').toLowerCase().includes(drillDownSearch.toLowerCase()));
              return (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3">{filtered.length} سازمان</p>
                  {filtered.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">موردی یافت نشد</div>
                  ) : filtered.map(org => (
                    <div key={org.id} onClick={() => { setActiveDrillDown(null); setSelectedOrg(org); }}
                      className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card hover:border-primary/40 hover:shadow-md transition-all cursor-pointer group">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", org.is_active ? "bg-emerald-500" : "bg-rose-500")} />
                      {org.logo_url ? (
                        <img src={org.logo_url} alt={org.name} className="w-9 h-9 rounded-lg object-cover border border-border" />
                      ) : (
                        <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                          <Building2 className="w-4 h-4 text-primary" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate group-hover:text-primary transition-colors">{org.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {org.subscription_plan === 'restricted' ? 'محدود' : org.subscription_plan === 'unlimited' ? 'نامحدود' : 'سازمانی'}
                          {org.contact_email && ` · ${org.contact_email}`}
                        </p>
                      </div>
                      <div className="text-left flex-shrink-0">
                        <p className="text-xs font-bold text-foreground">{org.max_users} کاربر</p>
                        <p className="text-[10px] text-muted-foreground">{org.max_products || '∞'} محصول</p>
                      </div>
                      <ChevronLeft className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors flex-shrink-0" />
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Users drill-down */}
            {activeDrillDown === 'totalUsers' && (() => {
              const orgMap = new Map((organizations || []).map(o => [o.id, o.name]));
              const filtered = (drillDownUsers || [])
                .filter(u => !drillDownSearch || (u.display_name || '').toLowerCase().includes(drillDownSearch.toLowerCase()) || (u.phone || '').includes(drillDownSearch));
              return (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3">{filtered.length} کاربر</p>
                  {filtered.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">موردی یافت نشد</div>
                  ) : filtered.map(u => (
                    <div key={u.id} className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card">
                      <div className={cn("w-2 h-2 rounded-full flex-shrink-0", u.is_active ? "bg-emerald-500" : "bg-rose-500")} />
                      <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Users className="w-4 h-4 text-primary" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{u.display_name || 'بدون نام'}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {orgMap.get(u.organization_id || '') || 'بدون سازمان'}
                          {u.phone && ` · ${u.phone}`}
                        </p>
                      </div>
                      <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", u.is_active ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-rose-100 text-rose-700 dark:bg-rose-900/30 dark:text-rose-400")}>
                        {u.is_active ? 'فعال' : 'غیرفعال'}
                      </span>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Products drill-down */}
            {activeDrillDown === 'totalProducts' && (() => {
              const orgMap = new Map((organizations || []).map(o => [o.id, o.name]));
              const filtered = (drillDownProducts || [])
                .filter(p => !drillDownSearch || p.name.toLowerCase().includes(drillDownSearch.toLowerCase()) || p.sku.toLowerCase().includes(drillDownSearch.toLowerCase()));
              return (
                <div className="space-y-2">
                  <p className="text-xs text-muted-foreground mb-3">{filtered.length} محصول</p>
                  {filtered.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">موردی یافت نشد</div>
                  ) : filtered.map(p => (
                    <div key={p.id} className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card">
                      <div className="w-9 h-9 rounded-lg bg-amber-500/10 flex items-center justify-center flex-shrink-0">
                        <Package className="w-4 h-4 text-amber-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">{p.name}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {orgMap.get(p.organization_id || '') || '—'} · SKU: {p.sku}
                        </p>
                      </div>
                      <div className="text-left flex-shrink-0">
                        <p className="text-xs font-bold text-foreground font-mono">{Number(p.sell_price).toLocaleString('en-US')} ؋</p>
                        <p className="text-[10px] text-muted-foreground">موجودی: {p.quantity}</p>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Revenue drill-down */}
            {activeDrillDown === 'totalRevenue' && (() => {
              const orgMap = new Map((organizations || []).map(o => [o.id, o.name]));
              const filtered = (drillDownSales || [])
                .filter(s => !drillDownSearch || s.invoice_number.toLowerCase().includes(drillDownSearch.toLowerCase()));
              const totalFiltered = filtered.reduce((sum, s) => sum + Number(s.total_amount || 0), 0);
              return (
                <div className="space-y-2">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-muted-foreground">{filtered.length} فروش</p>
                    <p className="text-sm font-black text-foreground">{totalFiltered.toLocaleString('en-US')} ؋</p>
                  </div>
                  {filtered.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">موردی یافت نشد</div>
                  ) : filtered.map(s => (
                    <div key={s.id} className="flex items-center gap-3 p-3.5 rounded-xl border border-border bg-card">
                      <div className="w-9 h-9 rounded-lg bg-violet-500/10 flex items-center justify-center flex-shrink-0">
                        <CreditCard className="w-4 h-4 text-violet-600" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-bold text-foreground truncate">فاکتور #{s.invoice_number}</p>
                        <p className="text-[10px] text-muted-foreground">
                          {orgMap.get(s.organization_id || '') || '—'} · {s.date}
                        </p>
                      </div>
                      <div className="text-left flex-shrink-0">
                        <p className="text-xs font-black text-foreground font-mono">{Number(s.total_amount).toLocaleString('en-US')} ؋</p>
                        <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full",
                          s.payment_type === 'cash' ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400" : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400"
                        )}>
                          {s.payment_type === 'cash' ? 'نقدی' : 'قسطی'}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })()}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminDashboard;
