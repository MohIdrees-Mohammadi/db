import { useState, useMemo } from 'react';
import { useSuppliers, useAddSupplier, useDeleteSupplier } from '@/hooks/useSuppliers';
import { usePurchases } from '@/hooks/usePurchases';
import { useProducts } from '@/hooks/useProducts';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import { Plus, Search, Trash2, Truck, Loader2, FileText, ShoppingBag, Eye, Filter, X, CheckCircle, AlertCircle } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Supplier } from '@/hooks/useSuppliers';

const Suppliers = () => {
  const { data: suppliers = [], isLoading } = useSuppliers();
  const { data: purchases = [] } = usePurchases();
  const { data: products = [] } = useProducts();
  const addSupplierMutation = useAddSupplier();
  const deleteSupplierMutation = useDeleteSupplier();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'has_remaining' | 'settled'>('all');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [newSupplier, setNewSupplier] = useState({
    name: '',
    company: '',
    phone: '',
  });

  // Calculate remaining amount per supplier
  const supplierRemainingMap = useMemo(() => {
    const map: Record<string, number> = {};
    purchases.forEach(p => {
      if (p.supplier_id) {
        const remaining = Number(p.total_amount) - Number(p.paid_amount);
        map[p.supplier_id] = (map[p.supplier_id] || 0) + (remaining > 0 ? remaining : 0);
      }
    });
    return map;
  }, [purchases]);

  const filteredSuppliers = useMemo(() => {
    return suppliers.filter(supplier => {
      const matchesSearch = searchQuery === '' || 
        supplier.name.includes(searchQuery) || 
        (supplier.company?.includes(searchQuery) || false) || 
        (supplier.phone?.includes(searchQuery) || false);

      const remaining = supplierRemainingMap[supplier.id] || 0;
      const matchesStatus = statusFilter === 'all' ||
        (statusFilter === 'has_remaining' && remaining > 0) ||
        (statusFilter === 'settled' && remaining <= 0);
      
      return matchesSearch && matchesStatus;
    });
  }, [suppliers, searchQuery, statusFilter, supplierRemainingMap]);

  // Get purchases for selected supplier
  const supplierPurchases = selectedSupplier 
    ? purchases.filter(p => p.supplier_id === selectedSupplier.id)
    : [];

  const paidPurchases = supplierPurchases.filter(p => Number(p.total_amount) - Number(p.paid_amount) <= 0);
  const unpaidPurchases = supplierPurchases.filter(p => Number(p.total_amount) - Number(p.paid_amount) > 0);

  const getProductName = (productId: string) => {
    const product = products.find(p => p.id === productId);
    return product?.name || 'نامعلوم';
  };

  const handleAddSupplier = async () => {
    if (!newSupplier.name || !newSupplier.phone) return;
    await addSupplierMutation.mutateAsync(newSupplier);
    setNewSupplier({ name: '', company: '', phone: '' });
    setIsAddOpen(false);
  };

  const handleDeleteSupplier = async (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    await deleteSupplierMutation.mutateAsync(id);
  };

  const handleRowClick = (supplier: Supplier) => {
    setSelectedSupplier(supplier);
  };

  const hasActiveFilters = searchQuery !== '' || statusFilter !== 'all';
  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
  };

  const totalSuppliers = suppliers.length;
  const totalVolume = suppliers.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalRemaining = Object.values(supplierRemainingMap).reduce((sum, r) => sum + r, 0);
  const activeSuppliers = suppliers.filter(s => (supplierRemainingMap[s.id] || 0) > 0).length;

  const renderPurchaseCard = (purchase: any) => {
    const items = Array.isArray(purchase.items) ? purchase.items : [];
    const remaining = Number(purchase.total_amount) - Number(purchase.paid_amount);
    const isPaid = remaining <= 0;
    return (
      <div key={purchase.id} className="bg-card border border-border rounded-xl p-4 hover:bg-muted/20 transition-colors">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <FileText size={18} className="text-primary" />
            </div>
            <div>
              <p className="font-bold text-sm">{formatPersianDate(purchase.date)}</p>
              <p className="text-xs text-muted-foreground">{items.length} قلم کالا</p>
            </div>
          </div>
          <div className="text-left">
            <p className="font-bold text-lg">{formatNumber(Number(purchase.total_amount))} AFN</p>
            {isPaid ? (
              <span className="text-xs px-2 py-0.5 rounded-full bg-success/20 text-success">تصفیه شده</span>
            ) : (
              <span className="text-xs px-2 py-0.5 rounded-full bg-destructive/20 text-destructive">
                باقی: {formatNumber(remaining)} AFN
              </span>
            )}
          </div>
        </div>

        {!isPaid && (
          <div className="bg-destructive/10 border border-destructive/20 rounded-lg px-3 py-2 mb-3 flex items-center justify-between">
            <span className="text-xs text-destructive font-medium">مبلغ باقیمانده</span>
            <span className="font-bold text-sm text-destructive">{formatNumber(remaining)} AFN</span>
          </div>
        )}
        
        <div className="border-t border-border pt-3 mt-3">
          <p className="text-xs text-muted-foreground mb-2">اقلام خریداری شده:</p>
          <div className="flex flex-wrap gap-2">
            {items.map((item: any, idx: number) => (
              <span key={idx} className="text-xs bg-muted/50 px-3 py-1.5 rounded-lg">
                {getProductName(item.productId)} × {item.quantity} — {formatNumber(item.costPrice)} AFN
              </span>
            ))}
          </div>
        </div>
      </div>
    );
  };

  const renderEmptyState = (message: string) => (
    <div className="text-center py-12 text-muted-foreground">
      <ShoppingBag size={40} className="mx-auto mb-3 opacity-50" />
      <p className="text-sm">{message}</p>
    </div>
  );

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-5 lg:space-y-7">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">بانک تأمین‌کنندگان</h1>
          <p className="page-subtitle">مدیریت لیست واردکنندگان و فروشندگان عمده</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <button className="btn-enterprise-success w-full sm:w-auto flex items-center gap-2">
              <Plus size={20} />
              ثبت تأمین‌کننده جدید
            </button>
          </DialogTrigger>
          <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">ثبت تأمین‌کننده جدید</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <label className="form-label">نام شخص / نماینده</label>
                <input type="text" value={newSupplier.name} onChange={(e) => setNewSupplier({ ...newSupplier, name: e.target.value })} className="input-enterprise" placeholder="احمد کریمی" />
              </div>
              <div>
                <label className="form-label">نام شرکت / کمپانی</label>
                <input type="text" value={newSupplier.company} onChange={(e) => setNewSupplier({ ...newSupplier, company: e.target.value })} className="input-enterprise" placeholder="شرکت الکترونیکس" />
              </div>
              <div>
                <label className="form-label">شماره تماس</label>
                <input type="text" value={newSupplier.phone} onChange={(e) => setNewSupplier({ ...newSupplier, phone: e.target.value })} className="input-enterprise" placeholder="0799123456" />
              </div>
              <button onClick={handleAddSupplier} className="btn-enterprise-primary w-full" disabled={addSupplierMutation.isPending}>
                {addSupplierMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تأمین‌کننده'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <Truck size={22} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">کل تأمین‌کنندگان</p>
              <p className="font-inter text-2xl sm:text-3xl font-black text-foreground tabular-nums">{totalSuppliers}</p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-success/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <ShoppingBag size={22} className="text-success" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">حجم کل معاملات</p>
              <p className="font-inter text-xl sm:text-2xl font-black text-foreground tabular-nums">{formatNumber(totalVolume)}<span className="text-xs font-medium text-muted-foreground mr-1">AFN</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-success rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <AlertCircle size={22} className="text-destructive" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">بدهی به تأمین‌کنندگان</p>
              <p className="font-inter text-xl sm:text-2xl font-black text-destructive tabular-nums">{formatNumber(totalRemaining)}<span className="text-xs font-medium text-muted-foreground mr-1">AFN</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-destructive rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-warning/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <CheckCircle size={22} className="text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">دارای بدهی فعال</p>
              <p className="font-inter text-2xl sm:text-3xl font-black text-warning tabular-nums">{activeSuppliers}<span className="text-sm font-medium text-muted-foreground mr-1">نفر</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-warning rounded-l-full" />
        </div>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl bg-card border border-border p-4 sm:p-5">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-primary" />
            <h2 className="text-sm font-bold text-foreground">فیلتر و جستجو</h2>
          </div>
          {hasActiveFilters && (
            <button onClick={clearFilters} className="text-xs text-destructive hover:text-destructive/80 flex items-center gap-1 transition-colors">
              <X size={14} />پاک کردن
            </button>
          )}
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="relative">
            <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="جستجو نام، شرکت یا تماس..." className="input-enterprise pr-10 text-sm" />
          </div>
          <div className="flex bg-muted/50 rounded-xl p-1 gap-1">
            {([
              { value: 'all', label: 'همه' },
              { value: 'has_remaining', label: 'دارای بدهی' },
              { value: 'settled', label: 'تصفیه شده' },
            ] as const).map((opt) => (
              <button
                key={opt.value}
                onClick={() => setStatusFilter(opt.value)}
                className={`flex-1 px-3 py-2 rounded-lg text-sm font-medium transition-all ${statusFilter === opt.value ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>
        {hasActiveFilters && (
          <p className="text-xs text-muted-foreground mt-2">{filteredSuppliers.length} از {suppliers.length} تأمین‌کننده</p>
        )}
      </div>

      {/* Mobile Card View */}
      <div className="block sm:hidden space-y-3">
        {filteredSuppliers.map((supplier) => (
          <div 
            key={supplier.id} 
            className="glass-card p-4 active:bg-muted/50 transition-colors"
            onClick={() => handleRowClick(supplier)}
          >
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground flex-shrink-0">
                <Truck size={18} />
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground text-sm truncate">{supplier.name}</p>
                <p className="text-xs text-muted-foreground">{supplier.company || '-'} • {supplier.phone || '-'}</p>
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className="text-[10px] text-muted-foreground">{supplier.total_purchases} بار خرید</span>
                  <span className="text-[10px] font-bold text-primary">{formatNumber(Number(supplier.total_amount))} AFN</span>
                  {(supplierRemainingMap[supplier.id] || 0) > 0 && (
                    <span className="badge-danger text-[10px]">بدهی: {formatNumber(supplierRemainingMap[supplier.id])} AFN</span>
                  )}
                </div>
              </div>
              <div className="flex gap-1 flex-shrink-0">
                <button onClick={(e) => { e.stopPropagation(); handleRowClick(supplier); }} className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors">
                  <Eye size={16} />
                </button>
                <button onClick={(e) => handleDeleteSupplier(supplier.id, e)} disabled={deleteSupplierMutation.isPending} className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          </div>
        ))}
        {filteredSuppliers.length === 0 && (
          <div className="glass-card text-center py-10 text-muted-foreground">
            <Truck size={36} className="mx-auto mb-3 opacity-50" />
            <p className="text-sm">هیچ تأمین‌کننده‌ای یافت نشد.</p>
          </div>
        )}
      </div>

      {/* Desktop Table View */}
      <div className="hidden sm:block glass-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-enterprise min-w-[600px]">
            <thead>
              <tr>
                <th>کمپانی / متصدی</th>
                <th>شماره تماس</th>
                <th>تعداد خریدها</th>
                <th>حجم معاملات</th>
                <th>وضعیت بدهی</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filteredSuppliers.map((supplier) => (
                <tr 
                  key={supplier.id} 
                  className="hover:bg-muted/30 transition-colors cursor-pointer"
                  onClick={() => handleRowClick(supplier)}
                >
                  <td>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-xl bg-primary flex items-center justify-center text-primary-foreground font-bold flex-shrink-0">
                        <Truck size={20} />
                      </div>
                      <div className="min-w-0">
                        <p className="font-semibold text-foreground text-sm lg:text-base truncate">{supplier.name}</p>
                        <p className="text-xs lg:text-sm text-muted-foreground">{supplier.company || '-'}</p>
                      </div>
                    </div>
                  </td>
                  <td className="font-mono text-sm">{supplier.phone || '-'}</td>
                  <td className="text-sm">{supplier.total_purchases} بار</td>
                  <td>
                    <span className="font-bold text-primary">{formatNumber(Number(supplier.total_amount))}</span>
                    <span className="text-sm text-muted-foreground mr-1">AFN</span>
                  </td>
                  <td>
                    {(supplierRemainingMap[supplier.id] || 0) > 0 ? (
                      <div>
                        <span className="font-bold text-destructive">{formatNumber(supplierRemainingMap[supplier.id])} AFN</span>
                        <p className="text-xs text-destructive">بدهکار</p>
                      </div>
                    ) : (
                      <span className="badge-success text-xs">تصفیه شده</span>
                    )}
                  </td>
                  <td>
                    <div className="flex gap-1">
                      <button onClick={(e) => { e.stopPropagation(); handleRowClick(supplier); }} className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors">
                        <Eye size={16} />
                      </button>
                      <button onClick={(e) => handleDeleteSupplier(supplier.id, e)} disabled={deleteSupplierMutation.isPending} className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredSuppliers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            <Truck size={48} className="mx-auto mb-4 opacity-50" />
            هیچ تأمین‌کننده‌ای یافت نشد.
          </div>
        )}
      </div>

      {/* Supplier Purchase History Dialog */}
      <Dialog open={!!selectedSupplier} onOpenChange={(open) => !open && setSelectedSupplier(null)}>
        <DialogContent className="glass-card border-0 max-w-4xl mx-4 max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader className="flex-shrink-0">
            <DialogTitle className="text-xl font-bold flex items-center gap-2">
              <FileText size={24} className="text-primary" />
              تاریخچه خرید از تأمین‌کننده
            </DialogTitle>
          </DialogHeader>
          
          {selectedSupplier && (
            <div className="flex-1 overflow-auto space-y-4 mt-4">
              {/* Supplier Info */}
              <div className="bg-muted/30 rounded-xl p-4 flex flex-col sm:flex-row items-start sm:items-center gap-4">
                <div className="w-14 h-14 rounded-xl bg-primary flex items-center justify-center text-primary-foreground flex-shrink-0">
                  <Truck size={28} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-bold text-lg">{selectedSupplier.name}</h3>
                  <p className="text-sm text-muted-foreground">{selectedSupplier.company || 'بدون شرکت'} • {selectedSupplier.phone || 'بدون شماره'}</p>
                </div>
                <div className="flex gap-4 sm:gap-6">
                  <div className="text-center sm:text-left">
                    <p className="text-xs text-muted-foreground">مجموع خریدها</p>
                    <p className="font-bold text-lg">{supplierPurchases.length} <span className="text-xs font-normal text-muted-foreground">فاکتور</span></p>
                  </div>
                  {(supplierRemainingMap[selectedSupplier.id] || 0) > 0 && (
                    <div className="text-center sm:text-left">
                      <p className="text-xs text-muted-foreground">بدهی کل</p>
                      <p className="font-bold text-lg text-destructive">{formatNumber(supplierRemainingMap[selectedSupplier.id])} <span className="text-xs font-normal">AFN</span></p>
                    </div>
                  )}
                </div>
              </div>

              {/* Tabbed Purchases */}
              {supplierPurchases.length === 0 ? (
                renderEmptyState('هنوز خریدی از این تأمین‌کننده ثبت نشده است.')
              ) : (
                <Tabs defaultValue="all" dir="rtl">
                  <TabsList className="w-full bg-muted/50">
                    <TabsTrigger value="all" className="flex-1 text-xs sm:text-sm gap-1">
                      همه
                      <span className="text-[10px] bg-primary/20 text-primary px-1.5 py-0.5 rounded-full">{supplierPurchases.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="unpaid" className="flex-1 text-xs sm:text-sm gap-1">
                      <AlertCircle size={14} />
                      باقیمانده
                      <span className="text-[10px] bg-destructive/20 text-destructive px-1.5 py-0.5 rounded-full">{unpaidPurchases.length}</span>
                    </TabsTrigger>
                    <TabsTrigger value="paid" className="flex-1 text-xs sm:text-sm gap-1">
                      <CheckCircle size={14} />
                      تصفیه شده
                      <span className="text-[10px] bg-success/20 text-success px-1.5 py-0.5 rounded-full">{paidPurchases.length}</span>
                    </TabsTrigger>
                  </TabsList>
                  <TabsContent value="all" className="space-y-3 mt-3">
                    {supplierPurchases.map(renderPurchaseCard)}
                  </TabsContent>
                  <TabsContent value="unpaid" className="space-y-3 mt-3">
                    {unpaidPurchases.length === 0 
                      ? renderEmptyState('هیچ فاکتور باقیمانده‌ای وجود ندارد.')
                      : unpaidPurchases.map(renderPurchaseCard)}
                  </TabsContent>
                  <TabsContent value="paid" className="space-y-3 mt-3">
                    {paidPurchases.length === 0 
                      ? renderEmptyState('هیچ فاکتور تصفیه‌شده‌ای وجود ندارد.')
                      : paidPurchases.map(renderPurchaseCard)}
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

export default Suppliers;
