-- Create a table for category custom fields (supports multiple fields per category)
CREATE TABLE public.category_custom_fields (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  category_id UUID NOT NULL REFERENCES public.categories(id) ON DELETE CASCADE,
  field_name TEXT NOT NULL,
  field_type TEXT NOT NULL DEFAULT 'TEXT' CHECK (field_type IN ('NUMBER', 'TEXT')),
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.category_custom_fields ENABLE ROW LEVEL SECURITY;

-- Create RLS policies
CREATE POLICY "Users can view their own category custom fields" 
ON public.category_custom_fields 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own category custom fields" 
ON public.category_custom_fields 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own category custom fields" 
ON public.category_custom_fields 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own category custom fields" 
ON public.category_custom_fields 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add trigger for updated_at
CREATE TRIGGER update_category_custom_fields_updated_at
BEFORE UPDATE ON public.category_custom_fields
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();