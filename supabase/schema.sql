-- Poultry Batch Tracker - Database Schema (Updated)
-- This schema supports tracking of meat and layer batches with expenses and sales
-- Run this in your Supabase SQL Editor

-- ============================================
-- STEP 1: DROP OLD TABLES (if they exist)
-- ============================================
DROP TABLE IF EXISTS public.sales CASCADE;
DROP TABLE IF EXISTS public.expenses CASCADE;
DROP TABLE IF EXISTS public.breeds CASCADE;
DROP TABLE IF EXISTS public.batches CASCADE;

-- ============================================
-- STEP 2: CREATE TABLES
-- ============================================

-- Batches Table (replaces 'breeds')
CREATE TABLE public.batches (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name text NOT NULL,
    type text NOT NULL CHECK (type IN ('meat', 'layer')),
    status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'completed')),
    start_date date NOT NULL,
    initial_count integer NOT NULL CHECK (initial_count > 0),
    created_at timestamptz DEFAULT NOW(),
    updated_at timestamptz DEFAULT NOW(),
    deleted_at timestamptz DEFAULT NULL
);

-- Expenses Table
CREATE TABLE public.expenses (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    category text NOT NULL CHECK (category IN ('feed', 'medicine', 'utilities', 'other')),
    item_name text NOT NULL,
    feed_type text,
    quantity numeric CHECK (quantity > 0),
    price_per_unit numeric CHECK (price_per_unit >= 0),
    amount numeric NOT NULL CHECK (amount >= 0),
    unit_type text DEFAULT 'bora',
    date date NOT NULL,
    notes text,
    created_at timestamptz DEFAULT NOW(),
    deleted_at timestamptz DEFAULT NULL
);

-- Sales Table
CREATE TABLE public.sales (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    batch_id uuid NOT NULL REFERENCES public.batches(id) ON DELETE CASCADE,
    type text NOT NULL CHECK (type IN ('meat', 'eggs', 'manure')),
    quantity_count integer NOT NULL CHECK (quantity_count > 0),
    weight_kg numeric CHECK (weight_kg >= 0),
    price_per_unit numeric NOT NULL CHECK (price_per_unit >= 0),
    total_revenue numeric GENERATED ALWAYS AS (quantity_count * price_per_unit) STORED,
    date date NOT NULL,
    created_at timestamptz DEFAULT NOW(),
    deleted_at timestamptz DEFAULT NULL
);

-- ============================================
-- STEP 3: CREATE INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_batches_user_id ON public.batches(user_id);
CREATE INDEX idx_batches_status ON public.batches(status);
CREATE INDEX idx_batches_user_status ON public.batches(user_id, status);
CREATE INDEX idx_batches_deleted_at ON public.batches(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX idx_expenses_user_id ON public.expenses(user_id);
CREATE INDEX idx_expenses_batch_id ON public.expenses(batch_id);
CREATE INDEX idx_expenses_user_batch ON public.expenses(user_id, batch_id);
CREATE INDEX idx_expenses_date ON public.expenses(date);
CREATE INDEX idx_expenses_deleted_at ON public.expenses(deleted_at) WHERE deleted_at IS NULL;

CREATE INDEX idx_sales_user_id ON public.sales(user_id);
CREATE INDEX idx_sales_batch_id ON public.sales(batch_id);
CREATE INDEX idx_sales_user_batch ON public.sales(user_id, batch_id);
CREATE INDEX idx_sales_date ON public.sales(date);
CREATE INDEX idx_sales_type ON public.sales(type);
CREATE INDEX idx_sales_deleted_at ON public.sales(deleted_at) WHERE deleted_at IS NULL;

-- ============================================
-- STEP 4: ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sales ENABLE ROW LEVEL SECURITY;

-- ============================================
-- STEP 5: CREATE RLS POLICIES
-- ============================================

-- Batches Policies
CREATE POLICY "Users can view their own batches" ON public.batches
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can view their own deleted batches" ON public.batches
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NOT NULL);

CREATE POLICY "Users can insert their own batches" ON public.batches
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own batches" ON public.batches
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can soft delete their own batches" ON public.batches
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can permanently delete their own batches" ON public.batches
    FOR DELETE USING (auth.uid() = user_id);

-- Expenses Policies
CREATE POLICY "Users can view their own expenses" ON public.expenses
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can view their own deleted expenses" ON public.expenses
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NOT NULL);

CREATE POLICY "Users can insert their own expenses" ON public.expenses
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own expenses" ON public.expenses
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can soft delete their own expenses" ON public.expenses
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can permanently delete their own expenses" ON public.expenses
    FOR DELETE USING (auth.uid() = user_id);

-- Sales Policies
CREATE POLICY "Users can view their own sales" ON public.sales
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NULL);

CREATE POLICY "Users can view their own deleted sales" ON public.sales
    FOR SELECT USING (auth.uid() = user_id AND deleted_at IS NOT NULL);

CREATE POLICY "Users can insert their own sales" ON public.sales
    FOR INSERT WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own sales" ON public.sales
    FOR UPDATE USING (auth.uid() = user_id);

CREATE POLICY "Users can soft delete their own sales" ON public.sales
    FOR UPDATE USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can permanently delete their own sales" ON public.sales
    FOR DELETE USING (auth.uid() = user_id);

-- ============================================
-- STEP 6: CREATE TRIGGER FUNCTION FOR UPDATED_AT
-- ============================================
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER batches_updated_at
    BEFORE UPDATE ON public.batches
    FOR EACH ROW
    EXECUTE FUNCTION public.handle_updated_at();

-- ============================================
-- STEP 7: CREATE HELPER VIEWS
-- ============================================

-- View for batch summary (total expenses and sales - excludes deleted)
CREATE OR REPLACE VIEW public.batch_summary AS
SELECT 
    b.id AS batch_id,
    b.user_id,
    b.name,
    b.type,
    b.status,
    b.start_date,
    b.initial_count,
    COALESCE(e.total_expenses, 0) AS total_expenses,
    COALESCE(s.total_sales, 0) AS total_sales,
    COALESCE(s.total_sales, 0) - COALESCE(e.total_expenses, 0) AS net_profit
FROM public.batches b
LEFT JOIN (
    SELECT batch_id, SUM(amount) AS total_expenses
    FROM public.expenses
    WHERE deleted_at IS NULL
    GROUP BY batch_id
) e ON b.id = e.batch_id
LEFT JOIN (
    SELECT batch_id, SUM(total_revenue) AS total_sales
    FROM public.sales
    WHERE deleted_at IS NULL
    GROUP BY batch_id
) s ON b.id = s.batch_id
WHERE b.deleted_at IS NULL;

-- View for sales breakdown by type (excludes deleted)
CREATE OR REPLACE VIEW public.sales_by_type AS
SELECT 
    batch_id,
    type,
    SUM(quantity_count) AS total_quantity,
    SUM(total_revenue) AS total_revenue
FROM public.sales
WHERE deleted_at IS NULL
GROUP BY batch_id, type;

-- View for deleted expenses (Recycle Bin)
CREATE OR REPLACE VIEW public.deleted_expenses AS
SELECT 
    e.*,
    b.name AS batch_name,
    CASE 
        WHEN e.deleted_at < NOW() - INTERVAL '30 days' THEN true 
        ELSE false 
    END AS can_permanently_delete,
    CASE 
        WHEN e.deleted_at < NOW() - INTERVAL '30 days' THEN 0
        ELSE EXTRACT(EPOCH FROM (e.deleted_at + INTERVAL '30 days' - NOW())) / 86400
    END AS days_remaining
FROM public.expenses e
LEFT JOIN public.batches b ON e.batch_id = b.id
WHERE e.deleted_at IS NOT NULL;

-- View for deleted sales (Recycle Bin)
CREATE OR REPLACE VIEW public.deleted_sales AS
SELECT 
    s.*,
    b.name AS batch_name,
    CASE 
        WHEN s.deleted_at < NOW() - INTERVAL '30 days' THEN true 
        ELSE false 
    END AS can_permanently_delete,
    CASE 
        WHEN s.deleted_at < NOW() - INTERVAL '30 days' THEN 0
        ELSE EXTRACT(EPOCH FROM (s.deleted_at + INTERVAL '30 days' - NOW())) / 86400
    END AS days_remaining
FROM public.sales s
LEFT JOIN public.batches b ON s.batch_id = b.id
WHERE s.deleted_at IS NOT NULL;

-- View for deleted batches (Recycle Bin)
CREATE OR REPLACE VIEW public.deleted_batches AS
SELECT 
    b.*,
    CASE 
        WHEN b.deleted_at < NOW() - INTERVAL '30 days' THEN true 
        ELSE false 
    END AS can_permanently_delete,
    CASE 
        WHEN b.deleted_at < NOW() - INTERVAL '30 days' THEN 0
        ELSE EXTRACT(EPOCH FROM (b.deleted_at + INTERVAL '30 days' - NOW())) / 86400
    END AS days_remaining
FROM public.batches b
WHERE b.deleted_at IS NOT NULL;

-- ============================================
-- STEP 8: GRANT PERMISSIONS
-- ============================================
GRANT ALL ON public.batches TO authenticated;
GRANT ALL ON public.expenses TO authenticated;
GRANT ALL ON public.sales TO authenticated;
GRANT ALL ON public.batch_summary TO authenticated;
GRANT ALL ON public.sales_by_type TO authenticated;
GRANT ALL ON public.deleted_expenses TO authenticated;
GRANT ALL ON public.deleted_sales TO authenticated;
GRANT ALL ON public.deleted_batches TO authenticated;

-- Enable realtime for all tables
ALTER PUBLICATION supabase_realtime ADD TABLE public.batches;
ALTER PUBLICATION supabase_realtime ADD TABLE public.expenses;
ALTER PUBLICATION supabase_realtime ADD TABLE public.sales;

-- ============================================
-- STEP 9: CLEANUP FUNCTION FOR OLD DELETED ITEMS
-- ============================================
CREATE OR REPLACE FUNCTION cleanup_old_deleted_items()
RETURNS void AS $$
BEGIN
    -- Permanently delete expenses older than 30 days
    DELETE FROM public.expenses 
    WHERE deleted_at IS NOT NULL 
    AND deleted_at < NOW() - INTERVAL '30 days';
    
    -- Permanently delete sales older than 30 days
    DELETE FROM public.sales 
    WHERE deleted_at IS NOT NULL 
    AND deleted_at < NOW() - INTERVAL '30 days';
    
    -- Permanently delete batches older than 30 days
    DELETE FROM public.batches 
    WHERE deleted_at IS NOT NULL 
    AND deleted_at < NOW() - INTERVAL '30 days';
END;
$$ LANGUAGE plpgsql;

-- ============================================
-- STEP 10: RESTORE FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION restore_deleted_item(table_name text, item_id uuid)
RETURNS boolean AS $$
DECLARE
    result boolean;
BEGIN
    IF table_name = 'expenses' THEN
        UPDATE public.expenses 
        SET deleted_at = NULL 
        WHERE id = item_id AND deleted_at IS NOT NULL;
        result := FOUND;
    ELSIF table_name = 'sales' THEN
        UPDATE public.sales 
        SET deleted_at = NULL 
        WHERE id = item_id AND deleted_at IS NOT NULL;
        result := FOUND;
    ELSIF table_name = 'batches' THEN
        UPDATE public.batches 
        SET deleted_at = NULL 
        WHERE id = item_id AND deleted_at IS NOT NULL;
        result := FOUND;
    ELSE
        result := false;
    END IF;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;
