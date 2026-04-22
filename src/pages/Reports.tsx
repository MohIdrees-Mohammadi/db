import { useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSales } from '@/hooks/useSales';
import { useExpenses } from '@/hooks/useExpenses';
import { useProducts } from '@/hooks/useProducts';
import { useCustomers } from '@/hooks/useCustomers';
import { useReturns } from '@/hooks/useReturns';
import { usePurchases } from '@/hooks/usePurchases';
import { useNeighborTransactions } from '@/hooks/useNeighbors';
import { useSupplierReturns } from '@/hooks/useSupplierReturns';
import { useEmployees, usePayroll } from '@/hooks/useHR';
import { useAllowedPages } from '@/hooks/useAllowedPages';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { AfghanCalendar } from '@/components/AfghanCalendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { 
  FileText, TrendingUp, TrendingDown, Loader2, CalendarIcon, Receipt, CreditCard,
  ArrowUpRight, ArrowDownLeft, ArrowDownRight, Wallet, Package, DollarSign, ShoppingCart,
  Users, BarChart3, PieChart as PieChartIcon, Printer, Store, ExternalLink, Search,
  Filter, X, Briefcase, Warehouse, ArrowLeftRight, Activity, Target, Layers
} from 'lucide-react';
import {
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, Legend, ComposedChart,
  RadialBarChart, RadialBar, Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis,
} from 'recharts';
import { format, subDays, subMonths, startOfDay, endOfDay, isWithinInterval, startOfWeek, startOfMonth } from 'date-fns';
import { useReactToPrint } from 'react-to-print';
import { FinancialReportPrint, FinancialReportData } from '@/components/FinancialReportPrint';

interface DateRange {
  from?: Date;
  to?: Date;
}

type DateRangeType = '7D' | '30D' | '90D' | '180D' | '1Y' | 'ALL' | 'CUSTOM';

const CHART_COLORS = {
  primary: 'hsl(239, 84%, 60%)',
  success: 'hsl(158, 84%, 42%)',
  danger: 'hsl(350, 89%, 55%)',
  warning: 'hsl(38, 95%, 52%)',
  muted: 'hsl(220, 10%, 46%)',
  violet: 'hsl(263, 70%, 58%)',
  cyan: 'hsl(190, 90%, 45%)',
  pink: 'hsl(330, 80%, 55%)',
};

const PIE_COLORS = ['#6366f1', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16'];

const Reports = () => {
  const navigate = useNavigate();
  const { hasPage } = useAllowedPages();
  const [dateRangeType, setDateRangeType] = useState<DateRangeType>('30D');
  const [activeTab, setActiveTab] = useState<'summary' | 'journal'>('summary');
  const [customDateRange, setCustomDateRange] = useState<DateRange | undefined>();
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const [journalTypeFilter, setJournalTypeFilter] = useState<'all' | 'sale' | 'expense' | 'return' | 'payroll'>('all');
  const [journalSearch, setJournalSearch] = useState('');
  
  const printRef = useRef<HTMLDivElement>(null);

  // Page access flags
  const showSales = hasPage('/sales');
  const showExpenses = hasPage('/expenses');
  const showReturns = hasPage('/returns');
  const showPurchases = hasPage('/purchases');
  const showCustomers = hasPage('/customers');
  const showNeighbors = hasPage('/accounts');
  const showHR = hasPage('/hr/employees') || hasPage('/hr/payroll');
  const showInventory = hasPage('/inventory');
  const showSuppliers = hasPage('/suppliers');
  
  const { data: sales = [], isLoading: salesLoading } = useSales();
  const { data: expenses = [], isLoading: expensesLoading } = useExpenses();
  const { data: products = [], isLoading: productsLoading } = useProducts();
  const { data: customers = [], isLoading: customersLoading } = useCustomers();
  const { data: returns = [], isLoading: returnsLoading } = useReturns();
  const { data: purchases = [], isLoading: purchasesLoading } = usePurchases();
  const { data: neighborTransactions = [], isLoading: neighborsLoading } = useNeighborTransactions();
  const { data: supplierReturns = [] } = useSupplierReturns();
  const { data: employees = [] } = useEmployees();
  const { data: payrollData = [] } = usePayroll();

  const isLoading = salesLoading || expensesLoading || productsLoading || customersLoading || returnsLoading || purchasesLoading || neighborsLoading;

  const navigateToDetails = (type: string) => {
    const params = new URLSearchParams();
    params.set('type', type);
    params.set('range', dateRangeType);
    if (dateRangeType === 'CUSTOM' && customDateRange?.from && customDateRange?.to) {
      params.set('from', format(customDateRange.from, 'yyyy-MM-dd'));
      params.set('to', format(customDateRange.to, 'yyyy-MM-dd'));
    }
    navigate(`/reports/details?${params.toString()}`);
  };

  const getDateFilter = (dateStr: string) => {
    const itemDate = new Date(dateStr);
    const now = new Date();
    switch (dateRangeType) {
      case '7D': return itemDate >= subDays(now, 7);
      case '30D': return itemDate >= subDays(now, 30);
      case '90D': return itemDate >= subDays(now, 90);
      case '180D': return itemDate >= subMonths(now, 6);
      case '1Y': return itemDate >= subMonths(now, 12);
      case 'CUSTOM':
        if (customDateRange?.from && customDateRange?.to) {
          return isWithinInterval(itemDate, { start: startOfDay(customDateRange.from), end: endOfDay(customDateRange.to) });
        }
        return true;
      case 'ALL': default: return true;
    }
  };

  const filteredSales = useMemo(() => sales.filter(s => getDateFilter(s.date)), [sales, dateRangeType, customDateRange]);
  const filteredExpenses = useMemo(() => expenses.filter(e => getDateFilter(e.date)), [expenses, dateRangeType, customDateRange]);
  const filteredReturns = useMemo(() => returns.filter(r => getDateFilter(r.date)), [returns, dateRangeType, customDateRange]);
  const filteredPurchases = useMemo(() => purchases.filter(p => getDateFilter(p.date)), [purchases, dateRangeType, customDateRange]);
  const filteredSupplierReturns = useMemo(() => supplierReturns.filter(sr => getDateFilter(sr.date)), [supplierReturns, dateRangeType, customDateRange]);
  const filteredPayroll = useMemo(() => payrollData.filter(p => getDateFilter(p.period_start)), [payrollData, dateRangeType, customDateRange]);

  // ═══════════════════════════════════════════════════════════════
  // FINANCIAL METRICS
  // ═══════════════════════════════════════════════════════════════
  const totalSales = filteredSales.reduce((sum, s) => sum + Number(s.total_amount), 0);
  const totalDiscount = filteredSales.reduce((sum, s) => sum + Number(s.discount), 0);
  const netSales = totalSales - totalDiscount;
  
  const totalCOGS = filteredSales.reduce((sum, sale) => {
    const items = Array.isArray(sale.items) ? sale.items : [];
    return sum + items.reduce((itemSum: number, item: any) => {
      const product = products.find(p => p.id === item.productId);
      return itemSum + (item.quantity * Number(product?.cost_price || 0));
    }, 0);
  }, 0);
  
  const totalExpenses = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const totalRefunds = filteredReturns.reduce((sum, r) => sum + Number(r.refund_amount), 0);
  const totalPurchases = filteredPurchases.reduce((sum, p) => sum + Number(p.total_amount), 0);
  const totalPurchasesPaid = filteredPurchases.reduce((sum, p) => sum + Number(p.paid_amount), 0);
  const totalSupplierReturns = filteredSupplierReturns.reduce((sum, sr) => sum + Number(sr.total_amount), 0);
  
  // HR Payroll
  const totalPayrollCost = filteredPayroll.reduce((sum, p) => sum + Number(p.net_salary), 0);
  const paidPayroll = filteredPayroll.filter(p => p.status === 'paid').reduce((sum, p) => sum + Number(p.net_salary), 0);
  const pendingPayroll = filteredPayroll.filter(p => p.status === 'pending').reduce((sum, p) => sum + Number(p.net_salary), 0);
  const activeEmployees = employees.filter(e => e.status === 'active').length;
  
  // Inventory
  const totalInventoryValue = products.reduce((sum, p) => sum + (Number(p.quantity) * Number(p.cost_price)), 0);
  const totalRetailValue = products.reduce((sum, p) => sum + (Number(p.quantity) * Number(p.sell_price)), 0);
  const lowStockCount = products.filter(p => p.quantity <= 5).length;
  const totalProductCount = products.length;
  
  // Profit
  const grossProfit = netSales - totalCOGS;
  const allOperatingExpenses = totalExpenses + totalPayrollCost;
  const netProfit = grossProfit - totalRefunds - allOperatingExpenses;
  const profitMargin = netSales > 0 ? ((netProfit / netSales) * 100) : 0;
  
  const totalReceivables = sales.reduce((sum, s) => sum + Number(s.remaining_amount), 0);
  const totalPayables = totalPurchases - totalPurchasesPaid;
  
  // Neighbors
  const activeNeighborTransactions = neighborTransactions.filter(t => t.status === 'active');
  const neighborLent = activeNeighborTransactions.filter(t => t.transaction_type === 'lent').reduce((sum, t) => sum + Number(t.total_value), 0);
  const neighborBorrowed = activeNeighborTransactions.filter(t => t.transaction_type === 'borrowed').reduce((sum, t) => sum + Number(t.total_value), 0);
  
  const salesCount = filteredSales.length;
  const expenseCount = filteredExpenses.length;

  // ═══════════════════════════════════════════════════════════════
  // CHART DATA
  // ═══════════════════════════════════════════════════════════════
  const revenueTrendData = useMemo(() => {
    const days = dateRangeType === '7D' ? 7 : dateRangeType === '30D' ? 30 : dateRangeType === '90D' ? 90 : 60;
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const displayDate = format(date, 'MM/dd');
      const daySales = filteredSales.filter(s => s.date === dateStr).reduce((sum, s) => sum + Number(s.total_amount), 0);
      const dayExpenses = filteredExpenses.filter(e => e.date === dateStr).reduce((sum, e) => sum + Number(e.amount), 0);
      data.push({ date: displayDate, fullDate: dateStr, revenue: daySales, expenses: dayExpenses, profit: daySales - dayExpenses });
    }
    return data;
  }, [filteredSales, filteredExpenses, dateRangeType]);

  const expenseBreakdownData = useMemo(() => {
    const categories: Record<string, number> = {};
    filteredExpenses.forEach(expense => {
      const category = expense.category || 'سایر';
      categories[category] = (categories[category] || 0) + Number(expense.amount);
    });
    return Object.entries(categories).map(([name, value]) => ({ name, value })).sort((a, b) => b.value - a.value).slice(0, 6);
  }, [filteredExpenses]);

  // Monthly revenue trend for longer periods
  const monthlyTrendData = useMemo(() => {
    const months = dateRangeType === '1Y' ? 12 : dateRangeType === '180D' ? 6 : dateRangeType === '90D' ? 3 : 6;
    const data = [];
    for (let i = months - 1; i >= 0; i--) {
      const monthStart = startOfMonth(subMonths(new Date(), i));
      const monthLabel = format(monthStart, 'yyyy/MM');
      const monthSales = sales.filter(s => {
        const d = new Date(s.date);
        return d.getMonth() === monthStart.getMonth() && d.getFullYear() === monthStart.getFullYear();
      }).reduce((sum, s) => sum + Number(s.total_amount), 0);
      const monthExpenses = expenses.filter(e => {
        const d = new Date(e.date);
        return d.getMonth() === monthStart.getMonth() && d.getFullYear() === monthStart.getFullYear();
      }).reduce((sum, e) => sum + Number(e.amount), 0);
      const monthPayroll = payrollData.filter(p => {
        const d = new Date(p.period_start);
        return d.getMonth() === monthStart.getMonth() && d.getFullYear() === monthStart.getFullYear();
      }).reduce((sum, p) => sum + Number(p.net_salary), 0);
      data.push({ month: monthLabel, sales: monthSales, expenses: monthExpenses, payroll: monthPayroll, profit: monthSales - monthExpenses - monthPayroll });
    }
    return data;
  }, [sales, expenses, payrollData, dateRangeType]);

  // Payment type distribution
  const paymentTypeData = useMemo(() => {
    const cash = filteredSales.filter(s => s.payment_type === 'cash').reduce((sum, s) => sum + Number(s.total_amount), 0);
    const credit = filteredSales.filter(s => s.payment_type !== 'cash').reduce((sum, s) => sum + Number(s.total_amount), 0);
    return [
      { name: 'نقدی', value: cash, color: CHART_COLORS.success },
      { name: 'قسط/نسیه', value: credit, color: CHART_COLORS.warning },
    ];
  }, [filteredSales]);

  // Cash flow waterfall data
  const cashFlowData = useMemo(() => [
    ...(showSales ? [{ name: 'فروش', value: netSales, fill: CHART_COLORS.success }] : []),
    ...(showPurchases ? [{ name: 'خرید', value: -totalPurchasesPaid, fill: CHART_COLORS.primary }] : []),
    ...(showExpenses ? [{ name: 'مصارف', value: -totalExpenses, fill: CHART_COLORS.danger }] : []),
    ...(showHR ? [{ name: 'حقوق', value: -paidPayroll, fill: CHART_COLORS.violet }] : []),
    ...(showReturns ? [{ name: 'برگشتی', value: -totalRefunds, fill: CHART_COLORS.warning }] : []),
    ...(showSuppliers ? [{ name: 'برگشت تأمین', value: totalSupplierReturns, fill: CHART_COLORS.cyan }] : []),
  ], [netSales, totalPurchasesPaid, totalExpenses, paidPayroll, totalRefunds, totalSupplierReturns, showSales, showPurchases, showExpenses, showHR, showReturns, showSuppliers]);

  // Financial health radar
  const healthRadarData = useMemo(() => {
    const allValues = [
      ...(showSales ? [netSales] : []),
      ...(showPurchases ? [totalPurchases] : []),
      ...(showExpenses ? [totalExpenses] : []),
      ...(showHR ? [totalPayrollCost] : []),
      ...(showCustomers ? [totalReceivables] : []),
      ...(showSuppliers ? [totalPayables] : []),
    ];
    const maxVal = Math.max(...allValues, 1);
    return [
      ...(showSales ? [{ metric: 'فروش', value: (netSales / maxVal) * 100, fullMark: 100 }] : []),
      ...(showPurchases ? [{ metric: 'خرید', value: (totalPurchases / maxVal) * 100, fullMark: 100 }] : []),
      ...(showExpenses ? [{ metric: 'مصارف', value: (totalExpenses / maxVal) * 100, fullMark: 100 }] : []),
      ...(showHR ? [{ metric: 'حقوق', value: (totalPayrollCost / maxVal) * 100, fullMark: 100 }] : []),
      ...(showCustomers ? [{ metric: 'طلبات', value: (totalReceivables / maxVal) * 100, fullMark: 100 }] : []),
      ...(showSuppliers ? [{ metric: 'بدهی', value: (totalPayables / maxVal) * 100, fullMark: 100 }] : []),
    ];
  }, [netSales, totalPurchases, totalExpenses, totalPayrollCost, totalReceivables, totalPayables, showSales, showPurchases, showExpenses, showHR, showCustomers, showSuppliers]);

  // Profit breakdown donut
  const profitBreakdownData = useMemo(() => [
    { name: 'COGS', value: totalCOGS },
    { name: 'مصارف روزانه', value: totalExpenses },
    { name: 'حقوق کارمندان', value: totalPayrollCost },
    { name: 'برگشتی‌ها', value: totalRefunds },
    { name: 'سود خالص', value: Math.max(0, netProfit) },
  ].filter(d => d.value > 0), [totalCOGS, totalExpenses, totalPayrollCost, totalRefunds, netProfit]);

  // Daily comparison
  const dailyComparisonData = useMemo(() => {
    const days = dateRangeType === '7D' ? 7 : 14;
    const data = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = subDays(new Date(), i);
      const dateStr = format(date, 'yyyy-MM-dd');
      const displayDate = format(date, 'MM/dd');
      const daySales = filteredSales.filter(s => s.date === dateStr).reduce((sum, s) => sum + Number(s.total_amount), 0);
      const dayExpenses = filteredExpenses.filter(e => e.date === dateStr).reduce((sum, e) => sum + Number(e.amount), 0);
      data.push({ date: displayDate, sales: daySales, expenses: dayExpenses });
    }
    return data;
  }, [filteredSales, filteredExpenses, dateRangeType]);

  // Journal entries (enriched with payroll)
  const journalEntries = useMemo(() => {
    const entries = [
      ...(showSales ? filteredSales.map(s => ({
        id: s.id, date: s.date, type: 'sale' as const,
        description: `فاکتور ${s.invoice_number}`,
        amount: Number(s.total_amount),
        status: s.payment_type === 'cash' ? 'نقدی' : 'قسط',
        isCredit: s.payment_type !== 'cash',
      })) : []),
      ...(showExpenses ? filteredExpenses.map(e => ({
        id: e.id, date: e.date, type: 'expense' as const,
        description: `${e.category}${e.description ? ` - ${e.description}` : ''}`,
        amount: Number(e.amount), status: 'پرداخت شده', isCredit: false,
      })) : []),
      ...(showReturns ? filteredReturns.map(r => ({
        id: r.id, date: r.date, type: 'return' as const,
        description: 'برگشت کالا',
        amount: Number(r.refund_amount), status: 'مسترد شده', isCredit: false,
      })) : []),
      ...(showHR ? filteredPayroll.map(p => ({
        id: p.id, date: p.period_start, type: 'payroll' as const,
        description: `حقوق - ${(p as any).employee?.full_name || 'کارمند'}`,
        amount: Number(p.net_salary),
        status: p.status === 'paid' ? 'پرداخت شده' : 'در انتظار',
        isCredit: false,
      })) : []),
    ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    return entries;
  }, [filteredSales, filteredExpenses, filteredReturns, filteredPayroll, showSales, showExpenses, showReturns, showHR]);

  const filteredJournalEntries = useMemo(() => {
    return journalEntries.filter(entry => {
      const matchesType = journalTypeFilter === 'all' || entry.type === journalTypeFilter;
      const matchesSearch = !journalSearch || entry.description.toLowerCase().includes(journalSearch.toLowerCase());
      return matchesType && matchesSearch;
    });
  }, [journalEntries, journalTypeFilter, journalSearch]);

  // Print
  const getDateRangeLabel = () => {
    const labels: Record<DateRangeType, string> = {
      '7D': '۷ روز گذشته', '30D': '۳۰ روز گذشته', '90D': '۳ ماه گذشته',
      '180D': '۶ ماه گذشته', '1Y': 'یک سال گذشته', 'ALL': 'کل دوره', 'CUSTOM': 'بازه دلخواه',
    };
    if (dateRangeType === 'CUSTOM' && customDateRange?.from && customDateRange?.to) {
      return `${format(customDateRange.from, 'yyyy/MM/dd')} - ${format(customDateRange.to, 'yyyy/MM/dd')}`;
    }
    return labels[dateRangeType];
  };

  const printData: FinancialReportData = useMemo(() => ({
    dateRange: getDateRangeLabel(),
    generatedAt: format(new Date(), 'yyyy/MM/dd HH:mm'),
    netSales, salesCount, totalCOGS, grossProfit, totalExpenses, totalRefunds, netProfit, profitMargin,
    totalReceivables, totalPayables, neighborLent, neighborBorrowed,
    salesDetails: filteredSales.map(s => ({
      date: s.date, invoiceNumber: s.invoice_number, customer: (s as any).customer?.name || '', amount: Number(s.total_amount), paymentType: s.payment_type,
    })),
    expenseDetails: filteredExpenses.map(e => ({
      date: e.date, category: e.category, description: e.description || '', amount: Number(e.amount),
    })),
    expenseBreakdown: expenseBreakdownData.map(e => ({
      category: e.name, amount: e.value, percentage: totalExpenses > 0 ? (e.value / totalExpenses) * 100 : 0,
    })),
  }), [dateRangeType, customDateRange, netSales, salesCount, totalCOGS, grossProfit, totalExpenses, totalRefunds, netProfit, profitMargin, totalReceivables, totalPayables, neighborLent, neighborBorrowed, filteredSales, filteredExpenses, expenseBreakdownData]);

  const handlePrint = useReactToPrint({ contentRef: printRef, documentTitle: `گزارش-مالی-${format(new Date(), 'yyyy-MM-dd')}` });

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-card border border-border rounded-xl p-3 shadow-lg">
          <p className="font-bold text-sm mb-2">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: <span className="font-inter font-bold">{formatNumber(entry.value)} AFN</span>
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="loading-spinner" />
      </div>
    );
  }

  const dateRangeButtons: { value: DateRangeType; label: string }[] = [
    { value: '7D', label: 'هفتگی' },
    { value: '30D', label: 'ماهانه' },
    { value: '90D', label: '۳ ماهه' },
    { value: '180D', label: '۶ ماهه' },
    { value: '1Y', label: 'سالانه' },
    { value: 'ALL', label: 'همه' },
  ];

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* ═══════════════════════════════════════ HEADER ═══════════════════════════════════════ */}
      <div className="flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          {/* Date Range Pills */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex flex-wrap bg-card border border-border rounded-2xl p-1.5 gap-1">
              {dateRangeButtons.map((range) => (
                <button
                  key={range.value}
                  onClick={() => setDateRangeType(range.value)}
                  className={cn(
                    "px-4 py-2 rounded-xl font-bold text-sm transition-all",
                    dateRangeType === range.value
                      ? 'bg-foreground text-background shadow-sm'
                      : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
                  )}
                >
                  {range.label}
                </button>
              ))}
            </div>
            
            <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant={dateRangeType === 'CUSTOM' ? 'default' : 'outline'}
                  className="gap-2 rounded-xl"
                  onClick={() => setDateRangeType('CUSTOM')}
                >
                  <CalendarIcon className="h-4 w-4" />
                  {customDateRange?.from && customDateRange?.to
                    ? `${format(customDateRange.from, 'MM/dd')} - ${format(customDateRange.to, 'MM/dd')}`
                    : 'بازه دلخواه'}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <AfghanCalendar
                  mode="range"
                  selected={customDateRange}
                  onSelect={(range: any) => {
                    setCustomDateRange(range);
                    if (range?.from && range?.to) setIsCalendarOpen(false);
                  }}
                  numberOfMonths={2}
                  className="pointer-events-auto"
                />
              </PopoverContent>
            </Popover>
          </div>
          
          <div className="flex items-center gap-3">
            <Button variant="outline" className="gap-2 rounded-xl" onClick={() => handlePrint()}>
              <Printer className="h-4 w-4" />
              چاپ گزارش
            </Button>
            
            <div className="flex bg-card border border-border rounded-2xl p-1.5 gap-1">
              <button
                onClick={() => setActiveTab('summary')}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                  activeTab === 'summary' ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <BarChart3 className="h-4 w-4" />
                خلاصه وضعیت
              </button>
              <button
                onClick={() => setActiveTab('journal')}
                className={cn(
                  "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold transition-all",
                  activeTab === 'journal' ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                <FileText className="h-4 w-4" />
                ژورنال
              </button>
            </div>
          </div>
        </div>
        
        {/* Period indicator */}
        <div className="flex items-center gap-2 text-sm text-muted-foreground">
          <Activity size={14} />
          <span>دوره گزارش: <strong className="text-foreground">{getDateRangeLabel()}</strong></span>
          <span className="text-border">|</span>
          <span>{journalEntries.length} تراکنش</span>
        </div>
      </div>

      {activeTab === 'summary' ? (
        <>
          {/* ═══════════════════════════════ TOP KPI CARDS ═══════════════════════════════ */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Net Sales */}
            {showSales && (
            <Card className="relative overflow-hidden border-t-4 border-t-success cursor-pointer hover:shadow-lg hover:shadow-success/10 transition-all group" onClick={() => navigateToDetails('net-sales')}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">خالص فروشات</p>
                    <p className="font-inter text-3xl font-black text-foreground mt-2 tabular-nums tracking-tight">
                      {formatNumber(netSales)}<span className="text-sm font-semibold text-muted-foreground mr-1">AFN</span>
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <TrendingUp className="h-3 w-3 text-success" />
                      <span className="text-xs text-success font-medium">{salesCount} فاکتور</span>
                      {totalDiscount > 0 && <span className="text-xs text-muted-foreground mr-2">تخفیف: {formatNumber(totalDiscount)}</span>}
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-success/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <ShoppingCart className="h-6 w-6 text-success" />
                  </div>
                </div>
                <ExternalLink className="absolute top-3 left-3 h-4 w-4 text-muted-foreground/50 group-hover:text-success transition-colors" />
              </CardContent>
            </Card>
            )}

            {/* Total Expenses + COGS + Payroll */}
            {showExpenses && (
            <Card className="relative overflow-hidden border-t-4 border-t-destructive cursor-pointer hover:shadow-lg hover:shadow-destructive/10 transition-all group" onClick={() => navigateToDetails('expenses')}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">مجموع هزینه‌ها</p>
                    <p className="font-inter text-3xl font-black text-destructive mt-2 tabular-nums tracking-tight">
                      {formatNumber(totalExpenses + totalCOGS + totalPayrollCost)}<span className="text-sm font-semibold text-muted-foreground mr-1">AFN</span>
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 mt-2 text-xs text-muted-foreground">
                      <span>COGS: {formatNumber(totalCOGS)}</span>
                      <span>•</span>
                      <span>مصارف: {formatNumber(totalExpenses)}</span>
                      {showHR && <><span>•</span><span>حقوق: {formatNumber(totalPayrollCost)}</span></>}
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-destructive/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <CreditCard className="h-6 w-6 text-destructive" />
                  </div>
                </div>
                <ExternalLink className="absolute top-3 left-3 h-4 w-4 text-muted-foreground/50 group-hover:text-destructive transition-colors" />
              </CardContent>
            </Card>
            )}

            {/* Net Profit - Hero */}
            {showSales && (
            <Card className="relative overflow-hidden bg-gradient-to-br from-slate-900 to-slate-800 border-0 text-white">
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">سود خالص عملیاتی</p>
                    <p className={cn("font-inter text-3xl font-black mt-2 tabular-nums tracking-tight", netProfit >= 0 ? "text-emerald-400" : "text-amber-400")}>
                      {netProfit < 0 && '-'}{formatNumber(Math.abs(netProfit))}<span className="text-sm font-semibold text-slate-400 mr-1">AFN</span>
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className={cn("text-xs px-2 py-0.5 rounded-full font-bold", netProfit >= 0 ? "bg-emerald-500/20 text-emerald-400" : "bg-amber-500/20 text-amber-400")}>
                        {profitMargin >= 0 ? '+' : ''}{profitMargin.toFixed(1)}% حاشیه سود
                      </span>
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-white/10 flex items-center justify-center">
                    <Wallet className="h-6 w-6 text-emerald-400" />
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {/* Receivables */}
            {showCustomers && (
            <Card className="relative overflow-hidden border-t-4 border-t-warning cursor-pointer hover:shadow-lg hover:shadow-warning/10 transition-all group" onClick={() => navigateToDetails('receivables')}>
              <CardContent className="p-5">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">طلبات باقی</p>
                    <p className="font-inter text-3xl font-black text-warning mt-2 tabular-nums tracking-tight">
                      {formatNumber(totalReceivables)}<span className="text-sm font-semibold text-muted-foreground mr-1">AFN</span>
                    </p>
                    <div className="flex items-center gap-1 mt-2">
                      <Users className="h-3 w-3 text-warning" />
                      <span className="text-xs text-warning font-medium">{customers.filter(c => c.debt > 0).length} مشتری بدهکار</span>
                    </div>
                  </div>
                  <div className="w-12 h-12 rounded-xl bg-warning/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                    <DollarSign className="h-6 w-6 text-warning" />
                  </div>
                </div>
                <ExternalLink className="absolute top-3 left-3 h-4 w-4 text-muted-foreground/50 group-hover:text-warning transition-colors" />
              </CardContent>
            </Card>
            )}
          </div>

          {/* ═══════════════════════════════ SECONDARY KPIs ═══════════════════════════════ */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              showSales && { label: 'سود ناخالص', value: grossProfit, icon: TrendingUp, color: 'text-success', bg: 'bg-success/10', onClick: () => navigateToDetails('gross-profit') },
              showReturns && { label: 'برگشتی مشتری', value: totalRefunds, icon: TrendingDown, color: 'text-destructive', bg: 'bg-destructive/10', onClick: () => navigateToDetails('returns') },
              showPurchases && { label: 'مجموع خریدها', value: totalPurchases, icon: Package, color: 'text-primary', bg: 'bg-primary/10', onClick: () => navigateToDetails('purchases') },
              showSuppliers && { label: 'بدهی تأمین‌کنندگان', value: totalPayables, icon: Receipt, color: 'text-warning', bg: 'bg-warning/10', onClick: () => navigateToDetails('payables') },
              showSuppliers && { label: 'برگشت به تأمین‌کننده', value: totalSupplierReturns, icon: ArrowLeftRight, color: 'text-cyan-500', bg: 'bg-cyan-500/10', onClick: undefined },
              showSales && { label: 'تخفیفات', value: totalDiscount, icon: Target, color: 'text-violet-500', bg: 'bg-violet-500/10', onClick: undefined },
            ].filter(Boolean).map((item: any, idx) => (
              <Card key={idx} className={cn("p-4 transition-all", item.onClick && "cursor-pointer hover:shadow-md group")} onClick={item.onClick}>
                <div className="flex items-center gap-3">
                  <div className={cn("w-10 h-10 rounded-xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform", item.bg)}>
                    <item.icon className={cn("h-5 w-5", item.color)} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-muted-foreground truncate">{item.label}</p>
                    <p className="font-inter text-base font-bold tabular-nums">{formatNumber(item.value)}</p>
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* ═══════════════════════════════ HR & INVENTORY ROW ═══════════════════════════════ */}
          {(showHR || showInventory) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* HR Summary */}
            {showHR && (
            <Card className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-violet-500/10 flex items-center justify-center">
                    <Briefcase className="h-5 w-5 text-violet-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">منابع بشری (HR)</h3>
                    <p className="text-xs text-muted-foreground">{activeEmployees} کارمند فعال</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">مجموع حقوق</p>
                    <p className="font-inter text-lg font-black tabular-nums">{formatNumber(totalPayrollCost)}</p>
                  </div>
                  <div className="bg-success/5 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">پرداخت شده</p>
                    <p className="font-inter text-lg font-black tabular-nums text-success">{formatNumber(paidPayroll)}</p>
                  </div>
                  <div className="bg-warning/5 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">در انتظار</p>
                    <p className="font-inter text-lg font-black tabular-nums text-warning">{formatNumber(pendingPayroll)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}

            {/* Inventory Summary */}
            {showInventory && (
            <Card className="overflow-hidden">
              <CardContent className="p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-xl bg-cyan-500/10 flex items-center justify-center">
                    <Warehouse className="h-5 w-5 text-cyan-500" />
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">موجودی انبار</h3>
                    <p className="text-xs text-muted-foreground">{totalProductCount} محصول{lowStockCount > 0 && <span className="text-destructive font-bold mr-2">• {lowStockCount} کم‌موجود</span>}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-muted/30 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">ارزش خرید</p>
                    <p className="font-inter text-lg font-black tabular-nums">{formatNumber(totalInventoryValue)}</p>
                  </div>
                  <div className="bg-primary/5 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">ارزش فروش</p>
                    <p className="font-inter text-lg font-black tabular-nums text-primary">{formatNumber(totalRetailValue)}</p>
                  </div>
                  <div className="bg-success/5 rounded-xl p-3 text-center">
                    <p className="text-xs text-muted-foreground mb-1">سود بالقوه</p>
                    <p className="font-inter text-lg font-black tabular-nums text-success">{formatNumber(totalRetailValue - totalInventoryValue)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
            )}
          </div>
          )}

          {showNeighbors && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="relative overflow-hidden border-r-4 border-r-success cursor-pointer hover:shadow-lg hover:shadow-success/10 transition-all group" onClick={() => navigateToDetails('neighbor-lent')}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-success/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ArrowUpRight className="h-7 w-7 text-success" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">امانات به همسایه‌ها</p>
                      <p className="font-inter text-2xl font-black text-success tabular-nums">{formatNumber(neighborLent)}<span className="text-sm font-semibold text-muted-foreground mr-1">AFN</span></p>
                      <p className="text-xs text-muted-foreground mt-1">{activeNeighborTransactions.filter(t => t.transaction_type === 'lent').length} تراکنش فعال</p>
                    </div>
                  </div>
                  <Store className="h-6 w-6 text-muted-foreground/30 group-hover:text-success/50 transition-colors" />
                </div>
                <ExternalLink className="absolute top-3 left-3 h-4 w-4 text-muted-foreground/50 group-hover:text-success transition-colors" />
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden border-r-4 border-r-primary cursor-pointer hover:shadow-lg hover:shadow-primary/10 transition-all group" onClick={() => navigateToDetails('neighbor-borrowed')}>
              <CardContent className="p-5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center group-hover:scale-110 transition-transform">
                      <ArrowDownLeft className="h-7 w-7 text-primary" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">قرضه‌ها از همسایه‌ها</p>
                      <p className="font-inter text-2xl font-black text-primary tabular-nums">{formatNumber(neighborBorrowed)}<span className="text-sm font-semibold text-muted-foreground mr-1">AFN</span></p>
                      <p className="text-xs text-muted-foreground mt-1">{activeNeighborTransactions.filter(t => t.transaction_type === 'borrowed').length} تراکنش فعال</p>
                    </div>
                  </div>
                  <Store className="h-6 w-6 text-muted-foreground/30 group-hover:text-primary/50 transition-colors" />
                </div>
                <ExternalLink className="absolute top-3 left-3 h-4 w-4 text-muted-foreground/50 group-hover:text-primary transition-colors" />
              </CardContent>
            </Card>
          </div>
          )}

          {/* ═══════════════════════════════ MAIN CHARTS ═══════════════════════════════ */}
          {showSales && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Revenue & Expense Trend */}
            <Card className="lg:col-span-2">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">روند درآمد و هزینه</h2>
                </div>
                <div className="h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <ComposedChart data={revenueTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor={CHART_COLORS.success} stopOpacity={0.3} />
                          <stop offset="100%" stopColor={CHART_COLORS.success} stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} tickFormatter={(v) => formatNumber(v)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontFamily: 'Vazirmatn', fontSize: 12 }} />
                      <Area type="monotone" dataKey="revenue" name="درآمد" stroke={CHART_COLORS.success} strokeWidth={2} fill="url(#revenueGradient)" />
                      <Line type="monotone" dataKey="expenses" name="هزینه" stroke={CHART_COLORS.danger} strokeWidth={2} dot={false} />
                    </ComposedChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Payment Type Distribution */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">نوع پرداخت</h2>
                </div>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={paymentTypeData} cx="50%" cy="50%" innerRadius={60} outerRadius={90} paddingAngle={5} dataKey="value">
                        {paymentTypeData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip content={<CustomTooltip />} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="flex justify-center gap-6 mt-4">
                  {paymentTypeData.map((entry, index) => (
                    <div key={index} className="flex items-center gap-2">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: entry.color }} />
                      <span className="text-sm">{entry.name}</span>
                      <span className="font-inter text-sm font-bold tabular-nums">{formatNumber(entry.value)}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
          )}

          {showSales && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Trend */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">روند ماهانه (فروش، هزینه، حقوق)</h2>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={monthlyTrendData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="month" stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} tickFormatter={(v) => formatNumber(v)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontFamily: 'Vazirmatn', fontSize: 12 }} />
                      <Bar dataKey="sales" name="فروش" fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" name="مصارف" fill={CHART_COLORS.danger} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="payroll" name="حقوق" fill={CHART_COLORS.violet} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Cash Flow Breakdown */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">جریان نقدینگی</h2>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={cashFlowData} layout="vertical" margin={{ top: 10, right: 20, left: 60, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" horizontal={false} />
                      <XAxis type="number" stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} tickFormatter={(v) => formatNumber(Math.abs(v))} />
                      <YAxis type="category" dataKey="name" stroke="hsl(var(--muted-foreground))" fontSize={12} fontFamily="Vazirmatn" tickLine={false} axisLine={false} width={55} />
                      <Tooltip formatter={(value: any) => [`${formatNumber(Math.abs(value))} AFN`, value >= 0 ? 'ورودی' : 'خروجی']} />
                      <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                        {cashFlowData.map((entry, index) => (
                          <Cell key={index} fill={entry.fill} />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
          )}
          {showSales && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Revenue Breakdown Donut */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">تفکیک درآمد و هزینه‌ها</h2>
                </div>
                {profitBreakdownData.length > 0 ? (
                  <div className="flex flex-col lg:flex-row items-center gap-6">
                    <div className="relative w-52 h-52 flex-shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={profitBreakdownData} cx="50%" cy="50%" innerRadius={55} outerRadius={85} paddingAngle={3} dataKey="value" stroke="none">
                            {profitBreakdownData.map((_, index) => (
                              <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xs text-muted-foreground">خالص فروش</span>
                        <span className="font-inter text-lg font-black text-foreground tabular-nums">{formatNumber(netSales)}</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-3">
                      {profitBreakdownData.map((item, index) => {
                        const total = profitBreakdownData.reduce((s, i) => s + i.value, 0);
                        const pct = total > 0 ? (item.value / total) * 100 : 0;
                        return (
                          <div key={index}>
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                                <span className="text-sm font-medium">{item.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-muted-foreground">{pct.toFixed(1)}%</span>
                                <span className="font-inter text-sm font-bold tabular-nums">{formatNumber(item.value)}</span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full overflow-hidden bg-muted/30">
                              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="h-56 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Layers className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>داده‌ای موجود نیست</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Financial Health Radar */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">سلامت مالی کسب‌وکار</h2>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="70%" data={healthRadarData}>
                      <PolarGrid stroke="hsl(var(--border))" />
                      <PolarAngleAxis dataKey="metric" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12, fontFamily: 'Vazirmatn' }} />
                      <PolarRadiusAxis tick={false} axisLine={false} />
                      <Radar name="وضعیت" dataKey="value" stroke={CHART_COLORS.primary} fill={CHART_COLORS.primary} fillOpacity={0.2} strokeWidth={2} />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>
          </div>
          )}

          {/* ═══════════════════════════════ BOTTOM CHARTS ═══════════════════════════════ */}
          {showSales && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Daily Sales vs Expenses */}
            <Card>
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">مقایسه روزانه فروش و هزینه</h2>
                </div>
                <div className="h-72">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={dailyComparisonData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                      <XAxis dataKey="date" stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} />
                      <YAxis stroke="hsl(var(--muted-foreground))" fontSize={11} fontFamily="Inter" tickLine={false} axisLine={false} tickFormatter={(v) => formatNumber(v)} />
                      <Tooltip content={<CustomTooltip />} />
                      <Legend wrapperStyle={{ fontFamily: 'Vazirmatn', fontSize: 12 }} />
                      <Bar dataKey="sales" name="فروش" fill={CHART_COLORS.success} radius={[4, 4, 0, 0]} />
                      <Bar dataKey="expenses" name="هزینه" fill={CHART_COLORS.danger} radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </CardContent>
            </Card>

            {/* Expense Breakdown Donut */}
            <Card className="overflow-hidden">
              <CardContent className="p-6">
                <div className="flex items-center gap-3 mb-6">
                  <div className="section-divider" />
                  <h2 className="text-lg font-bold">تفکیک مصارف روزانه</h2>
                </div>
                {expenseBreakdownData.length > 0 ? (
                  <div className="flex flex-col lg:flex-row items-center gap-6">
                    <div className="relative w-48 h-48 flex-shrink-0">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie data={expenseBreakdownData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value" stroke="none">
                            {expenseBreakdownData.map((_, index) => (
                              <Cell key={index} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip content={<CustomTooltip />} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="text-xs text-muted-foreground">مجموع</span>
                        <span className="font-inter text-lg font-black text-foreground tabular-nums">{formatNumber(totalExpenses)}</span>
                      </div>
                    </div>
                    <div className="flex-1 w-full space-y-3">
                      {expenseBreakdownData.map((item, index) => {
                        const total = expenseBreakdownData.reduce((s, i) => s + i.value, 0);
                        const pct = total > 0 ? (item.value / total) * 100 : 0;
                        return (
                          <div key={index}>
                            <div className="flex items-center justify-between mb-1.5">
                              <div className="flex items-center gap-2">
                                <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                                <span className="text-sm font-medium">{item.name}</span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold text-muted-foreground">{pct.toFixed(1)}%</span>
                                <span className="font-inter text-sm font-bold tabular-nums">{formatNumber(item.value)}</span>
                              </div>
                            </div>
                            <div className="h-2 rounded-full overflow-hidden bg-muted/30">
                              <div className="h-full rounded-full transition-all duration-500" style={{ width: `${pct}%`, backgroundColor: PIE_COLORS[index % PIE_COLORS.length] }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="h-56 flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <PieChartIcon className="h-12 w-12 mx-auto mb-3 opacity-30" />
                      <p>هیچ مصرفی ثبت نشده</p>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
          )}
        </>
      ) : (
        /* ═══════════════════════════════ JOURNAL VIEW ═══════════════════════════════ */
        <div className="space-y-5">
          <Card className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Filter size={18} className="text-primary" />
              <h3 className="font-bold text-foreground">فیلتر تراکنش‌ها</h3>
              {(journalTypeFilter !== 'all' || journalSearch) && (
                <button onClick={() => { setJournalTypeFilter('all'); setJournalSearch(''); }} className="mr-auto flex items-center gap-1 text-xs text-destructive hover:underline">
                  <X size={14} />پاک کردن فیلترها
                </button>
              )}
              <span className="text-xs text-muted-foreground mr-auto">{filteredJournalEntries.length} از {journalEntries.length} تراکنش</span>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 items-end">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">نوع تراکنش</label>
                <div className="flex flex-wrap bg-muted/50 rounded-xl p-1 gap-1">
                  {([
                    { value: 'all', label: 'همه' },
                    ...(showSales ? [{ value: 'sale' as const, label: 'فروش' }] : []),
                    ...(showExpenses ? [{ value: 'expense' as const, label: 'مصرف' }] : []),
                    ...(showReturns ? [{ value: 'return' as const, label: 'برگشت' }] : []),
                    ...(showHR ? [{ value: 'payroll' as const, label: 'حقوق' }] : []),
                  ] as const).map((opt) => (
                    <button
                      key={opt.value}
                      onClick={() => setJournalTypeFilter(opt.value)}
                      className={cn(
                        "px-4 py-1.5 rounded-lg text-sm font-medium transition-all",
                        journalTypeFilter === opt.value ? 'bg-foreground text-background shadow-sm' : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex-1 min-w-[200px]">
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">جستجو</label>
                <div className="relative">
                  <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input type="text" value={journalSearch} onChange={(e) => setJournalSearch(e.target.value)} placeholder="جستجو در شرح تراکنش..." className="input-enterprise pr-10 text-sm" />
                </div>
              </div>
            </div>
          </Card>

          <Card className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="table-enterprise">
                <thead>
                  <tr>
                    <th>تاریخ</th>
                    <th>نوع</th>
                    <th>شرح</th>
                    <th>وضعیت</th>
                    <th>مبلغ</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredJournalEntries.map((entry) => (
                    <tr key={entry.id}>
                      <td><span className="font-inter tabular-nums text-sm">{formatPersianDate(entry.date)}</span></td>
                      <td>
                        <div className="flex items-center gap-2">
                          {entry.type === 'sale' && <div className="icon-container-success w-8 h-8"><Receipt size={14} /></div>}
                          {entry.type === 'expense' && <div className="icon-container-danger w-8 h-8"><CreditCard size={14} /></div>}
                          {entry.type === 'return' && <div className="icon-container-warning w-8 h-8"><ArrowDownRight size={14} /></div>}
                          {entry.type === 'payroll' && <div className="w-8 h-8 rounded-lg bg-violet-500/10 flex items-center justify-center"><Briefcase size={14} className="text-violet-500" /></div>}
                          <span className="text-sm font-medium">
                            {entry.type === 'sale' ? 'فروش' : entry.type === 'expense' ? 'مصرف' : entry.type === 'return' ? 'برگشت' : 'حقوق'}
                          </span>
                        </div>
                      </td>
                      <td><span className="text-sm">{entry.description}</span></td>
                      <td>
                        <span className={cn(
                          "badge-enterprise",
                          entry.type === 'payroll' && entry.status === 'در انتظار' ? 'bg-warning/15 text-warning border-warning/25' :
                          entry.isCredit ? 'bg-warning/15 text-warning border-warning/25' : 'bg-success/15 text-success border-success/25'
                        )}>
                          {entry.status}
                        </span>
                      </td>
                      <td>
                        <div className="flex items-center gap-1">
                          {entry.type === 'sale' ? <ArrowUpRight size={16} className="text-success" /> : <ArrowDownRight size={16} className="text-destructive" />}
                          <span className={cn("font-inter text-base font-bold tabular-nums", entry.type === 'sale' ? 'text-success' : 'text-destructive')}>
                            {formatNumber(entry.amount)} AFN
                          </span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {filteredJournalEntries.length === 0 && (
              <div className="empty-state">
                <FileText size={48} className="mx-auto mb-4 opacity-50" />
                <p>{journalTypeFilter !== 'all' || journalSearch ? 'نتیجه‌ای با این فیلترها یافت نشد' : 'هیچ تراکنشی در این دوره وجود ندارد'}</p>
              </div>
            )}
          </Card>
        </div>
      )}

      <FinancialReportPrint ref={printRef} data={printData} />
    </div>
  );
};

export default Reports;
