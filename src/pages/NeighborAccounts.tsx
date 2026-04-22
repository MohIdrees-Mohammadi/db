import { useState, useMemo, useRef } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from '@/components/ui/alert-dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { 
  Plus, 
  UserPlus, 
  Printer, 
  ArrowDownLeft, 
  ArrowUpRight, 
  CheckCircle2,
  Store,
  Trash2,
  History,
  X,
  Search,
  Filter,
  CalendarDays,
  TrendingUp,
  TrendingDown,
  BarChart3
} from 'lucide-react';
import { formatNumber, formatCurrency, formatPersianDate } from '@/lib/formatters';
import { format } from 'date-fns';
import { useReactToPrint } from 'react-to-print';
import { NeighborAccountsPrint, NeighborAccountsReportData } from '@/components/NeighborAccountsPrint';
import { 
  useNeighbors, 
  useAddNeighbor, 
  useNeighborTransactions, 
  useAddNeighborTransaction,
  useSettleTransaction,
  useDeleteNeighborTransaction,
  NeighborTransaction
} from '@/hooks/useNeighbors';

const NeighborAccounts = () => {
  const [activeTab, setActiveTab] = useState<'lent' | 'borrowed'>('lent');
  const [isNeighborDialogOpen, setIsNeighborDialogOpen] = useState(false);
  const [isTransactionDialogOpen, setIsTransactionDialogOpen] = useState(false);
  const [transactionType, setTransactionType] = useState<'lent' | 'borrowed'>('lent');
  const [isHistoryDialogOpen, setIsHistoryDialogOpen] = useState(false);
  const [historyTypeFilter, setHistoryTypeFilter] = useState<'all' | 'lent' | 'borrowed'>('all');
  const [historyNeighborFilter, setHistoryNeighborFilter] = useState<string>('all');
  const [historySearch, setHistorySearch] = useState('');
  
  // Settlement confirmation
  const [settleConfirmOpen, setSettleConfirmOpen] = useState(false);
  const [transactionToSettle, setTransactionToSettle] = useState<string | null>(null);
  
  // Form states for new neighbor
  const [neighborName, setNeighborName] = useState('');
  const [neighborShop, setNeighborShop] = useState('');
  const [neighborPhone, setNeighborPhone] = useState('');
  
  // Form states for new transaction
  const [selectedNeighbor, setSelectedNeighbor] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [quantity, setQuantity] = useState('');
  const [unitPrice, setUnitPrice] = useState('');
  
  const { data: neighbors = [] } = useNeighbors();
  const { data: transactions = [] } = useNeighborTransactions();
  const addNeighbor = useAddNeighbor();
  const addTransaction = useAddNeighborTransaction();
  const settleTransaction = useSettleTransaction();
  const deleteTransaction = useDeleteNeighborTransaction();
  
  const printRef = useRef<HTMLDivElement>(null);

  // Calculate totals
  const totals = useMemo(() => {
    const activeTransactions = transactions.filter(t => t.status === 'active');
    const borrowed = activeTransactions
      .filter(t => t.transaction_type === 'borrowed')
      .reduce((sum, t) => sum + Number(t.total_value), 0);
    const lent = activeTransactions
      .filter(t => t.transaction_type === 'lent')
      .reduce((sum, t) => sum + Number(t.total_value), 0);
    return { borrowed, lent };
  }, [transactions]);

  // Prepare print data
  const printData: NeighborAccountsReportData = useMemo(() => {
    const activeTransactions = transactions.filter(t => t.status === 'active');
    
    return {
      generatedAt: format(new Date(), 'yyyy/MM/dd HH:mm'),
      totalBorrowed: totals.borrowed,
      totalLent: totals.lent,
      netBalance: totals.lent - totals.borrowed,
      lentTransactions: activeTransactions
        .filter(t => t.transaction_type === 'lent')
        .map(t => ({
          neighborName: t.neighbor?.name || '',
          shopName: t.neighbor?.shop_name || null,
          itemDescription: t.item_description,
          quantity: t.quantity,
          unitPrice: Number(t.unit_price),
          totalValue: Number(t.total_value),
          date: t.date,
        })),
      borrowedTransactions: activeTransactions
        .filter(t => t.transaction_type === 'borrowed')
        .map(t => ({
          neighborName: t.neighbor?.name || '',
          shopName: t.neighbor?.shop_name || null,
          itemDescription: t.item_description,
          quantity: t.quantity,
          unitPrice: Number(t.unit_price),
          totalValue: Number(t.total_value),
          date: t.date,
        })),
    };
  }, [transactions, totals]);

  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: `حساب-همسایه‌ها-${format(new Date(), 'yyyy-MM-dd')}`,
  });

  // Filter transactions by tab (active only)
  const filteredTransactions = useMemo(() => {
    return transactions.filter(t => 
      t.transaction_type === activeTab && t.status === 'active'
    );
  }, [transactions, activeTab]);

  // Get settled transactions for history
  const settledTransactions = useMemo(() => {
    return transactions.filter(t => t.status === 'settled')
      .sort((a, b) => new Date(b.settled_at || b.updated_at).getTime() - new Date(a.settled_at || a.updated_at).getTime());
  }, [transactions]);

  // Filtered settled transactions for history dialog
  const filteredSettledTransactions = useMemo(() => {
    return settledTransactions.filter(t => {
      if (historyTypeFilter !== 'all' && t.transaction_type !== historyTypeFilter) return false;
      if (historyNeighborFilter !== 'all' && t.neighbor_id !== historyNeighborFilter) return false;
      if (historySearch && !t.item_description.toLowerCase().includes(historySearch.toLowerCase()) 
          && !t.neighbor?.name?.toLowerCase().includes(historySearch.toLowerCase())) return false;
      return true;
    });
  }, [settledTransactions, historyTypeFilter, historyNeighborFilter, historySearch]);

  // Settlement summary stats
  const settlementStats = useMemo(() => {
    const lentSettled = settledTransactions.filter(t => t.transaction_type === 'lent');
    const borrowedSettled = settledTransactions.filter(t => t.transaction_type === 'borrowed');
    return {
      totalCount: settledTransactions.length,
      lentCount: lentSettled.length,
      borrowedCount: borrowedSettled.length,
      lentTotal: lentSettled.reduce((s, t) => s + Number(t.total_value), 0),
      borrowedTotal: borrowedSettled.reduce((s, t) => s + Number(t.total_value), 0),
    };
  }, [settledTransactions]);

  // Unique neighbors in settled transactions
  const settledNeighborsList = useMemo(() => {
    const map = new Map<string, string>();
    settledTransactions.forEach(t => {
      if (t.neighbor?.name) map.set(t.neighbor_id, t.neighbor.name + (t.neighbor.shop_name ? ` (${t.neighbor.shop_name})` : ''));
    });
    return Array.from(map.entries());
  }, [settledTransactions]);

  // Check if transaction is overdue (>24 hours)
  const isOverdue = (createdAt: string) => {
    const created = new Date(createdAt);
    const now = new Date();
    const hoursDiff = (now.getTime() - created.getTime()) / (1000 * 60 * 60);
    return hoursDiff > 24;
  };

  const handleAddNeighbor = () => {
    if (!neighborName.trim()) return;
    addNeighbor.mutate({
      name: neighborName,
      shop_name: neighborShop || null,
      phone: neighborPhone || null,
    }, {
      onSuccess: () => {
        setNeighborName('');
        setNeighborShop('');
        setNeighborPhone('');
        setIsNeighborDialogOpen(false);
      }
    });
  };

  const openTransactionDialog = (type: 'lent' | 'borrowed') => {
    setTransactionType(type);
    setIsTransactionDialogOpen(true);
  };

  const handleAddTransaction = () => {
    const qty = parseInt(quantity) || 1;
    const price = parseFloat(unitPrice) || 0;
    if (!selectedNeighbor || !itemDescription.trim() || !unitPrice) return;
    addTransaction.mutate({
      neighbor_id: selectedNeighbor,
      transaction_type: transactionType,
      item_description: itemDescription,
      quantity: qty,
      unit_price: price,
    }, {
      onSuccess: () => {
        setSelectedNeighbor('');
        setItemDescription('');
        setQuantity('');
        setUnitPrice('');
        setIsTransactionDialogOpen(false);
        // Switch to the relevant tab
        setActiveTab(transactionType);
      }
    });
  };

  const handleSettleClick = (transactionId: string) => {
    setTransactionToSettle(transactionId);
    setSettleConfirmOpen(true);
  };

  const confirmSettle = () => {
    if (transactionToSettle) {
      settleTransaction.mutate(transactionToSettle);
    }
    setSettleConfirmOpen(false);
    setTransactionToSettle(null);
  };

  const handlePrintHistory = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const content = `
      <!DOCTYPE html>
      <html dir="rtl" lang="fa">
      <head>
        <meta charset="UTF-8">
        <title>تاریخچه تراکنش‌های تصفیه شده</title>
        <style>
          body { font-family: Vazirmatn, system-ui, sans-serif; padding: 20px; }
          h1 { text-align: center; margin-bottom: 20px; }
          table { width: 100%; border-collapse: collapse; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: right; }
          th { background-color: #f5f5f5; }
          .borrowed { color: #4F46E5; }
          .lent { color: #10B981; }
          @media print { body { print-color-adjust: exact; -webkit-print-color-adjust: exact; } }
        </style>
      </head>
      <body>
        <h1>تاریخچه تراکنش‌های تصفیه شده</h1>
        <table>
          <thead>
            <tr>
              <th>نوع</th>
              <th>طرف معامله</th>
              <th>شرح کالا</th>
              <th>تعداد</th>
              <th>ارزش کل</th>
              <th>تاریخ تصفیه</th>
            </tr>
          </thead>
          <tbody>
            ${settledTransactions.map(t => `
              <tr>
                <td class="${t.transaction_type}">${t.transaction_type === 'lent' ? 'امانت به همسایه' : 'قرضه از همسایه'}</td>
                <td>${t.neighbor?.name || '-'} ${t.neighbor?.shop_name ? `(${t.neighbor.shop_name})` : ''}</td>
                <td>${t.item_description}</td>
                <td>${t.quantity}</td>
                <td>AFN ${Number(t.total_value).toLocaleString()}</td>
                <td>${t.settled_at ? formatPersianDate(t.settled_at) : '-'}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
        <script>window.onload = () => { window.print(); }</script>
      </body>
      </html>
    `;
    printWindow.document.write(content);
    printWindow.document.close();
  };

  const TransactionRow = ({ transaction }: { transaction: NeighborTransaction }) => (
    <TableRow className="hover:bg-muted/30">
      <TableCell className="text-right font-medium">
        <div className="flex items-center gap-2 justify-end">
          <div>
            <p>{transaction.neighbor?.name}</p>
            {transaction.neighbor?.shop_name && (
              <p className="text-xs text-muted-foreground">{transaction.neighbor.shop_name}</p>
            )}
          </div>
          <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center">
            <Store className="h-4 w-4 text-primary" />
          </div>
        </div>
      </TableCell>
      <TableCell className="text-right">{transaction.item_description}</TableCell>
      <TableCell className="text-center">{formatNumber(transaction.quantity)}</TableCell>
      <TableCell className="text-center">{formatCurrency(transaction.unit_price)}</TableCell>
      <TableCell className="text-center font-semibold">
        {formatCurrency(transaction.total_value)}
      </TableCell>
      <TableCell className="text-center">{formatPersianDate(transaction.date)}</TableCell>
      <TableCell className="text-center">
        <div className="flex items-center justify-center gap-2">
          {isOverdue(transaction.created_at) && (
            <span className="w-2 h-2 bg-warning rounded-full animate-pulse" />
          )}
          <Badge variant="outline" className="bg-warning/10 text-warning border-warning/30">
            فعال
          </Badge>
        </div>
      </TableCell>
      <TableCell className="text-center">
        <div className="flex items-center justify-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            className="text-success hover:text-success hover:bg-success/10"
            onClick={() => handleSettleClick(transaction.id)}
            disabled={settleTransaction.isPending}
          >
            <CheckCircle2 className="h-4 w-4 ml-1" />
            تصفیه
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => deleteTransaction.mutate(transaction.id)}
            disabled={deleteTransaction.isPending}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      </TableCell>
    </TableRow>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="text-right">
          <h1 className="text-3xl font-bold text-foreground">حساب دکان‌های همسایه</h1>
          <p className="text-muted-foreground mt-1">مدیریت هوشمند تعاملات کالا و قرضه‌های فیمابین</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {/* Add Neighbor Dialog */}
          <Dialog open={isNeighborDialogOpen} onOpenChange={setIsNeighborDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <UserPlus className="h-4 w-4" />
                ثبت همسایه جدید
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md" dir="rtl">
              <DialogHeader>
                <DialogTitle>ثبت همسایه جدید</DialogTitle>
              </DialogHeader>
              <div className="space-y-4 mt-4">
                <div className="space-y-2">
                  <Label>نام صاحب دکان *</Label>
                  <Input 
                    value={neighborName} 
                    onChange={(e) => setNeighborName(e.target.value)}
                    placeholder="مثال: احمد کریمی"
                  />
                </div>
                <div className="space-y-2">
                  <Label>نام دکان</Label>
                  <Input 
                    value={neighborShop} 
                    onChange={(e) => setNeighborShop(e.target.value)}
                    placeholder="مثال: الکترونیکس آریا"
                  />
                </div>
                <div className="space-y-2">
                  <Label>شماره تماس</Label>
                  <Input 
                    value={neighborPhone} 
                    onChange={(e) => setNeighborPhone(e.target.value)}
                    placeholder="0700000000"
                  />
                </div>
                <Button 
                  onClick={handleAddNeighbor} 
                  className="w-full"
                  disabled={addNeighbor.isPending}
                >
                  {addNeighbor.isPending ? 'در حال ذخیره...' : 'ذخیره همسایه'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          {/* Lent to neighbor button */}
          <Button 
            className="gap-2 bg-success hover:bg-success/90"
            onClick={() => openTransactionDialog('lent')}
          >
            <ArrowUpRight className="h-4 w-4" />
            ثبت امانت به همسایه
          </Button>

          {/* Borrowed from neighbor button */}
          <Button 
            className="gap-2 bg-primary hover:bg-primary/90"
            onClick={() => openTransactionDialog('borrowed')}
          >
            <ArrowDownLeft className="h-4 w-4" />
            ثبت امانت از همسایه
          </Button>
        </div>
      </div>

      {/* Transaction Dialog */}
      <Dialog open={isTransactionDialogOpen} onOpenChange={setIsTransactionDialogOpen}>
        <DialogContent className="sm:max-w-md" dir="rtl">
          <DialogHeader>
            <DialogTitle>
              {transactionType === 'borrowed' ? 'ثبت امانت از همسایه' : 'ثبت امانت به همسایه'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 mt-4">
            <div className="space-y-2">
              <Label>انتخاب همسایه *</Label>
              <Select value={selectedNeighbor} onValueChange={setSelectedNeighbor}>
                <SelectTrigger>
                  <SelectValue placeholder="همسایه را انتخاب کنید" />
                </SelectTrigger>
                <SelectContent>
                  {neighbors.map((neighbor) => (
                    <SelectItem key={neighbor.id} value={neighbor.id}>
                      {neighbor.name} {neighbor.shop_name && `(${neighbor.shop_name})`}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>شرح کالا *</Label>
              <Input 
                value={itemDescription} 
                onChange={(e) => setItemDescription(e.target.value)}
                placeholder="مثال: iPhone 15 Pro Max"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>تعداد</Label>
                <Input 
                  type="number"
                  min="1"
                  value={quantity} 
                  onChange={(e) => setQuantity(e.target.value)}
                  placeholder="1"
                />
              </div>
              <div className="space-y-2">
                <Label>فی واحد (AFN) *</Label>
                <Input 
                  type="number"
                  min="0"
                  value={unitPrice} 
                  onChange={(e) => setUnitPrice(e.target.value)}
                  placeholder="0"
                />
              </div>
            </div>
            <div className="p-3 bg-muted rounded-xl text-center">
              <span className="text-sm text-muted-foreground">ارزش کل: </span>
              <span className="font-bold text-lg">
                {formatCurrency((parseInt(quantity) || 0) * (parseFloat(unitPrice) || 0))}
              </span>
            </div>
            <Button 
              onClick={handleAddTransaction} 
              className="w-full"
              disabled={addTransaction.isPending}
            >
              {addTransaction.isPending ? 'در حال ثبت...' : 'ثبت تراکنش'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Settlement Confirmation Dialog */}
      <AlertDialog open={settleConfirmOpen} onOpenChange={setSettleConfirmOpen}>
        <AlertDialogContent dir="rtl">
          <AlertDialogHeader>
            <AlertDialogTitle>تایید تصفیه</AlertDialogTitle>
            <AlertDialogDescription>
              آیا مطمئن هستید که می‌خواهید این تراکنش را تصفیه کنید؟ این عمل قابل بازگشت نیست.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="gap-2">
            <AlertDialogCancel>انصراف</AlertDialogCancel>
            <AlertDialogAction onClick={confirmSettle} className="bg-success hover:bg-success/90">
              تایید تصفیه
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* My Debts Card (Indigo/Primary) */}
        <Card className="bg-gradient-to-br from-primary/5 to-primary/10 border-primary/20 shadow-lg shadow-primary/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">ارزش کل قرضه‌های من (باید برگردانم)</p>
                <p className="text-3xl font-bold text-primary mt-1">
                  {formatNumber(totals.borrowed)} <span className="text-lg">AFN</span>
                </p>
              </div>
              <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center">
                <ArrowDownLeft className="h-7 w-7 text-primary" />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* My Credits Card (Success/Emerald) */}
        <Card className="bg-gradient-to-br from-success/5 to-success/10 border-success/20 shadow-lg shadow-success/5">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="text-right">
                <p className="text-sm text-muted-foreground">ارزش کل امانت‌های دیگران (باید برگردانند)</p>
                <p className="text-3xl font-bold text-success mt-1">
                  {formatNumber(totals.lent)} <span className="text-lg">AFN</span>
                </p>
              </div>
              <div className="w-14 h-14 bg-success/10 rounded-2xl flex items-center justify-center">
                <ArrowUpRight className="h-7 w-7 text-success" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Actions Row */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => handlePrint()} className="gap-2">
            <Printer className="h-4 w-4" />
            چاپ لست روزانه
          </Button>
          <Button 
            variant="outline" 
            onClick={() => setIsHistoryDialogOpen(true)} 
            className="gap-2"
          >
            <History className="h-4 w-4" />
            تاریخچه تصفیه‌ها
          </Button>
        </div>
        
        {/* Tabs */}
        <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'lent' | 'borrowed')}>
          <TabsList className="grid grid-cols-2 w-80">
            <TabsTrigger value="lent" className="gap-2">
              <ArrowUpRight className="h-4 w-4" />
              امانت‌های دیگران از من
            </TabsTrigger>
            <TabsTrigger value="borrowed" className="gap-2">
              <ArrowDownLeft className="h-4 w-4" />
              قرضه‌های من از دیگران
            </TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Transactions Table */}
      <Card className="shadow-lg">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="text-right">طرف معامله (دکان)</TableHead>
                <TableHead className="text-right">شرح کالا</TableHead>
                <TableHead className="text-center">تعداد</TableHead>
                <TableHead className="text-center">فی واحد</TableHead>
                <TableHead className="text-center">ارزش کل</TableHead>
                <TableHead className="text-center">تاریخ ثبت</TableHead>
                <TableHead className="text-center">وضعیت</TableHead>
                <TableHead className="text-center">عملیات</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16 text-muted-foreground">
                    <Store className="h-12 w-12 mx-auto mb-4 opacity-30" />
                    <p>هیچ تراکنشی در این بخش ثبت نشده است.</p>
                  </TableCell>
                </TableRow>
              ) : (
                filteredTransactions.map((transaction) => (
                  <TransactionRow key={transaction.id} transaction={transaction} />
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* History Dialog - Professional */}
      <Dialog open={isHistoryDialogOpen} onOpenChange={(open) => {
        setIsHistoryDialogOpen(open);
        if (!open) {
          setHistoryTypeFilter('all');
          setHistoryNeighborFilter('all');
          setHistorySearch('');
        }
      }}>
        <DialogContent className="sm:max-w-5xl max-h-[85vh] overflow-hidden flex flex-col" dir="rtl">
          <DialogHeader>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary/20 to-primary/10 flex items-center justify-center">
                  <History className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <DialogTitle className="text-xl">تاریخچه تصفیه‌ها</DialogTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">تمام تراکنش‌های تصفیه شده</p>
                </div>
              </div>
              <Button variant="outline" size="sm" onClick={handlePrintHistory} className="gap-2">
                <Printer className="h-4 w-4" />
                چاپ
              </Button>
            </div>
          </DialogHeader>

          {/* Summary Stats */}
          <div className="grid grid-cols-3 gap-3 mt-2">
            <div className="rounded-xl bg-muted/50 border border-border p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <BarChart3 className="h-4 w-4 text-muted-foreground" />
                <span className="text-xs text-muted-foreground font-medium">کل تصفیه‌ها</span>
              </div>
              <p className="text-lg font-black text-foreground">{formatNumber(settlementStats.totalCount)}</p>
            </div>
            <div className="rounded-xl bg-success/5 border border-success/20 p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <TrendingUp className="h-4 w-4 text-success" />
                <span className="text-xs text-success font-medium">امانت‌ها</span>
              </div>
              <p className="text-sm font-bold text-success">{formatNumber(settlementStats.lentCount)} مورد</p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatCurrency(settlementStats.lentTotal)}</p>
            </div>
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-3 text-center">
              <div className="flex items-center justify-center gap-1.5 mb-1">
                <TrendingDown className="h-4 w-4 text-primary" />
                <span className="text-xs text-primary font-medium">قرضه‌ها</span>
              </div>
              <p className="text-sm font-bold text-primary">{formatNumber(settlementStats.borrowedCount)} مورد</p>
              <p className="text-xs text-muted-foreground mt-0.5">{formatCurrency(settlementStats.borrowedTotal)}</p>
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-2 mt-2">
            <div className="relative flex-1">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                value={historySearch}
                onChange={(e) => setHistorySearch(e.target.value)}
                placeholder="جستجو در شرح کالا یا نام همسایه..."
                className="pr-9 text-sm"
              />
            </div>
            <Select value={historyTypeFilter} onValueChange={(v) => setHistoryTypeFilter(v as any)}>
              <SelectTrigger className="w-full sm:w-44">
                <Filter className="h-4 w-4 ml-1.5 text-muted-foreground" />
                <SelectValue placeholder="نوع تراکنش" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه انواع</SelectItem>
                <SelectItem value="lent">امانت به همسایه</SelectItem>
                <SelectItem value="borrowed">قرضه از همسایه</SelectItem>
              </SelectContent>
            </Select>
            <Select value={historyNeighborFilter} onValueChange={setHistoryNeighborFilter}>
              <SelectTrigger className="w-full sm:w-48">
                <Store className="h-4 w-4 ml-1.5 text-muted-foreground" />
                <SelectValue placeholder="همسایه" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">همه همسایه‌ها</SelectItem>
                {settledNeighborsList.map(([id, name]) => (
                  <SelectItem key={id} value={id}>{name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Results count */}
          <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
            <span>{formatNumber(filteredSettledTransactions.length)} تراکنش یافت شد</span>
            {(historyTypeFilter !== 'all' || historyNeighborFilter !== 'all' || historySearch) && (
              <button 
                onClick={() => { setHistoryTypeFilter('all'); setHistoryNeighborFilter('all'); setHistorySearch(''); }}
                className="text-primary hover:underline font-medium"
              >
                پاک کردن فیلترها
              </button>
            )}
          </div>

          {/* Table */}
          <div className="flex-1 overflow-y-auto rounded-xl border border-border">
            {filteredSettledTransactions.length === 0 ? (
              <div className="text-center py-16 text-muted-foreground">
                <History className="h-12 w-12 mx-auto mb-4 opacity-30" />
                <p className="font-medium">هیچ تراکنش تصفیه شده‌ای یافت نشد</p>
                <p className="text-xs mt-1">فیلترها را تغییر دهید یا تراکنش جدید تصفیه کنید</p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50 sticky top-0">
                    <TableHead className="text-right">نوع</TableHead>
                    <TableHead className="text-right">طرف معامله</TableHead>
                    <TableHead className="text-right">شرح کالا</TableHead>
                    <TableHead className="text-center">تعداد</TableHead>
                    <TableHead className="text-center">فی واحد</TableHead>
                    <TableHead className="text-center">ارزش کل</TableHead>
                    <TableHead className="text-center">تاریخ ثبت</TableHead>
                    <TableHead className="text-center">تاریخ تصفیه</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSettledTransactions.map((transaction) => (
                    <TableRow key={transaction.id} className="hover:bg-muted/30">
                      <TableCell>
                        <Badge 
                          variant="outline" 
                          className={transaction.transaction_type === 'lent' 
                            ? 'bg-success/10 text-success border-success/30' 
                            : 'bg-primary/10 text-primary border-primary/30'
                          }
                        >
                          {transaction.transaction_type === 'lent' ? 'امانت به همسایه' : 'قرضه از همسایه'}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div>
                          <p className="font-medium">{transaction.neighbor?.name}</p>
                          {transaction.neighbor?.shop_name && (
                            <p className="text-xs text-muted-foreground">{transaction.neighbor.shop_name}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">{transaction.item_description}</TableCell>
                      <TableCell className="text-center">{formatNumber(transaction.quantity)}</TableCell>
                      <TableCell className="text-center">{formatCurrency(transaction.unit_price)}</TableCell>
                      <TableCell className="text-center font-semibold">
                        {formatCurrency(transaction.total_value)}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        {formatPersianDate(transaction.date)}
                      </TableCell>
                      <TableCell className="text-center text-sm">
                        <div className="flex items-center justify-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          {transaction.settled_at ? formatPersianDate(transaction.settled_at) : '-'}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* Print Component - Hidden until print */}
      <NeighborAccountsPrint ref={printRef} data={printData} />
    </div>
  );
};

export default NeighborAccounts;
