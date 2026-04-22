-- Add paid_amount and remaining_amount to sales table for installment tracking
ALTER TABLE public.sales 
ADD COLUMN paid_amount numeric NOT NULL DEFAULT 0,
ADD COLUMN remaining_amount numeric NOT NULL DEFAULT 0;

-- Create installment_payments table for flexible payment schedules
CREATE TABLE public.installment_payments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  sale_id UUID NOT NULL REFERENCES public.sales(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  due_date date,
  notes text,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.installment_payments ENABLE ROW LEVEL SECURITY;

-- Create policies for installment_payments
CREATE POLICY "Users can view their own installment payments" 
ON public.installment_payments 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own installment payments" 
ON public.installment_payments 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own installment payments" 
ON public.installment_payments 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own installment payments" 
ON public.installment_payments 
FOR DELETE 
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_installment_payments_updated_at
BEFORE UPDATE ON public.installment_payments
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();