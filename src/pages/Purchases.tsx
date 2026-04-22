import { useState, useMemo } from 'react';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useProducts } from '@/hooks/useProducts';
import { usePurchases, useAddPurchase, useUpdatePurchasePayment, type PurchaseItem, type Purchase } from '@/hooks/usePurchases';
import { Plus, Trash2, Download, Loader2, History, Package, Calendar, CreditCard, X, CheckCircle2, Banknote, Search, Filter, XCircle, Receipt, AlertCircle, Wallet } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { SupplierCombobox } from '@/components/SupplierCombobox';
import { ProductCombobox } from '@/components/ProductCombobox';
import { AfghanDatePicker } from '@/components/AfghanDatePicker';

import { formatNumber, formatPersianDate } from '@/lib/formatters';

const Purchases = () => {
  const { data: suppliers = [], isLoading: suppliersLoading } = useSuppliers();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: purchases = [], isLoading: purchasesLoading } = usePurchases();
  const addPurchaseMutation = useAddPurchase();
  const updatePaymentMutation = useUpdatePurchasePayment();
  
  const [activeTab, setActiveTab] = useState<'new' | 'history'>('new');
  const [selectedSupplierId, setSelectedSupplierId] = useState('');
  const [paidAmount, setPaidAmount] = useState('' as number | '');
  const [basket, setBasket] = useState<PurchaseItem[]>([]);
  
  // Payment modal state
  const [selectedPurchase, setSelectedPurchase] = useState<Purchase | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [newPaymentAmount, setNewPaymentAmount] = useState('' as number | '');
  
  // Current item being added
  const [currentItem, setCurrentItem] = useState({
    productId: '',
    quantity: '' as number | '',
    costPrice: '' as number | '',
  });

  const totalAmount = basket.reduce((sum, item) => sum + (item.quantity * item.costPrice), 0);

  // Purchase history filter states
  const [purchaseSupplierFilter, setPurchaseSupplierFilter] = useState('');
  const [purchaseDateFrom, setPurchaseDateFrom] = useState('');
  const [purchaseDateTo, setPurchaseDateTo] = useState('');
  const [purchaseStatusFilter, setPurchaseStatusFilter] = useState<'all' | 'settled' | 'pending'>('all');
  const remainingAmount = totalAmount - (Number(paidAmount) || 0);

  const handleAddToBasket = () => {
    const qty = Number(currentItem.quantity) || 0;
    const cost = Number(currentItem.costPrice) || 0;
    if (!currentItem.productId || qty <= 0 || cost <= 0) return;
    
    setBasket([...basket, { productId: currentItem.productId, quantity: qty, costPrice: cost }]);
    setCurrentItem({ productId: '', quantity: '', costPrice: '' });
  };

  const handleRemoveFromBasket = (index: number) => {
    setBasket(basket.filter((_, i) => i !== index));
  };

  const handleConfirmPurchase = async () => {
    if (!selectedSupplierId || basket.length === 0) return;

    const today = new Date().toISOString().split('T')[0];
    await addPurchaseMutation.mutateAsync({
      supplier_id: selectedSupplierId,
      items: basket,
      total_amount: totalAmount,
      paid_amount: Number(paidAmount) || 0,
      date: today,
    });

    // Reset form
    setSelectedSupplierId('');
    setPaidAmount('');
    setBasket([]);
  };

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.name || '-';
  };

  const getSupplierName = (supplierId: string | null) => {
    if (!supplierId) return '-';
    return suppliers.find(s => s.id === supplierId)?.name || '-';
  };

  const handleOpenPaymentModal = (purchase: Purchase) => {
    setSelectedPurchase(purchase);
    setNewPaymentAmount('');
    setPaymentModalOpen(true);
  };

  const handleAddPayment = async () => {
    const newAmount = Number(newPaymentAmount) || 0;
    if (!selectedPurchase || newAmount <= 0) return;
    
    const remaining = selectedPurchase.total_amount - selectedPurchase.paid_amount;
    if (newAmount > remaining) return;
    
    const updatedPaidAmount = selectedPurchase.paid_amount + newAmount;
    
    await updatePaymentMutation.mutateAsync({
      purchaseId: selectedPurchase.id,
      newPaidAmount: updatedPaidAmount,
    });
    
    // Update local state to reflect changes immediately
    setSelectedPurchase({
      ...selectedPurchase,
      paid_amount: updatedPaidAmount,
    });
    setNewPaymentAmount('');
  };

  const handleFullSettlement = () => {
    if (!selectedPurchase) return;
    const remaining = selectedPurchase.total_amount - selectedPurchase.paid_amount;
    setNewPaymentAmount(remaining);
  };

  const selectedPurchaseRemaining = selectedPurchase 
    ? selectedPurchase.total_amount - selectedPurchase.paid_amount 
    : 0;

  // Filtered purchases for history tab (descending order)
  const filteredPurchases = useMemo(() => {
    return purchases
      .filter((p) => {
        if (purchaseSupplierFilter) {
          const name = getSupplierName(p.supplier_id).toLowerCase();
          if (!name.includes(purchaseSupplierFilter.toLowerCase())) return false;
        }
        if (purchaseDateFrom && p.date < purchaseDateFrom) return false;
        if (purchaseDateTo && p.date > purchaseDateTo) return false;
        if (purchaseStatusFilter !== 'all') {
          const remaining = p.total_amount - p.paid_amount;
          if (purchaseStatusFilter === 'settled' && remaining > 0) return false;
          if (purchaseStatusFilter === 'pending' && remaining <= 0) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [purchases, purchaseSupplierFilter, purchaseDateFrom, purchaseDateTo, purchaseStatusFilter, suppliers]);

  // Summary stats for history tab
  const purchaseStats = useMemo(() => {
    const total = filteredPurchases.length;
    const settled = filteredPurchases.filter(p => (p.total_amount - p.paid_amount) <= 0).length;
    const pending = filteredPurchases.filter(p => (p.total_amount - p.paid_amount) > 0).length;
    const totalAmount = filteredPurchases.reduce((sum, p) => sum + p.total_amount, 0);
    const totalRemaining = filteredPurchases.reduce((sum, p) => sum + Math.max(0, p.total_amount - p.paid_amount), 0);
    return { total, settled, pending, totalAmount, totalRemaining };
  }, [filteredPurchases]);

  const clearPurchaseFilters = () => {
    setPurchaseSupplierFilter('');
    setPurchaseDateFrom('');
    setPurchaseDateTo('');
    setPurchaseStatusFilter('all');
  };
  const hasActivePurchaseFilters = purchaseSupplierFilter || purchaseDateFrom || purchaseDateTo || purchaseStatusFilter !== 'all';

  if (suppliersLoading || productsLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
        <div>
          <h1 className="page-title">ثبت ورود کالا</h1>
          <p className="page-subtitle">مدیریت خرید و واردات کالا به انبار</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setActiveTab('new')}
            className={activeTab === 'new' ? 'tab-enterprise-active' : 'tab-enterprise-inactive'}
          >
            ورود کالای جدید
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={activeTab === 'history' ? 'tab-enterprise-active' : 'tab-enterprise-inactive'}
          >
            <History size={16} className="inline ml-1" />
            سوابق واردات
          </button>
        </div>
      </div>


      {/* History Tab */}
      {activeTab === 'history' && (
        <div className="space-y-4">
          {/* خلاصه آمار خریدها */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-primary/10 flex items-center justify-center shrink-0">
                <Receipt size={20} className="text-primary" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">مجموع خریدها</span>
                <span className="text-2xl font-black text-foreground leading-tight">{formatNumber(purchaseStats.total)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-success/10 flex items-center justify-center shrink-0">
                <CheckCircle2 size={20} className="text-success" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">تسویه شده</span>
                <span className="text-2xl font-black text-success leading-tight">{formatNumber(purchaseStats.settled)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-warning/10 flex items-center justify-center shrink-0">
                <AlertCircle size={20} className="text-warning" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">باقیمانده‌دار</span>
                <span className="text-2xl font-black text-warning leading-tight">{formatNumber(purchaseStats.pending)}</span>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-destructive/10 flex items-center justify-center shrink-0">
                <Wallet size={20} className="text-destructive" />
              </div>
              <div className="flex flex-col">
                <span className="text-xs text-muted-foreground">مجموع باقیمانده</span>
                <span className="text-xl font-black text-destructive leading-tight">{formatNumber(purchaseStats.totalRemaining)} <span className="text-xs font-normal">AFN</span></span>
              </div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="glass-card p-4">
            <div className="flex items-center gap-2 mb-3">
              <Filter size={16} className="text-primary" />
              <h3 className="font-bold text-sm">فیلتر و جستجو</h3>
              {hasActivePurchaseFilters && (
                <button onClick={clearPurchaseFilters} className="mr-auto flex items-center gap-1 text-xs text-destructive hover:underline">
                  <XCircle size={14} />
                  پاک کردن فیلترها
                </button>
              )}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="relative">
                <Search size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none" />
                <input
                  type="text"
                  list="supplier-filter-list"
                  value={purchaseSupplierFilter}
                  onChange={(e) => setPurchaseSupplierFilter(e.target.value)}
                  className="input-enterprise pr-9 text-sm"
                  placeholder="نام تأمین‌کننده..."
                />
                <datalist id="supplier-filter-list">
                  {suppliers.map(s => (
                    <option key={s.id} value={s.name} />
                  ))}
                </datalist>
              </div>
              <div>
                <AfghanDatePicker value={purchaseDateFrom} onChange={setPurchaseDateFrom} placeholder="از تاریخ" />
              </div>
              <div>
                <AfghanDatePicker value={purchaseDateTo} onChange={setPurchaseDateTo} placeholder="تا تاریخ" />
              </div>
              <div className="relative">
                <select value={purchaseStatusFilter} onChange={(e) => setPurchaseStatusFilter(e.target.value as any)} className="input-enterprise text-sm appearance-none pr-4 pl-8 cursor-pointer">
                  <option value="all">همه وضعیت‌ها</option>
                  <option value="settled">✅ تسویه شده</option>
                  <option value="pending">⏳ باقیمانده دارد</option>
                </select>
                <div className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <Filter size={14} className="text-muted-foreground" />
                </div>
              </div>
            </div>
            {hasActivePurchaseFilters && (
              <p className="text-xs text-muted-foreground mt-2">{filteredPurchases.length} از {purchases.length} نتیجه</p>
            )}
          </div>

          <div className="glass-card overflow-hidden">
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-bold flex items-center gap-2">
                <History size={20} className="text-primary" />
                سوابق خریدها و واردات
              </h2>
            </div>
          
            {purchasesLoading ? (
              <div className="flex items-center justify-center h-32">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : filteredPurchases.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Package size={48} className="mx-auto mb-4 opacity-50" />
                <p>{hasActivePurchaseFilters ? 'هیچ نتیجه‌ای یافت نشد' : 'هیچ سابقه خریدی وجود ندارد'}</p>
              </div>
            ) : (
               <table className="table-enterprise">
                <thead>
                  <tr>
                    <th>تاریخ</th>
                    <th>تأمین‌کننده</th>
                    <th>اقلام</th>
                    <th>مبلغ کل</th>
                    <th>پرداخت شده</th>
                    <th>باقیمانده</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredPurchases.map((purchase) => {
                    const items = purchase.items as PurchaseItem[];
                    const remaining = purchase.total_amount - purchase.paid_amount;
                    return (
                      <tr key={purchase.id} className="hover:bg-muted/50 transition-colors">
                        <td>
                          <div className="flex items-center gap-2 whitespace-nowrap text-sm">
                            <Calendar size={14} className="text-muted-foreground shrink-0" />
                            {formatPersianDate(purchase.date)}
                          </div>
                        </td>
                        <td className="font-medium whitespace-nowrap">{getSupplierName(purchase.supplier_id)}</td>
                        <td>
                          <div className="space-y-1.5">
                            {items.map((item, idx) => (
                              <div key={idx} className="flex items-center gap-1.5 text-sm">
                                <span className="font-semibold">{getProductName(item.productId)}</span>
                                <span className="text-muted-foreground">×</span>
                                <span className="font-medium">{formatNumber(item.quantity)}</span>
                                <span className="text-muted-foreground text-xs">
                                  @ {formatNumber(item.costPrice)} AFN
                                </span>
                              </div>
                            ))}
                          </div>
                        </td>
                        <td>
                          <span className="font-bold whitespace-nowrap">
                            {formatNumber(purchase.total_amount)} <span className="text-xs font-normal text-muted-foreground">AFN</span>
                          </span>
                        </td>
                        <td className="text-success font-medium whitespace-nowrap">
                          {formatNumber(purchase.paid_amount)} <span className="text-xs font-normal">AFN</span>
                        </td>
                        <td className={`whitespace-nowrap ${remaining > 0 ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                          {remaining > 0 ? (
                            <>{formatNumber(remaining)} <span className="text-xs font-normal">AFN</span></>
                          ) : 'تسویه شده'}
                        </td>
                        <td>
                          {remaining > 0 ? (
                            <button
                              onClick={() => handleOpenPaymentModal(purchase)}
                              className="btn-enterprise-outline text-xs py-1.5 px-3 flex items-center gap-1 whitespace-nowrap"
                            >
                              <CreditCard size={14} />
                              ثبت پرداخت
                            </button>
                          ) : (
                            <span className="badge-enterprise bg-success/10 text-success border border-success/20 text-xs whitespace-nowrap">
                              <CheckCircle2 size={12} className="inline ml-1" />
                              تسویه شده
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Payment Modal */}
      <Dialog open={paymentModalOpen} onOpenChange={setPaymentModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <CreditCard className="text-primary" size={24} />
              مدیریت پرداخت خرید
            </DialogTitle>
          </DialogHeader>
          
          {selectedPurchase && (
            <div className="space-y-6">
              {/* Purchase Info Summary */}
              <div className="bg-gradient-to-br from-primary/5 to-primary/10 rounded-2xl p-4 border border-primary/20">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">تأمین‌کننده</span>
                  <span className="font-bold">{getSupplierName(selectedPurchase.supplier_id)}</span>
                </div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm text-muted-foreground">تاریخ خرید</span>
                  <span className="font-medium">{selectedPurchase.date}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">مبلغ کل</span>
                  <span className="font-bold text-lg">{formatNumber(selectedPurchase.total_amount)} AFN</span>
                </div>
              </div>

              {/* Payment Status */}
              <div className="grid grid-cols-2 gap-4">
                <div className="bg-success/10 rounded-xl p-4 border border-success/20 text-center">
                  <p className="text-sm text-success mb-1">پرداخت شده</p>
                  <p className="text-2xl font-bold text-success">{formatNumber(selectedPurchase.paid_amount)}</p>
                  <p className="text-xs text-success/70">AFN</p>
                </div>
                <div className="bg-destructive/10 rounded-xl p-4 border border-destructive/20 text-center">
                  <p className="text-sm text-destructive mb-1">باقیمانده</p>
                  <p className="text-2xl font-bold text-destructive">{formatNumber(selectedPurchaseRemaining)}</p>
                  <p className="text-xs text-destructive/70">AFN</p>
                </div>
              </div>

              {/* Payment Form */}
              {selectedPurchaseRemaining > 0 ? (
                <div className="space-y-4">
                  <div className="bg-muted/50 rounded-xl p-4 border border-border">
                    <label className="block text-sm font-medium mb-2">
                      <Banknote size={16} className="inline ml-1 text-primary" />
                      مبلغ پرداخت جدید
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <input
                          type="number"
                          value={newPaymentAmount}
                          onChange={(e) => {
                            const value = e.target.value === "" ? "" : (parseInt(e.target.value) || 0);
                            setNewPaymentAmount(value === "" ? "" : Math.min(value as number, selectedPurchaseRemaining));
                          }}
                          max={selectedPurchaseRemaining}
                          className="input-enterprise pl-16"
                          placeholder="0"
                        />
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground text-sm">AFN</span>
                      </div>
                      <button
                        onClick={handleFullSettlement}
                        className="btn-enterprise-outline whitespace-nowrap"
                      >
                        تسویه کامل
                      </button>
                    </div>
                    {(Number(newPaymentAmount) || 0) > selectedPurchaseRemaining && (
                      <p className="text-destructive text-xs mt-2">مبلغ نمی‌تواند بیشتر از باقیمانده باشد</p>
                    )}
                  </div>

                  <button
                    onClick={handleAddPayment}
                    disabled={(Number(newPaymentAmount) || 0) <= 0 || (Number(newPaymentAmount) || 0) > selectedPurchaseRemaining || updatePaymentMutation.isPending}
                    className="w-full btn-enterprise flex items-center justify-center gap-2"
                  >
                    {updatePaymentMutation.isPending ? (
                      <Loader2 size={18} className="animate-spin" />
                    ) : (
                      <CreditCard size={18} />
                    )}
                    {updatePaymentMutation.isPending ? 'در حال ثبت...' : 'ثبت پرداخت'}
                  </button>
                </div>
              ) : (
                <div className="text-center py-6 bg-success/5 rounded-xl border border-success/20">
                  <CheckCircle2 size={48} className="mx-auto text-success mb-3" />
                  <p className="text-lg font-bold text-success">این خرید کاملاً تسویه شده است</p>
                  <p className="text-sm text-muted-foreground mt-1">هیچ بدهی باقی نمانده است</p>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* New Purchase Tab */}
      {activeTab === 'new' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Supplier & Payment Info */}
            <div className="glass-card p-5 lg:p-6">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-primary-glow flex items-center justify-center text-primary-foreground text-sm font-black shadow-primary">
                  ۱
                </div>
                <h2 className="section-title text-foreground">اطلاعات تأمین‌کننده و پرداخت</h2>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-primary">•</span> انتخاب کمپانی تأمین‌کننده *
                  </label>
                  <SupplierCombobox
                    suppliers={suppliers}
                    value={selectedSupplierId}
                    onChange={setSelectedSupplierId}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">
                    <span className="text-success">•</span> مبلغ پرداختی نقدی
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={paidAmount}
                      onChange={(e) => setPaidAmount(e.target.value === "" ? "" : (parseInt(e.target.value) || 0))}
                      placeholder="0"
                      className="input-enterprise pl-16"
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">AFN</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Add Items */}
            <div className="glass-card p-5 lg:p-6">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-success to-emerald-400 flex items-center justify-center text-white text-sm font-black">
                    ۲
                  </div>
                  <h2 className="section-title text-foreground">افزودن اقلام خرید</h2>
                </div>
                <span className="badge-success text-xs">بروزرسانی موجودی</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-4">
                <div>
                  <label className="block text-sm font-medium mb-2">انتخاب کالا از کاتالوگ</label>
                  <ProductCombobox
                    products={products}
                    value={currentItem.productId}
                    onChange={(id) => setCurrentItem({ ...currentItem, productId: id })}
                    placeholder="-- جستجو و انتخاب کالا --"
                    filterByStock={false}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">تعداد</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={currentItem.quantity}
                      onChange={(e) => setCurrentItem({ ...currentItem, quantity: e.target.value === "" ? "" : (parseInt(e.target.value) || 0) })}
                      placeholder="1"
                      className="input-enterprise pl-16"
                      min={1}
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">واحد</span>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium mb-2">قیمت خرید فی‌واحد</label>
                  <div className="relative">
                    <input
                      type="number"
                      value={currentItem.costPrice}
                      onChange={(e) => setCurrentItem({ ...currentItem, costPrice: e.target.value === "" ? "" : (parseInt(e.target.value) || 0) })}
                      placeholder="0"
                      className="input-enterprise pl-16"
                    />
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground">AFN</span>
                  </div>
                </div>
                <div className="flex items-end">
                  <button onClick={handleAddToBasket} className="btn-enterprise-outline w-full py-3 flex items-center justify-center gap-1.5">
                    <Plus size={18} />
                    افزودن
                  </button>
                </div>
              </div>
            </div>

            {/* Basket Table */}
            <div className="glass-card overflow-hidden">
              <table className="table-enterprise">
                <thead>
                  <tr>
                    <th>مشخصات کالا</th>
                    <th>تعداد ورودی</th>
                    <th>قیمت خرید</th>
                    <th>جمع فرعی</th>
                    <th>عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {basket.map((item, index) => (
                    <tr key={index}>
                      <td className="font-medium">{getProductName(item.productId)}</td>
                      <td>{formatNumber(item.quantity)}</td>
                      <td>{formatNumber(item.costPrice)} AFN</td>
                      <td className="font-bold text-primary">
                        {formatNumber(item.quantity * item.costPrice)} AFN
                      </td>
                      <td>
                        <button
                          onClick={() => handleRemoveFromBasket(index)}
                          className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors"
                        >
                          <Trash2 size={18} />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {basket.length === 0 && (
                    <tr>
                      <td colSpan={5} className="text-center text-muted-foreground py-8">
                        لیست خالی است. کالاها را اضافه کنید.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Summary Card */}
          <div className="lg:col-span-1">
            <div className="glass-card-dark p-6 sticky top-24">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-bold">خلاصه فاکتور خرید</h2>
                <span className="badge-primary">تصفیه کامل</span>
              </div>

              <div className="space-y-4 mb-6">
                <div className="flex justify-between">
                  <span className="text-sidebar-foreground/70">تأمین‌کننده منتخب</span>
                  <span className="font-medium">
                    {selectedSupplierId ? suppliers.find(s => s.id === selectedSupplierId)?.name : '---'}
                  </span>
                </div>
                <hr className="border-sidebar-border" />
                <div className="flex justify-between">
                  <span className="text-sidebar-foreground/70">ارزش کل محموله ورودی</span>
                  <div className="text-left">
                    <span className="text-2xl font-extrabold">{formatNumber(totalAmount)}</span>
                    <span className="text-sm text-sidebar-foreground/70 mr-1">AFN</span>
                  </div>
                </div>
                <hr className="border-sidebar-border" />
                <div className="flex justify-between">
                  <span className="text-sidebar-foreground/70">پرداخت شده</span>
                  <span className="text-success font-bold">{formatNumber(Number(paidAmount) || 0)} AFN</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sidebar-foreground/70">باقیمانده حساب</span>
                  <span className="text-destructive font-bold">{formatNumber(remainingAmount)} AFN</span>
                </div>
              </div>

              <button
                onClick={handleConfirmPurchase}
                disabled={!selectedSupplierId || basket.length === 0 || addPurchaseMutation.isPending}
                className="w-full py-4 rounded-xl bg-gradient-to-r from-primary to-primary-glow text-primary-foreground font-black flex items-center justify-center gap-2 hover:opacity-90 transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-primary"
              >
                {addPurchaseMutation.isPending ? (
                  <><Loader2 size={18} className="animate-spin" /> در حال ثبت...</>
                ) : (
                  <><Download size={18} /> تأیید و ورود به انبار</>
                )}
              </button>
              <p className="text-xs text-sidebar-foreground/50 text-center mt-4">
                با کلیک بر روی دکمه بالا موجودی کالاها به صورت آنی در سیستم افزایش یافته و سند مالی مربوطه صادر می‌گردد.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Purchases;
