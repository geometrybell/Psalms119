const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all stanzas
router.get('/', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT s.*,
                   COUNT(v.id) as verse_count,
                   (SELECT COUNT(*) FROM verse_translations vt
                    JOIN verses v2 ON vt.verse_id = v2.id
                    WHERE v2.stanza_id = s.id) as translations_count
            FROM stanzas s
            LEFT JOIN verses v ON s.id = v.stanza_id
            GROUP BY s.id
            ORDER BY s.start_verse
        `);

        res.json(result.rows);
    } catch (err) {
        console.error('Get stanzas error:', err);
        res.status(500).json({ error: 'Failed to fetch stanzas' });
    }
});

// Get single stanza with its verses
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const stanzaResult = await db.query(
            'SELECT * FROM stanzas WHERE id = $1',
            [id]
        );

        if (stanzaResult.rows.length === 0) {
            return res.status(404).json({ error: 'Stanza not found' });
        }

        const stanza = stanzaResult.rows[0];

        // Get verses with translations
        const versesResult = await db.query(`
            SELECT v.id, v.verse_number,
                   json_agg(json_build_object(
                       'translation', t.code,
                       'text', vt.text
                   ) ORDER BY t.id) as translations
            FROM verses v
            LEFT JOIN verse_translations vt ON v.id = vt.verse_id
            LEFT JOIN translations t ON vt.translation_id = t.id
            WHERE v.stanza_id = $1
            GROUP BY v.id, v.verse_number
            ORDER BY v.verse_number
        `, [id]);

        res.json({
            ...stanza,
            verses: versesResult.rows
        });
    } catch (err) {
        console.error('Get stanza error:', err);
        res.status(500).json({ error: 'Failed to fetch stanza' });
    }
});

// Get verses for a stanza
router.get('/:id/verses', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(`
            SELECT v.id, v.verse_number,
                   json_agg(json_build_object(
                       'translation', t.code,
                       'name', t.name,
                       'accent_color', t.accent_color,
                       'text', vt.text
                   ) ORDER BY t.id) FILTER (WHERE t.id IS NOT NULL) as translations
            FROM verses v
            LEFT JOIN verse_translations vt ON v.id = vt.verse_id
            LEFT JOIN translations t ON vt.translation_id = t.id
            WHERE v.stanza_id = $1
            GROUP BY v.id, v.verse_number
            ORDER BY v.verse_number
        `, [id]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get stanza verses error:', err);
        res.status(500).json({ error: 'Failed to fetch verses' });
    }
});

module.exports = router;
