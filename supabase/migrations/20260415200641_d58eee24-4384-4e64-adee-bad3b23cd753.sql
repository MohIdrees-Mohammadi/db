
-- Create cameras table for CCTV management
CREATE TABLE public.cameras (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  organization_id UUID REFERENCES public.organizations(id),
  name TEXT NOT NULL,
  stream_url TEXT NOT NULL,
  location TEXT,
  category TEXT DEFAULT 'general',
  is_active BOOLEAN NOT NULL DEFAULT true,
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.cameras ENABLE ROW LEVEL SECURITY;

-- Auto-set organization_id
CREATE TRIGGER set_cameras_org_id
  BEFORE INSERT ON public.cameras
  FOR EACH ROW
  EXECUTE FUNCTION public.set_organization_id();

-- Auto-update updated_at
CREATE TRIGGER update_cameras_updated_at
  BEFORE UPDATE ON public.cameras
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- RLS policies: only admins can manage, org members can view
CREATE POLICY "View cameras" ON public.cameras
  FOR SELECT USING (
    is_super_admin(auth.uid()) OR
    (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid())))
  );

CREATE POLICY "Insert cameras" ON public.cameras
  FOR INSERT WITH CHECK (
    auth.uid() = user_id AND is_admin(auth.uid())
  );

CREATE POLICY "Update cameras" ON public.cameras
  FOR UPDATE USING (
    is_super_admin(auth.uid()) OR
    (is_admin(auth.uid()) AND (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))))
  );

CREATE POLICY "Delete cameras" ON public.cameras
  FOR DELETE USING (
    is_super_admin(auth.uid()) OR
    (is_admin(auth.uid()) AND (NOT (organization_id IS DISTINCT FROM get_user_org_id(auth.uid()))))
  );
