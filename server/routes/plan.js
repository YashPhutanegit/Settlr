const express = require('express');
const router = express.Router();
const { Pool } = require('pg');

const pool = new Pool({
    user: process.env.DB_USER || 'yashphutane',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'settlr_db',
    password: process.env.DB_PASSWORD || '',
    port: 5432,
});

// GET /api/plan/:groupId - Fetches Recursive CTE Settlements
router.get('/plan/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;
        const query = `SELECT * FROM sp_optimize_settlements($1)`;
        const result = await pool.query(query, [groupId]);
        res.json({ data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch settlement plan' });
    }
});

// GET /api/anomalies/:groupId - Fetches High Variance Expenses using Window View
router.get('/anomalies/:groupId', async (req, res) => {
    try {
        const { groupId } = req.params;
        // Filters directly against the SQL view detecting values > 3 sigma logic.
        const query = `
            SELECT * FROM v_expense_analytics 
            WHERE group_id = $1 AND is_high_variance = true
        `;
        const result = await pool.query(query, [groupId]);
        res.json({ data: result.rows });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch anomaly mapping' });
    }
});

// POST /api/settlement - Initiates atomic Row-Level Locked transaction
router.post('/settlement', async (req, res) => {
    try {
        const { payer_id, receiver_id, amount } = req.body;
        // Trigger implicit Rollable Stored Procedure isolating Deadlocks
        await pool.query('CALL sp_settle_up($1, $2, $3)', [payer_id, receiver_id, amount]);
        res.json({ success: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Settlement transaction completely failed', details: err.message });
    }
});

module.exports = router;
