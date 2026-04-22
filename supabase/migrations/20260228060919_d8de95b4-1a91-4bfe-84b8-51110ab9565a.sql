
-- HR Employees table
CREATE TABLE public.employees (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  full_name TEXT NOT NULL,
  father_name TEXT,
  phone TEXT,
  position TEXT NOT NULL,
  department TEXT,
  national_id TEXT,
  hire_date DATE NOT NULL DEFAULT CURRENT_DATE,
  base_salary NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'active',
  address TEXT,
  emergency_contact TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- HR Attendance table
CREATE TABLE public.attendance (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  check_in TIME,
  check_out TIME,
  status TEXT NOT NULL DEFAULT 'present',
  overtime_hours NUMERIC NOT NULL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(employee_id, date)
);

-- HR Payroll table
CREATE TABLE public.payroll (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  employee_id UUID NOT NULL REFERENCES public.employees(id) ON DELETE CASCADE,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  base_salary NUMERIC NOT NULL DEFAULT 0,
  overtime_amount NUMERIC NOT NULL DEFAULT 0,
  bonus NUMERIC NOT NULL DEFAULT 0,
  deductions NUMERIC NOT NULL DEFAULT 0,
  net_salary NUMERIC NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  paid_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payroll ENABLE ROW LEVEL SECURITY;

-- Auto-set organization_id triggers
CREATE TRIGGER set_employees_org BEFORE INSERT ON public.employees FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_attendance_org BEFORE INSERT ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_payroll_org BEFORE INSERT ON public.payroll FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();

-- Updated_at triggers
CREATE TRIGGER update_employees_updated_at BEFORE UPDATE ON public.employees FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_attendance_updated_at BEFORE UPDATE ON public.attendance FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_payroll_updated_at BEFORE UPDATE ON public.payroll FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- RLS Policies for employees
CREATE POLICY "View employees" ON public.employees FOR SELECT USING (
  is_super_admin(auth.uid()) OR NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))
);
CREATE POLICY "Insert employees" ON public.employees FOR INSERT WITH CHECK (auth.uid() = user_id AND is_admin(auth.uid()));
CREATE POLICY "Update employees" ON public.employees FOR UPDATE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);
CREATE POLICY "Delete employees" ON public.employees FOR DELETE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);

-- RLS Policies for attendance
CREATE POLICY "View attendance" ON public.attendance FOR SELECT USING (
  is_super_admin(auth.uid()) OR NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))
);
CREATE POLICY "Insert attendance" ON public.attendance FOR INSERT WITH CHECK (auth.uid() = user_id AND is_admin(auth.uid()));
CREATE POLICY "Update attendance" ON public.attendance FOR UPDATE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);
CREATE POLICY "Delete attendance" ON public.attendance FOR DELETE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);

-- RLS Policies for payroll
CREATE POLICY "View payroll" ON public.payroll FOR SELECT USING (
  is_super_admin(auth.uid()) OR NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))
);
CREATE POLICY "Insert payroll" ON public.payroll FOR INSERT WITH CHECK (auth.uid() = user_id AND is_admin(auth.uid()));
CREATE POLICY "Update payroll" ON public.payroll FOR UPDATE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);
CREATE POLICY "Delete payroll" ON public.payroll FOR DELETE USING (
  is_super_admin(auth.uid()) OR (is_admin(auth.uid()) AND NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
);
