const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/admin');

// === CUSTOM TABLES (Admin only for create/modify, users can read) ===

// Get all custom tables
router.get('/tables', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT ct.*,
                   u.name as created_by_name,
                   COUNT(DISTINCT cc.id) as column_count,
                   COUNT(DISTINCT cr.id) as row_count
            FROM custom_tables ct
            LEFT JOIN users u ON ct.created_by = u.id
            LEFT JOIN custom_columns cc ON ct.id = cc.table_id
            LEFT JOIN custom_rows cr ON ct.id = cr.table_id
            GROUP BY ct.id, u.name
            ORDER BY ct.created_at DESC
        `);

        res.json(result.rows);
    } catch (err) {
        console.error('Get tables error:', err);
        res.status(500).json({ error: 'Failed to fetch tables' });
    }
});

// Get single table with columns
router.get('/tables/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const tableResult = await db.query(
            'SELECT * FROM custom_tables WHERE id = $1',
            [id]
        );

        if (tableResult.rows.length === 0) {
            return res.status(404).json({ error: 'Table not found' });
        }

        const columnsResult = await db.query(
            'SELECT * FROM custom_columns WHERE table_id = $1 ORDER BY column_order, id',
            [id]
        );

        res.json({
            ...tableResult.rows[0],
            columns: columnsResult.rows
        });
    } catch (err) {
        console.error('Get table error:', err);
        res.status(500).json({ error: 'Failed to fetch table' });
    }
});

// Create custom table (admin only)
router.post('/tables', requireAdmin, async (req, res) => {
    try {
        const { name, description } = req.body;

        if (!name) {
            return res.status(400).json({ error: 'Table name required' });
        }

        const result = await db.query(`
            INSERT INTO custom_tables (name, description, created_by)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [name, description, req.user.id]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Create table error:', err);
        res.status(500).json({ error: 'Failed to create table' });
    }
});

// Update custom table (admin only)
router.put('/tables/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        const result = await db.query(`
            UPDATE custom_tables SET
                name = COALESCE($1, name),
                description = COALESCE($2, description)
            WHERE id = $3
            RETURNING *
        `, [name, description, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Table not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update table error:', err);
        res.status(500).json({ error: 'Failed to update table' });
    }
});

// Delete custom table (admin only)
router.delete('/tables/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            'DELETE FROM custom_tables WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Table not found' });
        }

        res.json({ message: 'Table deleted' });
    } catch (err) {
        console.error('Delete table error:', err);
        res.status(500).json({ error: 'Failed to delete table' });
    }
});

// === COLUMNS ===

// Add column to table (admin only)
router.post('/tables/:tableId/columns', requireAdmin, async (req, res) => {
    try {
        const { tableId } = req.params;
        const { column_name, column_type, column_order } = req.body;

        if (!column_name || !column_type) {
            return res.status(400).json({ error: 'Column name and type required' });
        }

        const result = await db.query(`
            INSERT INTO custom_columns (table_id, column_name, column_type, column_order)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [tableId, column_name, column_type, column_order || 0]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Add column error:', err);
        res.status(500).json({ error: 'Failed to add column' });
    }
});

// Update column (admin only)
router.put('/columns/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;
        const { column_name, column_type, column_order } = req.body;

        const result = await db.query(`
            UPDATE custom_columns SET
                column_name = COALESCE($1, column_name),
                column_type = COALESCE($2, column_type),
                column_order = COALESCE($3, column_order)
            WHERE id = $4
            RETURNING *
        `, [column_name, column_type, column_order, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Column not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update column error:', err);
        res.status(500).json({ error: 'Failed to update column' });
    }
});

// Delete column (admin only)
router.delete('/columns/:id', requireAdmin, async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            'DELETE FROM custom_columns WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Column not found' });
        }

        res.json({ message: 'Column deleted' });
    } catch (err) {
        console.error('Delete column error:', err);
        res.status(500).json({ error: 'Failed to delete column' });
    }
});

// === ROWS ===

// Get rows for a table
router.get('/tables/:tableId/rows', async (req, res) => {
    try {
        const { tableId } = req.params;

        // Get columns first
        const columnsResult = await db.query(
            'SELECT * FROM custom_columns WHERE table_id = $1 ORDER BY column_order, id',
            [tableId]
        );

        // Get rows with cells
        const rowsResult = await db.query(`
            SELECT cr.id, cr.verse_id, cr.row_order, cr.created_at,
                   v.verse_number,
                   json_object_agg(cc.column_name, cel.value) as cells
            FROM custom_rows cr
            LEFT JOIN verses v ON cr.verse_id = v.id
            LEFT JOIN custom_cells cel ON cr.id = cel.row_id
            LEFT JOIN custom_columns cc ON cel.column_id = cc.id
            WHERE cr.table_id = $1
            GROUP BY cr.id, cr.verse_id, cr.row_order, cr.created_at, v.verse_number
            ORDER BY cr.row_order, cr.id
        `, [tableId]);

        res.json({
            columns: columnsResult.rows,
            rows: rowsResult.rows
        });
    } catch (err) {
        console.error('Get rows error:', err);
        res.status(500).json({ error: 'Failed to fetch rows' });
    }
});

// Add row to table (admin only)
router.post('/tables/:tableId/rows', requireAdmin, async (req, res) => {
    try {
        const { tableId } = req.params;
        const { verse_number, row_order, cells } = req.body;

        let verseId = null;
        if (verse_number) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [verse_number]
            );
            if (verseResult.rows.length > 0) {
                verseId = verseResult.rows[0].id;
            }
        }

        // Create row
        const rowResult = await db.query(`
            INSERT INTO custom_rows (table_id, verse_id, row_order)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [tableId, verseId, row_order || 0]);

        const rowId = rowResult.rows[0].id;

        // Add cells if provided
        if (cells && typeof cells === 'object') {
            for (const [columnName, value] of Object.entries(cells)) {
                const colResult = await db.query(
                    'SELECT id FROM custom_columns WHERE table_id = $1 AND column_name = $2',
                    [tableId, columnName]
                );
                if (colResult.rows.length > 0) {
                    await db.query(`
                        INSERT INTO custom_cells (row_id, column_id, value)
                        VALUES ($1, $2, $3)
                    `, [rowId, colResult.rows[0].id, value]);
                }
            }
        }

        res.status(201).json(rowResult.rows[0]);
    } catch (err) {
        console.error('Add row error:', err);
        res.status(500).json({ error: 'Failed to add row' });
    }
});

// Update row cells (admin only)
router.put('/rows/:rowId/cells', requireAdmin, async (req, res) => {
    try {
        const { rowId } = req.params;
        const { cells } = req.body; // { column_name: value, ... }

        if (!cells || typeof cells !== 'object') {
            return res.status(400).json({ error: 'Cells object required' });
        }

        // Get table id for this row
        const rowResult = await db.query(
            'SELECT table_id FROM custom_rows WHERE id = $1',
            [rowId]
        );

        if (rowResult.rows.length === 0) {
            return res.status(404).json({ error: 'Row not found' });
        }

        const tableId = rowResult.rows[0].table_id;

        for (const [columnName, value] of Object.entries(cells)) {
            const colResult = await db.query(
                'SELECT id FROM custom_columns WHERE table_id = $1 AND column_name = $2',
                [tableId, columnName]
            );

            if (colResult.rows.length > 0) {
                await db.query(`
                    INSERT INTO custom_cells (row_id, column_id, value)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (row_id, column_id) DO UPDATE SET value = EXCLUDED.value
                `, [rowId, colResult.rows[0].id, value]);
            }
        }

        res.json({ message: 'Cells updated' });
    } catch (err) {
        console.error('Update cells error:', err);
        res.status(500).json({ error: 'Failed to update cells' });
    }
});

// Delete row (admin only)
router.delete('/rows/:rowId', requireAdmin, async (req, res) => {
    try {
        const { rowId } = req.params;

        const result = await db.query(
            'DELETE FROM custom_rows WHERE id = $1 RETURNING id',
            [rowId]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Row not found' });
        }

        res.json({ message: 'Row deleted' });
    } catch (err) {
        console.error('Delete row error:', err);
        res.status(500).json({ error: 'Failed to delete row' });
    }
});

module.exports = router;
