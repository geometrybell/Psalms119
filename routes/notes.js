const express = require('express');
const router = express.Router();
const db = require('../db');
const { authenticateToken } = require('../middleware/auth');

// All routes require authentication
router.use(authenticateToken);

// Get all user notes
router.get('/', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT un.*, v.verse_number, s.letter_name
            FROM user_notes un
            JOIN verses v ON un.verse_id = v.id
            JOIN stanzas s ON v.stanza_id = s.id
            WHERE un.user_id = $1
            ORDER BY un.updated_at DESC
        `, [req.user.id]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get user notes error:', err);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Get notes for a specific verse
router.get('/verse/:verseNumber', async (req, res) => {
    try {
        const { verseNumber } = req.params;

        const result = await db.query(`
            SELECT un.*
            FROM user_notes un
            JOIN verses v ON un.verse_id = v.id
            WHERE un.user_id = $1 AND v.verse_number = $2
            ORDER BY un.created_at DESC
        `, [req.user.id, verseNumber]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get verse notes error:', err);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Create note
router.post('/', async (req, res) => {
    try {
        const { verse_number, content } = req.body;

        if (!verse_number || !content) {
            return res.status(400).json({ error: 'Verse number and content required' });
        }

        // Get verse id
        const verseResult = await db.query(
            'SELECT id FROM verses WHERE verse_number = $1',
            [verse_number]
        );

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        const verseId = verseResult.rows[0].id;

        const result = await db.query(`
            INSERT INTO user_notes (user_id, verse_id, content)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [req.user.id, verseId, content]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Create note error:', err);
        res.status(500).json({ error: 'Failed to create note' });
    }
});

// Update note
router.put('/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { content } = req.body;

        if (!content) {
            return res.status(400).json({ error: 'Content required' });
        }

        const result = await db.query(`
            UPDATE user_notes
            SET content = $1, updated_at = NOW()
            WHERE id = $2 AND user_id = $3
            RETURNING *
        `, [content, id, req.user.id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update note error:', err);
        res.status(500).json({ error: 'Failed to update note' });
    }
});

// Delete note
router.delete('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            'DELETE FROM user_notes WHERE id = $1 AND user_id = $2 RETURNING id',
            [id, req.user.id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json({ message: 'Note deleted', id: result.rows[0].id });
    } catch (err) {
        console.error('Delete note error:', err);
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

module.exports = router;
