import { useState, useMemo } from 'react';
import { useGuarantors, useAddGuarantor, useDeleteGuarantor } from '@/hooks/useGuarantors';
import { useCustomers } from '@/hooks/useCustomers';
import { useSales } from '@/hooks/useSales';
import { formatNumber } from '@/lib/formatters';
import { Plus, Search, Trash2, UserCheck, Loader2, Users, FileText, Eye, Shield, AlertTriangle, TrendingUp } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import type { Guarantor } from '@/hooks/useGuarantors';

const Guarantors = () => {
  const { data: guarantors = [], isLoading } = useGuarantors();
  const addGuarantorMutation = useAddGuarantor();
  const deleteGuarantorMutation = useDeleteGuarantor();
  const { data: customers = [] } = useCustomers();
  const { data: sales = [] } = useSales();
  
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [selectedGuarantor, setSelectedGuarantor] = useState<Guarantor | null>(null);
  const [newGuarantor, setNewGuarantor] = useState({
    name: '',
    phone: '',
    relation: '',
  });

  // Dynamic debt calculation per customer from sales
  const customerDebtMap = useMemo(() => {
    const map: Record<string, number> = {};
    sales.forEach(sale => {
      if (sale.customer_id) {
        map[sale.customer_id] = (map[sale.customer_id] || 0) + Number(sale.remaining_amount);
      }
    });
    return map;
  }, [sales]);

  // Stats
  const guarantorStats = useMemo(() => {
    const totalGuarantors = guarantors.length;
    const guarantorsWithSales = guarantors.filter(g => sales.some(s => s.guarantor_id === g.id)).length;
    const totalOutstanding = guarantors.reduce((sum, g) => {
      const gSales = sales.filter(s => s.guarantor_id === g.id);
      return sum + gSales.reduce((s, sale) => s + Number(sale.remaining_amount), 0);
    }, 0);
    const activeGuarantors = guarantors.filter(g => {
      const gSales = sales.filter(s => s.guarantor_id === g.id);
      return gSales.some(s => Number(s.remaining_amount) > 0);
    }).length;
    return { totalGuarantors, guarantorsWithSales, totalOutstanding, activeGuarantors };
  }, [guarantors, sales]);

  const filteredGuarantors = guarantors.filter(guarantor => 
    guarantor.name.includes(searchQuery) || 
    (guarantor.phone?.includes(searchQuery) || false)
  );

  const handleAddGuarantor = async () => {
    if (!newGuarantor.name || !newGuarantor.phone) return;
    await addGuarantorMutation.mutateAsync(newGuarantor);
    setNewGuarantor({ name: '', phone: '', relation: '' });
    setIsAddOpen(false);
  };

  const handleDeleteGuarantor = async (id: string) => {
    await deleteGuarantorMutation.mutateAsync(id);
  };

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
          <h1 className="page-title">مدیریت ضامنین</h1>
          <p className="page-subtitle">تعریف و مدیریت لیست افرادی که به عنوان ضامن در فروشات اقساطی استفاده می‌شوند</p>
        </div>
        <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
          <DialogTrigger asChild>
            <button className="btn-enterprise-success w-full sm:w-auto">
              <Plus size={18} />
              تعریف ضامن جدید
            </button>
          </DialogTrigger>
          <DialogContent className="glass-card border-0 max-w-[calc(100vw-2rem)] sm:max-w-md mx-auto">
            <DialogHeader>
              <DialogTitle className="text-lg sm:text-xl font-bold">تعریف ضامن جدید</DialogTitle>
            </DialogHeader>
            <div className="space-y-3 sm:space-y-4 mt-4">
              <div>
                <label className="form-label">نام ضامن</label>
                <input type="text" value={newGuarantor.name} onChange={(e) => setNewGuarantor({ ...newGuarantor, name: e.target.value })} className="input-enterprise" placeholder="محمد رضایی" />
              </div>
              <div>
                <label className="form-label">شماره تماس</label>
                <input type="text" value={newGuarantor.phone} onChange={(e) => setNewGuarantor({ ...newGuarantor, phone: e.target.value })} className="input-enterprise" placeholder="0799123456" />
              </div>
              <div>
                <label className="form-label">رابطه پیش‌فرض</label>
                <input type="text" value={newGuarantor.relation} onChange={(e) => setNewGuarantor({ ...newGuarantor, relation: e.target.value })} className="input-enterprise" placeholder="همکار / فامیل / دوست" />
              </div>
              <button onClick={handleAddGuarantor} className="btn-enterprise-primary w-full" disabled={addGuarantorMutation.isPending}>
                {addGuarantorMutation.isPending ? 'در حال ذخیره...' : 'ذخیره ضامن'}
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
              <Shield size={22} className="text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">کل ضامنین</p>
              <p className="font-inter text-2xl sm:text-3xl font-black text-foreground tabular-nums">{guarantorStats.totalGuarantors}<span className="text-sm font-medium text-muted-foreground mr-1">نفر</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-primary rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <AlertTriangle size={22} className="text-destructive" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">ضامنین فعال</p>
              <p className="font-inter text-2xl sm:text-3xl font-black text-destructive tabular-nums">{guarantorStats.activeGuarantors}<span className="text-sm font-medium text-muted-foreground mr-1">نفر</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-destructive rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-warning/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <TrendingUp size={22} className="text-warning" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">مجموع طلبات</p>
              <p className="font-inter text-xl sm:text-2xl font-black text-foreground tabular-nums">{formatNumber(guarantorStats.totalOutstanding)}<span className="text-xs font-medium text-muted-foreground mr-1">AFN</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-warning rounded-l-full" />
        </div>
        <div className="relative overflow-hidden rounded-2xl bg-card border border-border p-4 sm:p-5 transition-all hover:shadow-md group">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-success/10 flex items-center justify-center flex-shrink-0 group-hover:scale-110 transition-transform">
              <UserCheck size={22} className="text-success" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted-foreground mb-0.5">دارای فاکتور</p>
              <p className="font-inter text-2xl sm:text-3xl font-black text-success tabular-nums">{guarantorStats.guarantorsWithSales}<span className="text-sm font-medium text-muted-foreground mr-1">نفر</span></p>
            </div>
          </div>
          <div className="absolute top-0 left-0 w-1 h-full bg-success rounded-l-full" />
        </div>
      </div>

      {/* Search */}
      <div className="rounded-2xl bg-card border border-border p-4 sm:p-5">
        <div className="flex items-center gap-2 mb-3">
          <Search size={16} className="text-primary" />
          <h2 className="text-sm font-bold text-foreground">جستجوی ضامنین</h2>
        </div>
        <div className="relative">
          <Search size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="جستجوی نام یا موبایل..." className="input-enterprise pr-10 text-sm" />
        </div>
      </div>

      {/* Guarantors Table */}
      <div className="rounded-2xl bg-card border border-border overflow-hidden">
        <div className="overflow-x-auto">
          <table className="table-enterprise min-w-[600px]">
            <thead>
              <tr>
                <th>مشخصات ضامن</th>
                <th>شماره تماس</th>
                <th>رابطه پیش‌فرض</th>
                <th>وضعیت مالی</th>
                <th>عملیات</th>
              </tr>
            </thead>
            <tbody>
              {filteredGuarantors.map((guarantor) => {
                const gDebt = sales.filter(s => s.guarantor_id === guarantor.id).reduce((sum, s) => sum + Number(s.remaining_amount), 0);
                return (
                  <tr key={guarantor.id} className="hover:bg-muted/30 transition-colors cursor-pointer" onClick={() => setSelectedGuarantor(guarantor)}>
                    <td>
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 lg:w-12 lg:h-12 rounded-2xl bg-gradient-to-br from-success/20 to-success/5 flex items-center justify-center text-success font-bold flex-shrink-0 border border-success/10">
                          {guarantor.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-foreground text-sm lg:text-base truncate">{guarantor.name}</p>
                        </div>
                      </div>
                    </td>
                    <td className="font-mono text-sm">{guarantor.phone || '-'}</td>
                    <td>
                      {guarantor.relation ? (
                        <span className="badge-neutral">{guarantor.relation}</span>
                      ) : '-'}
                    </td>
                    <td>
                      {gDebt > 0 ? (
                        <span className="font-inter font-bold text-destructive tabular-nums">{formatNumber(gDebt)} <span className="text-xs font-normal">AFN</span></span>
                      ) : (
                        <span className="badge-success text-xs">بدون بدهی</span>
                      )}
                    </td>
                    <td>
                      <div className="flex gap-1">
                        <button onClick={(e) => { e.stopPropagation(); setSelectedGuarantor(guarantor); }} className="p-2 text-primary hover:bg-primary/10 rounded-xl transition-colors">
                          <Eye size={16} />
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleDeleteGuarantor(guarantor.id); }} disabled={deleteGuarantorMutation.isPending} className="p-2 text-destructive hover:bg-destructive/10 rounded-xl transition-colors">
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
        {filteredGuarantors.length === 0 && (
          <div className="text-center py-16 text-muted-foreground">
            <UserCheck size={48} className="mx-auto mb-4 opacity-30" />
            <p className="font-medium">هیچ ضامنی یافت نشد</p>
            <p className="text-xs mt-1">با کلیک روی دکمه بالا ضامن جدید اضافه کنید</p>
          </div>
        )}
      </div>

      {/* Guarantor Detail Dialog */}
      <Dialog open={!!selectedGuarantor} onOpenChange={(open) => !open && setSelectedGuarantor(null)}>
        <DialogContent className="glass-card border-0 max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-bold flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-success/10 flex items-center justify-center text-success">
                <UserCheck size={22} />
              </div>
              جزئیات ضامن: {selectedGuarantor?.name}
            </DialogTitle>
          </DialogHeader>

          {selectedGuarantor && (() => {
            const guaranteedSales = sales.filter(s => s.guarantor_id === selectedGuarantor.id);
            const totalOutstanding = guaranteedSales.reduce((sum, s) => sum + Number(s.remaining_amount || 0), 0);
            const guaranteedCustomerIds = [...new Set(guaranteedSales.map(s => s.customer_id).filter(Boolean))];
            const guaranteedCustomers = customers.filter(c => guaranteedCustomerIds.includes(c.id));

            return (
              <div className="space-y-6 mt-4">
                {/* Guarantor Info */}
                <div className="grid grid-cols-2 gap-4 p-4 bg-muted/30 rounded-2xl">
                  <div>
                    <p className="text-xs text-muted-foreground">نام ضامن</p>
                    <p className="font-bold text-foreground">{selectedGuarantor.name}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">شماره تماس</p>
                    <p className="font-mono text-foreground">{selectedGuarantor.phone || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">رابطه</p>
                    <p className="text-foreground">{selectedGuarantor.relation || '-'}</p>
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">مجموع طلبات باقی</p>
                    <p className="font-bold text-destructive text-lg">{formatNumber(totalOutstanding)} ؋</p>
                  </div>
                </div>

                {/* Guaranteed Customers - FIXED: use dynamic debt from sales */}
                <div>
                  <h3 className="font-bold text-foreground flex items-center gap-2 mb-3">
                    <Users size={18} className="text-primary" />
                    مشتریان تحت ضمانت ({guaranteedCustomers.length})
                  </h3>
                  {guaranteedCustomers.length > 0 ? (
                    <div className="space-y-2">
                      {guaranteedCustomers.map(customer => {
                        // Calculate this customer's debt from sales with THIS guarantor
                        const customerGuaranteedDebt = guaranteedSales
                          .filter(s => s.customer_id === customer.id)
                          .reduce((sum, s) => sum + Number(s.remaining_amount || 0), 0);

                        return (
                          <div key={customer.id} className="flex items-center justify-between p-3 bg-muted/20 rounded-xl border border-border/50">
                            <div className="flex items-center gap-3">
                              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center text-primary text-sm font-bold">
                                {customer.name.charAt(0)}
                              </div>
                              <div>
                                <p className="font-semibold text-sm">{customer.name}</p>
                                <p className="text-xs text-muted-foreground">{customer.phone || '-'}</p>
                              </div>
                            </div>
                            <div className="text-left">
                              <p className={`text-sm font-bold ${customerGuaranteedDebt > 0 ? 'text-destructive' : 'text-success'}`}>
                                {formatNumber(customerGuaranteedDebt)} ؋
                              </p>
                              <p className="text-xs text-muted-foreground">بدهی</p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">هیچ مشتری تحت ضمانت وجود ندارد</p>
                  )}
                </div>

                {/* Related Sales */}
                <div>
                  <h3 className="font-bold text-foreground flex items-center gap-2 mb-3">
                    <FileText size={18} className="text-primary" />
                    فاکتورهای مرتبط ({guaranteedSales.length})
                  </h3>
                  {guaranteedSales.length > 0 ? (
                    <div className="overflow-x-auto">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-border/50">
                            <th className="text-right py-2 px-3 font-semibold text-muted-foreground">فاکتور</th>
                            <th className="text-right py-2 px-3 font-semibold text-muted-foreground">تاریخ</th>
                            <th className="text-right py-2 px-3 font-semibold text-muted-foreground">مبلغ کل</th>
                            <th className="text-right py-2 px-3 font-semibold text-muted-foreground">باقیمانده</th>
                            <th className="text-right py-2 px-3 font-semibold text-muted-foreground">وضعیت</th>
                          </tr>
                        </thead>
                        <tbody>
                          {guaranteedSales.map(sale => (
                            <tr key={sale.id} className="border-b border-border/30">
                              <td className="py-2 px-3 font-mono">{sale.invoice_number}</td>
                              <td className="py-2 px-3">{new Date(sale.date).toLocaleDateString('fa-AF')}</td>
                              <td className="py-2 px-3 font-bold">{formatNumber(Number(sale.total_amount))} ؋</td>
                              <td className="py-2 px-3 font-bold text-destructive">{formatNumber(Number(sale.remaining_amount || 0))} ؋</td>
                              <td className="py-2 px-3">
                                <span className={`px-2 py-1 rounded-lg text-xs font-bold ${Number(sale.remaining_amount) > 0 ? 'bg-destructive/10 text-destructive' : 'bg-success/10 text-success'}`}>
                                  {Number(sale.remaining_amount) > 0 ? 'باقیمانده' : 'تصفیه شده'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground text-center py-4">هیچ فاکتوری با این ضامن ثبت نشده</p>
                  )}
                </div>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Guarantors;
