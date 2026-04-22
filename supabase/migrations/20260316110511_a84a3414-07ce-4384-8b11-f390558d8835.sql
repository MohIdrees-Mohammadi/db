
-- Create supplier_returns table
CREATE TABLE public.supplier_returns (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  supplier_id UUID REFERENCES public.suppliers(id),
  purchase_id UUID REFERENCES public.purchases(id),
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  reason TEXT NOT NULL DEFAULT '',
  total_amount NUMERIC NOT NULL DEFAULT 0,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.supplier_returns ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "View supplier_returns" ON public.supplier_returns
  FOR SELECT TO public USING (
    is_super_admin(auth.uid()) OR (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
  );

CREATE POLICY "Insert supplier_returns" ON public.supplier_returns
  FOR INSERT TO public WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Update supplier_returns" ON public.supplier_returns
  FOR UPDATE TO public USING (
    is_super_admin(auth.uid()) OR ((auth.uid() = user_id) AND (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))))
  );

CREATE POLICY "Delete supplier_returns" ON public.supplier_returns
  FOR DELETE TO public USING (
    is_super_admin(auth.uid()) OR ((auth.uid() = user_id) AND (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))))
  );

-- Auto-set organization_id trigger
CREATE TRIGGER set_supplier_returns_org_id
  BEFORE INSERT ON public.supplier_returns
  FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();

-- Auto-update updated_at trigger
CREATE TRIGGER update_supplier_returns_updated_at
  BEFORE UPDATE ON public.supplier_returns
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
