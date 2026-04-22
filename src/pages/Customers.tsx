import { useState, useMemo } from 'react';
import { useCustomers, useAddCustomer, useDeleteCustomer } from '@/hooks/useCustomers';
import { useSales } from '@/hooks/useSales';
import { useProducts } from '@/hooks/useProducts';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import { Plus, Search, Trash2, Eye, Users, Loader2, FileText, ShoppingBag, Filter, X, CheckCircle, AlertCircle, TrendingUp, Phone, CreditCard, UserCheck, ChevronLeft } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Customer } from '@/hooks/useCustomers';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

const Customers = () => {
  const { data: customers = [], isLoading } = useCustomers();
  const { data: sales = [] } = useSales();
  const { data: products = [] } = useProducts();
  const addCustomerMutation = useAddCustomer();
  const deleteCustomerMutation = useDeleteCustomer();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [debtFilter, setDebtFilter] = useState<'all' | 'debtor' | 'settled'>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [newCustomer, setNewCustomer] = useState({
    name: '',
    phone: '',
    passport: '',
  });

  const customerDebtMap = useMemo(() => {
    const map: Record<string, number> = {};
    sales.forEach(sale => {
      if (sale.customer_id) {
        map[sale.customer_id] = (map[sale.customer_id] || 0) + Number(sale.remaining_amount);
      }
    });
    return map;
  }, [sales]);

  const customerTotalSpent = useMemo(() => {
    const map: Record<string, number> = {};
    sales.forEach(sale => {
      if (sale.customer_id) {
        map[sale.customer_id] = (map[sale.customer_id] || 0) + Number(sale.total_amount);
      }
    });
    return map;
  }, [sales]);

  const filteredCustomers = useMemo(() => {
    return customers.filter(customer => {
      const matchesSearch = searchQuery === '' || 
        customer.name.includes(searchQuery) || 
        (customer.phone?.includes(searchQuery) || false) || 
        (customer.passport?.includes(searchQuery) || false);
      
      const debt = customerDebtMap[customer.id] || 0;
      const matchesDebt = debtFilter === 'all' || 
        (debtFilter === 'debtor' && debt > 0) || 
        (debtFilter === 'settled' && debt <= 0);
      
      return matchesSearch && matchesDebt;
    });
  }, [customers, searchQuery, debtFilter, customerDebtMap]);

  const totalCustomers = customers.length;
  const debtors = customers.filter(c => (customerDebtMap[c.id] || 0) > 0).length;
  const totalDebt = Object.values(customerDebtMap).reduce((sum, d) => sum + d, 0);
  const loyalCustomers = customers.filter(c => c.total_purchases >= 5).length;
  const totalRevenue = Object.values(customerTotalSpent).reduce((sum, s) => sum + s, 0);

  const customerSales = selectedCustomer 
    ? sales.filter(sale => sale.customer_id === selectedCustomer.id)
    : [];

  const paidSales = customerSales.filter(s => Number(s.remaining_amount) <= 0);
  const unpaidSales = customerSales.filter(s => Number(s.remaining_amount) > 0);

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || 'نامعلوم';
  };

  const handleAddCustomer = async () => {
    if (!newCustomer.name || !newCustomer.phone) return;
    await addCustomerMutation.mutateAsync(newCustomer);
    setNewCustomer({ name: '', phone: '', passport: '' });
    setIsAddOpen(false);
  };

  const handleDeleteCustomer = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteCustomerMutation.mutateAsync(id);
  };

  const handleRowClick = (customer: Customer) => {
    setSelectedCustomer(customer);
  };

  const hasActiveFilters = searchQuery !== '' || debtFilter !== 'all';
  const clearFilters = () => {
    setSearchQuery('');
    setDebtFilter('all');
  };

  // Top customers by spending
  const topCustomers = useMemo(() => {
    return [...customers]
      .sort((a, b) => (customerTotalSpent[b.id] || 0) - (customerTotalSpent[a.id] || 0))
      .slice(0, 5);
  }, [customers, customerTotalSpent]);

  const maxSpent = topCustomers.length > 0 ? (customerTotalSpent[topCustomers[0]?.id] || 1) : 1;

  // Avatar color palette
  const avatarColors = [
    'bg-primary/15 text-primary',
    'bg-success/15 text-success',
    'bg-warning/15 text-warning',
    'bg-destructive/15 text-destructive',
    'bg-accent-foreground/10 text-accent-foreground',
  ];
  const getAvatarColor = (name: string) => {
    const idx = name.charCodeAt(0) % avatarColors.length;
    return avatarColors[idx];
  };

  const renderSaleCard = (sale: any) => {
    const remaining = Number(sale.remaining_amount);
    const total = Number(sale.total_amount);
    const paid = total - remaining;
    const isPaid = remaining <= 0;
    const paidPercent = total > 0 ? Math.min((paid / total) * 100, 100) : 100;

    return (
      <div key={sale.id} className="group relative bg-card border border-border rounded-2xl p-5 hover:border-primary/30 hover:shadow-lg hover:shadow-primary/5 transition-all duration-300">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${isPaid ? 'bg-success/10' : 'bg-warning/10'}`}>
              <FileText size={18} className={isPaid ? 'text-success' : 'text-warning'} />
            </div>
            <div>
              <p className="font-bold text-sm text-foreground">{sale.invoice_number}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatPersianDate(sale.date)}</p>
            </div>
          </div>
          <div className="text-left">
            <p className="font-inter font-black text-lg tabular-nums">{formatNumber(total)} <span className="text-xs font-medium text-muted-foreground">AFN</span></p>
            <Badge variant={sale.payment_type === 'cash' ? 'default' : 'secondary'} className={`text-[10px] ${sale.payment_type === 'cash' ? 'bg-success/20 text-success hover:bg-success/30 border-0' : 'bg-warning/20 text-warning hover:bg-warning/30 border-0'}`}>
              {sale.payment_type === 'cash' ? 'نقد' : 'قسطی'}
            </Badge>
          </div>
        </div>

        {/* Payment progress */}
        {!isPaid && (
          <div className="mb-4 space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">پرداخت شده</span>
              <span className="font-bold text-foreground">{Math.round(paidPercent)}%</span>
            </div>
            <Progress value={paidPercent} className="h-2 bg-muted" />
            <div className="flex items-center justify-between text-xs">
              <span className="text-success font-medium">{formatNumber(paid)} AFN پرداخت</span>
              <span className="text-destructive font-medium">{formatNumber(remaining)} AFN باقیمانده</span>
            </div>
          </div>
        )}

        {isPaid && (
          <div className="mb-4 flex items-center gap-2 text-success bg-success/5 rounded-xl px-3 py-2">
            <CheckCircle size={14} />
            <span className="text-xs font-medium">کاملاً تصفیه شده</span>
          </div>
        )}
        
        {/* Items */}
        <div className="border-t border-border/50 pt-3">
          <p className="text-[11px] text-muted-foreground mb-2 font-medium">اقلام خریداری شده</p>
          <div className="flex flex-wrap gap-1.5">
            {(Array.isArray(sale.items) ? sale.items : []).map((item: any, idx: number) => (
              <span key={idx} className="text-[11px] bg-muted/60 px-2.5 py-1 rounded-lg font-medium">
                {getProductName(item.productId)} × {item.quantity}
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderEmptyState = (message: string) => (
    <div className="text-center py-16 text-muted-foreground">
      <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
        <ShoppingBag size={28} className="opacity-40" />
      </div>
      <p className="text-sm font-medium">{message}</p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
        <p className="text-sm text-muted-foreground">در حال بارگذاری...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">مدیریت مشتریان</h1>
          <p className="page-subtitle">لیست جامع و تاریخچه مالی تمامی مشتریان سیستم</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <button className="btn-enterprise-success w-full sm:w-auto group">
              <Plus size={18} className="group-hover:rotate-90 transition-transform duration-300" />
              ثبت مشتری جدید
            </button>
          </DialogTrigger>
          <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl font-bold flex items-center gap-2">
                <div className="w-9 h-9 rounded-xl bg-primary/10 flex items-center justify-center">
                  <UserCheck size={18} className="text-primary" />
                </div>
                ثبت مشتری جدید
              </DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <label className="form-label">نام مشتری</label>
                <input type="text" value={newCustomer.name} onChange={(e) => setNewCustomer({ ...newCustomer, name: e.target.value })} className="input-enterprise" placeholder="احمد کریمی" />
              </div>
              <div>
                <label className="form-label">شماره تماس</label>
                <input type="text" value={newCustomer.phone} onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })} className="input-enterprise" placeholder="0799123456" />
              </div>
              <div>
                <label className="form-label">نمبر تذکره / پاسپورت</label>
                <input type="text" value={newCustomer.passport} onChange={(e) => setNewCustomer({ ...newCustomer, passport: e.target.value })} className="input-enterprise" placeholder="12345-6789" />
              </div>
              <button onClick={handleAddCustomer} className="btn-enterprise-primary w-full" disabled={addCustomerMutation.isPending}>
                {addCustomerMutation.isPending ? 'در حال ذخیره...' : 'ذخیره مشتری'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards - Enhanced */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
        {[
          { label: 'کل مشتریان', value: totalCustomers, suffix: 'نفر', icon: Users, color: 'primary', gradient: 'from-primary/10 to-primary/5' },
          { label: 'بدهکاران فعلی', value: debtors, suffix: 'نفر', icon: AlertCircle, color: 'destructive', gradient: 'from-destructive/10 to-destructive/5' },
          { label: 'مجموع طلبات', value: formatNumber(totalDebt), suffix: 'AFN', icon: TrendingUp, color: 'warning', gradient: 'from-warning/10 to-warning/5', isAmount: true },
          { label: 'مشتریان وفادار', value: loyalCustomers, suffix: 'نفر', icon: CheckCircle, color: 'success', gradient: 'from-success/10 to-success/5' },
        ].map((stat, idx) => (
          <div key={idx} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br ${stat.gradient} border border-border/50 p-5 transition-all duration-300 hover:shadow-lg hover:shadow-${stat.color}/10 hover:-translate-y-0.5 group`}>
            <div className="flex items-start justify-between mb-3">
              <div className={`w-11 h-11 rounded-xl bg-${stat.color}/15 flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
                <stat.icon size={20} className={`text-${stat.color}`} />
              </div>
              <div className={`w-2 h-2 rounded-full bg-${stat.color} animate-pulse`} />
            </div>
            <p className="text-xs text-muted-foreground font-medium mb-1">{stat.label}</p>
            <div className="flex items-baseline gap-1.5">
              <p className={`font-inter text-2xl sm:text-3xl font-black tabular-nums ${stat.color === 'destructive' ? 'text-destructive' : stat.color === 'success' ? 'text-success' : 'text-foreground'}`}>
                {stat.value}
              </p>
              <span className="text-xs font-medium text-muted-foreground">{stat.suffix}</span>
            </div>
          </div>
        ))}
      </div>

      {/* Top Customers Mini Leaderboard */}
      {topCustomers.length > 0 && (customerTotalSpent[topCustomers[0]?.id] || 0) > 0 && (
        <div className="rounded-2xl bg-card border border-border p-5">
          <div className="flex items-center gap-2 mb-4">
            <div className="w-8 h-8 rounded-lg bg-warning/10 flex items-center justify-center">
              <TrendingUp size={16} className="text-warning" />
            </div>
            <h2 className="text-sm font-bold text-foreground">برترین مشتریان</h2>
          </div>
          <div className="space-y-3">
            {topCustomers.filter(c => (customerTotalSpent[c.id] || 0) > 0).slice(0, 5).map((customer, idx) => {
              const spent = customerTotalSpent[customer.id] || 0;
              const percent = (spent / maxSpent) * 100;
              return (
                <div key={customer.id} className="flex items-center gap-3 group cursor-pointer" onClick={() => handleRowClick(customer)}>
                  <span className="text-xs font-bold text-muted-foreground w-5 text-center">{idx + 1}</span>
                  <div className={`w-8 h-8 rounded-lg ${getAvatarColor(customer.name)} flex items-center justify-center font-bold text-xs flex-shrink-0`}>
                    {customer.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between mb-1">
                      <p className="text-sm font-medium truncate group-hover:text-primary transition-colors">{customer.name}</p>
                      <p className="text-xs font-bold tabular-nums font-inter">{formatNumber(spent)} AFN</p>
                    </div>
                    <div className="w-full bg-muted/50 rounded-full h-1.5 overflow-hidden">
                      <div className="h-full rounded-full bg-gradient-to-l from-primary to-primary/60 transition-all duration-500" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl bg-card border border-border p-5">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
              <Filter size={15} className="text-primary" />
            </div>
            <h2 className="text-sm font-bold text-foreground">فیلتر و جستجو</h2>
          </div>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-xs text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors bg-destructive/5 px-3 py-1.5 rounded-lg hover:bg-destructive/10">
              <X size={14} />پاک کردن
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="جستجوی نام، موبایل یا تذکره..." className="input-enterprise pr-10 text-sm" />
          </div>
          <div className="flex bg-muted/40 rounded-xl p-1 gap-1">
            {([
              { value: 'all', label: 'همه', count: customers.length },
              { value: 'debtor', label: 'بدهکار', count: debtors },
              { value: 'settled', label: 'تصفیه شده', count: customers.length - debtors },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setDebtFilter(opt.value)}
                className={`flex-1 px-3 py-2.5 rounded-lg text-xs font-medium transition-all duration-200 flex items-center justify-center gap-1.5 ${
                  debtFilter === opt.value 
                    ? 'bg-card text-foreground shadow-sm border border-border/50' 
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                {opt.label}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                  debtFilter === opt.value ? 'bg-primary/15 text-primary' : 'bg-muted text-muted-foreground'
                }`}>{opt.count}</span>
              </button>
            ))}
          </div>
        </div>
        {hasActiveFilters && (
          <p className="text-xs text-muted-foreground mt-3 flex items-center gap-1">
            <Search size={12} />
            {filteredCustomers.length} از {customers.length} مشتری نمایش داده می‌شود
          </p>
        )}
      </div>

      {/* Mobile Card View - Enhanced */}
      <div className="block sm:hidden space-y-3">
        {filteredCustomers.map((customer) => {
          const debt = customerDebtMap[customer.id] || 0;
          const spent = customerTotalSpent[customer.id] || 0;
          return (
            <div 
              key={customer.id} 
              className="bg-card border border-border rounded-2xl p-4 active:scale-[0.98] transition-all duration-200 hover:border-primary/20"
              onClick={() => handleRowClick(customer)}
            >
              <div className="flex items-start gap-3">
                <div className={`w-12 h-12 rounded-xl ${getAvatarColor(customer.name)} flex items-center justify-center font-bold text-base flex-shrink-0`}>
                  {customer.name.charAt(0)}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-foreground text-sm truncate">{customer.name}</p>
                    <ChevronLeft size={16} className="text-muted-foreground flex-shrink-0" />
                  </div>
                  <div className="flex items-center gap-2 mt-1">
                    {customer.phone && (
                      <span className="text-xs text-muted-foreground flex items-center gap-1">
                        <Phone size={10} />
                        {customer.phone}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 mt-2.5 flex-wrap">
                    <span className="text-[10px] bg-muted/60 px-2 py-1 rounded-lg font-medium">
                      {customer.total_purchases} معامله
                    </span>
                    {spent > 0 && (
                      <span className="text-[10px] bg-primary/10 text-primary px-2 py-1 rounded-lg font-medium">
                        {formatNumber(spent)} AFN مجموع
                      </span>
                    )}
                    {debt > 0 ? (
                      <Badge variant="destructive" className="text-[10px] bg-destructive/10 text-destructive border-0 hover:bg-destructive/20">
                        {formatNumber(debt)} AFN بدهی
                      </Badge>
                    ) : (
                      <Badge className="text-[10px] bg-success/10 text-success border-0 hover:bg-success/20">
                        تصفیه شده
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
        {filteredCustomers.length === 0 && (
          <div className="bg-card border border-border rounded-2xl text-center py-12 text-muted-foreground">
            <div className="w-14 h-14 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-3">
              <Users size={24} className="opacity-40" />
            </div>
            <p className="text-sm font-medium">هیچ مشتری‌ای یافت نشد.</p>
          </div>
        )}
      </div>

      {/* Desktop Table View - Enhanced */}
      <div className="hidden sm:block rounded-2xl bg-card border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border bg-muted/30">
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">مشخصات مشتری</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">تماس</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">تذکره / پاسپورت</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">تعداد خرید</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">مجموع خرید</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">وضعیت بدهی</th>
                <th className="text-right text-xs font-bold text-muted-foreground px-5 py-4">عملیات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredCustomers.map((customer) => {
                const debt = customerDebtMap[customer.id] || 0;
                const spent = customerTotalSpent[customer.id] || 0;
                return (
                  <tr 
                    key={customer.id} 
                    className="hover:bg-muted/20 transition-colors cursor-pointer group"
                    onClick={() => handleRowClick(customer)}
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 lg:w-11 lg:h-11 rounded-xl ${getAvatarColor(customer.name)} flex items-center justify-center font-bold flex-shrink-0 group-hover:scale-105 transition-transform`}>
                          {customer.name.charAt(0)}
                        </div>
                        <p className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors">{customer.name}</p>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                        <Phone size={12} />
                        {customer.phone || '-'}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-sm text-muted-foreground">{customer.passport || '-'}</span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm font-medium">{customer.total_purchases} <span className="text-xs text-muted-foreground">معامله</span></span>
                    </td>
                    <td className="px-5 py-4">
                      <span className="text-sm font-bold font-inter tabular-nums">{formatNumber(spent)} <span className="text-xs font-normal text-muted-foreground">AFN</span></span>
                    </td>
                    <td className="px-5 py-4">
                      {debt > 0 ? (
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-destructive animate-pulse" />
                          <div>
                            <span className="font-bold text-sm text-destructive font-inter tabular-nums">{formatNumber(debt)} AFN</span>
                            <p className="text-[10px] text-destructive/70">بدهکار</p>
                          </div>
                        </div>
                      ) : (
                        <Badge className="bg-success/10 text-success border-0 hover:bg-success/20 text-xs">
                          <CheckCircle size={12} className="ml-1" />
                          تصفیه شده
                        </Badge>
                      )}
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button 
                          onClick={(e) => { e.stopPropagation(); handleRowClick(customer); }}
                          className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors"
                          title="مشاهده جزئیات"
                        >
                          <Eye size={16} />
                        </button>
                        <button
                          onClick={(e) => handleDeleteCustomer(customer.id, e)}
                          disabled={deleteCustomerMutation.isPending}
                          className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                          title="حذف مشتری"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        {filteredCustomers.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <div className="w-16 h-16 rounded-2xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
              <Users size={28} className="opacity-40" />
            </div>
            <p className="font-medium">هیچ مشتری‌ای یافت نشد.</p>
            <p className="text-xs mt-1">فیلتر‌ها را تغییر دهید یا مشتری جدید اضافه کنید</p>
          </div>
        )}
      </div>

      {/* Customer Detail Dialog - Enhanced */}
      <Dialog open={!!selectedCustomer} onOpenChange={(open) => !open && setSelectedCustomer(null)}>
        <DialogContent className="glass-card border-0 max-w-4xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="text-xl font-bold flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                <FileText size={20} className="text-primary" />
              </div>
              تاریخچه خرید مشتری
            </DialogTitle>
          </DialogHeader>
          
          {selectedCustomer && (
            <div className="flex-1 overflow-auto space-y-5 mt-4">
              {/* Customer Profile Card */}
              <div className="bg-gradient-to-br from-primary/5 to-primary/0 border border-primary/10 rounded-2xl p-5">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
                  <div className={`w-16 h-16 rounded-2xl ${getAvatarColor(selectedCustomer.name)} flex items-center justify-center font-bold text-2xl flex-shrink-0`}>
                    {selectedCustomer.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-black text-xl">{selectedCustomer.name}</h3>
                    <div className="flex items-center gap-3 mt-1 flex-wrap">
                      {selectedCustomer.phone && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                          <Phone size={13} />{selectedCustomer.phone}
                        </span>
                      )}
                      {selectedCustomer.passport && (
                        <span className="text-sm text-muted-foreground flex items-center gap-1.5">
                          <CreditCard size={13} />{selectedCustomer.passport}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Mini stats */}
                <div className="grid grid-cols-3 gap-3 mt-5">
                  <div className="bg-card/80 rounded-xl p-3 text-center">
                    <p className="text-[11px] text-muted-foreground mb-1">مجموع خرید</p>
                    <p className="font-inter font-black text-lg tabular-nums">{customerSales.length}</p>
                    <p className="text-[10px] text-muted-foreground">فاکتور</p>
                  </div>
                  <div className="bg-card/80 rounded-xl p-3 text-center">
                    <p className="text-[11px] text-muted-foreground mb-1">مجموع مبلغ</p>
                    <p className="font-inter font-black text-lg tabular-nums">{formatNumber(customerTotalSpent[selectedCustomer.id] || 0)}</p>
                    <p className="text-[10px] text-muted-foreground">AFN</p>
                  </div>
                  <div className="bg-card/80 rounded-xl p-3 text-center">
                    <p className="text-[11px] text-muted-foreground mb-1">بدهی کل</p>
                    <p className={`font-inter font-black text-lg tabular-nums ${(customerDebtMap[selectedCustomer.id] || 0) > 0 ? 'text-destructive' : 'text-success'}`}>
                      {formatNumber(customerDebtMap[selectedCustomer.id] || 0)}
                    </p>
                    <p className="text-[10px] text-muted-foreground">AFN</p>
                  </div>
                </div>
              </div>

              {/* Tabbed Invoices */}
              {customerSales.length === 0 ? (
                renderEmptyState('این مشتری هنوز خریدی نداشته است.')
              ) : (
                <Tabs defaultValue="all" dir="rtl">
                  <TabsList className="w-full bg-muted/40 p-1 h-auto">
                    <TabsTrigger value="all" className="flex-1 text-xs sm:text-sm gap-1.5 py-2.5 data-[state=active]:shadow-sm">
                      همه
                      <span className="text-[10px] bg-primary/15 text-primary px-2 py-0.5 rounded-full font-bold">{customerSales.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="unpaid" className="flex-1 text-xs sm:text-sm gap-1.5 py-2.5 data-[state=active]:shadow-sm">
                      <AlertCircle size={14} />
                      بدهکار
                      <span className="text-[10px] bg-destructive/15 text-destructive px-2 py-0.5 rounded-full font-bold">{unpaidSales.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="paid" className="flex-1 text-xs sm:text-sm gap-1.5 py-2.5 data-[state=active]:shadow-sm">
                      <CheckCircle size={14} />
                      تصفیه شده
                      <span className="text-[10px] bg-success/15 text-success px-2 py-0.5 rounded-full font-bold">{paidSales.length}</span>
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="all" className="space-y-3 mt-4">
                    {customerSales.map(renderSaleCard)}
                  </TabsContent>
                  <TabsContent value="unpaid" className="space-y-3 mt-4">
                    {unpaidSales.length === 0 
                      ? renderEmptyState('هیچ فاکتور بدهکاری وجود ندارد.')
                      : unpaidSales.map(renderSaleCard)}
                  </TabsContent>
                  <TabsContent value="paid" className="space-y-3 mt-4">
                    {paidSales.length === 0 
                      ? renderEmptyState('هیچ فاکتور تصفیه‌شده‌ای وجود ندارد.')
                      : paidSales.map(renderSaleCard)}
                  </TabsContent>
                </Tabs>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Customers;
