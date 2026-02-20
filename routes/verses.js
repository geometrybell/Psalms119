const express = require('express');
const router = express.Router();
const db = require('../db');

// Get all verses with pagination
router.get('/', async (req, res) => {
    try {
        const { page = 1, limit = 20, stanza } = req.query;
        const offset = (page - 1) * limit;

        let whereClause = '';
        const params = [limit, offset];

        if (stanza) {
            whereClause = 'WHERE s.id = $3';
            params.push(stanza);
        }

        const result = await db.query(`
            SELECT v.id, v.verse_number,
                   s.letter_hebrew, s.letter_name, s.theme,
                   json_agg(json_build_object(
                       'translation', t.code,
                       'text', vt.text
                   ) ORDER BY t.id) as translations
            FROM verses v
            JOIN stanzas s ON v.stanza_id = s.id
            LEFT JOIN verse_translations vt ON v.id = vt.verse_id
            LEFT JOIN translations t ON vt.translation_id = t.id
            ${whereClause}
            GROUP BY v.id, v.verse_number, s.letter_hebrew, s.letter_name, s.theme
            ORDER BY v.verse_number
            LIMIT $1 OFFSET $2
        `, params);

        const countResult = await db.query('SELECT COUNT(*) FROM verses');
        const total = parseInt(countResult.rows[0].count);

        res.json({
            verses: result.rows,
            pagination: {
                page: parseInt(page),
                limit: parseInt(limit),
                total,
                pages: Math.ceil(total / limit)
            }
        });
    } catch (err) {
        console.error('Get verses error:', err);
        res.status(500).json({ error: 'Failed to fetch verses' });
    }
});

// Get single verse with all data
router.get('/:number', async (req, res) => {
    try {
        const { number } = req.params;

        // Get verse with translations
        const verseResult = await db.query(`
            SELECT v.id, v.verse_number,
                   s.id as stanza_id, s.letter_hebrew, s.letter_name, s.start_verse, s.end_verse, s.theme
            FROM verses v
            JOIN stanzas s ON v.stanza_id = s.id
            WHERE v.verse_number = $1
        `, [number]);

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        const verse = verseResult.rows[0];

        // Get translations
        const translationsResult = await db.query(`
            SELECT t.code, t.name, t.full_name, t.accent_color, vt.text, vt.text_html
            FROM verse_translations vt
            JOIN translations t ON vt.translation_id = t.id
            WHERE vt.verse_id = $1
            ORDER BY t.id
        `, [verse.id]);

        // Get study notes
        const notesResult = await db.query(`
            SELECT sn.id, sn.note_type, sn.content, t.code as translation
            FROM study_notes sn
            LEFT JOIN translations t ON sn.translation_id = t.id
            WHERE sn.verse_id = $1
        `, [verse.id]);

        // Get Hebrew terms
        const termsResult = await db.query(`
            SELECT ht.id, ht.hebrew, ht.transliteration, ht.english_term, ht.definition, ht.occurrences
            FROM hebrew_terms ht
            JOIN verse_terms vt ON ht.id = vt.term_id
            WHERE vt.verse_id = $1
        `, [verse.id]);

        // Get cross references
        const crossRefsResult = await db.query(`
            SELECT id, reference_text, link_url
            FROM cross_references
            WHERE verse_id = $1
        `, [verse.id]);

        res.json({
            ...verse,
            translations: translationsResult.rows,
            notes: notesResult.rows,
            terms: termsResult.rows,
            crossReferences: crossRefsResult.rows
        });
    } catch (err) {
        console.error('Get verse error:', err);
        res.status(500).json({ error: 'Failed to fetch verse' });
    }
});

// Get study notes for a verse
router.get('/:number/notes', async (req, res) => {
    try {
        const { number } = req.params;

        const result = await db.query(`
            SELECT sn.id, sn.note_type, sn.content, t.code as translation, t.name as translation_name
            FROM study_notes sn
            LEFT JOIN translations t ON sn.translation_id = t.id
            JOIN verses v ON sn.verse_id = v.id
            WHERE v.verse_number = $1
        `, [number]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get notes error:', err);
        res.status(500).json({ error: 'Failed to fetch notes' });
    }
});

// Get Hebrew terms for a verse
router.get('/:number/terms', async (req, res) => {
    try {
        const { number } = req.params;

        const result = await db.query(`
            SELECT ht.id, ht.hebrew, ht.transliteration, ht.english_term, ht.definition, ht.occurrences, ht.key_verse
            FROM hebrew_terms ht
            JOIN verse_terms vt ON ht.id = vt.term_id
            JOIN verses v ON vt.verse_id = v.id
            WHERE v.verse_number = $1
        `, [number]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get terms error:', err);
        res.status(500).json({ error: 'Failed to fetch terms' });
    }
});

// Get cross references for a verse
router.get('/:number/crossrefs', async (req, res) => {
    try {
        const { number } = req.params;

        const result = await db.query(`
            SELECT cr.id, cr.reference_text, cr.link_url
            FROM cross_references cr
            JOIN verses v ON cr.verse_id = v.id
            WHERE v.verse_number = $1
        `, [number]);

        res.json(result.rows);
    } catch (err) {
        console.error('Get cross refs error:', err);
        res.status(500).json({ error: 'Failed to fetch cross references' });
    }
});

// Search verses
router.get('/search', async (req, res) => {
    try {
        const { q, translation } = req.query;

        if (!q) {
            return res.status(400).json({ error: 'Search query required' });
        }

        let query = `
            SELECT DISTINCT v.verse_number, s.letter_name, vt.text, t.code
            FROM verses v
            JOIN stanzas s ON v.stanza_id = s.id
            JOIN verse_translations vt ON v.id = vt.verse_id
            JOIN translations t ON vt.translation_id = t.id
            WHERE vt.text ILIKE $1
        `;
        const params = [`%${q}%`];

        if (translation) {
            query += ' AND t.code = $2';
            params.push(translation);
        }

        query += ' ORDER BY v.verse_number LIMIT 50';

        const result = await db.query(query, params);
        res.json(result.rows);
    } catch (err) {
        console.error('Search error:', err);
        res.status(500).json({ error: 'Search failed' });
    }
});

module.exports = router;
