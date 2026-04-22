import { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { formatNumber } from '@/lib/formatters';
import { useProducts } from '@/hooks/useProducts';
import { useCustomers } from '@/hooks/useCustomers';
import { useExpenses } from '@/hooks/useExpenses';
import { useSales } from '@/hooks/useSales';
import DashboardDrillDown from '@/components/DashboardDrillDown';
import {
  DollarSign, 
  AlertCircle, 
  Package, 
  Building2,
  TrendingUp,
  TrendingDown,
  ArrowUpRight
} from 'lucide-react';
import { 
  AreaChart, 
  Area, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import { subDays, format, parseISO, startOfDay, isWithinInterval } from 'date-fns';

type DateRange = '7d' | '30d';
type DrillDownType = 'revenue' | 'receivables' | 'installments' | 'warehouse' | null;

const Dashboard = () => {
  const navigate = useNavigate();
  const [dateRange, setDateRange] = useState<DateRange>('7d');
  const [drillDown, setDrillDown] = useState<DrillDownType>(null);
  
  const { data: products = [] } = useProducts();
  const { data: customers = [] } = useCustomers();
  const { data: expenses = [] } = useExpenses();
  const { data: sales = [] } = useSales();

  // Afghan month names for charts
  const afghanMonthNames = [
    'حمل', 'ثور', 'جوزا', 'سرطان', 'اسد', 'سنبله',
    'میزان', 'عقرب', 'قوس', 'جدی', 'دلو', 'حوت'
  ];

  const iranianMonths = [
    'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
    'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
  ];

  // Get Shamsi month index (0-11) from a Gregorian date
  const getShamsiMonth = (date: Date): number => {
    const persianMonth = date.toLocaleDateString('fa-IR', { month: 'long' });
    const cleanMonth = persianMonth.replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]);
    const idx = iranianMonths.findIndex(m => cleanMonth.includes(m));
    return idx >= 0 ? idx : 0;
  };

  // Get Shamsi year from a Gregorian date
  const getShamsiYear = (date: Date): number => {
    const persianYear = date.toLocaleDateString('fa-IR', { year: 'numeric' });
    return parseInt(persianYear.replace(/[۰-۹]/g, d => '0123456789'['۰۱۲۳۴۵۶۷۸۹'.indexOf(d)]));
  };

  // Filter data based on selected date range
  const filteredData = useMemo(() => {
    const now = new Date();
    
    if (dateRange === '7d') {
      const startDate = startOfDay(subDays(now, 7));
      const filteredSales = sales.filter(sale => {
        const saleDate = parseISO(sale.date);
        return isWithinInterval(saleDate, { start: startDate, end: now });
      });
      const filteredExpenses = expenses.filter(expense => {
        const expenseDate = parseISO(expense.date);
        return isWithinInterval(expenseDate, { start: startDate, end: now });
      });
      return { filteredSales, filteredExpenses, startDate, daysBack: 7 };
    } else {
      // Monthly: current Shamsi year
      const currentShamsiYear = getShamsiYear(now);
      const filteredSales = sales.filter(sale => {
        const saleDate = parseISO(sale.date);
        return getShamsiYear(saleDate) === currentShamsiYear;
      });
      const filteredExpenses = expenses.filter(expense => {
        const expenseDate = parseISO(expense.date);
        return getShamsiYear(expenseDate) === currentShamsiYear;
      });
      return { filteredSales, filteredExpenses, startDate: now, daysBack: 365 };
    }
  }, [sales, expenses, dateRange]);

  // Calculate stats based on filtered data
  const totalRevenue = filteredData.filteredSales.reduce((sum, sale) => sum + Number(sale.total_amount), 0);
  const totalDebt = sales.reduce((sum, sale) => sum + Number(sale.remaining_amount), 0);
  const lowStockCount = products.filter(p => p.quantity < 5).length;
  const totalAssetValue = products.reduce((sum, p) => sum + (p.quantity * Number(p.cost_price)), 0);
  const unsettledInvoices = filteredData.filteredSales.filter(s => Number(s.remaining_amount) > 0).length;

  // Generate chart data
  const revenueData = useMemo(() => {
    if (dateRange === '7d') {
      const data: { day: string; revenue: number; date: string }[] = [];
      for (let i = 6; i >= 0; i--) {
        const date = subDays(new Date(), i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayRevenue = filteredData.filteredSales
          .filter(sale => sale.date === dateStr)
          .reduce((sum, sale) => sum + Number(sale.total_amount), 0);
        data.push({
          day: format(date, 'EEEE').replace('Saturday', 'شنبه')
              .replace('Sunday', 'یکشنبه').replace('Monday', 'دوشنبه')
              .replace('Tuesday', 'سه‌شنبه').replace('Wednesday', 'چهارشنبه')
              .replace('Thursday', 'پنجشنبه').replace('Friday', 'جمعه'),
          revenue: dayRevenue,
          date: dateStr
        });
      }
      return data;
    } else {
      // Aggregate by Shamsi month
      const now = new Date();
      const currentShamsiMonth = getShamsiMonth(now);
      const data: { day: string; revenue: number; date: string }[] = [];
      
      // Build revenue per Shamsi month (0 to current month)
      const monthTotals: Record<number, number> = {};
      filteredData.filteredSales.forEach(sale => {
        const m = getShamsiMonth(parseISO(sale.date));
        monthTotals[m] = (monthTotals[m] || 0) + Number(sale.total_amount);
      });
      
      for (let m = 0; m <= currentShamsiMonth; m++) {
        data.push({
          day: afghanMonthNames[m],
          revenue: monthTotals[m] || 0,
          date: `month-${m}`
        });
      }
      return data;
    }
  }, [filteredData.filteredSales, dateRange]);

  // Generate sales count chart data
  const salesCountData = useMemo(() => {
    if (dateRange === '7d') {
      const data: { day: string; count: number; date: string }[] = [];
      for (let i = 6; i >= 0; i--) {
        const date = subDays(new Date(), i);
        const dateStr = format(date, 'yyyy-MM-dd');
        const dayCount = filteredData.filteredSales.filter(sale => sale.date === dateStr).length;
        data.push({
          day: format(date, 'EEEE').replace('Saturday', 'شنبه')
              .replace('Sunday', 'یکشنبه').replace('Monday', 'دوشنبه')
              .replace('Tuesday', 'سه‌شنبه').replace('Wednesday', 'چهارشنبه')
              .replace('Thursday', 'پنجشنبه').replace('Friday', 'جمعه'),
          count: dayCount,
          date: dateStr
        });
      }
      return data;
    } else {
      const now = new Date();
      const currentShamsiMonth = getShamsiMonth(now);
      const data: { day: string; count: number; date: string }[] = [];
      
      const monthCounts: Record<number, number> = {};
      filteredData.filteredSales.forEach(sale => {
        const m = getShamsiMonth(parseISO(sale.date));
        monthCounts[m] = (monthCounts[m] || 0) + 1;
      });
      
      for (let m = 0; m <= currentShamsiMonth; m++) {
        data.push({
          day: afghanMonthNames[m],
          count: monthCounts[m] || 0,
          date: `month-${m}`
        });
      }
      return data;
    }
  }, [filteredData.filteredSales, dateRange]);

  const statCards = [
    {
      label: dateRange === '7d' ? 'عواید هفتگی' : 'عواید ماهانه',
      value: totalRevenue > 0 ? formatNumber(totalRevenue) : '0',
      unit: 'AFN',
      icon: DollarSign,
      trend: '',
      trendUp: true,
      colorClass: 'icon-container-primary',
      cardClass: '',
      drillDownType: 'revenue' as DrillDownType,
    },
    {
      label: 'طلبات باقی',
      value: totalDebt > 0 ? formatNumber(totalDebt) : '0',
      unit: 'AFN',
      icon: AlertCircle,
      trend: '',
      trendUp: false,
      colorClass: 'icon-container-warning',
      cardClass: 'stat-card-warning',
      drillDownType: 'receivables' as DrillDownType,
    },
    {
      label: dateRange === '7d' ? 'فاکتورهای اقساطی (7 روز)' : 'فاکتورهای اقساطی (ماهانه)',
      value: unsettledInvoices.toString(),
      unit: '',
      icon: Package,
      trend: '',
      trendUp: true,
      colorClass: 'icon-container-success',
      cardClass: 'stat-card-success',
      drillDownType: 'installments' as DrillDownType,
    },
    {
      label: 'ارزش کل انبار',
      value: totalAssetValue > 0 ? formatNumber(totalAssetValue) : '0',
      unit: 'AFN',
      icon: Building2,
      trend: '',
      trendUp: true,
      colorClass: 'icon-container-primary',
      cardClass: '',
      drillDownType: 'warehouse' as DrillDownType,
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col gap-3 sm:gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="page-title">پیشخوان هوشمند</h1>
          <p className="page-subtitle">تحلیل لحظه‌ای وضعیت تجاری و موجودی انبارها</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <button 
            className={`text-xs sm:text-sm ${dateRange === '7d' ? 'tab-enterprise-active' : 'tab-enterprise-inactive'}`}
            onClick={() => setDateRange('7d')}
          >
            گزارش 7 روز
          </button>
          <button 
            className={`text-xs sm:text-sm ${dateRange === '30d' ? 'tab-enterprise-active' : 'tab-enterprise-inactive'}`}
            onClick={() => setDateRange('30d')}
          >
            گزارش ماهانه
          </button>
        </div>
      </div>

      {/* Stat Cards - Mobile optimized */}
      <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:gap-4 xl:grid-cols-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <div 
              key={index} 
              className={`stat-card ${stat.cardClass} cursor-pointer hover:scale-[1.02] active:scale-[0.98]`}
              style={{ animationDelay: `${index * 100}ms`, animation: `card-enter 0.5s ease-out ${index * 100}ms both` }}
              onClick={() => setDrillDown(stat.drillDownType)}
            >
              <div className="flex-1 min-w-0">
                <p className="kpi-label mb-1 sm:mb-2 text-[10px] sm:text-xs line-clamp-2">{stat.label}</p>
                <div className="flex items-baseline gap-1 flex-wrap">
                  <span className="kpi-value text-foreground text-lg sm:text-xl lg:text-2xl">{stat.value}</span>
                  {stat.unit && <span className="kpi-unit text-[10px] sm:text-xs">{stat.unit}</span>}
                </div>
                {stat.trend && (
                  <div className={`flex items-center gap-1 sm:gap-1.5 mt-2 sm:mt-3 ${stat.trendUp ? 'text-success' : 'text-destructive'}`}>
                    <div className={`p-0.5 sm:p-1 rounded-md ${stat.trendUp ? 'bg-success/15' : 'bg-destructive/15'}`}>
                      {stat.trendUp ? <TrendingUp size={10} className="sm:w-3 sm:h-3" /> : <TrendingDown size={10} className="sm:w-3 sm:h-3" />}
                    </div>
                    <span className="trend-indicator text-[10px] sm:text-xs">{stat.trend}</span>
                    <span className="text-[9px] sm:text-xs text-muted-foreground hidden sm:inline">از هفته قبل</span>
                  </div>
                )}
              </div>
              <div className={`icon-container ${stat.colorClass} hidden sm:flex`}>
                <Icon size={18} strokeWidth={2} className="sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts - Mobile optimized */}
      <div className="grid grid-cols-1 gap-4 lg:gap-5 xl:grid-cols-2">
        {/* Revenue Chart */}
        <div className="glass-card p-4 sm:p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="section-divider" />
              <h3 className="section-title text-foreground text-sm sm:text-base lg:text-lg truncate">
                روند تغییرات عواید
              </h3>
            </div>
            <button 
              className="btn-enterprise-ghost text-[10px] sm:text-xs gap-1 p-1.5 sm:p-2 flex-shrink-0"
              onClick={() => navigate('/reports')}
            >
              <span className="hidden sm:inline">مشاهده همه</span>
              <ArrowUpRight size={12} className="sm:w-[14px] sm:h-[14px]" />
            </button>
          </div>
          <div className="h-[200px] sm:h-[240px] lg:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={revenueData}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(239, 84%, 60%)" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="hsl(239, 84%, 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={9}
                  fontFamily="Vazirmatn"
                  fontWeight={600}
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                  interval={0}
                  tick={{ fontSize: 9 }}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={9}
                  fontFamily="Inter"
                  fontWeight={600}
                  tickFormatter={(v) => formatNumber(v)} 
                  tickLine={false}
                  axisLine={false}
                  dx={-4}
                  width={45}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontFamily: 'Inter',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 8px 24px -6px hsl(var(--foreground) / 0.12)'
                  }}
                  labelStyle={{ fontFamily: 'Vazirmatn', marginBottom: '6px', fontWeight: 700 }}
                  formatter={(value: number) => [formatNumber(value) + ' AFN', 'عواید']}
                />
                <Area 
                  type="monotone" 
                  dataKey="revenue" 
                  stroke="hsl(239, 84%, 60%)" 
                  strokeWidth={2}
                  fill="url(#revenueGradient)" 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Sales Count Chart */}
        <div className="glass-card p-4 sm:p-5 lg:p-6">
          <div className="flex items-center justify-between mb-4 sm:mb-6 gap-2">
            <div className="flex items-center gap-2 sm:gap-3 min-w-0">
              <div className="section-divider" style={{ background: 'linear-gradient(180deg, hsl(158, 84%, 42%) 0%, hsl(158, 84%, 52%) 100%)' }} />
              <h3 className="section-title text-foreground text-sm sm:text-base lg:text-lg truncate">
                {dateRange === '7d' ? 'حجم معاملات روزانه' : 'حجم معاملات ماهانه'}
              </h3>
            </div>
            <button 
              className="btn-enterprise-ghost text-[10px] sm:text-xs gap-1 p-1.5 sm:p-2 flex-shrink-0"
              onClick={() => navigate('/sales?tab=history')}
            >
              <span className="hidden sm:inline">مشاهده همه</span>
              <ArrowUpRight size={12} className="sm:w-[14px] sm:h-[14px]" />
            </button>
          </div>
          <div className="h-[200px] sm:h-[240px] lg:h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesCountData} barSize={dateRange === '7d' ? 20 : 28}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(158, 84%, 42%)" stopOpacity={1} />
                    <stop offset="100%" stopColor="hsl(158, 84%, 52%)" stopOpacity={0.8} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                <XAxis 
                  dataKey="day" 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={9}
                  fontFamily="Vazirmatn"
                  fontWeight={600}
                  tickLine={false}
                  axisLine={false}
                  dy={8}
                  interval={0}
                />
                <YAxis 
                  stroke="hsl(var(--muted-foreground))" 
                  fontSize={9}
                  fontFamily="Inter"
                  fontWeight={600}
                  tickLine={false}
                  axisLine={false}
                  dx={-4}
                  width={30}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--card))', 
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '12px',
                    fontFamily: 'Inter',
                    fontSize: '12px',
                    fontWeight: 600,
                    boxShadow: '0 8px 24px -6px hsl(var(--foreground) / 0.12)'
                  }}
                  labelStyle={{ fontFamily: 'Vazirmatn', marginBottom: '6px', fontWeight: 700 }}
                  formatter={(value: number) => [value, 'تعداد معاملات']}
                />
                <Bar 
                  dataKey="count" 
                  fill="url(#barGradient)" 
                  radius={[6, 6, 3, 3]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Low Stock Alert - Mobile optimized */}
      {lowStockCount > 0 && (
        <div className="glass-card p-4 sm:p-5 lg:p-6 border-r-4 border-r-warning animate-fade-in-up">
          <div className="flex items-start gap-3 sm:gap-4">
            <div className="icon-container icon-container-warning flex-shrink-0">
              <AlertCircle size={18} className="sm:w-5 sm:h-5 lg:w-6 lg:h-6" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="section-title text-foreground mb-1 text-sm sm:text-base">هشدار موجودی کم</h3>
              <p className="text-xs sm:text-sm text-muted-foreground">
                {lowStockCount} کالا در انبار موجودی کمتر از ۵ عدد دارند
              </p>
              <div className="mt-3 sm:mt-4 flex flex-wrap gap-1.5 sm:gap-2">
                {products.filter(p => p.quantity < 5).slice(0, 4).map(product => (
                  <span key={product.id} className="badge-warning text-[10px] sm:text-xs">
                    {product.name}
                    <span className="opacity-70 mr-1">({product.quantity})</span>
                  </span>
                ))}
                {products.filter(p => p.quantity < 5).length > 4 && (
                  <span className="badge-neutral text-[10px] sm:text-xs">
                    +{products.filter(p => p.quantity < 5).length - 4} دیگر
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Drill-Down Dialog */}
      <DashboardDrillDown
        type={drillDown}
        onClose={() => setDrillDown(null)}
        sales={sales}
        products={products}
        customers={customers}
        filteredSales={filteredData.filteredSales}
        dateRange={dateRange}
      />
    </div>
  );
};

export default Dashboard;
