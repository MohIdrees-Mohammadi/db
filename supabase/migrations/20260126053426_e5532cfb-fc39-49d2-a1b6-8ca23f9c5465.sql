
-- Create neighbors table (neighboring shops)
CREATE TABLE public.neighbors (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  shop_name TEXT,
  phone TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create neighbor_transactions table
CREATE TABLE public.neighbor_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  neighbor_id UUID NOT NULL REFERENCES public.neighbors(id) ON DELETE CASCADE,
  transaction_type TEXT NOT NULL CHECK (transaction_type IN ('borrowed', 'lent')),
  item_description TEXT NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  unit_price NUMERIC NOT NULL DEFAULT 0,
  total_value NUMERIC GENERATED ALWAYS AS (quantity * unit_price) STORED,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'settled')),
  settled_at TIMESTAMP WITH TIME ZONE,
  date DATE NOT NULL DEFAULT CURRENT_DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.neighbors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.neighbor_transactions ENABLE ROW LEVEL SECURITY;

-- RLS policies for neighbors
CREATE POLICY "Users can view their own neighbors" ON public.neighbors FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own neighbors" ON public.neighbors FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own neighbors" ON public.neighbors FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own neighbors" ON public.neighbors FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for neighbor_transactions
CREATE POLICY "Users can view their own neighbor_transactions" ON public.neighbor_transactions FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own neighbor_transactions" ON public.neighbor_transactions FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own neighbor_transactions" ON public.neighbor_transactions FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete their own neighbor_transactions" ON public.neighbor_transactions FOR DELETE USING (auth.uid() = user_id);

-- Triggers for updated_at
CREATE TRIGGER update_neighbors_updated_at BEFORE UPDATE ON public.neighbors FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
CREATE TRIGGER update_neighbor_transactions_updated_at BEFORE UPDATE ON public.neighbor_transactions FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();
