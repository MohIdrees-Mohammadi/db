import { useState, useMemo } from 'react';
import { useExpenses, useAddExpense, useDeleteExpense } from '@/hooks/useExpenses';
import { formatNumber, formatPersianDate } from '@/lib/formatters';
import { AfghanDatePicker } from '@/components/AfghanDatePicker';
import { getMonth, getYear, addMonths, subMonths, startOfMonth } from 'date-fns-jalali';
import { 
  Plus, Trash2, DollarSign, Clock, Loader2, Calendar, 
  ChevronRight, ChevronLeft, List, LayoutGrid, Filter,
  TrendingDown, PieChart, Edit
} from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const expenseCategories = [
  'معاشات کارمندان',
  'برق و خدمات',
  'اجاره و کرایه',
  'متفرقه',
  'حمل و نقل',
  'تعمیرات',
];

const AFGHAN_MONTHS = [
  { value: 0, label: 'حمل' },
  { value: 1, label: 'ثور' },
  { value: 2, label: 'جوزا' },
  { value: 3, label: 'سرطان' },
  { value: 4, label: 'اسد' },
  { value: 5, label: 'سنبله' },
  { value: 6, label: 'میزان' },
  { value: 7, label: 'عقرب' },
  { value: 8, label: 'قوس' },
  { value: 9, label: 'جدی' },
  { value: 10, label: 'دلو' },
  { value: 11, label: 'حوت' },
];

type ViewMode = 'table' | 'ledger';

const Expenses = () => {
  const { data: expenses = [], isLoading } = useExpenses();
  const addExpenseMutation = useAddExpense();
  const deleteExpenseMutation = useDeleteExpense();
  
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  // Use current Shamsi month/year as initial values
  const [currentShamsiDate, setCurrentShamsiDate] = useState(new Date());
  const shamsiMonth = getMonth(currentShamsiDate);
  const shamsiYear = getYear(currentShamsiDate);
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [dayFilter, setDayFilter] = useState<string>('');
  
  const [newExpense, setNewExpense] = useState({
    category: '',
    description: '',
    amount: '' as number | '',
  });

  // Filter expenses by selected Shamsi month/year and category
  const filteredExpenses = useMemo(() => {
    return expenses.filter(expense => {
      const expenseDate = new Date(expense.date);
      const expShamsiMonth = getMonth(expenseDate);
      const expShamsiYear = getYear(expenseDate);
      const matchesMonth = expShamsiMonth === shamsiMonth;
      const matchesYear = expShamsiYear === shamsiYear;
      const matchesCategory = categoryFilter === 'all' || expense.category === categoryFilter;
      const matchesDay = !dayFilter || expense.date === dayFilter;
      return matchesMonth && matchesYear && matchesCategory && matchesDay;
    });
  }, [expenses, shamsiMonth, shamsiYear, categoryFilter, dayFilter]);

  // Get unique Shamsi years from expenses
  const availableYears = useMemo(() => {
    const years = new Set(expenses.map(e => getYear(new Date(e.date))));
    years.add(getYear(new Date()));
    return Array.from(years).sort((a, b) => b - a);
  }, [expenses]);

  // Calculate stats
  const today = new Date().toISOString().split('T')[0];
  const todayExpenses = expenses.filter(e => e.date === today);
  const todayTotal = todayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
  const monthTotal = filteredExpenses.reduce((sum, e) => sum + Number(e.amount), 0);

  // Group expenses by category for ledger view
  const expensesByCategory = useMemo(() => {
    const grouped: Record<string, { total: number; count: number; expenses: typeof filteredExpenses }> = {};
    
    filteredExpenses.forEach(expense => {
      if (!grouped[expense.category]) {
        grouped[expense.category] = { total: 0, count: 0, expenses: [] };
      }
      grouped[expense.category].total += Number(expense.amount);
      grouped[expense.category].count += 1;
      grouped[expense.category].expenses.push(expense);
    });
    
    return grouped;
  }, [filteredExpenses]);

  // Group expenses by date for ledger view
  const expensesByDate = useMemo(() => {
    const grouped: Record<string, typeof filteredExpenses> = {};
    
    filteredExpenses.forEach(expense => {
      if (!grouped[expense.date]) {
        grouped[expense.date] = [];
      }
      grouped[expense.date].push(expense);
    });
    
    // Sort by date descending
    return Object.entries(grouped).sort((a, b) => 
      new Date(b[0]).getTime() - new Date(a[0]).getTime()
    );
  }, [filteredExpenses]);

  const handleAddExpense = async () => {
    const amount = Number(newExpense.amount) || 0;
    if (!newExpense.category || !newExpense.description || amount <= 0) return;
    await addExpenseMutation.mutateAsync({
      category: newExpense.category,
      description: newExpense.description,
      amount,
      date: today,
    });
    setNewExpense({ category: '', description: '', amount: '' });
    setIsAddOpen(false);
  };

  const handleDeleteExpense = async (id: string) => {
    await deleteExpenseMutation.mutateAsync(id);
  };

  const goToPreviousMonth = () => {
    setCurrentShamsiDate(prev => subMonths(prev, 1));
  };

  const goToNextMonth = () => {
    setCurrentShamsiDate(prev => addMonths(prev, 1));
  };

  // Handle year change from dropdown
  const handleYearChange = (year: string) => {
    const targetYear = parseInt(year);
    const diff = targetYear - shamsiYear;
    if (diff !== 0) {
      setCurrentShamsiDate(prev => addMonths(prev, diff * 12));
    }
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      'معاشات کارمندان': 'bg-primary/10 text-primary border-primary/20',
      'برق و خدمات': 'bg-warning/10 text-warning border-warning/20',
      'اجاره و کرایه': 'bg-success/10 text-success border-success/20',
      'متفرقه': 'bg-muted text-muted-foreground border-border',
      'حمل و نقل': 'bg-accent/10 text-accent-foreground border-accent/20',
      'تعمیرات': 'bg-destructive/10 text-destructive border-destructive/20',
    };
    return colors[category] || 'bg-muted text-muted-foreground border-border';
  };

  const getCategoryIcon = (category: string) => {
    return <DollarSign size={14} />;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="space-y-6 lg:space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="page-title">مدیریت مصارف</h1>
          <p className="page-subtitle">ثبت و پیگیری هزینه‌های عملیاتی کسب‌وکار</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <button className="btn-enterprise-success flex items-center gap-2 self-start sm:self-auto">
              <Plus size={18} />
              ثبت هزینه جدید
            </button>
          </DialogTrigger>
          <DialogContent className="glass-card border-0 max-w-md mx-4">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold">ثبت هزینه جدید</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 mt-4">
              <div>
                <label className="block text-sm font-medium mb-2">دسته‌بندی هزینه</label>
                <select
                  value={newExpense.category}
                  onChange={(e) => setNewExpense({ ...newExpense, category: e.target.value })}
                  className="input-enterprise"
                >
                  <option value="">انتخاب کنید...</option>
                  {expenseCategories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">شرح هزینه</label>
                <input
                  type="text"
                  value={newExpense.description}
                  onChange={(e) => setNewExpense({ ...newExpense, description: e.target.value })}
                  className="input-enterprise"
                  placeholder="مثال: پرداخت کرایه ماه جاری"
                />
              </div>
              <div>
                <label className="block text-sm font-medium mb-2">مبلغ (AFN)</label>
                <input
                  type="number"
                  value={newExpense.amount}
                  onChange={(e) => setNewExpense({ ...newExpense, amount: e.target.value === "" ? "" : (parseInt(e.target.value) || 0) })}
                  placeholder="0"
                  className="input-enterprise"
                />
              </div>
              <button 
                onClick={handleAddExpense} 
                className="btn-enterprise-primary w-full"
                disabled={addExpenseMutation.isPending}
              >
                {addExpenseMutation.isPending ? 'در حال ذخیره...' : 'ذخیره هزینه'}
              </button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Month Navigation & Filters */}
      <div className="glass-card p-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          {/* Month Navigator */}
          <div className="flex items-center gap-3">
            <button 
              onClick={goToNextMonth}
              className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
            >
              <ChevronRight size={20} />
            </button>
            <div className="flex items-center gap-2 min-w-[180px] justify-center">
              <Calendar size={18} className="text-primary" />
              <span className="font-bold text-lg">
                {AFGHAN_MONTHS[shamsiMonth].label} {shamsiYear}
              </span>
            </div>
            <button 
              onClick={goToPreviousMonth}
              className="p-2 rounded-xl bg-muted hover:bg-muted/80 transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
          </div>

          {/* Filters */}
          <div className="flex flex-wrap items-center gap-3">
            {/* Year Select */}
            <Select value={shamsiYear.toString()} onValueChange={handleYearChange}>
              <SelectTrigger className="w-[100px] input-enterprise">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {availableYears.map(year => (
                  <SelectItem key={year} value={year.toString()}>{year}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Day Filter */}
              <AfghanDatePicker
                value={dayFilter}
                onChange={setDayFilter}
                placeholder="فیلتر روز"
                className="w-[160px]"
              />

            {/* Category Filter */}
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[150px] input-enterprise">
                <Filter size={14} className="ml-2" />
                <SelectValue placeholder="همه دسته‌ها" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه دسته‌ها</SelectItem>
                {expenseCategories.map(cat => (
                  <SelectItem key={cat} value={cat}>{cat}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* View Toggle */}
            <div className="flex items-center bg-muted rounded-xl p-1">
              <button
                onClick={() => setViewMode('table')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'table' ? 'bg-background shadow-sm' : ''}`}
              >
                <LayoutGrid size={18} />
              </button>
              <button
                onClick={() => setViewMode('ledger')}
                className={`p-2 rounded-lg transition-all ${viewMode === 'ledger' ? 'bg-background shadow-sm' : ''}`}
              >
                <List size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Stats Cards - Enhanced Typography */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-6">
        <div className="stat-card group hover:shadow-xl hover:shadow-primary/10 transition-all duration-300">
          <div className="flex items-start justify-between w-full">
            <div className="flex-1 min-w-0">
              <p className="stat-label mb-2">مصارف امروز</p>
              <div className="flex items-baseline gap-1.5">
                <span className="stat-value text-primary">{formatNumber(todayTotal)}</span>
                <span className="stat-unit">AFN</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center group-hover:scale-110 transition-transform">
              <DollarSign size={22} className="text-primary" />
            </div>
          </div>
        </div>

        <div className="stat-card group hover:shadow-xl hover:shadow-warning/10 transition-all duration-300">
          <div className="flex items-start justify-between w-full">
            <div className="flex-1 min-w-0">
              <p className="stat-label mb-2">
                مصارف {AFGHAN_MONTHS[shamsiMonth].label}
              </p>
              <div className="flex items-baseline gap-1.5">
                <span className="stat-value text-warning">{formatNumber(monthTotal)}</span>
                <span className="stat-unit">AFN</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-warning/20 to-warning/5 flex items-center justify-center group-hover:scale-110 transition-transform">
              <Clock size={22} className="text-warning" />
            </div>
          </div>
        </div>

        <div className="stat-card group hover:shadow-xl hover:shadow-success/10 transition-all duration-300">
          <div className="flex items-start justify-between w-full">
            <div className="flex-1 min-w-0">
              <p className="stat-label mb-2">تعداد تراکنش‌ها</p>
              <div className="flex items-baseline gap-1.5">
                <span className="stat-value text-success">{formatNumber(filteredExpenses.length)}</span>
                <span className="stat-unit">عدد</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-success/20 to-success/5 flex items-center justify-center group-hover:scale-110 transition-transform">
              <TrendingDown size={22} className="text-success" />
            </div>
          </div>
        </div>

        <div className="stat-card group hover:shadow-xl hover:shadow-accent/10 transition-all duration-300">
          <div className="flex items-start justify-between w-full">
            <div className="flex-1 min-w-0">
              <p className="stat-label mb-2">دسته‌بندی‌های فعال</p>
              <div className="flex items-baseline gap-1.5">
                <span className="stat-value text-accent-foreground">
                  {formatNumber(Object.keys(expensesByCategory).length)}
                </span>
                <span className="stat-unit">دسته</span>
              </div>
            </div>
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-accent/30 to-accent/10 flex items-center justify-center group-hover:scale-110 transition-transform">
              <PieChart size={22} className="text-accent-foreground" />
            </div>
          </div>
        </div>
      </div>

      {/* Category Summary Cards */}
      {viewMode === 'ledger' && Object.keys(expensesByCategory).length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          {Object.entries(expensesByCategory).map(([category, data]) => (
            <div 
              key={category}
              className={`glass-card p-3 cursor-pointer transition-all hover:scale-105 ${
                categoryFilter === category ? 'ring-2 ring-primary' : ''
              }`}
              onClick={() => setCategoryFilter(categoryFilter === category ? 'all' : category)}
            >
              <div className={`badge-enterprise border text-xs mb-2 ${getCategoryColor(category)}`}>
                {category}
              </div>
              <p className="font-bold text-lg">{formatNumber(data.total)} <span className="text-xs text-muted-foreground">AFN</span></p>
              <p className="text-xs text-muted-foreground">{data.count} تراکنش</p>
            </div>
          ))}
        </div>
      )}

      {/* Expenses Content */}
      <div className="glass-card p-4 lg:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 pb-4 border-b border-border/50">
          <div>
            <h2 className="section-title">
              {viewMode === 'table' ? 'تاریخچه مخارج' : 'دفتر کل مصارف'}
            </h2>
            <p className="text-xs text-muted-foreground mt-1">
              {filteredExpenses.length} رکورد ثبت شده
            </p>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gradient-to-r from-destructive/10 to-destructive/5 border border-destructive/20">
            <span className="text-xs text-muted-foreground">مجموع:</span>
            <span className="font-bold text-lg text-destructive tabular-nums tracking-tight">{formatNumber(monthTotal)}</span>
            <span className="text-xs text-muted-foreground">AFN</span>
          </div>
        </div>

        {viewMode === 'table' ? (
          /* Table View - Enhanced */
          <div className="overflow-x-auto -mx-4 lg:mx-0">
            <div className="min-w-[600px] px-4 lg:px-0">
              <table className="table-enterprise">
                <thead>
                  <tr>
                    <th className="w-28">تاریخ</th>
                    <th className="w-36">دسته‌بندی</th>
                    <th>شرح هزینه</th>
                    <th className="w-32 text-left">مبلغ</th>
                    <th className="w-20">عملیات</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredExpenses.map((expense) => (
                    <tr key={expense.id} className="hover:bg-muted/30 transition-colors group">
                      <td>
                        <span className="font-mono text-sm text-muted-foreground tabular-nums">{formatPersianDate(expense.date)}</span>
                      </td>
                      <td>
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border ${getCategoryColor(expense.category)}`}>
                          {getCategoryIcon(expense.category)}
                          {expense.category}
                        </span>
                      </td>
                      <td>
                        <div className="min-w-0">
                          <p className="font-medium text-foreground text-sm">{expense.description}</p>
                          <p className="text-[10px] text-muted-foreground/70 font-mono mt-0.5">ID: {expense.id.slice(0, 8).toUpperCase()}</p>
                        </div>
                      </td>
                      <td>
                        <div className="flex items-baseline gap-1 justify-start">
                          <span className="font-bold text-lg text-destructive tabular-nums tracking-tight">{formatNumber(Number(expense.amount))}</span>
                          <span className="text-[10px] text-muted-foreground">AFN</span>
                        </div>
                      </td>
                      <td>
                        <button
                          onClick={() => handleDeleteExpense(expense.id)}
                          disabled={deleteExpenseMutation.isPending}
                          className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors opacity-60 group-hover:opacity-100"
                        >
                          <Trash2 size={16} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          /* Ledger View */
          <div className="space-y-4">
            {expensesByDate.map(([date, dayExpenses]) => {
              const dayTotal = dayExpenses.reduce((sum, e) => sum + Number(e.amount), 0);
              return (
                <div key={date} className="border border-border rounded-xl overflow-hidden">
                  {/* Date Header */}
                  <div className="bg-muted/50 px-4 py-3 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center">
                        <Calendar size={18} className="text-primary" />
                      </div>
                      <div>
                        <p className="font-bold text-foreground">{formatPersianDate(date)}</p>
                        <p className="text-xs text-muted-foreground">{dayExpenses.length} تراکنش</p>
                      </div>
                    </div>
                    <div className="text-left">
                      <p className="font-bold text-lg text-destructive">{formatNumber(dayTotal)} AFN</p>
                      <p className="text-xs text-muted-foreground">مجموع روز</p>
                    </div>
                  </div>

                  {/* Day Transactions */}
                  <div className="divide-y divide-border">
                    {dayExpenses.map((expense, idx) => (
                      <div 
                        key={expense.id}
                        className="px-4 py-3 flex items-center justify-between hover:bg-muted/30 transition-colors"
                      >
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 rounded-full bg-muted flex items-center justify-center text-xs font-medium">
                            {idx + 1}
                          </span>
                          <div>
                            <p className="font-medium text-sm">{expense.description || '-'}</p>
                            <span className={`badge-enterprise border text-xs ${getCategoryColor(expense.category)}`}>
                              {expense.category}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-3">
                          <p className="font-bold text-destructive">
                            {formatNumber(Number(expense.amount))} <span className="text-xs">AFN</span>
                          </p>
                          <button
                            onClick={() => handleDeleteExpense(expense.id)}
                            disabled={deleteExpenseMutation.isPending}
                            className="p-1.5 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {filteredExpenses.length === 0 && (
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
              <DollarSign size={32} className="text-muted-foreground" />
            </div>
            <p className="text-muted-foreground text-lg">هیچ هزینه‌ای در این ماه ثبت نشده است</p>
            <p className="text-sm text-muted-foreground mt-1">
              برای ثبت هزینه جدید روی دکمه «ثبت هزینه جدید» کلیک کنید
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Expenses;
