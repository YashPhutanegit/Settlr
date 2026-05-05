const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'postgres',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'postgres',
    password: process.env.DB_PASSWORD || '',
    port: 5432,
});

async function migrate() {
    try {
        console.log("Connecting to PostgreSQL...");
        // Ensure columns exist idempotently
        await pool.query(`
            ALTER TABLE expenses 
            ADD COLUMN IF NOT EXISTS is_verified BOOLEAN DEFAULT FALSE,
            ADD COLUMN IF NOT EXISTS receipt_url TEXT,
            ADD COLUMN IF NOT EXISTS ocr_amount DECIMAL(15,2);
        `);
        console.log("SUCCESS: Altered expenses table.");

        // Create the new Intelligence View
        await pool.query(`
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
        `);
        console.log("SUCCESS: Created v_verified_financials view.");
    } catch (err) {
        console.error("Migration Error:", err);
    } finally {
        await pool.end();
    }
}

migrate();
