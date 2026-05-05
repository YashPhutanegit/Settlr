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

router.post('/simulate-deadlock', async (req, res) => {
    const client = await pool.connect();
    try {
        const { transactions } = req.body;
        
        if (!transactions || !Array.isArray(transactions) || transactions.length === 0) {
            return res.status(400).json({ error: 'Valid transaction array required' });
        }

        await client.query('BEGIN');
        
        // Wipe existing simulation graph
        await client.query('DELETE FROM expenses WHERE group_id = 1');
        
        const insertExpense = `INSERT INTO expenses (group_id, paid_by, amount, description) VALUES (1, $1, $2, $3) RETURNING id`;
        const insertShare = `INSERT INTO expense_shares (expense_id, user_id, owed_amount) VALUES ($1, $2, $3)`;

        const edges = [];
        const userMap = { 1: 'Aditya', 2: 'Swarali', 3: 'Omkar', 4: 'Tanvi' };

        // Dynamically loop inputs executing precise Node Map mappings into native Postgres schemas!
        for (const tx of transactions) {
            const { source, target, amount } = tx;
            
            // source pays for target -> target owes source
            let resExp = await client.query(insertExpense, [source, amount, `Simulation: ${userMap[target]} owes ${userMap[source]}`]);
            await client.query(insertShare, [resExp.rows[0].id, target, amount]);

            // Construct edges linking target to source (since target owes source)
            edges.push({
                id: `e${target}-${source}`,
                source: target.toString(),
                target: source.toString(),
                label: `₹${amount}`,
                animated: true,
                type: 'smoothstep'
            });
        }

        const nodes = [
            { id: '1', position: { x: 300, y: 50 }, data: { label: 'Aditya' } },
            { id: '2', position: { x: 550, y: 250 }, data: { label: 'Swarali' } },
            { id: '3', position: { x: 300, y: 450 }, data: { label: 'Omkar' } },
            { id: '4', position: { x: 50, y: 250 }, data: { label: 'Tanvi' } }
        ];

        await client.query('COMMIT');
        res.json({ success: true, graph: { nodes, edges } });
    } catch (err) {
        await client.query('ROLLBACK');
        console.error(err);
        res.status(500).json({ error: 'Atomic Rollback triggered', details: err.message });
    } finally {
        client.release();
    }
});

router.post('/reset', async (req, res) => {
    try {
        await pool.query('DELETE FROM expenses WHERE group_id = 1');
        res.json({ success: true, message: 'Simulation Database Reset' });
    } catch (err) {
        res.status(500).json({ error: 'Reset failed' });
    }
});

module.exports = router;
