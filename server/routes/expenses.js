const express = require('express');
const router = express.Router();
const { Pool } = require('pg');
const multer = require('multer');
const path = require('path');
const { extractAmountFromReceipt } = require('../services/ocrService');

// Multer Storage Configuration tracking file streams automatically
const storage = multer.diskStorage({
    destination: function (req, file, cb) {
        cb(null, path.join(__dirname, '../uploads/receipts/'));
    },
    filename: function (req, file, cb) {
        const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
        cb(null, 'receipt-' + uniqueSuffix + path.extname(file.originalname));
    }
});
const upload = multer({ storage: storage });

// Initialize Connection Pool (Connection strings will typically be handled in env)
const pool = new Pool({
    user: process.env.DB_USER || 'yashphutane',
    host: process.env.DB_HOST || 'localhost',
    database: process.env.DB_NAME || 'settlr_db',
    password: process.env.DB_PASSWORD || '',
    port: 5432,
});

/**
 * DBMS REPORT HIGHLIGHT: ACID COMPLIANCE (Atomicity)
 * ---------------------------------------------------------------------
 * This endpoint executes a strict database transaction wrapper. 
 * Both independent insertion requirements (expenses and expense_shares)
 * MUST succeed sequentially. If any parameter violates a Domain Constraint
 * (e.g., negative amounts) or raises a syntax error, the pool catches it 
 * and immediately triggers a 'ROLLBACK', ensuring partial states never
 * corrupt the ledger database.
 */
router.post('/add', upload.single('receipt'), async (req, res) => {
    // Parse Multipart Form Payload strings back to objects
    const group_id = parseInt(req.body.group_id);
    const paid_by = parseInt(req.body.paid_by);
    const amount = parseFloat(req.body.amount);
    const description = req.body.description;
    const shares = JSON.parse(req.body.shares);
    
    let is_verified = false;
    let receipt_url = null;
    let ocr_amount = null;

    // Trigger Truth Engine Analysis concurrently before SQL Commit
    if (req.file) {
        receipt_url = `/uploads/receipts/${req.file.filename}`;
        ocr_amount = await extractAmountFromReceipt(req.file.path);
        
        if (ocr_amount !== null) {
            // Margin of Error validation (Strict 1% Tolerance)
            const difference = Math.abs(amount - ocr_amount);
            const tolerance = amount * 0.01;
            
            if (difference <= tolerance) {
                is_verified = true;
                console.log(`[Truth Engine] Validated ✅ (Input: ${amount}, Parsed: ${ocr_amount})`);
            } else {
                console.warn(`[Truth Engine] DISCREPANCY DETECTED ❌. Flagging for Audit. (Input: ${amount}, Parsed: ${ocr_amount})`);
            }
        }
    }

    // Request a dedicated transaction client wrapper from the connection pool
    const client = await pool.connect();

    try {
        // [ ATOMICITY ] Instruct PostgreSQL to begin an active Transaction
        await client.query('BEGIN');

        // Execute primary insertion: Log the Expense Core tracking Truth outputs natively
        const expenseQuery = `
            INSERT INTO expenses (group_id, paid_by, amount, description, is_verified, receipt_url, ocr_amount) 
            VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id;
        `;
        const expenseParams = [group_id, paid_by, amount, description, is_verified, receipt_url, ocr_amount];
        
        const resExpense = await client.query(expenseQuery, expenseParams);
        const expenseId = resExpense.rows[0].id;

        // Execute secondary sequential inserts: Bridge log tracking owed shares
        const shareQuery = `
            INSERT INTO expense_shares (expense_id, user_id, owed_amount) 
            VALUES ($1, $2, $3);
        `;
        
        for (const share of shares) {
            // If the share.owed_amount <= 0, PostgreSQL detects a CHECK failure.
            // This immediately bubbles to the catch block natively.
            await client.query(shareQuery, [expenseId, share.user_id, share.owed_amount]);
        }

        // [ DURABILITY / CONSISTENCY ] Commit payload validating the strict completion of events
        await client.query('COMMIT');

        res.status(201).json({ 
            success: true, 
            message: 'Expense added successfully and mapped across users.',
            expense_id: expenseId 
        });

    } catch (err) {
        // [ ATOMICITY RESTORATION ] If ANY query in the sequence catastrophically failed,
        // we revert all progress back to exactly where the query block invoked BEGIN.
        await client.query('ROLLBACK');
        
        console.error("TRANSACTION FAILED. EXECUTING ROLLBACK:", err.message);
        res.status(500).json({ error: 'Database Transaction Failed', details: err.message });
    } finally {
        // Release the pipeline connection mapping cleanly back into the Pool 
        client.release();
    }
});

/**
 * Returns recent expenses leveraging the v_verified_financials view tracking OCR outputs natively.
 */
router.get('/recent', async (req, res) => {
    const client = await pool.connect();
    try {
        const { rows } = await client.query('SELECT * FROM v_verified_financials ORDER BY created_at DESC LIMIT 5');
        res.json(rows);
    } catch (err) {
        console.error("GET Analytics Error:", err);
        res.status(500).json({ error: 'Database Analytics Query Failed' });
    } finally {
        client.release();
    }
});

module.exports = router;
