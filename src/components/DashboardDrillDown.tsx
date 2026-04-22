import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  DollarSign,
  AlertCircle,
  Package,
  Building2,
  ArrowUpRight,
  User,
  Calendar,
  TrendingUp,
  Warehouse,
} from 'lucide-react';

type DrillDownType = 'revenue' | 'receivables' | 'installments' | 'warehouse' | null;

interface DrillDownProps {
  type: DrillDownType;
  onClose: () => void;
  sales: any[];
  products: any[];
  customers: any[];
  filteredSales: any[];
  dateRange: '7d' | '30d';
}

const DashboardDrillDown = ({
  type,
  onClose,
  sales,
  products,
  customers,
  filteredSales,
  dateRange,
}: DrillDownProps) => {
  const navigate = useNavigate();

  // Revenue breakdown
  const revenueData = useMemo(() => {
    if (type !== 'revenue') return null;
    const cashSales = filteredSales.filter(s => s.payment_type === 'cash');
    const installmentSales = filteredSales.filter(s => s.payment_type === 'installment');
    const totalRevenue = filteredSales.reduce((s, sale) => s + Number(sale.total_amount), 0);
    const totalPaid = filteredSales.reduce((s, sale) => s + Number(sale.paid_amount), 0);
    const totalDiscount = filteredSales.reduce((s, sale) => s + Number(sale.discount), 0);
    return {
      totalRevenue,
      totalPaid,
      totalDiscount,
      cashCount: cashSales.length,
      cashTotal: cashSales.reduce((s, sale) => s + Number(sale.total_amount), 0),
      installmentCount: installmentSales.length,
      installmentTotal: installmentSales.reduce((s, sale) => s + Number(sale.total_amount), 0),
      topSales: [...filteredSales].sort((a, b) => Number(b.total_amount) - Number(a.total_amount)).slice(0, 5),
    };
  }, [type, filteredSales]);

  // Receivables breakdown
  const receivablesData = useMemo(() => {
    if (type !== 'receivables') return null;
    const debtSales = sales.filter(s => Number(s.remaining_amount) > 0);
    const customerDebts: Record<string, { name: string; total: number; count: number }> = {};
    debtSales.forEach(sale => {
      if (sale.customer_id) {
        const customer = customers.find(c => c.id === sale.customer_id);
        const name = customer?.name || 'نامشخص';
        if (!customerDebts[sale.customer_id]) {
          customerDebts[sale.customer_id] = { name, total: 0, count: 0 };
        }
        customerDebts[sale.customer_id].total += Number(sale.remaining_amount);
        customerDebts[sale.customer_id].count += 1;
      }
    });
    const sorted = Object.entries(customerDebts)
      .map(([id, data]) => ({ id, ...data }))
      .sort((a, b) => b.total - a.total);
    return {
      totalReceivables: debtSales.reduce((s, sale) => s + Number(sale.remaining_amount), 0),
      totalInvoices: debtSales.length,
      debtors: sorted,
    };
  }, [type, sales, customers]);

  // Installment invoices
  const installmentData = useMemo(() => {
    if (type !== 'installments') return null;
    const unsettled = filteredSales.filter(s => Number(s.remaining_amount) > 0);
    return {
      invoices: unsettled.map(sale => {
        const customer = customers.find(c => c.id === sale.customer_id);
        return {
          id: sale.id,
          invoiceNumber: sale.invoice_number,
          customerName: customer?.name || 'مشتری نقدی',
          totalAmount: Number(sale.total_amount),
          paidAmount: Number(sale.paid_amount),
          remaining: Number(sale.remaining_amount),
          date: sale.date,
          paymentType: sale.payment_type,
        };
      }).sort((a, b) => b.remaining - a.remaining),
      totalRemaining: unsettled.reduce((s, sale) => s + Number(sale.remaining_amount), 0),
    };
  }, [type, filteredSales, customers]);

  // Warehouse value breakdown
  const warehouseData = useMemo(() => {
    if (type !== 'warehouse') return null;
    const categoryMap: Record<string, { name: string; totalValue: number; totalQty: number; count: number }> = {};
    products.forEach(p => {
      const catName = (p as any).categories?.name || 'بدون دسته‌بندی';
      const catId = p.category_id || 'none';
      if (!categoryMap[catId]) {
        categoryMap[catId] = { name: catName, totalValue: 0, totalQty: 0, count: 0 };
      }
      categoryMap[catId].totalValue += p.quantity * Number(p.cost_price);
      categoryMap[catId].totalQty += p.quantity;
      categoryMap[catId].count += 1;
    });
    const totalValue = products.reduce((s, p) => s + (p.quantity * Number(p.cost_price)), 0);
    const topProducts = [...products]
      .map(p => ({ ...p, assetValue: p.quantity * Number(p.cost_price) }))
      .sort((a, b) => b.assetValue - a.assetValue)
      .slice(0, 8);
    return {
      totalValue,
      totalProducts: products.length,
      totalQuantity: products.reduce((s, p) => s + p.quantity, 0),
      topProducts,
    };
  }, [type, products]);

  const getTitle = () => {
    switch (type) {
      case 'revenue': return dateRange === '7d' ? 'جزئیات عواید هفتگی' : 'جزئیات عواید ماهانه';
      case 'receivables': return 'جزئیات طلبات باقی';
      case 'installments': return dateRange === '7d' ? 'فاکتورهای ناتسویه (7 روز)' : 'فاکتورهای ناتسویه (ماهانه)';
      case 'warehouse': return 'جزئیات ارزش انبار';
      default: return '';
    }
  };

  const getIcon = () => {
    switch (type) {
      case 'revenue': return DollarSign;
      case 'receivables': return AlertCircle;
      case 'installments': return Package;
      case 'warehouse': return Building2;
      default: return DollarSign;
    }
  };

  const getNavTarget = () => {
    switch (type) {
      case 'revenue': return '/sales?tab=history';
      case 'receivables': return '/customers';
      case 'installments': return '/sales?tab=history';
      case 'warehouse': return '/inventory';
      default: return '/';
    }
  };

  const Icon = getIcon();

  return (
    <Dialog open={type !== null} onOpenChange={() => onClose()}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto p-0 gap-0 rounded-2xl">
        {/* Header */}
        <div className="sticky top-0 z-10 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-5 pb-4 border-b border-border/50">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-xl bg-primary/15">
                  <Icon size={20} className="text-primary" />
                </div>
                <DialogTitle className="text-base font-bold">{getTitle()}</DialogTitle>
              </div>
              <button
                onClick={() => { onClose(); navigate(getNavTarget()); }}
                className="flex items-center gap-1 text-xs text-primary hover:text-primary/80 transition-colors font-semibold"
              >
                مشاهده کامل
                <ArrowUpRight size={14} />
              </button>
            </div>
          </DialogHeader>
        </div>

        <div className="p-5 space-y-4">
          {/* Revenue Details */}
          {type === 'revenue' && revenueData && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="کل فروش" value={formatNumber(revenueData.totalRevenue)} unit="AFN" color="primary" />
                <MiniStat label="دریافت شده" value={formatNumber(revenueData.totalPaid)} unit="AFN" color="success" />
                <MiniStat label="تخفیفات" value={formatNumber(revenueData.totalDiscount)} unit="AFN" color="warning" />
                <MiniStat label="تعداد فاکتور" value={filteredSales.length.toString()} unit="" color="muted" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-border/60 p-3">
                  <p className="text-[10px] text-muted-foreground mb-1">فروش نقدی</p>
                  <p className="text-sm font-bold">{revenueData.cashCount} <span className="text-[10px] text-muted-foreground font-normal">فاکتور</span></p>
                  <p className="text-xs text-primary font-semibold mt-0.5">{formatNumber(revenueData.cashTotal)} AFN</p>
                </div>
                <div className="rounded-xl border border-border/60 p-3">
                  <p className="text-[10px] text-muted-foreground mb-1">فروش قسطی</p>
                  <p className="text-sm font-bold">{revenueData.installmentCount} <span className="text-[10px] text-muted-foreground font-normal">فاکتور</span></p>
                  <p className="text-xs text-primary font-semibold mt-0.5">{formatNumber(revenueData.installmentTotal)} AFN</p>
                </div>
              </div>
              {revenueData.topSales.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-foreground mb-2">بزرگترین فاکتورها</p>
                  <div className="space-y-1.5">
                    {revenueData.topSales.map((sale: any) => {
                      const customer = customers.find(c => c.id === sale.customer_id);
                      return (
                        <div key={sale.id} className="flex items-center justify-between py-2 px-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center gap-2 min-w-0">
                            <User size={12} className="text-muted-foreground flex-shrink-0" />
                            <span className="text-xs truncate">{customer?.name || 'مشتری نقدی'}</span>
                          </div>
                          <span className="text-xs font-bold text-primary flex-shrink-0">{formatNumber(Number(sale.total_amount))} AFN</span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}

          {/* Receivables Details */}
          {type === 'receivables' && receivablesData && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="کل مطالبات" value={formatNumber(receivablesData.totalReceivables)} unit="AFN" color="destructive" />
                <MiniStat label="فاکتورهای باز" value={receivablesData.totalInvoices.toString()} unit="" color="warning" />
              </div>
              {receivablesData.debtors.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-foreground mb-2">بدهکاران</p>
                  <div className="space-y-1.5">
                    {receivablesData.debtors.map(debtor => {
                      const pct = receivablesData.totalReceivables > 0
                        ? (debtor.total / receivablesData.totalReceivables) * 100
                        : 0;
                      return (
                        <div key={debtor.id} className="py-2.5 px-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center justify-between mb-1.5">
                            <div className="flex items-center gap-2 min-w-0">
                              <User size={12} className="text-destructive flex-shrink-0" />
                              <span className="text-xs font-semibold truncate">{debtor.name}</span>
                              <span className="text-[10px] text-muted-foreground">({debtor.count} فاکتور)</span>
                            </div>
                            <span className="text-xs font-bold text-destructive flex-shrink-0">{formatNumber(debtor.total)} AFN</span>
                          </div>
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-destructive/70 rounded-full transition-all"
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
              {receivablesData.debtors.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">
                  <AlertCircle size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">هیچ طلبات باقی وجود ندارد</p>
                </div>
              )}
            </>
          )}

          {/* Installment Invoices */}
          {type === 'installments' && installmentData && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <MiniStat label="تعداد فاکتور" value={installmentData.invoices.length.toString()} unit="" color="warning" />
                <MiniStat label="مجموع باقیمانده" value={formatNumber(installmentData.totalRemaining)} unit="AFN" color="destructive" />
              </div>
              {installmentData.invoices.length > 0 ? (
                <div className="space-y-1.5">
                  {installmentData.invoices.map(inv => (
                    <div key={inv.id} className="py-2.5 px-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-[10px] font-mono text-muted-foreground">#{inv.invoiceNumber}</span>
                          <span className="text-xs font-semibold truncate">{inv.customerName}</span>
                        </div>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded-md font-semibold ${
                          inv.paymentType === 'installment' ? 'bg-primary/10 text-primary' : 'bg-warning/10 text-warning'
                        }`}>
                          {inv.paymentType === 'installment' ? 'قسطی' : 'نقد'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <div className="flex items-center gap-1 text-muted-foreground">
                          <Calendar size={10} />
                          <span>{formatPersianDate(inv.date)}</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="text-muted-foreground">مانده:</span>
                          <span className="font-bold text-destructive">{formatNumber(inv.remaining)} AFN</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Package size={32} className="mx-auto mb-2 opacity-40" />
                  <p className="text-sm">تمام فاکتورها تسویه شده‌اند</p>
                </div>
              )}
            </>
          )}

          {/* Warehouse Value */}
          {type === 'warehouse' && warehouseData && (
            <>
              <div className="grid grid-cols-3 gap-3">
                <MiniStat label="ارزش کل" value={formatNumber(warehouseData.totalValue)} unit="AFN" color="primary" />
                <MiniStat label="تعداد اقلام" value={warehouseData.totalProducts.toString()} unit="" color="muted" />
                <MiniStat label="موجودی کل" value={formatNumber(warehouseData.totalQuantity)} unit="" color="success" />
              </div>
              {warehouseData.topProducts.length > 0 && (
                <div>
                  <p className="text-xs font-bold text-foreground mb-2">باارزش‌ترین اقلام</p>
                  <div className="space-y-1.5">
                    {warehouseData.topProducts.map((p: any) => {
                      const pct = warehouseData.totalValue > 0
                        ? (p.assetValue / warehouseData.totalValue) * 100
                        : 0;
                      return (
                        <div key={p.id} className="py-2.5 px-3 rounded-lg bg-muted/30 hover:bg-muted/50 transition-colors">
                          <div className="flex items-center justify-between mb-1">
                            <div className="flex items-center gap-2 min-w-0">
                              <Warehouse size={12} className="text-primary flex-shrink-0" />
                              <span className="text-xs font-semibold truncate">{p.name}</span>
                              <span className="text-[10px] text-muted-foreground">×{p.quantity}</span>
                            </div>
                            <span className="text-xs font-bold text-primary flex-shrink-0">{formatNumber(p.assetValue)} AFN</span>
                          </div>
                          <div className="w-full h-1.5 bg-muted rounded-full overflow-hidden">
                            <div
                              className="h-full bg-primary/60 rounded-full transition-all"
                              style={{ width: `${Math.min(pct, 100)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Mini stat card component
const MiniStat = ({ label, value, unit, color }: { label: string; value: string; unit: string; color: string }) => {
  const colorMap: Record<string, string> = {
    primary: 'text-primary',
    success: 'text-emerald-600',
    warning: 'text-amber-600',
    destructive: 'text-destructive',
    muted: 'text-foreground',
  };
  return (
    <div className="rounded-xl border border-border/60 p-3 text-center">
      <p className="text-[10px] text-muted-foreground mb-1">{label}</p>
      <p className={`text-sm font-bold ${colorMap[color] || 'text-foreground'}`}>
        {value} {unit && <span className="text-[10px] font-normal text-muted-foreground">{unit}</span>}
      </p>
    </div>
  );
};

export default DashboardDrillDown;
