
-- Update all SELECT policies to allow all authenticated users to see all data
-- This is a team/shop system where data should be shared

-- Categories
DROP POLICY IF EXISTS "Users can view their own categories" ON public.categories;
CREATE POLICY "Authenticated users can view all categories" ON public.categories FOR SELECT TO authenticated USING (true);

-- Category custom fields
DROP POLICY IF EXISTS "Users can view their own category custom fields" ON public.category_custom_fields;
CREATE POLICY "Authenticated users can view all category custom fields" ON public.category_custom_fields FOR SELECT TO authenticated USING (true);

-- Customers
DROP POLICY IF EXISTS "Users can view their own customers" ON public.customers;
CREATE POLICY "Authenticated users can view all customers" ON public.customers FOR SELECT TO authenticated USING (true);

-- Expenses
DROP POLICY IF EXISTS "Users can view their own expenses" ON public.expenses;
CREATE POLICY "Authenticated users can view all expenses" ON public.expenses FOR SELECT TO authenticated USING (true);

-- Guarantors
DROP POLICY IF EXISTS "Users can view their own guarantors" ON public.guarantors;
CREATE POLICY "Authenticated users can view all guarantors" ON public.guarantors FOR SELECT TO authenticated USING (true);

-- Installment payments
DROP POLICY IF EXISTS "Users can view their own installment payments" ON public.installment_payments;
CREATE POLICY "Authenticated users can view all installment payments" ON public.installment_payments FOR SELECT TO authenticated USING (true);

-- Neighbor transactions
DROP POLICY IF EXISTS "Users can view their own neighbor_transactions" ON public.neighbor_transactions;
CREATE POLICY "Authenticated users can view all neighbor transactions" ON public.neighbor_transactions FOR SELECT TO authenticated USING (true);

-- Neighbors
DROP POLICY IF EXISTS "Users can view their own neighbors" ON public.neighbors;
CREATE POLICY "Authenticated users can view all neighbors" ON public.neighbors FOR SELECT TO authenticated USING (true);

-- Products
DROP POLICY IF EXISTS "Users can view their own products" ON public.products;
CREATE POLICY "Authenticated users can view all products" ON public.products FOR SELECT TO authenticated USING (true);

-- Profiles
DROP POLICY IF EXISTS "Profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Authenticated users can view all profiles" ON public.profiles FOR SELECT TO authenticated USING (true);

-- Purchases
DROP POLICY IF EXISTS "Users can view their own purchases" ON public.purchases;
CREATE POLICY "Authenticated users can view all purchases" ON public.purchases FOR SELECT TO authenticated USING (true);

-- Returns
DROP POLICY IF EXISTS "Users can view their own returns" ON public.returns;
CREATE POLICY "Authenticated users can view all returns" ON public.returns FOR SELECT TO authenticated USING (true);

-- Sales
DROP POLICY IF EXISTS "Users can view their own sales" ON public.sales;
CREATE POLICY "Authenticated users can view all sales" ON public.sales FOR SELECT TO authenticated USING (true);

-- Suppliers
DROP POLICY IF EXISTS "Users can view their own suppliers" ON public.suppliers;
CREATE POLICY "Authenticated users can view all suppliers" ON public.suppliers FOR SELECT TO authenticated USING (true);

-- Units
DROP POLICY IF EXISTS "Users can view their own units" ON public.units;
CREATE POLICY "Authenticated users can view all units" ON public.units FOR SELECT TO authenticated USING (true);

-- User roles
DROP POLICY IF EXISTS "Users can view their own roles" ON public.user_roles;
DROP POLICY IF EXISTS "Admins can view all roles" ON public.user_roles;
CREATE POLICY "Authenticated users can view all roles" ON public.user_roles FOR SELECT TO authenticated USING (true);

-- Warehouses
DROP POLICY IF EXISTS "Users can view their own warehouses" ON public.warehouses;
CREATE POLICY "Authenticated users can view all warehouses" ON public.warehouses FOR SELECT TO authenticated USING (true);
