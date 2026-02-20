const express = require('express');
const router = express.Router();
const db = require('../db');
const { requireAdmin } = require('../middleware/admin');

// All routes require admin
router.use(requireAdmin);

// === TRANSLATIONS ===

// Get all translations
router.get('/translations', async (req, res) => {
    try {
        const result = await db.query('SELECT * FROM translations ORDER BY id');
        res.json(result.rows);
    } catch (err) {
        console.error('Get translations error:', err);
        res.status(500).json({ error: 'Failed to fetch translations' });
    }
});

// Add/update translation
router.post('/translations', async (req, res) => {
    try {
        const { code, name, full_name, accent_color } = req.body;

        const result = await db.query(`
            INSERT INTO translations (code, name, full_name, accent_color)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (code) DO UPDATE SET
                name = EXCLUDED.name,
                full_name = EXCLUDED.full_name,
                accent_color = EXCLUDED.accent_color
            RETURNING *
        `, [code, name, full_name, accent_color]);

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Save translation error:', err);
        res.status(500).json({ error: 'Failed to save translation' });
    }
});

// === VERSES ===

// Add/update verse translation text
router.post('/verses', async (req, res) => {
    try {
        const { verse_number, translation_code, text, text_html } = req.body;

        // Get verse id
        const verseResult = await db.query(
            'SELECT id FROM verses WHERE verse_number = $1',
            [verse_number]
        );

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        // Get translation id
        const transResult = await db.query(
            'SELECT id FROM translations WHERE code = $1',
            [translation_code]
        );

        if (transResult.rows.length === 0) {
            return res.status(404).json({ error: 'Translation not found' });
        }

        const result = await db.query(`
            INSERT INTO verse_translations (verse_id, translation_id, text, text_html)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (verse_id, translation_id) DO UPDATE SET
                text = EXCLUDED.text,
                text_html = EXCLUDED.text_html
            RETURNING *
        `, [verseResult.rows[0].id, transResult.rows[0].id, text, text_html]);

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Save verse error:', err);
        res.status(500).json({ error: 'Failed to save verse' });
    }
});

// Bulk import verses
router.post('/verses/bulk', async (req, res) => {
    try {
        const { verses } = req.body; // Array of { verse_number, translation_code, text }

        if (!Array.isArray(verses)) {
            return res.status(400).json({ error: 'Verses array required' });
        }

        let imported = 0;
        for (const v of verses) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [v.verse_number]
            );

            const transResult = await db.query(
                'SELECT id FROM translations WHERE code = $1',
                [v.translation_code]
            );

            if (verseResult.rows.length > 0 && transResult.rows.length > 0) {
                await db.query(`
                    INSERT INTO verse_translations (verse_id, translation_id, text, text_html)
                    VALUES ($1, $2, $3, $4)
                    ON CONFLICT (verse_id, translation_id) DO UPDATE SET
                        text = EXCLUDED.text,
                        text_html = EXCLUDED.text_html
                `, [verseResult.rows[0].id, transResult.rows[0].id, v.text, v.text_html || null]);
                imported++;
            }
        }

        res.json({ message: `Imported ${imported} verses` });
    } catch (err) {
        console.error('Bulk import error:', err);
        res.status(500).json({ error: 'Bulk import failed' });
    }
});

// === HEBREW TERMS ===

// Add Hebrew term
router.post('/terms', async (req, res) => {
    try {
        const { hebrew, transliteration, english_term, definition, occurrences, key_verse } = req.body;

        const result = await db.query(`
            INSERT INTO hebrew_terms (hebrew, transliteration, english_term, definition, occurrences, key_verse)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `, [hebrew, transliteration, english_term, definition, occurrences || 0, key_verse]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Add term error:', err);
        res.status(500).json({ error: 'Failed to add term' });
    }
});

// Update Hebrew term
router.put('/terms/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { hebrew, transliteration, english_term, definition, occurrences, key_verse } = req.body;

        const result = await db.query(`
            UPDATE hebrew_terms SET
                hebrew = COALESCE($1, hebrew),
                transliteration = COALESCE($2, transliteration),
                english_term = COALESCE($3, english_term),
                definition = COALESCE($4, definition),
                occurrences = COALESCE($5, occurrences),
                key_verse = COALESCE($6, key_verse)
            WHERE id = $7
            RETURNING *
        `, [hebrew, transliteration, english_term, definition, occurrences, key_verse, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Term not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update term error:', err);
        res.status(500).json({ error: 'Failed to update term' });
    }
});

// Link term to verse
router.post('/verse-terms', async (req, res) => {
    try {
        const { verse_number, term_id, position } = req.body;

        const verseResult = await db.query(
            'SELECT id FROM verses WHERE verse_number = $1',
            [verse_number]
        );

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        const result = await db.query(`
            INSERT INTO verse_terms (verse_id, term_id, position)
            VALUES ($1, $2, $3)
            ON CONFLICT (verse_id, term_id) DO UPDATE SET position = EXCLUDED.position
            RETURNING *
        `, [verseResult.rows[0].id, term_id, position]);

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Link term error:', err);
        res.status(500).json({ error: 'Failed to link term' });
    }
});

// === STUDY NOTES ===

// Add study note
router.post('/notes', async (req, res) => {
    try {
        const { verse_number, translation_code, note_type, content } = req.body;

        const verseResult = await db.query(
            'SELECT id FROM verses WHERE verse_number = $1',
            [verse_number]
        );

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        let translationId = null;
        if (translation_code) {
            const transResult = await db.query(
                'SELECT id FROM translations WHERE code = $1',
                [translation_code]
            );
            if (transResult.rows.length > 0) {
                translationId = transResult.rows[0].id;
            }
        }

        const result = await db.query(`
            INSERT INTO study_notes (verse_id, translation_id, note_type, content)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `, [verseResult.rows[0].id, translationId, note_type || 'general', content]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Add note error:', err);
        res.status(500).json({ error: 'Failed to add note' });
    }
});

// Update study note
router.put('/notes/:id', async (req, res) => {
    try {
        const { id } = req.params;
        const { content, note_type } = req.body;

        const result = await db.query(`
            UPDATE study_notes SET
                content = COALESCE($1, content),
                note_type = COALESCE($2, note_type)
            WHERE id = $3
            RETURNING *
        `, [content, note_type, id]);

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update note error:', err);
        res.status(500).json({ error: 'Failed to update note' });
    }
});

// Delete study note
router.delete('/notes/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            'DELETE FROM study_notes WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Note not found' });
        }

        res.json({ message: 'Note deleted' });
    } catch (err) {
        console.error('Delete note error:', err);
        res.status(500).json({ error: 'Failed to delete note' });
    }
});

// === CROSS REFERENCES ===

// Add cross reference
router.post('/crossrefs', async (req, res) => {
    try {
        const { verse_number, reference_text, link_url } = req.body;

        const verseResult = await db.query(
            'SELECT id FROM verses WHERE verse_number = $1',
            [verse_number]
        );

        if (verseResult.rows.length === 0) {
            return res.status(404).json({ error: 'Verse not found' });
        }

        const result = await db.query(`
            INSERT INTO cross_references (verse_id, reference_text, link_url)
            VALUES ($1, $2, $3)
            RETURNING *
        `, [verseResult.rows[0].id, reference_text, link_url]);

        res.status(201).json(result.rows[0]);
    } catch (err) {
        console.error('Add crossref error:', err);
        res.status(500).json({ error: 'Failed to add cross reference' });
    }
});

// Delete cross reference
router.delete('/crossrefs/:id', async (req, res) => {
    try {
        const { id } = req.params;

        const result = await db.query(
            'DELETE FROM cross_references WHERE id = $1 RETURNING id',
            [id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'Cross reference not found' });
        }

        res.json({ message: 'Cross reference deleted' });
    } catch (err) {
        console.error('Delete crossref error:', err);
        res.status(500).json({ error: 'Failed to delete cross reference' });
    }
});

// === USERS ===

// Get all users
router.get('/users', async (req, res) => {
    try {
        const result = await db.query(
            'SELECT id, email, name, role, created_at FROM users ORDER BY created_at DESC'
        );
        res.json(result.rows);
    } catch (err) {
        console.error('Get users error:', err);
        res.status(500).json({ error: 'Failed to fetch users' });
    }
});

// Update user role
router.put('/users/:id/role', async (req, res) => {
    try {
        const { id } = req.params;
        const { role } = req.body;

        if (!['user', 'admin'].includes(role)) {
            return res.status(400).json({ error: 'Invalid role' });
        }

        const result = await db.query(
            'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, name, role',
            [role, id]
        );

        if (result.rows.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json(result.rows[0]);
    } catch (err) {
        console.error('Update role error:', err);
        res.status(500).json({ error: 'Failed to update role' });
    }
});

module.exports = router;
