import { useState, useMemo, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useSales } from '@/hooks/useSales';
import { useProducts } from '@/hooks/useProducts';
import { useSuppliers } from '@/hooks/useSuppliers';
import { useReturns, useAddReturn } from '@/hooks/useReturns';
import { useSupplierReturns, useAddSupplierReturn } from '@/hooks/useSupplierReturns';
import { usePurchases } from '@/hooks/usePurchases';
import { Search, RotateCcw, Package, Loader2, History, X, CalendarDays, Filter, TrendingDown, Layers, Hash, Truck, AlertTriangle, Plus, Trash2, ArrowLeftRight, FileText } from 'lucide-react';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { AfghanCalendar } from '@/components/AfghanCalendar';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { SupplierCombobox } from '@/components/SupplierCombobox';
import { ProductCombobox } from '@/components/ProductCombobox';

const RETURN_REASONS = [
  'معیوب / خراب',
  'تاریخ انقضا گذشته',
  'اشتباه در سفارش',
  'کیفیت پایین',
  'آسیب دیده در حمل و نقل',
  'سایر',
];

const Returns = () => {
  const { data: sales = [], isLoading: salesLoading } = useSales();
  const { data: products = [] } = useProducts();
  const { data: suppliers = [] } = useSuppliers();
  const { data: returns = [] } = useReturns();
  const { data: supplierReturns = [] } = useSupplierReturns();
  const { data: purchases = [] } = usePurchases();
  const addReturnMutation = useAddReturn();
  const addSupplierReturnMutation = useAddSupplierReturn();

  const [searchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState<'new' | 'history' | 'supplier-return' | 'supplier-history'>('new');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab === 'supplier-return' || tab === 'supplier-history') {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSale, setSelectedSale] = useState<typeof sales[0] | null>(null);
  const [returnItems, setReturnItems] = useState<{ productId: string; quantity: number }[]>([]);

  // History filters
  const [historySearch, setHistorySearch] = useState('');
  const [historyDay, setHistoryDay] = useState<Date | undefined>(undefined);
  const [historyProduct, setHistoryProduct] = useState('');

  // Supplier return form state
  const [srSupplierId, setSrSupplierId] = useState('');
  const [srReason, setSrReason] = useState('');
  const [srItems, setSrItems] = useState<{ productId: string; quantity: number | ''; reason: string }[]>([]);
  const [srCurrentProduct, setSrCurrentProduct] = useState('');
  const [srCurrentQty, setSrCurrentQty] = useState<number | ''>('');
  const [srCurrentReason, setSrCurrentReason] = useState(RETURN_REASONS[0]);

  // Supplier history filters
  const [srHistorySupplier, setSrHistorySupplier] = useState('');
  const [srHistoryDay, setSrHistoryDay] = useState<Date | undefined>(undefined);
  const [srHistoryProduct, setSrHistoryProduct] = useState('');
  const [srHistoryReason, setSrHistoryReason] = useState('');

  const handleSearch = () => {
    const sale = sales.find(s =>
      s.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.invoice_number === searchQuery
    );
    if (sale) {
      setSelectedSale(sale);
      setReturnItems(sale.items.map(item => ({ productId: item.productId, quantity: 0 })));
    }
  };

  const getProductName = (productId: string) => {
    return products.find(p => p.id === productId)?.name || '-';
  };

  const getProductPrice = (productId: string) => {
    const saleItem = selectedSale?.items.find(i => i.productId === productId);
    return saleItem?.price || 0;
  };

  const getSupplierName = (id: string | null) => {
    if (!id) return '-';
    return suppliers.find(s => s.id === id)?.name || '-';
  };

  const totalRefund = returnItems.reduce((sum, item) => {
    const price = getProductPrice(item.productId);
    return sum + (item.quantity * price);
  }, 0);

  const totalReturnedItems = returnItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalReturnedUnits = returnItems.filter(item => item.quantity > 0).length;

  // Filtered returns for history
  const filteredReturns = useMemo(() => {
    return returns.filter(r => {
      const originalSale = sales.find(s => s.id === r.sale_id);
      const invoiceNum = originalSale?.invoice_number || '';
      const matchesSearch = !historySearch || invoiceNum.toLowerCase().includes(historySearch.toLowerCase());
      const matchesDay = !historyDay || r.date === historyDay.toISOString().split('T')[0];
      const itemsList = r.items as { productId: string; quantity: number }[];
      const matchesProduct = !historyProduct || itemsList.some(i => i.productId === historyProduct);
      return matchesSearch && matchesDay && matchesProduct;
    });
  }, [returns, sales, historySearch, historyDay, historyProduct]);

  const returnedProductIds = useMemo(() => {
    const ids = new Set<string>();
    returns.forEach(r => {
      const itemsList = r.items as { productId: string; quantity: number }[];
      itemsList.forEach(i => ids.add(i.productId));
    });
    return Array.from(ids);
  }, [returns]);

  // KPIs
  const totalReturnsCount = filteredReturns.length;
  const totalRefundAmount = filteredReturns.reduce((s, r) => s + r.refund_amount, 0);
  const totalReturnedQty = filteredReturns.reduce((s, r) => {
    const items = r.items as { productId: string; quantity: number }[];
    return s + items.reduce((ss, i) => ss + i.quantity, 0);
  }, 0);

  const hasActiveFilters = historySearch || historyDay || historyProduct;

  const clearHistoryFilters = () => {
    setHistorySearch('');
    setHistoryDay(undefined);
    setHistoryProduct('');
  };

  const handleConfirmReturn = async () => {
    if (!selectedSale || totalReturnedItems === 0) return;
    const today = new Date().toISOString().split('T')[0];
    await addReturnMutation.mutateAsync({
      sale_id: selectedSale.id,
      items: returnItems.filter(item => item.quantity > 0),
      refund_amount: totalRefund,
      date: today,
    });
    setSelectedSale(null);
    setReturnItems([]);
    setSearchQuery('');
  };

  // Supplier return handlers
  const handleAddSrItem = () => {
    const qty = Number(srCurrentQty) || 0;
    if (!srCurrentProduct || qty <= 0) return;
    setSrItems([...srItems, { productId: srCurrentProduct, quantity: qty, reason: srCurrentReason }]);
    setSrCurrentProduct('');
    setSrCurrentQty('');
    setSrCurrentReason(RETURN_REASONS[0]);
  };

  const handleRemoveSrItem = (index: number) => {
    setSrItems(srItems.filter((_, i) => i !== index));
  };

  const srTotalAmount = useMemo(() => {
    return srItems.reduce((sum, item) => {
      const product = products.find(p => p.id === item.productId);
      return sum + ((Number(item.quantity) || 0) * (product?.cost_price || 0));
    }, 0);
  }, [srItems, products]);

  const handleConfirmSupplierReturn = async () => {
    if (!srSupplierId || srItems.length === 0) return;
    const today = new Date().toISOString().split('T')[0];
    await addSupplierReturnMutation.mutateAsync({
      supplier_id: srSupplierId,
      items: srItems.map(i => ({ productId: i.productId, quantity: Number(i.quantity) || 0, reason: i.reason })),
      reason: srReason,
      total_amount: srTotalAmount,
      date: today,
    });
    setSrSupplierId('');
    setSrReason('');
    setSrItems([]);
  };

  // Filtered supplier returns
  const filteredSupplierReturns = useMemo(() => {
    return supplierReturns.filter(sr => {
      const matchesSupplier = !srHistorySupplier || sr.supplier_id === srHistorySupplier;
      const matchesDay = !srHistoryDay || sr.date === srHistoryDay.toISOString().split('T')[0];
      const srItemsList = sr.items as { productId: string; quantity: number; reason: string }[];
      const matchesProduct = !srHistoryProduct || srItemsList.some(i => i.productId === srHistoryProduct);
      const matchesReason = !srHistoryReason || sr.reason === srHistoryReason || srItemsList.some(i => i.reason === srHistoryReason);
      return matchesSupplier && matchesDay && matchesProduct && matchesReason;
    });
  }, [supplierReturns, srHistorySupplier, srHistoryDay, srHistoryProduct, srHistoryReason]);

  // Supplier returns KPIs (filtered)
  const srTotalCount = filteredSupplierReturns.length;
  const srTotalValue = filteredSupplierReturns.reduce((s, r) => s + r.total_amount, 0);
  const srTotalQty = filteredSupplierReturns.reduce((s, r) => {
    const items = r.items as { productId: string; quantity: number; reason: string }[];
    return s + items.reduce((ss, i) => ss + i.quantity, 0);
  }, 0);

  const hasSrActiveFilters = srHistorySupplier || srHistoryDay || srHistoryProduct || srHistoryReason;
  const clearSrFilters = () => {
    setSrHistorySupplier('');
    setSrHistoryDay(undefined);
    setSrHistoryProduct('');
    setSrHistoryReason('');
  };

  // Supplier return product IDs for filter
  const srReturnedProductIds = useMemo(() => {
    const ids = new Set<string>();
    supplierReturns.forEach(r => {
      const items = r.items as { productId: string; quantity: number; reason: string }[];
      items.forEach(i => ids.add(i.productId));
    });
    return Array.from(ids);
  }, [supplierReturns]);

  if (salesLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <h1 className="text-3xl font-extrabold text-foreground flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center">
                <ArrowLeftRight size={22} className="text-primary" />
              </div>
              برگشت کالا
            </h1>
            <p className="text-muted-foreground mt-1 mr-[3.25rem]">مدیریت مرجوعی کالاها (مشتری و تأمین‌کننده)</p>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex flex-wrap gap-2 p-1.5 rounded-2xl bg-muted/50 border border-border/50 w-fit">
          <button
            onClick={() => setActiveTab('new')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === 'new'
                ? "bg-background text-foreground shadow-sm border border-border/80"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
          >
            <RotateCcw size={15} />
            برگشت از مشتری
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === 'history'
                ? "bg-background text-foreground shadow-sm border border-border/80"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
          >
            <History size={15} />
            تاریخچه مشتری
          </button>
          <button
            onClick={() => setActiveTab('supplier-return')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === 'supplier-return'
                ? "bg-background text-foreground shadow-sm border border-border/80"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
          >
            <Truck size={15} />
            برگشت به تأمین‌کننده
          </button>
          <button
            onClick={() => setActiveTab('supplier-history')}
            className={cn(
              "flex items-center gap-2 px-5 py-2.5 rounded-xl text-sm font-medium transition-all duration-200",
              activeTab === 'supplier-history'
                ? "bg-background text-foreground shadow-sm border border-border/80"
                : "text-muted-foreground hover:text-foreground hover:bg-background/50"
            )}
          >
            <FileText size={15} />
            تاریخچه تأمین‌کننده
          </button>
        </div>
      </div>

      {/* === Customer Return (New) === */}
      {activeTab === 'new' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-foreground mb-5 flex items-center gap-2">
                <Search size={18} className="text-primary" />
                جستجوی فاکتور فروش
              </h2>
              <div className="flex gap-3 items-end">
                <div className="relative flex-1">
                  <Search size={18} className="absolute right-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && handleSearch()} placeholder="نمبر فاکتور (مثلاً INV-00001 یا 00001)..." className="input-enterprise pr-11" />
                </div>
                <button onClick={handleSearch} className="btn-enterprise-primary whitespace-nowrap">
                  <Search size={16} className="inline ml-1.5" />
                  بررسی
                </button>
              </div>
            </div>
            {selectedSale && (
              <div className="glass-card p-6">
                <h2 className="text-lg font-bold text-foreground mb-5 flex items-center gap-2">
                  <Package size={18} className="text-primary" />
                  اقلام فاکتور
                  <span className="text-primary font-mono text-base">{selectedSale.invoice_number}</span>
                </h2>
                <div className="space-y-3">
                  {selectedSale.items.map((item, index) => (
                    <div key={index} className="flex items-center gap-4 p-4 bg-muted/40 rounded-2xl border border-border/30">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0"><Package size={18} /></div>
                      <div className="flex-1 min-w-0">
                        <p className="font-semibold text-foreground truncate">{getProductName(item.productId)}</p>
                        <p className="text-sm text-muted-foreground mt-0.5">تعداد: {item.quantity} | قیمت: {formatNumber(item.price)} AFN</p>
                      </div>
                      <div className="w-28 shrink-0">
                        <label className="block text-[11px] text-muted-foreground mb-1">تعداد برگشتی</label>
                        <input type="number" value={returnItems[index]?.quantity || 0} onChange={(e) => {
                          const qty = Math.min(parseInt(e.target.value) || 0, item.quantity);
                          const newItems = [...returnItems];
                          newItems[index] = { productId: item.productId, quantity: qty };
                          setReturnItems(newItems);
                        }} max={item.quantity} min={0} className="input-enterprise text-center" />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
          <div className="lg:col-span-1">
            <div className="glass-card-dark p-6 sticky top-24">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-sidebar-accent flex items-center justify-center"><RotateCcw size={20} /></div>
                <h2 className="text-xl font-bold">تصفیه مرجوعی</h2>
              </div>
              <div className="space-y-4 mb-6">
                <div className="flex justify-between"><span className="text-sidebar-foreground/70">تعداد اقلام انتخابی:</span><span className="font-medium">{totalReturnedUnits} ردیف</span></div>
                <div className="flex justify-between"><span className="text-sidebar-foreground/70">کل واحدهای مرجوعی:</span><span className="font-medium">{totalReturnedItems} واحد</span></div>
                <hr className="border-sidebar-border" />
                <div className="flex justify-between items-end">
                  <span className="text-sidebar-foreground/70 text-sm">مبلغ قابل استرداد</span>
                  <div className="text-left">
                    <span className="text-2xl font-extrabold text-destructive" style={{ fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.015em' }}>{formatNumber(totalRefund)}</span>
                    <span className="text-sm text-sidebar-foreground/70 mr-1">AFN</span>
                  </div>
                </div>
              </div>
              <button onClick={handleConfirmReturn} disabled={!selectedSale || totalReturnedItems === 0 || addReturnMutation.isPending} className="w-full py-3.5 rounded-2xl bg-sidebar-accent text-sidebar-foreground font-semibold flex items-center justify-center gap-2 hover:bg-sidebar-accent/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                <RotateCcw size={18} />
                {addReturnMutation.isPending ? 'در حال ثبت...' : 'تأیید بازگشت کالا'}
              </button>
              <p className="text-xs text-sidebar-foreground/50 text-center mt-3">با تأیید، موجودی کالاها در گدام به صورت خودکار افزایش خواهد یافت.</p>
            </div>
          </div>
        </div>
      )}

      {/* === Customer Return History === */}
      {activeTab === 'history' && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0"><Hash size={20} className="text-primary" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">تعداد مرجوعیات</p>
                <p className="text-2xl font-extrabold text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(totalReturnsCount)} <span className="text-sm font-medium text-muted-foreground">مورد</span></p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-accent flex items-center justify-center shrink-0"><Layers size={20} className="text-accent-foreground" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">کل واحدهای برگشتی</p>
                <p className="text-2xl font-extrabold text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(totalReturnedQty)} <span className="text-sm font-medium text-muted-foreground">واحد</span></p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-destructive/10 flex items-center justify-center shrink-0"><TrendingDown size={20} className="text-destructive" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">مجموع مبالغ استرداد</p>
                <p className="text-2xl font-extrabold text-destructive" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(totalRefundAmount)} <span className="text-sm font-medium text-muted-foreground">AFN</span></p>
              </div>
            </div>
          </div>

          {/* Filters */}
          <div className="glass-card p-5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <Filter size={16} className="text-primary" />
                <h3 className="font-bold text-foreground text-sm">فیلترها</h3>
                <span className="text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{filteredReturns.length} از {returns.length}</span>
              </div>
              {hasActiveFilters && (
                <button onClick={clearHistoryFilters} className="flex items-center gap-1 text-xs text-destructive hover:text-destructive/80 transition-colors"><X size={14} />پاک کردن</button>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">جستجو فاکتور</label>
                <div className="relative">
                  <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" value={historySearch} onChange={(e) => setHistorySearch(e.target.value)} placeholder="INV-00001..." className="input-enterprise pr-9 text-sm" />
                </div>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">تاریخ دقیق</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("w-full justify-start text-right font-normal h-10", !historyDay && "text-muted-foreground")}>
                      <CalendarDays className="ml-2 h-4 w-4 shrink-0" />
                      {historyDay ? formatPersianDate(historyDay) : "انتخاب تاریخ"}
                      {historyDay && (
                        <button onClick={(e) => { e.stopPropagation(); setHistoryDay(undefined); }} className="mr-auto text-muted-foreground hover:text-destructive"><X size={14} /></button>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0 bg-popover border-border z-50" align="start">
                    <AfghanCalendar mode="single" selected={historyDay} onSelect={(date: Date) => setHistoryDay(date)} />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">محصول</label>
                <Select value={historyProduct} onValueChange={(val) => setHistoryProduct(val === '_all' ? '' : val)}>
                  <SelectTrigger className="w-full h-10"><SelectValue placeholder="همه محصولات" /></SelectTrigger>
                  <SelectContent className="bg-popover border-border z-50">
                    <SelectItem value="_all">همه محصولات</SelectItem>
                    {returnedProductIds.map(id => (<SelectItem key={id} value={id}>{getProductName(id)}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          {/* Table */}
          <div className="glass-card p-6">
            <div className="flex items-center gap-3 mb-5">
              <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><History size={18} /></div>
              <h2 className="text-lg font-bold text-foreground">تاریخچه مرجوعیات مشتری</h2>
            </div>
            {filteredReturns.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-3xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <RotateCcw size={28} className="text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground font-medium">{hasActiveFilters ? 'نتیجه‌ای با این فیلترها یافت نشد' : 'هیچ مرجوعی ثبت نشده است'}</p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6">
                <table className="w-full min-w-[700px]">
                  <thead>
                    <tr className="border-b-2 border-border">
                      <th className="text-right py-3 px-6 font-semibold text-xs text-muted-foreground">#</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">نمبر فاکتور</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">تاریخ برگشت</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">اقلام برگشتی</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">تعداد</th>
                      <th className="text-right py-3 px-6 font-semibold text-xs text-muted-foreground">مبلغ استرداد</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredReturns.map((returnItem, index) => {
                      const originalSale = sales.find(s => s.id === returnItem.sale_id);
                      const returnItemsList = returnItem.items as { productId: string; quantity: number }[];
                      const totalQty = returnItemsList.reduce((s, i) => s + i.quantity, 0);
                      return (
                        <tr key={returnItem.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors group">
                          <td className="py-3.5 px-6 text-muted-foreground text-sm">{index + 1}</td>
                          <td className="py-3.5 px-4"><span className="font-bold text-primary text-sm">{originalSale?.invoice_number || '-'}</span></td>
                          <td className="py-3.5 px-4 text-muted-foreground text-sm">{formatPersianDate(returnItem.date)}</td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {returnItemsList.map((item, idx) => (
                                <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted/60 text-xs font-medium">{getProductName(item.productId)} <span className="text-muted-foreground">×{item.quantity}</span></span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-4"><span className="font-semibold text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(totalQty)}</span></td>
                          <td className="py-3.5 px-6">
                            <span className="font-bold text-destructive text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(returnItem.refund_amount)}</span>
                            <span className="text-[11px] text-muted-foreground mr-1">AFN</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* === Supplier Return (New) === */}
      {activeTab === 'supplier-return' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            {/* Supplier & Reason */}
            <div className="glass-card p-6">
              <h2 className="text-lg font-bold text-foreground mb-5 flex items-center gap-2">
                <Truck size={18} className="text-primary" />
                برگشت کالا به تأمین‌کننده
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-2 uppercase tracking-wide">تأمین‌کننده</label>
                  <SupplierCombobox suppliers={suppliers} value={srSupplierId} onChange={setSrSupplierId} />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-muted-foreground mb-2 uppercase tracking-wide">دلیل کلی برگشت</label>
                  <Select value={srReason} onValueChange={setSrReason}>
                    <SelectTrigger className="w-full h-10">
                      <SelectValue placeholder="انتخاب دلیل..." />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border z-50">
                      {RETURN_REASONS.map(r => (<SelectItem key={r} value={r}>{r}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>

            {/* Add Items */}
            <div className="glass-card p-6">
              <h3 className="text-base font-bold text-foreground mb-5 flex items-center gap-2">
                <Plus size={16} className="text-primary" />
                افزودن اقلام برگشتی
              </h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="flex-1 min-w-0">
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">محصول</label>
                  <ProductCombobox products={products} value={srCurrentProduct} onChange={setSrCurrentProduct} />
                </div>
                <div className="w-full sm:w-28">
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">تعداد</label>
                  <input type="number" value={srCurrentQty} onChange={(e) => setSrCurrentQty(e.target.value ? parseInt(e.target.value) : '')} min={1} placeholder="تعداد" className="input-enterprise text-center" />
                </div>
                <div className="w-full sm:w-44">
                  <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">دلیل</label>
                  <Select value={srCurrentReason} onValueChange={setSrCurrentReason}>
                    <SelectTrigger className="w-full h-10 text-sm">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-popover border-border z-50">
                      {RETURN_REASONS.map(r => (<SelectItem key={r} value={r}>{r}</SelectItem>))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="sm:self-end">
                  <button onClick={handleAddSrItem} disabled={!srCurrentProduct || !srCurrentQty} className="btn-enterprise-primary w-full sm:w-auto flex items-center gap-2 justify-center whitespace-nowrap h-10">
                    <Plus size={16} />
                    افزودن
                  </button>
                </div>
              </div>

              {/* Items List */}
              {srItems.length > 0 && (
                <div className="mt-5 space-y-2.5">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-xs text-muted-foreground font-medium">{srItems.length} قلم اضافه شده</span>
                  </div>
                  {srItems.map((item, index) => {
                    const product = products.find(p => p.id === item.productId);
                    return (
                      <div key={index} className="flex items-center gap-3 p-3.5 bg-muted/40 rounded-2xl border border-border/30 group hover:border-border/60 transition-colors">
                        <div className="w-9 h-9 rounded-xl bg-primary/8 flex items-center justify-center text-primary shrink-0"><Package size={16} /></div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm truncate">{product?.name || '-'}</p>
                          <div className="flex gap-2 text-xs text-muted-foreground mt-0.5">
                            <span>×{item.quantity}</span>
                            <span className="text-border">|</span>
                            <span>{formatNumber(product?.cost_price || 0)} AFN</span>
                            <span className="text-border">|</span>
                            <span className="flex items-center gap-0.5 text-accent-foreground"><AlertTriangle size={10} />{item.reason}</span>
                          </div>
                        </div>
                        <span className="font-bold text-foreground text-sm whitespace-nowrap" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatNumber((Number(item.quantity) || 0) * (product?.cost_price || 0))} <span className="text-xs text-muted-foreground">AFN</span>
                        </span>
                        <button onClick={() => handleRemoveSrItem(index)} className="p-1.5 rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors opacity-0 group-hover:opacity-100"><Trash2 size={14} /></button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Summary Sidebar */}
          <div className="lg:col-span-1">
            <div className="glass-card-dark p-6 sticky top-24">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-10 h-10 rounded-xl bg-sidebar-accent flex items-center justify-center"><Truck size={18} /></div>
                <h2 className="text-lg font-bold">خلاصه برگشت</h2>
              </div>
              <div className="space-y-3.5 mb-6">
                <div className="flex justify-between items-center py-1">
                  <span className="text-sidebar-foreground/60 text-sm">تأمین‌کننده:</span>
                  <span className="font-medium text-sm">{srSupplierId ? getSupplierName(srSupplierId) : <span className="text-sidebar-foreground/40">-</span>}</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-sidebar-foreground/60 text-sm">تعداد اقلام:</span>
                  <span className="font-medium text-sm">{srItems.length} ردیف</span>
                </div>
                <div className="flex justify-between items-center py-1">
                  <span className="text-sidebar-foreground/60 text-sm">کل واحدها:</span>
                  <span className="font-medium text-sm">{srItems.reduce((s, i) => s + (Number(i.quantity) || 0), 0)} واحد</span>
                </div>
                <hr className="border-sidebar-border/50 my-1" />
                <div className="flex justify-between items-end pt-1">
                  <span className="text-sidebar-foreground/60 text-sm">ارزش کل برگشتی</span>
                  <div className="text-left">
                    <span className="text-2xl font-extrabold text-orange-400" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(srTotalAmount)}</span>
                    <span className="text-xs text-sidebar-foreground/50 mr-1">AFN</span>
                  </div>
                </div>
              </div>
              <button onClick={handleConfirmSupplierReturn} disabled={!srSupplierId || srItems.length === 0 || addSupplierReturnMutation.isPending} className="w-full py-3.5 rounded-2xl bg-sidebar-accent text-sidebar-foreground font-semibold flex items-center justify-center gap-2 hover:bg-sidebar-accent/80 transition-colors disabled:opacity-50 disabled:cursor-not-allowed">
                <Truck size={18} />
                {addSupplierReturnMutation.isPending ? 'در حال ثبت...' : 'تأیید برگشت به تأمین‌کننده'}
              </button>
              <p className="text-[11px] text-sidebar-foreground/40 text-center mt-3 leading-relaxed">
                با تأیید، موجودی کالاها به صورت خودکار از انبار کاهش خواهد یافت.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* === Supplier Return History === */}
      {activeTab === 'supplier-history' && (
        <div className="space-y-5">
          {/* KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-primary/10 flex items-center justify-center shrink-0"><Hash size={20} className="text-primary" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">تعداد برگشت‌ها</p>
                <p className="text-2xl font-extrabold text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(srTotalCount)} <span className="text-sm font-medium text-muted-foreground">مورد</span></p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-accent flex items-center justify-center shrink-0"><Layers size={20} className="text-accent-foreground" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">کل واحدهای برگشتی</p>
                <p className="text-2xl font-extrabold text-foreground" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(srTotalQty)} <span className="text-sm font-medium text-muted-foreground">واحد</span></p>
              </div>
            </div>
            <div className="glass-card p-5 flex items-center gap-4">
              <div className="w-11 h-11 rounded-2xl bg-destructive/10 flex items-center justify-center shrink-0"><TrendingDown size={20} className="text-destructive" /></div>
              <div>
                <p className="text-xs text-muted-foreground mb-0.5">ارزش کل برگشت‌ها</p>
                <p className="text-2xl font-extrabold text-destructive" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(srTotalValue)} <span className="text-sm font-medium text-muted-foreground">AFN</span></p>
              </div>
            </div>
          </div>

          {/* Filters + Table in one card */}
          <div className="glass-card p-6">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 mb-5">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary/10 flex items-center justify-center text-primary"><Truck size={18} /></div>
                <h2 className="text-lg font-bold text-foreground">تاریخچه برگشت به تأمین‌کننده</h2>
              </div>
              <div className="flex items-center gap-2">
                {hasSrActiveFilters && (
                  <button onClick={clearSrFilters} className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-destructive/10 text-destructive text-xs font-medium hover:bg-destructive/20 transition-colors">
                    <X size={14} />
                    پاک کردن فیلترها
                  </button>
                )}
                <span className="text-[11px] text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{filteredSupplierReturns.length} از {supplierReturns.length}</span>
              </div>
            </div>

            {/* Filter row */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 mb-6 p-4 rounded-2xl bg-muted/30 border border-border/30">
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">تأمین‌کننده</label>
                <Select value={srHistorySupplier} onValueChange={(v) => setSrHistorySupplier(v === '_all' ? '' : v)}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="همه" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_all">همه تأمین‌کنندگان</SelectItem>
                    {suppliers.map(s => (<SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">تاریخ</label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button variant="outline" className={cn("h-9 w-full justify-start text-right font-normal text-sm", !srHistoryDay && "text-muted-foreground")}>
                      <CalendarDays size={14} className="ml-2 shrink-0" />
                      {srHistoryDay ? formatPersianDate(srHistoryDay.toISOString().split('T')[0]) : 'همه'}
                      {srHistoryDay && (
                        <button onClick={(e) => { e.stopPropagation(); setSrHistoryDay(undefined); }} className="mr-auto"><X size={12} /></button>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0" align="start">
                    <AfghanCalendar selected={srHistoryDay} onSelect={(d) => setSrHistoryDay(d as Date)} />
                  </PopoverContent>
                </Popover>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">محصول</label>
                <Select value={srHistoryProduct} onValueChange={(v) => setSrHistoryProduct(v === '_all' ? '' : v)}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="همه" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_all">همه محصولات</SelectItem>
                    {srReturnedProductIds.map(id => (<SelectItem key={id} value={id}>{getProductName(id)}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-muted-foreground mb-1.5">دلیل</label>
                <Select value={srHistoryReason} onValueChange={(v) => setSrHistoryReason(v === '_all' ? '' : v)}>
                  <SelectTrigger className="h-9 text-sm"><SelectValue placeholder="همه" /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="_all">همه دلایل</SelectItem>
                    {RETURN_REASONS.map(r => (<SelectItem key={r} value={r}>{r}</SelectItem>))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {filteredSupplierReturns.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-16 h-16 rounded-3xl bg-muted/50 flex items-center justify-center mx-auto mb-4">
                  <Truck size={28} className="text-muted-foreground/50" />
                </div>
                <p className="text-muted-foreground font-medium">{hasSrActiveFilters ? 'نتیجه‌ای با این فیلترها یافت نشد' : 'هیچ برگشتی به تأمین‌کننده ثبت نشده است'}</p>
              </div>
            ) : (
              <div className="overflow-x-auto -mx-6">
                <table className="w-full min-w-[750px]">
                  <thead>
                    <tr className="border-b-2 border-border">
                      <th className="text-right py-3 px-6 font-semibold text-xs text-muted-foreground">#</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">تأمین‌کننده</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">تاریخ</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">دلیل</th>
                      <th className="text-right py-3 px-4 font-semibold text-xs text-muted-foreground">اقلام</th>
                      <th className="text-right py-3 px-6 font-semibold text-xs text-muted-foreground">ارزش کل</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredSupplierReturns.map((sr, index) => {
                      const srItemsList = sr.items as { productId: string; quantity: number; reason: string }[];
                      return (
                        <tr key={sr.id} className="border-b border-border/40 hover:bg-muted/30 transition-colors">
                          <td className="py-3.5 px-6 text-muted-foreground text-sm">{index + 1}</td>
                          <td className="py-3.5 px-4 font-semibold text-sm">{getSupplierName(sr.supplier_id)}</td>
                          <td className="py-3.5 px-4 text-muted-foreground text-sm">{formatPersianDate(sr.date)}</td>
                          <td className="py-3.5 px-4">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-accent text-accent-foreground text-xs font-medium">
                              <AlertTriangle size={11} />
                              {sr.reason || '-'}
                            </span>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex flex-wrap gap-1.5">
                              {srItemsList.map((item, idx) => (
                                <span key={idx} className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg bg-muted/60 text-xs font-medium">
                                  {getProductName(item.productId)} <span className="text-muted-foreground">×{item.quantity}</span>
                                </span>
                              ))}
                            </div>
                          </td>
                          <td className="py-3.5 px-6">
                            <span className="font-bold text-destructive text-sm" style={{ fontVariantNumeric: 'tabular-nums' }}>{formatNumber(sr.total_amount)}</span>
                            <span className="text-[11px] text-muted-foreground mr-1">AFN</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default Returns;
