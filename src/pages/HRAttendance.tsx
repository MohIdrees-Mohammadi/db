import { useState } from 'react';
import { useEmployees } from '@/hooks/useHR';
import { useAttendance, useAttendanceMutations } from '@/hooks/useHR';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { CalendarDays, Clock, CheckCircle2, XCircle, AlertCircle, Save } from 'lucide-react';
import { toast } from 'sonner';

const statusMap: Record<string, { label: string; icon: React.ElementType; className: string }> = {
  present: { label: 'حاضر', icon: CheckCircle2, className: 'bg-emerald-500/15 text-emerald-600 border-emerald-500/30' },
  absent: { label: 'غایب', icon: XCircle, className: 'bg-red-500/15 text-red-600 border-red-500/30' },
  late: { label: 'تأخیر', icon: AlertCircle, className: 'bg-amber-500/15 text-amber-600 border-amber-500/30' },
  leave: { label: 'مرخصی', icon: CalendarDays, className: 'bg-blue-500/15 text-blue-600 border-blue-500/30' },
};

const HRAttendance = () => {
  const today = new Date().toISOString().split('T')[0];
  const [selectedDate, setSelectedDate] = useState(today);
  const { data: employees = [] } = useEmployees();
  const { data: attendanceRecords = [] } = useAttendance(selectedDate);
  const { markAttendance } = useAttendanceMutations();

  const activeEmployees = employees.filter(e => e.status === 'active');

  // Local state for batch editing
  const [localRecords, setLocalRecords] = useState<Record<string, { status: string; check_in: string; check_out: string; overtime_hours: number }>>({});

  const getRecord = (empId: string) => {
    if (localRecords[empId]) return localRecords[empId];
    const existing = attendanceRecords.find(a => a.employee_id === empId);
    if (existing) return { status: existing.status, check_in: existing.check_in || '', check_out: existing.check_out || '', overtime_hours: existing.overtime_hours };
    return { status: 'present', check_in: '08:00', check_out: '17:00', overtime_hours: 0 };
  };

  const updateLocal = (empId: string, field: string, value: string | number) => {
    setLocalRecords(prev => ({
      ...prev,
      [empId]: { ...getRecord(empId), [field]: value },
    }));
  };

  const saveAttendance = (empId: string) => {
    const record = getRecord(empId);
    markAttendance.mutate({
      employee_id: empId,
      date: selectedDate,
      status: record.status,
      check_in: record.check_in || undefined,
      check_out: record.check_out || undefined,
      overtime_hours: record.overtime_hours,
    });
  };

  const saveAll = () => {
    activeEmployees.forEach(emp => saveAttendance(emp.id));
    toast.success('حاضری تمام کارمندان ثبت شد');
  };

  // Stats for selected date
  const presentCount = attendanceRecords.filter(a => a.status === 'present').length;
  const absentCount = attendanceRecords.filter(a => a.status === 'absent').length;
  const lateCount = attendanceRecords.filter(a => a.status === 'late').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="icon-container-primary">
            <CalendarDays size={22} />
          </div>
          <div>
            <h2 className="text-xl font-black text-foreground">حاضری کارمندان</h2>
            <p className="text-sm text-muted-foreground">ثبت و مدیریت حضور و غیاب روزانه</p>
          </div>
        </div>
        <div className="flex gap-3 items-center">
          <Input type="date" value={selectedDate} onChange={e => { setSelectedDate(e.target.value); setLocalRecords({}); }} className="w-44" />
          <Button onClick={saveAll} className="gap-2 btn-enterprise">
            <Save size={16} /> ذخیره همه
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'کل فعال', value: activeEmployees.length, color: 'text-foreground' },
          { label: 'حاضر', value: presentCount, color: 'text-emerald-600' },
          { label: 'غایب', value: absentCount, color: 'text-red-600' },
          { label: 'تأخیر', value: lateCount, color: 'text-amber-600' },
        ].map(s => (
          <div key={s.label} className="glass-card-hover rounded-xl p-4 text-center">
            <p className={`text-2xl font-black ${s.color}`}>{s.value}</p>
            <p className="text-xs text-muted-foreground mt-1">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Attendance Table */}
      {activeEmployees.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          <CalendarDays size={48} className="mx-auto mb-4 opacity-30" />
          <p className="text-lg font-semibold">ابتدا کارمند فعال اضافه کنید</p>
        </div>
      ) : (
        <div className="glass-card-hover rounded-2xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/30">
                  <th className="text-right py-3 px-4 font-bold text-foreground">کارمند</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">وضعیت</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">ورود</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">خروج</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">اضافه‌کاری (ساعت)</th>
                  <th className="text-center py-3 px-4 font-bold text-foreground">عملیات</th>
                </tr>
              </thead>
              <tbody>
                {activeEmployees.map(emp => {
                  const record = getRecord(emp.id);
                  const StatusIcon = statusMap[record.status]?.icon || CheckCircle2;
                  return (
                    <tr key={emp.id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center text-primary font-bold text-sm">
                            {emp.full_name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-semibold text-foreground">{emp.full_name}</p>
                            <p className="text-xs text-muted-foreground">{emp.position}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Select value={record.status} onValueChange={v => updateLocal(emp.id, 'status', v)}>
                          <SelectTrigger className="w-28 mx-auto h-8 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {Object.entries(statusMap).map(([key, val]) => (
                              <SelectItem key={key} value={key}>{val.label}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Input type="time" value={record.check_in} onChange={e => updateLocal(emp.id, 'check_in', e.target.value)} className="w-28 mx-auto h-8 text-xs" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Input type="time" value={record.check_out} onChange={e => updateLocal(emp.id, 'check_out', e.target.value)} className="w-28 mx-auto h-8 text-xs" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Input type="number" min={0} step={0.5} value={record.overtime_hours} onChange={e => updateLocal(emp.id, 'overtime_hours', Number(e.target.value))} className="w-20 mx-auto h-8 text-xs text-center" />
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Button variant="ghost" size="sm" onClick={() => saveAttendance(emp.id)} className="gap-1.5 text-primary hover:text-primary">
                          <Save size={14} /> ذخیره
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default HRAttendance;
