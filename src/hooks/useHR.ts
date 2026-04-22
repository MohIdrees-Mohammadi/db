import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { toast } from 'sonner';

export interface Employee {
  id: string;
  user_id: string;
  organization_id: string | null;
  full_name: string;
  father_name: string | null;
  phone: string | null;
  position: string;
  department: string | null;
  national_id: string | null;
  hire_date: string;
  base_salary: number;
  status: string;
  address: string | null;
  emergency_contact: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: string;
  user_id: string;
  organization_id: string | null;
  employee_id: string;
  date: string;
  check_in: string | null;
  check_out: string | null;
  status: string;
  overtime_hours: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Payroll {
  id: string;
  user_id: string;
  organization_id: string | null;
  employee_id: string;
  period_start: string;
  period_end: string;
  base_salary: number;
  overtime_amount: number;
  bonus: number;
  deductions: number;
  net_salary: number;
  status: string;
  paid_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

// ─── Employees ───
export const useEmployees = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['employees'],
    queryFn: async (): Promise<Employee[]> => {
      const { data, error } = await supabase
        .from('employees')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as Employee[];
    },
    enabled: !!user,
  });
};

export const useEmployeeMutations = () => {
  const qc = useQueryClient();
  const { user } = useAuth();

  const addEmployee = useMutation({
    mutationFn: async (emp: Omit<Employee, 'id' | 'user_id' | 'organization_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('employees')
        .insert({ ...emp, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast.success('کارمند با موفقیت اضافه شد');
    },
    onError: () => toast.error('خطا در افزودن کارمند'),
  });

  const updateEmployee = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Employee> & { id: string }) => {
      const { data, error } = await supabase
        .from('employees')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast.success('اطلاعات کارمند بروزرسانی شد');
    },
    onError: () => toast.error('خطا در بروزرسانی'),
  });

  const deleteEmployee = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from('employees').delete().eq('id', id);
      if (error) throw error;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['employees'] });
      toast.success('کارمند حذف شد');
    },
    onError: () => toast.error('خطا در حذف کارمند'),
  });

  return { addEmployee, updateEmployee, deleteEmployee };
};

// ─── Attendance ───
export const useAttendance = (date?: string) => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['attendance', date],
    queryFn: async (): Promise<(Attendance & { employee?: Employee })[]> => {
      let query = supabase.from('attendance').select('*, employee:employees(*)');
      if (date) query = query.eq('date', date);
      const { data, error } = await query.order('date', { ascending: false });
      if (error) throw error;
      return data as unknown as (Attendance & { employee?: Employee })[];
    },
    enabled: !!user,
  });
};

export const useAttendanceMutations = () => {
  const qc = useQueryClient();
  const { user } = useAuth();

  const markAttendance = useMutation({
    mutationFn: async (record: { employee_id: string; date: string; status: string; check_in?: string; check_out?: string; overtime_hours?: number; notes?: string }) => {
      const { data, error } = await supabase
        .from('attendance')
        .upsert({ ...record, user_id: user!.id } as any, { onConflict: 'employee_id,date' })
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['attendance'] });
      toast.success('حاضری ثبت شد');
    },
    onError: () => toast.error('خطا در ثبت حاضری'),
  });

  return { markAttendance };
};

// ─── Payroll ───
export const usePayroll = () => {
  const { user } = useAuth();
  return useQuery({
    queryKey: ['payroll'],
    queryFn: async (): Promise<(Payroll & { employee?: Employee })[]> => {
      const { data, error } = await supabase
        .from('payroll')
        .select('*, employee:employees(*)')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return data as unknown as (Payroll & { employee?: Employee })[];
    },
    enabled: !!user,
  });
};

export const usePayrollMutations = () => {
  const qc = useQueryClient();
  const { user } = useAuth();

  const createPayroll = useMutation({
    mutationFn: async (record: Omit<Payroll, 'id' | 'user_id' | 'organization_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await supabase
        .from('payroll')
        .insert({ ...record, user_id: user!.id } as any)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll'] });
      toast.success('فیش حقوقی ایجاد شد');
    },
    onError: () => toast.error('خطا در ایجاد فیش حقوقی'),
  });

  const updatePayroll = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Payroll> & { id: string }) => {
      const { data, error } = await supabase
        .from('payroll')
        .update(updates as any)
        .eq('id', id)
        .select()
        .single();
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['payroll'] });
      toast.success('فیش حقوقی بروزرسانی شد');
    },
    onError: () => toast.error('خطا در بروزرسانی'),
  });

  return { createPayroll, updatePayroll };
};
