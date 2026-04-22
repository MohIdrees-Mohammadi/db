import { useState } from 'react';
import { useEmployees, useEmployeeMutations, Employee } from '@/hooks/useHR';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { UserPlus, Search, Phone, MapPin, Briefcase, Calendar, Banknote, Edit, Trash2, Users, UserCheck, UserX } from 'lucide-react';
import { formatNumber } from '@/lib/formatters';

const HREmployees = () => {
  const { data: employees = [], isLoading } = useEmployees();
  const { addEmployee, updateEmployee, deleteEmployee } = useEmployeeMutations();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState<Employee | null>(null);

  const [form, setForm] = useState({
    full_name: '', father_name: '', phone: '', position: '', department: '',
    national_id: '', hire_date: new Date().toISOString().split('T')[0],
    base_salary: 0, status: 'active', address: '', emergency_contact: '', notes: '',
  });

  const resetForm = () => {
    setForm({
      full_name: '', father_name: '', phone: '', position: '', department: '',
      national_id: '', hire_date: new Date().toISOString().split('T')[0],
      base_salary: 0, status: 'active', address: '', emergency_contact: '', notes: '',
    });
    setEditingEmployee(null);
  };

  const openEdit = (emp: Employee) => {
    setEditingEmployee(emp);
    setForm({
      full_name: emp.full_name, father_name: emp.father_name || '', phone: emp.phone || '',
      position: emp.position, department: emp.department || '', national_id: emp.national_id || '',
      hire_date: emp.hire_date, base_salary: emp.base_salary, status: emp.status,
      address: emp.address || '', emergency_contact: emp.emergency_contact || '', notes: emp.notes || '',
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = () => {
    if (!form.full_name || !form.position) return;
    if (editingEmployee) {
      updateEmployee.mutate({ id: editingEmployee.id, ...form });
    } else {
      addEmployee.mutate(form);
    }
    setIsDialogOpen(false);
    resetForm();
  };

  const filtered = employees.filter(e => {
    const matchSearch = e.full_name.includes(search) || e.position.includes(search) || (e.phone || '').includes(search);
    const matchStatus = statusFilter === 'all' || e.status === statusFilter;
    return matchSearch && matchStatus;
  });

  const activeCount = employees.filter(e => e.status === 'active').length;
  const inactiveCount = employees.filter(e => e.status === 'inactive').length;

  const statusBadge = (s: string) => {
    const map: Record<string, { label: string; className: string }> = {
      active: { label: 'فعال', className: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
      inactive: { label: 'غیرفعال', className: 'bg-red-500/15 text-red-600 border-red-500/30' },
      on_leave: { label: 'مرخصی', className: 'bg-amber-500/15 text-amber-600 border-amber-500/30' },
    };
    const info = map[s] || map.active;
    return <Badge variant="outline" className={info.className}>{info.label}</Badge>;
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[
          { label: 'کل کارمندان', value: employees.length, icon: Users, color: 'primary' },
          { label: 'فعال', value: activeCount, icon: UserCheck, color: 'emerald' },
          { label: 'غیرفعال', value: inactiveCount, icon: UserX, color: 'red' },
        ].map((s) => (
          <div key={s.label} className="glass-card-hover p-5 rounded-2xl">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-muted-foreground">{s.label}</p>
                <p className="text-3xl font-black text-foreground mt-1">{s.value}</p>
              </div>
              <div className={`icon-container-${s.color === 'primary' ? 'primary' : s.color === 'emerald' ? 'success' : 'warning'}`}>
                <s.icon size={22} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center justify-between">
        <div className="flex gap-3 flex-1 w-full sm:w-auto">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
            <Input placeholder="جستجوی کارمند..." value={search} onChange={e => setSearch(e.target.value)} className="pr-10" />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">همه</SelectItem>
              <SelectItem value="active">فعال</SelectItem>
              <SelectItem value="inactive">غیرفعال</SelectItem>
              <SelectItem value="on_leave">مرخصی</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <Button onClick={() => { resetForm(); setIsDialogOpen(true); }} className="gap-2 btn-enterprise">
          <UserPlus size={18} /> افزودن کارمند
        </Button>
      </div>

      {/* Cards */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-52 rounded-2xl bg-muted animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <Users size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-semibold">کارمندی یافت نشد</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map(emp => (
            <div key={emp.id} className="glass-card-hover rounded-2xl p-5 space-y-4 group">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-primary/20 to-primary/5 flex items-center justify-center text-primary font-black text-lg border border-primary/20">
                    {emp.full_name.charAt(0)}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground">{emp.full_name}</h3>
                    <p className="text-sm text-muted-foreground flex items-center gap-1.5">
                      <Briefcase size={13} /> {emp.position}
                    </p>
                  </div>
                </div>
                {statusBadge(emp.status)}
              </div>

              <div className="grid grid-cols-2 gap-2 text-sm">
                {emp.phone && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <Phone size={13} /> {emp.phone}
                  </div>
                )}
                {emp.department && (
                  <div className="flex items-center gap-1.5 text-muted-foreground">
                    <MapPin size={13} /> {emp.department}
                  </div>
                )}
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Calendar size={13} /> {emp.hire_date}
                </div>
                <div className="flex items-center gap-1.5 text-muted-foreground">
                  <Banknote size={13} /> {formatNumber(emp.base_salary)} ؋
                </div>
              </div>

              <div className="flex gap-2 pt-2 border-t border-border/50 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button variant="outline" size="sm" className="flex-1 gap-1.5" onClick={() => openEdit(emp)}>
                  <Edit size={14} /> ویرایش
                </Button>
                <AlertDialog>
                  <AlertDialogTrigger asChild>
                    <Button variant="outline" size="sm" className="text-destructive border-destructive/30 hover:bg-destructive/10 gap-1.5">
                      <Trash2 size={14} /> حذف
                    </Button>
                  </AlertDialogTrigger>
                  <AlertDialogContent>
                    <AlertDialogHeader>
                      <AlertDialogTitle>حذف کارمند</AlertDialogTitle>
                      <AlertDialogDescription>آیا مطمئن هستید؟ تمام اطلاعات حاضری و حقوقی این کارمند نیز حذف خواهد شد.</AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                      <AlertDialogCancel>انصراف</AlertDialogCancel>
                      <AlertDialogAction onClick={() => deleteEmployee.mutate(emp.id)} className="bg-destructive text-destructive-foreground">حذف</AlertDialogAction>
                    </AlertDialogFooter>
                  </AlertDialogContent>
                </AlertDialog>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Dialog */}
      <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingEmployee ? 'ویرایش کارمند' : 'افزودن کارمند جدید'}</DialogTitle>
          </DialogHeader>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4">
            <div className="space-y-2">
              <Label>نام کامل *</Label>
              <Input value={form.full_name} onChange={e => setForm(f => ({ ...f, full_name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>نام پدر</Label>
              <Input value={form.father_name} onChange={e => setForm(f => ({ ...f, father_name: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>سمت *</Label>
              <Input value={form.position} onChange={e => setForm(f => ({ ...f, position: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>بخش / دیپارتمنت</Label>
              <Input value={form.department} onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>شماره تماس</Label>
              <Input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>شماره تذکره</Label>
              <Input value={form.national_id} onChange={e => setForm(f => ({ ...f, national_id: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>تاریخ استخدام</Label>
              <Input type="date" value={form.hire_date} onChange={e => setForm(f => ({ ...f, hire_date: e.target.value }))} />
            </div>
            <div className="space-y-2">
              <Label>حقوق پایه (افغانی)</Label>
              <Input type="number" value={form.base_salary} onChange={e => setForm(f => ({ ...f, base_salary: Number(e.target.value) }))} />
            </div>
            <div className="space-y-2">
              <Label>وضعیت</Label>
              <Select value={form.status} onValueChange={v => setForm(f => ({ ...f, status: v }))}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="active">فعال</SelectItem>
                  <SelectItem value="inactive">غیرفعال</SelectItem>
                  <SelectItem value="on_leave">مرخصی</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>تماس اضطراری</Label>
              <Input value={form.emergency_contact} onChange={e => setForm(f => ({ ...f, emergency_contact: e.target.value }))} />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>آدرس</Label>
              <Input value={form.address} onChange={e => setForm(f => ({ ...f, address: e.target.value }))} />
            </div>
            <div className="sm:col-span-2 space-y-2">
              <Label>یادداشت</Label>
              <Textarea value={form.notes} onChange={e => setForm(f => ({ ...f, notes: e.target.value }))} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setIsDialogOpen(false); resetForm(); }}>انصراف</Button>
            <Button onClick={handleSubmit} disabled={!form.full_name || !form.position} className="btn-enterprise">
              {editingEmployee ? 'بروزرسانی' : 'ذخیره'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default HREmployees;
