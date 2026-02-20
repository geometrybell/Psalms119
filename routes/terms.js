const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all Hebrew terms
router.get('/', async (req, res) => {
    try {
        const result = await db.query(`
            SELECT ht.*,
                   COUNT(vt.verse_id) as verse_count,
                   array_agg(DISTINCT v.verse_number ORDER BY v.verse_number) as verses
            FROM hebrew_terms ht
            LEFT JOIN verse_terms vt ON ht.id = vt.term_id
            LEFT JOIN verses v ON vt.verse_id = v.id
            GROUP BY ht.id
            ORDER BY ht.occurrences DESC NULLS LAST
        `);

        res.json(result.rows);
    } catch (err) {
        console.error('Get terms error:', err);
        res.status(500).json({ error: 'Failed to fetch terms' });
    }
});

// Get single term with all verses containing it
router.get('/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const termResult = await db.query(
            'SELECT * FROM hebrew_terms WHERE id = $1',
            [id]
        );

        if (termResult.rows.length === 0) {
            return res.status(404).json({ error: 'Term not found' });
        }

        const term = termResult.rows[0];

        // Get verses containing this term
        const versesResult = await db.query(`
            SELECT v.verse_number, s.letter_name,
                   json_agg(json_build_object(
                       'translation', t.code,
                       'text', vt.text
                   ) ORDER BY t.id) as translations
            FROM verse_terms vtm
            JOIN verses v ON vtm.verse_id = v.id
            JOIN stanzas s ON v.stanza_id = s.id
            LEFT JOIN verse_translations vt ON v.id = vt.verse_id
            LEFT JOIN translations t ON vt.translation_id = t.id
            WHERE vtm.term_id = $1
            GROUP BY v.id, v.verse_number, s.letter_name
            ORDER BY v.verse_number
        `, [id]);

        res.json({
            ...term,
            verses: versesResult.rows
        });
    } catch (err) {
        console.error('Get term error:', err);
        res.status(500).json({ error: 'Failed to fetch term' });
    }
});

// Search terms
router.get('/search', async (req, res) => {
    try {
        const { q } = req.query;

        if (!q) {
            return res.status(400).json({ error: 'Search query required' });
        }

        const result = await db.query(`
            SELECT * FROM hebrew_terms
            WHERE hebrew ILIKE $1
               OR transliteration ILIKE $1
               OR english_term ILIKE $1
               OR definition ILIKE $1
            ORDER BY occurrences DESC NULLS LAST
            LIMIT 20
        `, [`%${q}%`]);

        res.json(result.rows);
    } catch (err) {
        console.error('Search terms error:', err);
        res.status(500).json({ error: 'Search failed' });
    }
});

module.exports = router;
