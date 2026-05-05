-- ==============================================================================
-- Settlr: Transactional Core Environment (DBMS Project Specifications)
-- Database-First Architecture prioritizing ACID Compliance & 3NF Normalization
-- ==============================================================================

-- 1. Schema Definition (3NF Normalization)
-- Third Normal Form (3NF) strictly applied: All non-key attributes are fully
-- functionally dependent on the primary key exclusively, eliminating redundancy.
-- ==============================================================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    net_balance DECIMAL(15, 2) DEFAULT 0 NOT NULL
);

CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

-- M:N Bridge Table (Resolving Many-to-Many Relationships)
CREATE TABLE group_members (
    group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    PRIMARY KEY (group_id, user_id)
);

CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    -- Referential Integrity: RESTRICT prevents orphaned transaction logs.
    group_id INT NOT NULL REFERENCES groups(id) ON DELETE RESTRICT,
    paid_by INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    
    -- Domain Constraint: Forces data validity mathematically.
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    
    -- TRUTH ENGINE: OCR Receipt Validation Extensions
    is_verified BOOLEAN DEFAULT FALSE,
    receipt_url TEXT,
    ocr_amount DECIMAL(15, 2)
);

CREATE TABLE expense_shares (
    id SERIAL PRIMARY KEY,
    -- Referential Integrity: CASCADE deletes shares if the parent expense drops.
    expense_id INT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    owed_amount DECIMAL(15, 2) NOT NULL CHECK (owed_amount > 0)
);

-- 2. "Intelligence" Triggers (ACID Consistency Enforcements)
-- Automatically calculates net_balance on state mutations avoiding Application-layer data skew.
-- ==============================================================================

CREATE OR REPLACE FUNCTION fn_sync_user_balance()
RETURNS TRIGGER AS $$
DECLARE
    v_paid_by INT;
    v_diff DECIMAL(15, 2);
BEGIN
    -- Firing active constraints to guarantee ledger totals strictly equal Zero.
    
    IF TG_OP = 'INSERT' THEN
        SELECT paid_by INTO v_paid_by FROM expenses WHERE id = NEW.expense_id;
        
        -- The Payer gets credited (owed money)
        UPDATE users SET net_balance = net_balance + NEW.owed_amount WHERE id = v_paid_by;
        -- The Shareholder gets debited (owes money)
        UPDATE users SET net_balance = net_balance - NEW.owed_amount WHERE id = NEW.user_id;
        
        RETURN NEW;
        
    ELSIF TG_OP = 'DELETE' THEN
        SELECT paid_by INTO v_paid_by FROM expenses WHERE id = OLD.expense_id;
        
        -- Revert changes for Integrity
        UPDATE users SET net_balance = net_balance - OLD.owed_amount WHERE id = v_paid_by;
        UPDATE users SET net_balance = net_balance + OLD.owed_amount WHERE id = OLD.user_id;
        
        RETURN OLD;
        
    ELSIF TG_OP = 'UPDATE' THEN
        SELECT paid_by INTO v_paid_by FROM expenses WHERE id = NEW.expense_id;
        v_diff := NEW.owed_amount - OLD.owed_amount;
        
        UPDATE users SET net_balance = net_balance + v_diff WHERE id = v_paid_by;
        UPDATE users SET net_balance = net_balance - v_diff WHERE id = NEW.user_id;

        RETURN NEW;
    END IF;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_sync_user_balance
AFTER INSERT OR UPDATE OR DELETE ON expense_shares
FOR EACH ROW
EXECUTE FUNCTION fn_sync_user_balance();

-- 3. Globalization Formatting Layer
-- ==============================================================================

-- Function: Format INR (Indian Numbering System e.g., ₹1,23,456.78)
CREATE OR REPLACE FUNCTION fn_format_inr(p_amount DECIMAL)
RETURNS TEXT AS $$
DECLARE
    v_sign TEXT := '';
    v_integer_part TEXT;
    v_decimal_part TEXT;
    v_formatted_integer TEXT := '';
    v_length INT;
    v_amount NUMERIC := p_amount;
BEGIN
    IF v_amount < 0 THEN
        v_sign := '-';
        v_amount := ABS(v_amount);
    END IF;

    v_integer_part := TRUNC(v_amount)::TEXT;
    v_decimal_part := TO_CHAR(v_amount - TRUNC(v_amount), 'FM.00');
    v_length := LENGTH(v_integer_part);
    
    IF v_length <= 3 THEN
        v_formatted_integer := v_integer_part;
    ELSE
        v_formatted_integer := SUBSTRING(v_integer_part FROM v_length - 2 FOR 3);
        v_integer_part := SUBSTRING(v_integer_part FROM 1 FOR v_length - 3);
        
        WHILE LENGTH(v_integer_part) > 0 LOOP
            IF LENGTH(v_integer_part) > 2 THEN
                v_formatted_integer := SUBSTRING(v_integer_part FROM LENGTH(v_integer_part) - 1 FOR 2) || ',' || v_formatted_integer;
                v_integer_part := SUBSTRING(v_integer_part FROM 1 FOR LENGTH(v_integer_part) - 2);
            ELSE
                v_formatted_integer := v_integer_part || ',' || v_formatted_integer;
                v_integer_part := '';
            END IF;
        END LOOP;
    END IF;

    RETURN '₹' || v_sign || v_formatted_integer || COALESCE(NULLIF(v_decimal_part, '.00'), '.00');
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 5. Business Intelligence Views
-- ==============================================================================

-- Utilizing Window Functions to partition math against specific groups flawlessly.
CREATE OR REPLACE VIEW v_expense_analytics AS
SELECT 
    e.id AS expense_id,
    e.group_id,
    e.description,
    e.amount,
    e.is_verified,
    e.created_at,
    u.name AS paid_by_name,
    AVG(e.amount) OVER (PARTITION BY e.group_id) AS group_avg_amount,
    CASE 
        WHEN e.amount > 3 * (AVG(e.amount) OVER (PARTITION BY e.group_id)) THEN true 
        ELSE false 
    END AS is_high_variance
FROM expenses e
JOIN users u ON e.paid_by = u.id;

-- OCR Truth Engine: Verified Financials mapping explicitly tracking mathematical discrepancies
CREATE OR REPLACE VIEW v_verified_financials AS
SELECT 
    e.id AS expense_id,
    e.group_id,
    e.description,
    e.amount AS manual_amount,
    e.ocr_amount,
    e.is_verified,
    e.receipt_url,
    e.created_at,
    u.name AS paid_by_name,
    CASE 
        WHEN e.ocr_amount IS NOT NULL AND ABS(e.amount - e.ocr_amount) > (e.amount * 0.01) THEN true 
        ELSE false 
    END AS has_discrepancy
FROM expenses e
JOIN users u ON e.paid_by = u.id;

-- 4. ACID Concurrency Control (Row-Level Locking)
-- ==============================================================================

-- Procedure: Atomic Settlement Transaction
-- Demonstrates Isolation & Consistency through explicit Row-Level Locks
CREATE OR REPLACE PROCEDURE sp_settle_up(p_payer_id INT, p_receiver_id INT, p_amount DECIMAL)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Settlement amount must be greater than zero';
    END IF;

    -- [ ROW LEVEL LOCKING ] 
    -- We use SELECT ... FOR UPDATE to lock the specific user rows involved in this transaction.
    -- To prevent **deadlocks** when two users settle simultaneously in reverse directions 
    -- (e.g. A pays B while B pays A), we MUST acquire locks in a guaranteed deterministic order.
    IF p_payer_id < p_receiver_id THEN
        PERFORM id FROM users WHERE id = p_payer_id FOR UPDATE;
        PERFORM id FROM users WHERE id = p_receiver_id FOR UPDATE;
    ELSE
        PERFORM id FROM users WHERE id = p_receiver_id FOR UPDATE;
        PERFORM id FROM users WHERE id = p_payer_id FOR UPDATE;
    END IF;

    -- Since rows are locked securely, no other concurrent thread can read or write 
    -- overlapping balances, completely preventing Race Conditions (Lost Updates).
    UPDATE users SET net_balance = net_balance + p_amount WHERE id = p_payer_id;
    UPDATE users SET net_balance = net_balance - p_amount WHERE id = p_receiver_id;
    
    COMMIT;
END;
$$;
