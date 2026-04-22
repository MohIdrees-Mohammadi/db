
-- 1. Add super_admin to enum
ALTER TYPE public.app_role ADD VALUE IF NOT EXISTS 'super_admin';

-- 2. Add organization_id to profiles FIRST
ALTER TABLE public.profiles ADD COLUMN organization_id uuid;

-- 3. Helper functions - use text cast to avoid enum commit issue
CREATE OR REPLACE FUNCTION public.get_user_org_id(_user_id uuid)
RETURNS uuid LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT organization_id FROM public.profiles WHERE user_id = _user_id LIMIT 1 $$;

CREATE OR REPLACE FUNCTION public.is_super_admin(_user_id uuid)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$ SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role::text = 'super_admin') $$;

-- 4. Organizations table
CREATE TABLE public.organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL, logo_url text,
  is_active boolean NOT NULL DEFAULT true, subscription_plan text NOT NULL DEFAULT 'restricted',
  max_users integer NOT NULL DEFAULT 1, max_products integer, max_warehouses integer DEFAULT 1,
  features jsonb NOT NULL DEFAULT '{"advanced_reports":false,"custom_invoice":false,"priority_support":false,"auto_backup":false,"training":false}'::jsonb,
  notes text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
CREATE POLICY "SA view orgs" ON public.organizations FOR SELECT USING (is_super_admin(auth.uid()));
CREATE POLICY "Org members view org" ON public.organizations FOR SELECT USING (id = get_user_org_id(auth.uid()));
CREATE POLICY "SA create orgs" ON public.organizations FOR INSERT WITH CHECK (is_super_admin(auth.uid()));
CREATE POLICY "SA update orgs" ON public.organizations FOR UPDATE USING (is_super_admin(auth.uid()));
CREATE POLICY "SA delete orgs" ON public.organizations FOR DELETE USING (is_super_admin(auth.uid()));
CREATE TRIGGER update_orgs_updated_at BEFORE UPDATE ON public.organizations FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

ALTER TABLE public.profiles ADD CONSTRAINT profiles_organization_id_fkey FOREIGN KEY (organization_id) REFERENCES public.organizations(id);

-- 5. Super admin config
CREATE TABLE public.super_admin_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), pin_code text NOT NULL DEFAULT '437337',
  created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.super_admin_config ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read pin" ON public.super_admin_config FOR SELECT USING (true);
CREATE POLICY "SA update cfg" ON public.super_admin_config FOR UPDATE USING (is_super_admin(auth.uid()));
CREATE POLICY "SA insert cfg" ON public.super_admin_config FOR INSERT WITH CHECK (is_super_admin(auth.uid()));
CREATE TRIGGER update_sa_cfg BEFORE UPDATE ON public.super_admin_config FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
INSERT INTO public.super_admin_config (pin_code) VALUES ('437337');

-- 6. Landing page content
CREATE TABLE public.landing_page_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(), section_key text NOT NULL UNIQUE,
  content jsonb NOT NULL DEFAULT '{}'::jsonb, updated_at timestamptz NOT NULL DEFAULT now(), updated_by uuid
);
ALTER TABLE public.landing_page_content ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read landing" ON public.landing_page_content FOR SELECT USING (true);
CREATE POLICY "SA update landing" ON public.landing_page_content FOR UPDATE USING (is_super_admin(auth.uid()));
CREATE POLICY "SA insert landing" ON public.landing_page_content FOR INSERT WITH CHECK (is_super_admin(auth.uid()));
CREATE POLICY "SA delete landing" ON public.landing_page_content FOR DELETE USING (is_super_admin(auth.uid()));

INSERT INTO public.landing_page_content (section_key, content) VALUES
('hero', '{"title_line1":"کسب و کار خود را","title_line2":"هوشمندانه مدیریت کنید","subtitle":"از مدیریت انبار و فروشات تا گزارشات مالی پیشرفته — همه چیز در یک پلتفرم ساده و قدرتمند","badge":"سیستم جامع مدیریت کسب و کار","cta_primary":"شروع کنید","cta_secondary":"مشاهده امکانات","hero_image_url":""}'::jsonb),
('stats', '[{"value":"+500","label":"کسب و کار فعال","icon":"Users"},{"value":"+1M","label":"فاکتور صادر شده","icon":"Receipt"},{"value":"99.9%","label":"آپ‌تایم سرور","icon":"TrendingUp"},{"value":"24/7","label":"پشتیبانی","icon":"Star"}]'::jsonb),
('features', '{"title":"همه آنچه نیاز دارید","subtitle":"ابزارهای حرفه‌ای برای مدیریت موفق کسب و کار","items":[{"title":"مدیریت موجودی","desc":"کنترل کامل انبار، محصولات و دسته‌بندی‌ها با هشدار موجودی کم","icon":"Package","color":"primary"},{"title":"فروشات و خریدها","desc":"ثبت و پیگیری تمام فروشات نقدی و قسطی با فاکتور حرفه‌ای","icon":"ShoppingCart","color":"success"},{"title":"مشتریان و ضامنین","desc":"مدیریت کامل مشتریان، بدهی‌ها و ضامنین با جزئیات دقیق","icon":"Users","color":"warning"},{"title":"گزارشات جامع","desc":"گزارشات مالی، فروش و سود با نمودارهای تعاملی و حرفه‌ای","icon":"BarChart3","color":"primary"},{"title":"چند انباری","desc":"مدیریت چندین انبار با انتقال موجودی بین آنها","icon":"Warehouse","color":"success"},{"title":"امنیت و دسترسی","desc":"سطوح دسترسی مختلف برای ادمین، فروشنده و انبار‌دار","icon":"Shield","color":"warning"}]}'::jsonb),
('pricing', '{"title":"پلان مناسب خود را انتخاب کنید","subtitle":"پلان مناسب نیاز خود را انتخاب کنید","plans":[{"name":"ماهانه محدود","price":"1,500","period":"AFN / ماهانه","features":["محصولات محدود","۱ انبار","گزارشات پایه","۱ کاربر","پشتیبانی عادی"],"highlighted":false},{"name":"ماهانه نامحدود","price":"3,000","period":"AFN / ماهانه","features":["محصولات نامحدود","انبارهای نامحدود","گزارشات پیشرفته","کاربران نامحدود","پشتیبانی اولویت‌دار","فاکتور سفارشی"],"highlighted":true},{"name":"خرید کامل سیستم","price":"توافقی","period":"یکبار پرداخت","features":["همه امکانات نامحدود","کاربران نامحدود","نصب اختصاصی","پشتیبانی ۲۴/۷","آموزش اختصاصی","بکاپ خودکار"],"highlighted":false}]}'::jsonb),
('contact', '{"title":"با ما در ارتباط باشید","subtitle":"سوالی دارید؟ تیم پشتیبانی ما آماده کمک به شماست.","phone":"+93 70 123 4567","email":"info@example.com","address":"کابل، افغانستان"}'::jsonb),
('navbar', '{"brand_name":"تجارت‌یار"}'::jsonb),
('footer', '{"brand_name":"تجارت‌یار","copyright":"© 2025 All rights reserved."}'::jsonb);

-- 7. Add organization_id to all data tables
ALTER TABLE public.products ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.categories ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.customers ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.suppliers ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.sales ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.purchases ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.returns ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.expenses ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.guarantors ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.neighbors ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.neighbor_transactions ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.installment_payments ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.units ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.warehouses ADD COLUMN organization_id uuid REFERENCES public.organizations(id);
ALTER TABLE public.category_custom_fields ADD COLUMN organization_id uuid REFERENCES public.organizations(id);

-- 8. Auto-set organization_id trigger
CREATE OR REPLACE FUNCTION public.set_organization_id()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public
AS $$ BEGIN
  IF NEW.organization_id IS NULL AND NEW.user_id IS NOT NULL THEN
    NEW.organization_id := (SELECT organization_id FROM public.profiles WHERE user_id = NEW.user_id LIMIT 1);
  END IF; RETURN NEW;
END; $$;

CREATE TRIGGER set_org_products BEFORE INSERT ON public.products FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_categories BEFORE INSERT ON public.categories FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_customers BEFORE INSERT ON public.customers FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_suppliers BEFORE INSERT ON public.suppliers FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_sales BEFORE INSERT ON public.sales FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_purchases BEFORE INSERT ON public.purchases FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_returns BEFORE INSERT ON public.returns FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_expenses BEFORE INSERT ON public.expenses FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_guarantors BEFORE INSERT ON public.guarantors FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_neighbors BEFORE INSERT ON public.neighbors FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_ntxns BEFORE INSERT ON public.neighbor_transactions FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_installments BEFORE INSERT ON public.installment_payments FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_units BEFORE INSERT ON public.units FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_warehouses BEFORE INSERT ON public.warehouses FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();
CREATE TRIGGER set_org_ccf BEFORE INSERT ON public.category_custom_fields FOR EACH ROW EXECUTE FUNCTION public.set_organization_id();

-- 9. Drop and recreate RLS policies with org isolation
DROP POLICY IF EXISTS "Authenticated users can view all products" ON public.products;
DROP POLICY IF EXISTS "Users can create their own products" ON public.products;
DROP POLICY IF EXISTS "Users can update their own products" ON public.products;
DROP POLICY IF EXISTS "Users can delete their own products" ON public.products;
CREATE POLICY "View products" ON public.products FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert products" ON public.products FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update products" ON public.products FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete products" ON public.products FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all categories" ON public.categories;
DROP POLICY IF EXISTS "Users can create their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can update their own categories" ON public.categories;
DROP POLICY IF EXISTS "Users can delete their own categories" ON public.categories;
CREATE POLICY "View categories" ON public.categories FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert categories" ON public.categories FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update categories" ON public.categories FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete categories" ON public.categories FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all customers" ON public.customers;
DROP POLICY IF EXISTS "Users can create their own customers" ON public.customers;
DROP POLICY IF EXISTS "Users can update their own customers" ON public.customers;
DROP POLICY IF EXISTS "Users can delete their own customers" ON public.customers;
CREATE POLICY "View customers" ON public.customers FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert customers" ON public.customers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update customers" ON public.customers FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete customers" ON public.customers FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can create their own suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can update their own suppliers" ON public.suppliers;
DROP POLICY IF EXISTS "Users can delete their own suppliers" ON public.suppliers;
CREATE POLICY "View suppliers" ON public.suppliers FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert suppliers" ON public.suppliers FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update suppliers" ON public.suppliers FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete suppliers" ON public.suppliers FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all sales" ON public.sales;
DROP POLICY IF EXISTS "Users can create their own sales" ON public.sales;
DROP POLICY IF EXISTS "Users can update their own sales" ON public.sales;
DROP POLICY IF EXISTS "Users can delete their own sales" ON public.sales;
CREATE POLICY "View sales" ON public.sales FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert sales" ON public.sales FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update sales" ON public.sales FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete sales" ON public.sales FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users can create their own purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users can update their own purchases" ON public.purchases;
DROP POLICY IF EXISTS "Users can delete their own purchases" ON public.purchases;
CREATE POLICY "View purchases" ON public.purchases FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert purchases" ON public.purchases FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update purchases" ON public.purchases FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete purchases" ON public.purchases FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all returns" ON public.returns;
DROP POLICY IF EXISTS "Users can create their own returns" ON public.returns;
DROP POLICY IF EXISTS "Users can update their own returns" ON public.returns;
DROP POLICY IF EXISTS "Users can delete their own returns" ON public.returns;
CREATE POLICY "View returns" ON public.returns FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert returns" ON public.returns FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update returns" ON public.returns FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete returns" ON public.returns FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can create their own expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can update their own expenses" ON public.expenses;
DROP POLICY IF EXISTS "Users can delete their own expenses" ON public.expenses;
CREATE POLICY "View expenses" ON public.expenses FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert expenses" ON public.expenses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update expenses" ON public.expenses FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete expenses" ON public.expenses FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all guarantors" ON public.guarantors;
DROP POLICY IF EXISTS "Users can create their own guarantors" ON public.guarantors;
DROP POLICY IF EXISTS "Users can update their own guarantors" ON public.guarantors;
DROP POLICY IF EXISTS "Users can delete their own guarantors" ON public.guarantors;
CREATE POLICY "View guarantors" ON public.guarantors FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert guarantors" ON public.guarantors FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update guarantors" ON public.guarantors FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete guarantors" ON public.guarantors FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all neighbors" ON public.neighbors;
DROP POLICY IF EXISTS "Users can create their own neighbors" ON public.neighbors;
DROP POLICY IF EXISTS "Users can update their own neighbors" ON public.neighbors;
DROP POLICY IF EXISTS "Users can delete their own neighbors" ON public.neighbors;
CREATE POLICY "View neighbors" ON public.neighbors FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert neighbors" ON public.neighbors FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update neighbors" ON public.neighbors FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete neighbors" ON public.neighbors FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all neighbor transactions" ON public.neighbor_transactions;
DROP POLICY IF EXISTS "Users can create their own neighbor_transactions" ON public.neighbor_transactions;
DROP POLICY IF EXISTS "Users can update their own neighbor_transactions" ON public.neighbor_transactions;
DROP POLICY IF EXISTS "Users can delete their own neighbor_transactions" ON public.neighbor_transactions;
CREATE POLICY "View ntxns" ON public.neighbor_transactions FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert ntxns" ON public.neighbor_transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update ntxns" ON public.neighbor_transactions FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete ntxns" ON public.neighbor_transactions FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all installment payments" ON public.installment_payments;
DROP POLICY IF EXISTS "Users can create their own installment payments" ON public.installment_payments;
DROP POLICY IF EXISTS "Users can update their own installment payments" ON public.installment_payments;
DROP POLICY IF EXISTS "Users can delete their own installment payments" ON public.installment_payments;
CREATE POLICY "View installments" ON public.installment_payments FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert installments" ON public.installment_payments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update installments" ON public.installment_payments FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete installments" ON public.installment_payments FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all units" ON public.units;
DROP POLICY IF EXISTS "Users can create their own units" ON public.units;
DROP POLICY IF EXISTS "Users can update their own units" ON public.units;
DROP POLICY IF EXISTS "Users can delete their own units" ON public.units;
CREATE POLICY "View units" ON public.units FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert units" ON public.units FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update units" ON public.units FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete units" ON public.units FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all warehouses" ON public.warehouses;
DROP POLICY IF EXISTS "Users can create their own warehouses" ON public.warehouses;
DROP POLICY IF EXISTS "Users can update their own warehouses" ON public.warehouses;
DROP POLICY IF EXISTS "Users can delete their own warehouses" ON public.warehouses;
CREATE POLICY "View warehouses" ON public.warehouses FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert warehouses" ON public.warehouses FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update warehouses" ON public.warehouses FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete warehouses" ON public.warehouses FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

DROP POLICY IF EXISTS "Authenticated users can view all category custom fields" ON public.category_custom_fields;
DROP POLICY IF EXISTS "Users can create their own category custom fields" ON public.category_custom_fields;
DROP POLICY IF EXISTS "Users can update their own category custom fields" ON public.category_custom_fields;
DROP POLICY IF EXISTS "Users can delete their own category custom fields" ON public.category_custom_fields;
CREATE POLICY "View ccf" ON public.category_custom_fields FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()));
CREATE POLICY "Insert ccf" ON public.category_custom_fields FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update ccf" ON public.category_custom_fields FOR UPDATE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));
CREATE POLICY "Delete ccf" ON public.category_custom_fields FOR DELETE USING (is_super_admin(auth.uid()) OR (auth.uid() = user_id AND organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid())));

-- PROFILES
DROP POLICY IF EXISTS "Authenticated users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
DROP POLICY IF EXISTS "Admins can delete profiles" ON public.profiles;
CREATE POLICY "View profiles" ON public.profiles FOR SELECT USING (is_super_admin(auth.uid()) OR organization_id IS NOT DISTINCT FROM get_user_org_id(auth.uid()) OR user_id = auth.uid());
CREATE POLICY "Insert profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Update profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id OR is_admin(auth.uid()) OR is_super_admin(auth.uid()));
CREATE POLICY "Delete profile" ON public.profiles FOR DELETE USING (is_admin(auth.uid()) OR is_super_admin(auth.uid()));

-- USER_ROLES
DROP POLICY IF EXISTS "Admins can create user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can delete user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can update user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all user roles" ON public.user_roles;
DROP POLICY IF EXISTS "Authenticated users can view all roles" ON public.user_roles;
CREATE POLICY "View roles" ON public.user_roles FOR SELECT USING (true);
CREATE POLICY "Manage roles" ON public.user_roles FOR INSERT WITH CHECK (is_admin(auth.uid()) OR is_super_admin(auth.uid()));
CREATE POLICY "Update roles" ON public.user_roles FOR UPDATE USING (is_admin(auth.uid()) OR is_super_admin(auth.uid()));
CREATE POLICY "Delete roles" ON public.user_roles FOR DELETE USING (is_admin(auth.uid()) OR is_super_admin(auth.uid()));

-- 10. Update handle_new_user for super_admin first user
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $$ BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, SPLIT_PART(NEW.email, '@', 1));
  IF NOT EXISTS (SELECT 1 FROM public.user_roles LIMIT 1) THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'super_admin');
  END IF;
  RETURN NEW;
END; $$;

-- 11. Storage bucket
INSERT INTO storage.buckets (id, name, public) VALUES ('app-assets', 'app-assets', true);
CREATE POLICY "View app assets" ON storage.objects FOR SELECT USING (bucket_id = 'app-assets');
CREATE POLICY "SA upload assets" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'app-assets' AND public.is_super_admin(auth.uid()));
CREATE POLICY "SA update assets" ON storage.objects FOR UPDATE USING (bucket_id = 'app-assets' AND public.is_super_admin(auth.uid()));
CREATE POLICY "SA delete assets" ON storage.objects FOR DELETE USING (bucket_id = 'app-assets' AND public.is_super_admin(auth.uid()));
