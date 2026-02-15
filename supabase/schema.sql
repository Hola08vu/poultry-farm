-- Poultry Operations Tracker Database Schema
-- Run this in your Supabase SQL Editor

-- ============================================
-- 1. BREEDS TABLE
-- ============================================
CREATE TABLE breeds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE breeds ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own breeds
CREATE POLICY "Users can only access their own breeds" ON breeds
    FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 2. EXPENSES TABLE
-- ============================================
CREATE TABLE expenses (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    breed_id UUID REFERENCES breeds(id) ON DELETE SET NULL,
    category TEXT NOT NULL CHECK (category IN ('feed', 'medicine', 'utilities', 'other')),
    amount NUMERIC NOT NULL CHECK (amount >= 0),
    date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own expenses
CREATE POLICY "Users can only access their own expenses" ON expenses
    FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 3. SALES TABLE
-- ============================================
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    breed_id UUID REFERENCES breeds(id) ON DELETE SET NULL,
    weight_kg NUMERIC NOT NULL CHECK (weight_kg >= 0),
    price_per_kg NUMERIC NOT NULL CHECK (price_per_kg >= 0),
    total_revenue NUMERIC NOT NULL CHECK (total_revenue >= 0),
    date DATE DEFAULT CURRENT_DATE,
    notes TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;

-- RLS Policy: Users can only access their own sales
CREATE POLICY "Users can only access their own sales" ON sales
    FOR ALL USING (auth.uid() = user_id);

-- ============================================
-- 4. INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX idx_breeds_user_id ON breeds(user_id);
CREATE INDEX idx_expenses_user_id ON expenses(user_id);
CREATE INDEX idx_expenses_breed_id ON expenses(breed_id);
CREATE INDEX idx_expenses_date ON expenses(date);
CREATE INDEX idx_sales_user_id ON sales(user_id);
CREATE INDEX idx_sales_breed_id ON sales(breed_id);
CREATE INDEX idx_sales_date ON sales(date);

-- ============================================
-- 5. FUNCTION TO AUTO-CALCULATE TOTAL REVENUE
-- ============================================
CREATE OR REPLACE FUNCTION calculate_total_revenue()
RETURNS TRIGGER AS $$
BEGIN
    NEW.total_revenue := NEW.weight_kg * NEW.price_per_kg;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger to auto-calculate total_revenue on insert/update
DROP TRIGGER IF EXISTS trigger_calculate_total_revenue ON sales;
CREATE TRIGGER trigger_calculate_total_revenue
    BEFORE INSERT OR UPDATE ON sales
    FOR EACH ROW
    EXECUTE FUNCTION calculate_total_revenue();

-- ============================================
-- 6. VIEWS FOR DASHBOARD
-- ============================================

-- View for monthly summary
CREATE OR REPLACE VIEW monthly_summary AS
SELECT 
    DATE_TRUNC('month', date) as month,
    user_id,
    SUM(CASE WHEN type = 'sale' THEN amount ELSE 0 END) as total_revenue,
    SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as total_expenses,
    SUM(CASE WHEN type = 'sale' THEN amount ELSE -amount END) as net_profit
FROM (
    SELECT date, user_id, total_revenue as amount, 'sale' as type FROM sales
    UNION ALL
    SELECT date, user_id, amount, 'expense' as type FROM expenses
) combined
GROUP BY DATE_TRUNC('month', date), user_id;
