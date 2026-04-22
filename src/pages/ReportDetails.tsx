import { useMemo } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { formatNumber, formatCurrency, formatPersianDate } from '@/lib/formatters';
import { useSales } from '@/hooks/useSales';
import { useExpenses } from '@/hooks/useExpenses';
import { useProducts } from '@/hooks/useProducts';
import { useCustomers } from '@/hooks/useCustomers';
import { useReturns } from '@/hooks/useReturns';
import { usePurchases } from '@/hooks/usePurchases';
import { useNeighborTransactions } from '@/hooks/useNeighbors';
import { 
  ArrowRight,
  ShoppingCart,
  CreditCard,
  Wallet,
  DollarSign,
  TrendingUp,
  TrendingDown,
  Package,
  Receipt,
  Store,
  ArrowUpRight,
  ArrowDownLeft,
  Loader2
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { subDays, isWithinInterval, startOfDay, endOfDay } from 'date-fns';

type ReportType = 
  | 'net-sales' 
  | 'expenses' 
  | 'net-profit' 
  | 'receivables'
  | 'gross-profit'
  | 'returns'
  | 'purchases'
  | 'payables'
  | 'neighbor-lent'
  | 'neighbor-borrowed';

const REPORT_CONFIG: Record<ReportType, {
  title: string;
  description: string;
  icon: any;
  colorClass: string;
  bgClass: string;
}> = {
  'net-sales': {
    title: 'جزئیات خالص فروشات',
    description: 'لیست تمام فاکتورهای فروش در بازه زمانی انتخاب شده',
    icon: ShoppingCart,
    colorClass: 'text-success',
    bgClass: 'bg-success/10',
  },
  'expenses': {
    title: 'جزئیات مجموع هزینه‌ها',
    description: 'لیست تمام مصارف و هزینه‌های ثبت شده',
    icon: CreditCard,
    colorClass: 'text-destructive',
    bgClass: 'bg-destructive/10',
  },
  'net-profit': {
    title: 'جزئیات سود خالص عملیاتی',
    description: 'محاسبه سود خالص از فروش منهای هزینه‌ها و برگشتی‌ها',
    icon: Wallet,
    colorClass: 'text-emerald-500',
    bgClass: 'bg-emerald-500/10',
  },
  'receivables': {
    title: 'جزئیات طلبات باقی',
    description: 'لیست مشتریان بدهکار و مبالغ باقیمانده',
    icon: DollarSign,
    colorClass: 'text-warning',
    bgClass: 'bg-warning/10',
  },
  'gross-profit': {
    title: 'جزئیات سود ناخالص',
    description: 'سود قبل از کسر هزینه‌های عملیاتی',
    icon: TrendingUp,
    colorClass: 'text-success',
    bgClass: 'bg-success/10',
  },
  'returns': {
    title: 'جزئیات برگشتی‌ها',
    description: 'لیست تمام کالاهای برگشتی و مبالغ مسترد',
    icon: TrendingDown,
    colorClass: 'text-destructive',
    bgClass: 'bg-destructive/10',
  },
  'purchases': {
    title: 'جزئیات مجموع خریدها',
    description: 'لیست تمام خریدها از تأمین‌کنندگان',
    icon: Package,
    colorClass: 'text-primary',
    bgClass: 'bg-primary/10',
  },
  'payables': {
    title: 'جزئیات بدهی تأمین‌کنندگان',
    description: 'مبالغ پرداخت نشده به تأمین‌کنندگان',
    icon: Receipt,
    colorClass: 'text-warning',
    bgClass: 'bg-warning/10',
  },
  'neighbor-lent': {
    title: 'امانات به همسایه‌ها',
    description: 'لیست کالاهای امانت داده شده به همسایه‌ها',
    icon: ArrowUpRight,
    colorClass: 'text-success',
    bgClass: 'bg-success/10',
  },
  'neighbor-borrowed': {
    title: 'قرضه‌ها از همسایه‌ها',
    description: 'لیست کالاهای قرضه گرفته شده از همسایه‌ها',
    icon: ArrowDownLeft,
    colorClass: 'text-primary',
    bgClass: 'bg-primary/10',
  },
};

const ReportDetails = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const type = (searchParams.get('type') || 'net-sales') as ReportType;
  const dateRange = searchParams.get('range') || '30D';
  const customFrom = searchParams.get('from');
  const customTo = searchParams.get('to');
  
  const { data: sales = [], isLoading: salesLoading } = useSales();
  const { data: expenses = [], isLoading: expensesLoading } = useExpenses();
  const { data: products = [] } = useProducts();
  const { data: customers = [], isLoading: customersLoading } = useCustomers();
  const { data: returns = [], isLoading: returnsLoading } = useReturns();
  const { data: purchases = [], isLoading: purchasesLoading } = usePurchases();
  const { data: neighborTransactions = [], isLoading: neighborsLoading } = useNeighborTransactions();

  const isLoading = salesLoading || expensesLoading || customersLoading || returnsLoading || purchasesLoading || neighborsLoading;

  // Date filter
  const getDateFilter = (dateStr: string) => {
    const itemDate = new Date(dateStr);
    const now = new Date();
    
    switch (dateRange) {
      case '7D':
        return itemDate >= subDays(now, 7);
      case '30D':
        return itemDate >= subDays(now, 30);
      case 'CUSTOM':
        if (customFrom && customTo) {
          return isWithinInterval(itemDate, {
            start: startOfDay(new Date(customFrom)),
            end: endOfDay(new Date(customTo))
          });
        }
        return true;
      case 'ALL':
      default:
        return true;
    }
  };

  const filteredSales = useMemo(() => sales.filter(s => getDateFilter(s.date)), [sales, dateRange, customFrom, customTo]);
  const filteredExpenses = useMemo(() => expenses.filter(e => getDateFilter(e.date)), [expenses, dateRange, customFrom, customTo]);
  const filteredReturns = useMemo(() => returns.filter(r => getDateFilter(r.date)), [returns, dateRange, customFrom, customTo]);
  const filteredPurchases = useMemo(() => purchases.filter(p => getDateFilter(p.date)), [purchases, dateRange, customFrom, customTo]);
  const activeNeighborTransactions = useMemo(() => 
    neighborTransactions.filter(t => t.status === 'active'), 
    [neighborTransactions]
  );

  const config = REPORT_CONFIG[type] || REPORT_CONFIG['net-sales'];
  const Icon = config.icon;

  // Calculate totals for summary card
  const getSummaryData = () => {
    switch (type) {
      case 'net-sales': {
        const total = filteredSales.reduce((sum, s) => sum + Number(s.total_amount) - Number(s.discount), 0);
        return { total, count: filteredSales.length };
      }
      case 'expenses': {
        const totalCOGS = filteredSales.reduce((sum, sale) => {
          const items = Array.isArray(sale.items) ? sale.items : [];
          return sum + items.reduce((itemSum: number, item: any) => {
            const product = products.find(p => p.id === item.productId);
            return itemSum + (item.quantity * Number(product?.cost_price || 0));
          }, 0);
        }, 0);
        const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
        return { total: totalExpenses + totalCOGS, count: filteredExpenses.length, cogs: totalCOGS, expenses: totalExpenses };
      }
      case 'gross-profit': {
        // Gross Profit = Net Sales - COGS
        const netSales = filteredSales.reduce((sum, s) => sum + Number(s.total_amount) - Number(s.discount), 0);
        const totalCOGS = filteredSales.reduce((sum, sale) => {
          const items = Array.isArray(sale.items) ? sale.items : [];
          return sum + items.reduce((itemSum: number, item: any) => {
            const product = products.find(p => p.id === item.productId);
            return itemSum + (item.quantity * Number(product?.cost_price || 0));
          }, 0);
        }, 0);
        const grossProfit = netSales - totalCOGS;
        return { total: grossProfit, count: filteredSales.length };
      }
      case 'net-profit': {
        // Net Profit = Gross Profit - Refunds - Operating Expenses
        const netSales = filteredSales.reduce((sum, s) => sum + Number(s.total_amount) - Number(s.discount), 0);
        const totalCOGS = filteredSales.reduce((sum, sale) => {
          const items = Array.isArray(sale.items) ? sale.items : [];
          return sum + items.reduce((itemSum: number, item: any) => {
            const product = products.find(p => p.id === item.productId);
            return itemSum + (item.quantity * Number(product?.cost_price || 0));
          }, 0);
        }, 0);
        const totalRefunds = filteredReturns.reduce((sum, r) => sum + Number(r.refund_amount), 0);
        const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
        const netProfit = (netSales - totalCOGS) - totalRefunds - totalExpenses;
        return { total: netProfit, count: filteredSales.length };
      }
      case 'receivables': {
        const total = customers.reduce((sum, c) => sum + Number(c.debt), 0);
        const count = customers.filter(c => c.debt > 0).length;
        return { total, count };
      }
      case 'returns': {
        const total = filteredReturns.reduce((sum, r) => sum + Number(r.refund_amount), 0);
        return { total, count: filteredReturns.length };
      }
      case 'purchases': {
        const total = filteredPurchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
        return { total, count: filteredPurchases.length };
      }
      case 'payables': {
        const total = filteredPurchases.reduce((sum, p) => sum + (Number(p.total_amount) - Number(p.paid_amount)), 0);
        const count = filteredPurchases.filter(p => Number(p.total_amount) - Number(p.paid_amount) > 0).length;
        return { total, count };
      }
      case 'neighbor-lent': {
        const lent = activeNeighborTransactions.filter(t => t.transaction_type === 'lent');
        const total = lent.reduce((sum, t) => sum + Number(t.total_value), 0);
        return { total, count: lent.length };
      }
      case 'neighbor-borrowed': {
        const borrowed = activeNeighborTransactions.filter(t => t.transaction_type === 'borrowed');
        const total = borrowed.reduce((sum, t) => sum + Number(t.total_value), 0);
        return { total, count: borrowed.length };
      }
      default:
        return { total: 0, count: 0 };
    }
  };

  const summaryData = getSummaryData();

  // Render table based on type
  const renderTable = () => {
    switch (type) {
      case 'net-sales':
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">شماره فاکتور</TableHead>
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">مشتری</TableHead>
                <TableHead className="text-center font-bold">نوع پرداخت</TableHead>
                <TableHead className="text-center font-bold">تخفیف</TableHead>
                <TableHead className="text-center font-bold">مبلغ کل</TableHead>
                <TableHead className="text-center font-bold">خالص</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.map((sale) => (
                <TableRow key={sale.id} className="hover:bg-muted/30">
                  <TableCell className="font-mono text-sm">{sale.invoice_number}</TableCell>
                  <TableCell>{formatPersianDate(sale.date)}</TableCell>
                  <TableCell>{sale.customer?.name || 'نقدی'}</TableCell>
                  <TableCell className="text-center">
                    <Badge variant={sale.payment_type === 'cash' ? 'default' : 'secondary'}>
                      {sale.payment_type === 'cash' ? 'نقدی' : 'نسیه'}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-center font-inter">{formatNumber(sale.discount)}</TableCell>
                  <TableCell className="text-center font-inter font-semibold">{formatNumber(sale.total_amount)}</TableCell>
                  <TableCell className="text-center font-inter font-bold text-success">
                    {formatNumber(Number(sale.total_amount) - Number(sale.discount))}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'expenses':
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">دسته‌بندی</TableHead>
                <TableHead className="text-right font-bold">توضیحات</TableHead>
                <TableHead className="text-center font-bold">مبلغ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredExpenses.map((expense) => (
                <TableRow key={expense.id} className="hover:bg-muted/30">
                  <TableCell>{formatPersianDate(expense.date)}</TableCell>
                  <TableCell>
                    <Badge variant="outline">{expense.category}</Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">{expense.description || '-'}</TableCell>
                  <TableCell className="text-center font-inter font-bold text-destructive">
                    {formatNumber(expense.amount)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'receivables':
        const debtors = customers.filter(c => c.debt > 0);
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">نام مشتری</TableHead>
                <TableHead className="text-right font-bold">شماره تماس</TableHead>
                <TableHead className="text-center font-bold">کل خرید</TableHead>
                <TableHead className="text-center font-bold">مبلغ بدهی</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {debtors.map((customer) => (
                <TableRow key={customer.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium">{customer.name}</TableCell>
                  <TableCell className="font-mono text-sm">{customer.phone || '-'}</TableCell>
                  <TableCell className="text-center font-inter">{formatNumber(customer.total_purchases)}</TableCell>
                  <TableCell className="text-center font-inter font-bold text-warning">
                    {formatNumber(customer.debt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      case 'returns':
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">فاکتور مرتبط</TableHead>
                <TableHead className="text-center font-bold">تعداد اقلام</TableHead>
                <TableHead className="text-center font-bold">مبلغ مسترد</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredReturns.map((ret) => {
                const items = Array.isArray(ret.items) ? ret.items : [];
                return (
                  <TableRow key={ret.id} className="hover:bg-muted/30">
                    <TableCell>{formatPersianDate(ret.date)}</TableCell>
                    <TableCell className="font-mono text-sm">{ret.sale_id ? 'دارد' : 'ندارد'}</TableCell>
                    <TableCell className="text-center">{items.length}</TableCell>
                    <TableCell className="text-center font-inter font-bold text-destructive">
                      {formatNumber(ret.refund_amount)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        );

      case 'purchases':
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">تأمین‌کننده</TableHead>
                <TableHead className="text-center font-bold">تعداد اقلام</TableHead>
                <TableHead className="text-center font-bold">مبلغ کل</TableHead>
                <TableHead className="text-center font-bold">پرداخت شده</TableHead>
                <TableHead className="text-center font-bold">باقیمانده</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredPurchases.map((purchase) => {
                const items = Array.isArray(purchase.items) ? purchase.items : [];
                const remaining = Number(purchase.total_amount) - Number(purchase.paid_amount);
                return (
                  <TableRow key={purchase.id} className="hover:bg-muted/30">
                    <TableCell>{formatPersianDate(purchase.date)}</TableCell>
                    <TableCell>{purchase.supplier?.name || '-'}</TableCell>
                    <TableCell className="text-center">{items.length}</TableCell>
                    <TableCell className="text-center font-inter font-semibold">{formatNumber(purchase.total_amount)}</TableCell>
                    <TableCell className="text-center font-inter text-success">{formatNumber(purchase.paid_amount)}</TableCell>
                    <TableCell className="text-center font-inter font-bold text-warning">
                      {remaining > 0 ? formatNumber(remaining) : '-'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        );

      case 'payables':
        const unpaidPurchases = filteredPurchases.filter(p => Number(p.total_amount) - Number(p.paid_amount) > 0);
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">تأمین‌کننده</TableHead>
                <TableHead className="text-center font-bold">مبلغ کل</TableHead>
                <TableHead className="text-center font-bold">پرداخت شده</TableHead>
                <TableHead className="text-center font-bold">باقیمانده</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {unpaidPurchases.map((purchase) => {
                const remaining = Number(purchase.total_amount) - Number(purchase.paid_amount);
                return (
                  <TableRow key={purchase.id} className="hover:bg-muted/30">
                    <TableCell>{formatPersianDate(purchase.date)}</TableCell>
                    <TableCell>{purchase.supplier?.name || '-'}</TableCell>
                    <TableCell className="text-center font-inter">{formatNumber(purchase.total_amount)}</TableCell>
                    <TableCell className="text-center font-inter text-success">{formatNumber(purchase.paid_amount)}</TableCell>
                    <TableCell className="text-center font-inter font-bold text-warning">
                      {formatNumber(remaining)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        );

      case 'gross-profit':
      case 'net-profit': {
        // For profit reports, show sales breakdown with profit calculations
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">شماره فاکتور</TableHead>
                <TableHead className="text-right font-bold">تاریخ</TableHead>
                <TableHead className="text-right font-bold">مشتری</TableHead>
                <TableHead className="text-center font-bold">فروش خالص</TableHead>
                <TableHead className="text-center font-bold">قیمت تمام شده</TableHead>
                <TableHead className="text-center font-bold">سود ناخالص</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredSales.map((sale) => {
                const items = Array.isArray(sale.items) ? sale.items : [];
                const cogs = items.reduce((itemSum: number, item: any) => {
                  const product = products.find(p => p.id === item.productId);
                  return itemSum + (item.quantity * Number(product?.cost_price || 0));
                }, 0);
                const netSale = Number(sale.total_amount) - Number(sale.discount);
                const profit = netSale - cogs;
                
                return (
                  <TableRow key={sale.id} className="hover:bg-muted/30">
                    <TableCell className="font-mono text-sm">{sale.invoice_number}</TableCell>
                    <TableCell>{formatPersianDate(sale.date)}</TableCell>
                    <TableCell>{sale.customer?.name || 'نقدی'}</TableCell>
                    <TableCell className="text-center font-inter">{formatNumber(netSale)}</TableCell>
                    <TableCell className="text-center font-inter text-muted-foreground">{formatNumber(cogs)}</TableCell>
                    <TableCell className={cn(
                      "text-center font-inter font-bold",
                      profit >= 0 ? "text-success" : "text-destructive"
                    )}>
                      {formatNumber(profit)}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        );
      }

      case 'neighbor-lent':
      case 'neighbor-borrowed':
        const transactionType = type === 'neighbor-lent' ? 'lent' : 'borrowed';
        const filtered = activeNeighborTransactions.filter(t => t.transaction_type === transactionType);
        return (
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right font-bold">همسایه</TableHead>
                <TableHead className="text-right font-bold">دکان</TableHead>
                <TableHead className="text-right font-bold">شرح کالا</TableHead>
                <TableHead className="text-center font-bold">تعداد</TableHead>
                <TableHead className="text-center font-bold">فی واحد</TableHead>
                <TableHead className="text-center font-bold">ارزش کل</TableHead>
                <TableHead className="text-center font-bold">تاریخ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((transaction) => (
                <TableRow key={transaction.id} className="hover:bg-muted/30">
                  <TableCell className="font-medium">{transaction.neighbor?.name || '-'}</TableCell>
                  <TableCell className="text-muted-foreground">{transaction.neighbor?.shop_name || '-'}</TableCell>
                  <TableCell>{transaction.item_description}</TableCell>
                  <TableCell className="text-center font-inter">{formatNumber(transaction.quantity)}</TableCell>
                  <TableCell className="text-center font-inter">{formatNumber(transaction.unit_price)}</TableCell>
                  <TableCell className={cn(
                    "text-center font-inter font-bold",
                    type === 'neighbor-lent' ? 'text-success' : 'text-primary'
                  )}>
                    {formatNumber(transaction.total_value)}
                  </TableCell>
                  <TableCell className="text-center">{formatPersianDate(transaction.date)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        );

      default:
        return <p className="text-center text-muted-foreground py-8">نوع گزارش نامعتبر است</p>;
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
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          size="icon"
          onClick={() => navigate('/reports')}
          className="rounded-xl"
        >
          <ArrowRight className="h-5 w-5" />
        </Button>
        <div>
          <h1 className="text-2xl font-bold text-foreground">{config.title}</h1>
          <p className="text-muted-foreground text-sm">{config.description}</p>
        </div>
      </div>

      {/* Summary Card */}
      <Card className={cn(
        "relative overflow-hidden border-r-4",
        type === 'net-sales' && "border-r-success",
        type === 'expenses' && "border-r-destructive",
        type === 'gross-profit' && "border-r-success",
        type === 'net-profit' && "border-r-emerald-500",
        type === 'receivables' && "border-r-warning",
        type === 'returns' && "border-r-destructive",
        type === 'purchases' && "border-r-primary",
        type === 'payables' && "border-r-warning",
        type === 'neighbor-lent' && "border-r-success",
        type === 'neighbor-borrowed' && "border-r-primary",
      )}>
        <CardContent className="p-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center", config.bgClass)}>
                <Icon className={cn("h-7 w-7", config.colorClass)} />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">مجموع</p>
                <p className={cn("font-inter text-4xl font-black tabular-nums", config.colorClass)}>
                  {formatNumber(summaryData.total)}
                  <span className="text-lg font-semibold text-muted-foreground mr-2">AFN</span>
                </p>
              </div>
            </div>
            <div className="text-left">
              <Badge variant="outline" className="text-sm px-3 py-1">
                {summaryData.count} مورد
              </Badge>
              <p className="text-xs text-muted-foreground mt-2">
                {dateRange === '7D' ? '۷ روز اخیر' : 
                 dateRange === '30D' ? '۳۰ روز اخیر' : 
                 dateRange === 'ALL' ? 'کل دوره' : 'بازه دلخواه'}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Data Table */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-lg">
            <Store className="h-5 w-5 text-primary" />
            جدول جزئیات
          </CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            {renderTable()}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default ReportDetails;
