-- ==============================================================================
-- Settlr: High-End Debt Simplification Engine
-- Database-First Architecture
-- ==============================================================================

-- 1. Tables (3NF Schema)
-- ==============================================================================

CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    net_balance NUMERIC(15, 2) DEFAULT 0 NOT NULL
);

CREATE TABLE groups (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL
);

CREATE TABLE expenses (
    id SERIAL PRIMARY KEY,
    group_id INT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
    paid_by INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount DECIMAL(15, 2) NOT NULL CHECK (amount > 0),
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE expense_shares (
    id SERIAL PRIMARY KEY,
    expense_id INT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    user_id INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    owed_amount DECIMAL(15, 2) NOT NULL CHECK (owed_amount > 0)
);

CREATE TABLE audit_logs (
    id SERIAL PRIMARY KEY,
    table_name VARCHAR(100) NOT NULL,
    record_id INT NOT NULL,
    action VARCHAR(10) NOT NULL,
    old_data JSONB,
    new_data JSONB,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- 2. Triggers (Safety & Enforcements)
-- ==============================================================================

-- Trigger: Audit Vault for Expenses
CREATE OR REPLACE FUNCTION fn_audit_expense()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO audit_logs (table_name, record_id, action, old_data, new_data)
    VALUES (
        TG_TABLE_NAME,
        NEW.id,
        TG_OP,
        row_to_json(OLD)::jsonb,
        row_to_json(NEW)::jsonb
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_audit_expense
AFTER UPDATE ON expenses
FOR EACH ROW
EXECUTE FUNCTION fn_audit_expense();


-- Trigger: Automatic Balancing
-- Uses SELECT ... FOR UPDATE to prevent Deadlocks and Race Conditions
CREATE OR REPLACE FUNCTION fn_update_net_balance()
RETURNS TRIGGER AS $$
DECLARE
    v_paid_by INT;
BEGIN
    -- Fetch the payer for this expense
    SELECT paid_by INTO v_paid_by FROM expenses WHERE id = NEW.expense_id;

    -- Concurrency & Safety: Use SELECT ... FOR UPDATE to lock user rows explicitly.
    -- Ordered lock acquisition avoids deadlocks.
    IF v_paid_by < NEW.user_id THEN
        PERFORM id FROM users WHERE id = v_paid_by FOR UPDATE;
        PERFORM id FROM users WHERE id = NEW.user_id FOR UPDATE;
    ELSIF v_paid_by > NEW.user_id THEN
        PERFORM id FROM users WHERE id = NEW.user_id FOR UPDATE;
        PERFORM id FROM users WHERE id = v_paid_by FOR UPDATE;
    ELSE
        PERFORM id FROM users WHERE id = NEW.user_id FOR UPDATE;
    END IF;

    -- Update payer's balance (they are owed this money)
    UPDATE users SET net_balance = net_balance + NEW.owed_amount
    WHERE id = v_paid_by;

    -- Update borrower's balance (they owe this money)
    -- Technically, this decrements the borrower. 
    -- Total net_balance across all users remains perfectly zero-sum at all times.
    UPDATE users SET net_balance = net_balance - NEW.owed_amount
    WHERE id = NEW.user_id;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER tr_update_net_balance
AFTER INSERT ON expense_shares
FOR EACH ROW
EXECUTE FUNCTION fn_update_net_balance();


-- 3. The Logic Engine (Stored Procedures)
-- ==============================================================================

-- Procedure: Detect Anomalies (> 3 sigma variance using stddev_pop)
CREATE OR REPLACE FUNCTION sp_detect_anomalies(p_group_id INT)
RETURNS TABLE (
    expense_id INT,
    amount NUMERIC,
    avg_amount NUMERIC,
    stddev NUMERIC,
    z_score NUMERIC
) AS $$
BEGIN
    RETURN QUERY
    WITH stats AS (
        SELECT 
            id,
            e.amount,
            AVG(e.amount) OVER () as group_avg,
            STDDEV_POP(e.amount) OVER () as group_stddev
        FROM expenses e
        WHERE e.group_id = p_group_id
    )
    SELECT 
        s.id,
        s.amount,
        s.group_avg,
        s.group_stddev,
        CASE 
            WHEN s.group_stddev = 0 THEN 0 
            ELSE (s.amount - s.group_avg) / s.group_stddev 
        END as z_score
    FROM stats s
    WHERE CASE 
            WHEN s.group_stddev = 0 THEN 0 
            ELSE (s.amount - s.group_avg) / s.group_stddev 
          END > 3;
END;
$$ LANGUAGE plpgsql;

-- Procedure: Simplify Debts (Recursive CTE Minimal Settlement Graph)
-- This collapses cycles by directly resolving net creditors with net debtors
CREATE OR REPLACE FUNCTION sp_simplify_debts(p_group_id INT)
RETURNS TABLE (
    from_user INT,
    to_user INT,
    amount NUMERIC(15,2)
) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE 
    -- 1. Compute raw directional graph of who owes who exactly what.
    raw_graph AS (
        SELECT 
            es.user_id as debtor,
            e.paid_by as creditor,
            SUM(es.owed_amount) as raw_amount
        FROM expense_shares es
        JOIN expenses e ON es.expense_id = e.id
        WHERE e.group_id = p_group_id AND es.user_id != e.paid_by
        GROUP BY es.user_id, e.paid_by
    ),
    -- 2. Collapse raw graph into absolute net positions (implicitly destroys cycles).
    net_positions AS (
        SELECT 
            user_id,
            SUM(CASE WHEN is_creditor THEN amt ELSE -amt END) as net_balance
        FROM (
            SELECT creditor as user_id, raw_amount as amt, true as is_creditor FROM raw_graph
            UNION ALL
            SELECT debtor as user_id, raw_amount as amt, false as is_creditor FROM raw_graph
        ) combined
        GROUP BY user_id
    ),
    -- Ordered creditors and debtors
    creditors AS (
        SELECT user_id, net_balance, ROW_NUMBER() OVER (ORDER BY net_balance DESC, user_id ASC) as rn
        FROM net_positions WHERE net_balance > 0
    ),
    debtors AS (
        SELECT user_id, -net_balance as net_debt, ROW_NUMBER() OVER (ORDER BY net_balance ASC, user_id ASC) as rn
        FROM net_positions WHERE net_balance < 0
    ),
    -- 3. Recursive CTE to greedily resolve debtors and creditors optimally.
    matchings(c_rn, d_rn, c_id, d_id, c_bal, d_debt, settled_amt) AS (
        -- Anchor
        SELECT 
            1::bigint as c_rn, 
            1::bigint as d_rn, 
            c.user_id, 
            d.user_id, 
            c.net_balance, 
            d.net_debt,
            LEAST(c.net_balance, d.net_debt)
        FROM creditors c
        JOIN debtors d ON d.rn = 1
        WHERE c.rn = 1

        UNION ALL
        
        -- Recursive progression
        SELECT 
            CASE WHEN m.c_bal - m.settled_amt = 0 THEN m.c_rn + 1 ELSE m.c_rn END,
            CASE WHEN m.d_debt - m.settled_amt = 0 THEN m.d_rn + 1 ELSE m.d_rn END,
            c.user_id,
            d.user_id,
            CASE WHEN m.c_bal - m.settled_amt = 0 THEN c.net_balance ELSE m.c_bal - m.settled_amt END,
            CASE WHEN m.d_debt - m.settled_amt = 0 THEN d.net_debt ELSE m.d_debt - m.settled_amt END,
            LEAST(
                CASE WHEN m.c_bal - m.settled_amt = 0 THEN c.net_balance ELSE m.c_bal - m.settled_amt END,
                CASE WHEN m.d_debt - m.settled_amt = 0 THEN d.net_debt ELSE m.d_debt - m.settled_amt END
            )
        FROM matchings m
        -- Join next valid creditor and debtor
        LEFT JOIN creditors c ON c.rn = (CASE WHEN m.c_bal - m.settled_amt = 0 THEN m.c_rn + 1 ELSE m.c_rn END)
        LEFT JOIN debtors d ON d.rn = (CASE WHEN m.d_debt - m.settled_amt = 0 THEN m.d_rn + 1 ELSE m.d_rn END)
        WHERE c.user_id IS NOT NULL AND d.user_id IS NOT NULL
    )
    SELECT d_id as from_user, c_id as to_user, ROUND(settled_amt, 2) as amount
    FROM matchings
    WHERE settled_amt > 0;
END;
$$ LANGUAGE plpgsql;

-- 4. Formatting and Atomic Settlements (Globalization and Safety)
-- ==============================================================================

-- Function: Format INR (Indian Numbering System)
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

    -- Extract integer and decimal parts
    v_integer_part := TRUNC(v_amount)::TEXT;
    v_decimal_part := TO_CHAR(v_amount - TRUNC(v_amount), 'FM.00');

    v_length := LENGTH(v_integer_part);
    
    -- Format integer part using Indian grouping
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

-- Procedure: Atomic Settlement Transaction
CREATE OR REPLACE PROCEDURE sp_settle_up(p_payer_id INT, p_receiver_id INT, p_amount DECIMAL)
LANGUAGE plpgsql
AS $$
BEGIN
    IF p_amount <= 0 THEN
        RAISE EXCEPTION 'Settlement amount must be greater than zero';
    END IF;

    -- Row Level Locking to ensure Atomic structure without deadlocks
    IF p_payer_id < p_receiver_id THEN
        PERFORM id FROM users WHERE id = p_payer_id FOR UPDATE;
        PERFORM id FROM users WHERE id = p_receiver_id FOR UPDATE;
    ELSE
        PERFORM id FROM users WHERE id = p_receiver_id FOR UPDATE;
        PERFORM id FROM users WHERE id = p_payer_id FOR UPDATE;
    END IF;

    -- Update balances efficiently using pg locks.
    UPDATE users SET net_balance = net_balance + p_amount WHERE id = p_payer_id;
    UPDATE users SET net_balance = net_balance - p_amount WHERE id = p_receiver_id;
    
    COMMIT;
END;
$$;

-- Procedure: Optimization and Flow Translation
CREATE OR REPLACE FUNCTION sp_optimize_settlements(p_group_id INT)
RETURNS TABLE (
    from_user VARCHAR(255),
    to_user VARCHAR(255),
    amount_str TEXT
) AS $$
BEGIN
    RETURN QUERY
    WITH RECURSIVE 
    raw_graph AS (
        SELECT 
            es.user_id as debtor_id,
            e.paid_by as creditor_id,
            SUM(es.owed_amount) as raw_amount
        FROM expense_shares es
        JOIN expenses e ON es.expense_id = e.id
        WHERE e.group_id = p_group_id AND es.user_id != e.paid_by
        GROUP BY es.user_id, e.paid_by
    ),
    net_positions AS (
        SELECT 
            user_id,
            SUM(CASE WHEN is_creditor THEN amt ELSE -amt END) as net_balance
        FROM (
            SELECT creditor_id as user_id, raw_amount as amt, true as is_creditor FROM raw_graph
            UNION ALL
            SELECT debtor_id as user_id, raw_amount as amt, false as is_creditor FROM raw_graph
        ) combined
        GROUP BY user_id
    ),
    creditors AS (
        SELECT n.user_id, u.name, n.net_balance, ROW_NUMBER() OVER (ORDER BY n.net_balance DESC, n.user_id ASC) as rn
        FROM net_positions n
        JOIN users u ON u.id = n.user_id
        WHERE n.net_balance > 0
    ),
    debtors AS (
        SELECT n.user_id, u.name, -n.net_balance as net_debt, ROW_NUMBER() OVER (ORDER BY n.net_balance ASC, n.user_id ASC) as rn
        FROM net_positions n
        JOIN users u ON u.id = n.user_id
        WHERE n.net_balance < 0
    ),
    matchings(c_rn, d_rn, c_name, d_name, c_bal, d_debt, settled_amt) AS (
        SELECT 
            1::bigint as c_rn, 
            1::bigint as d_rn, 
            c.name, 
            d.name, 
            c.net_balance, 
            d.net_debt,
            LEAST(c.net_balance, d.net_debt)
        FROM creditors c
        JOIN debtors d ON d.rn = 1
        WHERE c.rn = 1

        UNION ALL
        
        SELECT 
            CASE WHEN m.c_bal - m.settled_amt = 0 THEN m.c_rn + 1 ELSE m.c_rn END,
            CASE WHEN m.d_debt - m.settled_amt = 0 THEN m.d_rn + 1 ELSE m.d_rn END,
            c.name,
            d.name,
            CASE WHEN m.c_bal - m.settled_amt = 0 THEN c.net_balance ELSE m.c_bal - m.settled_amt END,
            CASE WHEN m.d_debt - m.settled_amt = 0 THEN d.net_debt ELSE m.d_debt - m.settled_amt END,
            LEAST(
                CASE WHEN m.c_bal - m.settled_amt = 0 THEN c.net_balance ELSE m.c_bal - m.settled_amt END,
                CASE WHEN m.d_debt - m.settled_amt = 0 THEN d.net_debt ELSE m.d_debt - m.settled_amt END
            )
        FROM matchings m
        LEFT JOIN creditors c ON c.rn = (CASE WHEN m.c_bal - m.settled_amt = 0 THEN m.c_rn + 1 ELSE m.c_rn END)
        LEFT JOIN debtors d ON d.rn = (CASE WHEN m.d_debt - m.settled_amt = 0 THEN m.d_rn + 1 ELSE m.d_rn END)
        WHERE c.name IS NOT NULL AND d.name IS NOT NULL
    )
    SELECT 
        m.d_name::VARCHAR(255) as from_user, 
        m.c_name::VARCHAR(255) as to_user, 
        fn_format_inr(m.settled_amt) as amount_str
    FROM matchings m
    WHERE m.settled_amt > 0;
END;
$$ LANGUAGE plpgsql;
