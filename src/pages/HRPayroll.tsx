import { useState } from 'react';
import { useEmployees, usePayroll, usePayrollMutations, Employee } from '@/hooks/useHR';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Banknote, Plus, FileText, CheckCircle2, Clock, TrendingUp, Wallet } from 'lucide-react';
import { formatNumber } from '@/lib/formatters';

const HRPayroll = () => {
  const { data: employees = [] } = useEmployees();
  const { data: payrolls = [], isLoading } = usePayroll();
  const { createPayroll, updatePayroll } = usePayrollMutations();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [form, setForm] = useState({
    employee_id: '',
    period_start: '',
    period_end: '',
    base_salary: 0,
    overtime_amount: 0,
    bonus: 0,
    deductions: 0,
    net_salary: 0,
    status: 'pending',
    notes: '',
  });

  const activeEmployees = employees.filter(e => e.status === 'active');

  const selectedEmployee = activeEmployees.find(e => e.id === form.employee_id);

  const recalcNet = (f: typeof form) => f.base_salary + f.overtime_amount + f.bonus - f.deductions;

  const updateForm = (field: string, value: string | number) => {
    setForm(prev => {
      const next = { ...prev, [field]: value };
      if (field === 'employee_id') {
        const emp = activeEmployees.find(e => e.id === value);
        if (emp) next.base_salary = emp.base_salary;
      }
      if (['base_salary', 'overtime_amount', 'bonus', 'deductions'].includes(field)) {
        next.net_salary = recalcNet(next);
      }
      return next;
    });
  };

  const handleCreate = () => {
    if (!form.employee_id || !form.period_start || !form.period_end) return;
    const netSalary = recalcNet(form);
    createPayroll.mutate({ ...form, net_salary: netSalary, paid_at: null });
    setIsDialogOpen(false);
  };

  const markPaid = (id: string) => {
    updatePayroll.mutate({ id, status: 'paid', paid_at: new Date().toISOString() });
  };

  // Stats
  const totalPending = payrolls.filter(p => p.status === 'pending').reduce((s, p) => s + p.net_salary, 0);
  const totalPaid = payrolls.filter(p => p.status === 'paid').reduce((s, p) => s + p.net_salary, 0);

  const statusBadge = (s: string) => {
    if (s === 'paid') return <Badge variant="outline" className="bg-emerald-500/15 text-emerald-600 border-emerald-500/30">پرداخت شده</Badge>;
    return <Badge variant="outline" className="bg-amber-500/15 text-amber-600 border-amber-500/30">در انتظار</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'کل فیش‌ها', value: payrolls.length, icon: FileText, sub: '', isMoney: false },
          { label: 'در انتظار پرداخت', value: totalPending, icon: Clock, sub: '؋', isMoney: true },
          { label: 'پرداخت شده', value: totalPaid, icon: Wallet, sub: '؋', isMoney: true },
        ].map(s => (
          <div key={s.label} className="glass-card-hover p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="text-2xl font-black text-foreground mt-1">
                  {s.isMoney ? `${formatNumber(s.value)} ${s.sub}` : s.value}
                </p>
              </div>
              <div className="icon-container-primary">
                <s.icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-black text-foreground flex items-center gap-2">
          <Banknote size={22} className="text-primary" /> لیست فیش‌های حقوقی
        </h2>
        <Button onClick={() => setIsDialogOpen(true)} className="gap-2 btn-enterprise">
          <Plus size={18} /> ایجاد فیش جدید
        </Button>
      </div>

      {/* Payroll list */}
      {isLoading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <div key={i} className="h-20 rounded-xl bg-muted animate-pulse" />)}
        </div>
      ) : payrolls.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Banknote size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-semibold">هنوز فیش حقوقی ایجاد نشده</p>
        </div>
      ) : (
        <div className="glass-card-hover rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-right py-3 px-4 font-bold text-foreground">کارمند</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">دوره</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">حقوق پایه</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">اضافه‌کاری</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">پاداش</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">کسورات</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">خالص</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">وضعیت</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {payrolls.map(p => {
                  const emp = (p as any).employee as Employee | undefined;
                  return (
                    <tr key={p.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-4 font-semibold text-foreground">{emp?.full_name || '—'}</td>
                      <td className="py-3 px-4 text-center text-muted-foreground text-xs">{p.period_start} — {p.period_end}</td>
                      <td className="py-3 px-4 text-center">{formatNumber(p.base_salary)}</td>
                      <td className="py-3 px-4 text-center text-emerald-600">+{formatNumber(p.overtime_amount)}</td>
                      <td className="py-3 px-4 text-center text-emerald-600">+{formatNumber(p.bonus)}</td>
                      <td className="py-3 px-4 text-center text-red-600">-{formatNumber(p.deductions)}</td>
                      <td className="py-3 px-4 text-center font-bold text-foreground">{formatNumber(p.net_salary)} ؋</td>
                      <td className="py-3 px-4 text-center">{statusBadge(p.status)}</td>
                      <td className="py-3 px-4 text-center">
                        {p.status === 'pending' && (
                          <Button variant="ghost" size="sm" onClick={() => markPaid(p.id)} className="gap-1.5 text-emerald-600">
                            <CheckCircle2 size={14} /> پرداخت
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create Payroll Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>ایجاد فیش حقوقی</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>کارمند *</Label>
              <Select value={form.employee_id} onValueChange={v => updateForm('employee_id', v)}>
                <SelectTrigger><SelectValue placeholder="انتخاب کارمند" /></SelectTrigger>
                <SelectContent>
                  {activeEmployees.map(e => (
                    <SelectItem key={e.id} value={e.id}>{e.full_name} — {e.position}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>شروع دوره *</Label>
                <Input type="date" value={form.period_start} onChange={e => updateForm('period_start', e.target.value)} />
              </div>
              <div className="space-y-2">
                <Label>پایان دوره *</Label>
                <Input type="date" value={form.period_end} onChange={e => updateForm('period_end', e.target.value)} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>حقوق پایه</Label>
                <Input type="number" value={form.base_salary} onChange={e => updateForm('base_salary', Number(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label>اضافه‌کاری</Label>
                <Input type="number" value={form.overtime_amount} onChange={e => updateForm('overtime_amount', Number(e.target.value))} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>پاداش</Label>
                <Input type="number" value={form.bonus} onChange={e => updateForm('bonus', Number(e.target.value))} />
              </div>
              <div className="space-y-2">
                <Label>کسورات</Label>
                <Input type="number" value={form.deductions} onChange={e => updateForm('deductions', Number(e.target.value))} />
              </div>
            </div>
            {/* Net salary preview */}
            <div className="rounded-xl bg-primary/5 border border-primary/20 p-4 flex items-center justify-between">
              <span className="font-bold text-foreground flex items-center gap-2">
                <TrendingUp size={18} className="text-primary" /> حقوق خالص:
              </span>
              <span className="text-xl font-black text-primary">
                {formatNumber(recalcNet(form))} ؋
              </span>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>انصراف</Button>
            <Button onClick={handleCreate} disabled={!form.employee_id || !form.period_start || !form.period_end} className="btn-enterprise">
              ایجاد فیش
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HRPayroll;
