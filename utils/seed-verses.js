/**
 * Seed script for Psalm 119 verses
 * Run with: node utils/seed-verses.js
 */

require('dotenv').config();
const db = require('../db');

// Sample verse data (first 16 verses with all translations)
// In production, you would expand this to all 176 verses
const verseData = [
    // Aleph (1-8)
    {
        number: 1,
        niv: "Blessed are those whose ways are blameless, who walk according to the law of the LORD.",
        esv: "Blessed are those whose way is blameless, who walk in the law of the LORD!",
        nkjv: "Blessed are the undefiled in the way, Who walk in the law of the LORD!"
    },
    {
        number: 2,
        niv: "Blessed are those who keep his statutes and seek him with all their heart—",
        esv: "Blessed are those who keep his testimonies, who seek him with their whole heart,",
        nkjv: "Blessed are those who keep His testimonies, Who seek Him with the whole heart!"
    },
    {
        number: 3,
        niv: "they do no wrong but follow his ways.",
        esv: "who also do no wrong, but walk in his ways!",
        nkjv: "They also do no iniquity; They walk in His ways."
    },
    {
        number: 4,
        niv: "You have laid down precepts that are to be fully obeyed.",
        esv: "You have commanded your precepts to be kept diligently.",
        nkjv: "You have commanded us To keep Your precepts diligently."
    },
    {
        number: 5,
        niv: "Oh, that my ways were steadfast in obeying your decrees!",
        esv: "Oh that my ways may be steadfast in keeping your statutes!",
        nkjv: "Oh, that my ways were directed To keep Your statutes!"
    },
    {
        number: 6,
        niv: "Then I would not be put to shame when I consider all your commands.",
        esv: "Then I shall not be put to shame, having my eyes fixed on all your commandments.",
        nkjv: "Then I would not be ashamed, When I look into all Your commandments."
    },
    {
        number: 7,
        niv: "I will praise you with an upright heart as I learn your righteous laws.",
        esv: "I will praise you with an upright heart, when I learn your righteous rules.",
        nkjv: "I will praise You with uprightness of heart, When I learn Your righteous judgments."
    },
    {
        number: 8,
        niv: "I will obey your decrees; do not utterly forsake me.",
        esv: "I will keep your statutes; do not utterly forsake me!",
        nkjv: "I will keep Your statutes; Oh, do not forsake me utterly!"
    },
    // Beth (9-16)
    {
        number: 9,
        niv: "How can a young person stay on the path of purity? By living according to your word.",
        esv: "How can a young man keep his way pure? By guarding it according to your word.",
        nkjv: "How can a young man cleanse his way? By taking heed according to Your word."
    },
    {
        number: 10,
        niv: "I seek you with all my heart; do not let me stray from your commands.",
        esv: "With my whole heart I seek you; let me not wander from your commandments!",
        nkjv: "With my whole heart I have sought You; Oh, let me not wander from Your commandments!"
    },
    {
        number: 11,
        niv: "I have hidden your word in my heart that I might not sin against you.",
        esv: "I have stored up your word in my heart, that I might not sin against you.",
        nkjv: "Your word I have hidden in my heart, That I might not sin against You."
    },
    {
        number: 12,
        niv: "Praise be to you, LORD; teach me your decrees.",
        esv: "Blessed are you, O LORD; teach me your statutes!",
        nkjv: "Blessed are You, O LORD! Teach me Your statutes."
    },
    {
        number: 13,
        niv: "With my lips I recount all the laws that come from your mouth.",
        esv: "With my lips I declare all the rules of your mouth.",
        nkjv: "With my lips I have declared All the judgments of Your mouth."
    },
    {
        number: 14,
        niv: "I rejoice in following your statutes as one rejoices in great riches.",
        esv: "In the way of your testimonies I delight as much as in all riches.",
        nkjv: "I have rejoiced in the way of Your testimonies, As much as in all riches."
    },
    {
        number: 15,
        niv: "I meditate on your precepts and consider your ways.",
        esv: "I will meditate on your precepts and fix my eyes on your ways.",
        nkjv: "I will meditate on Your precepts, And contemplate Your ways."
    },
    {
        number: 16,
        niv: "I delight in your decrees; I will not neglect your word.",
        esv: "I will delight in your statutes; I will not forget your word.",
        nkjv: "I will delight myself in Your statutes; I will not forget Your word."
    }
];

// Study notes for sample verses
const studyNotes = [
    {
        verse_number: 1,
        translation_code: 'NIV',
        note_type: 'translation_note',
        content: '"Law" (Hebrew tôrâ) occurs first (v. 1) and most often (25 times). It refers to the instruction the Lord reveals to his people — not just the specific laws found in that instruction.'
    },
    {
        verse_number: 1,
        translation_code: 'ESV',
        note_type: 'translation_note',
        content: 'Hb. torah, i.e., instruction. The psalm uses a number of terms for God\'s covenantal revelation.'
    },
    {
        verse_number: 1,
        translation_code: 'NKJV',
        note_type: 'translation_note',
        content: 'Word: law (Heb. torah) · Occurrences: 25. Meaning: the first five books of the Old Testament; the Torah; the Pentateuch. Key Verse: v. 44'
    },
    {
        verse_number: 1,
        translation_code: null,
        note_type: 'general',
        content: 'Psalm 119 is an acrostic poem. Each of the 22 stanzas begins with a successive letter of the Hebrew alphabet. This first stanza (Aleph) opens with the beatitude formula — echoing Psalm 1.'
    },
    {
        verse_number: 9,
        translation_code: null,
        note_type: 'general',
        content: 'The Beth stanza (vv. 9-16) focuses on cleansing and purity through attention to God\'s word. It contains the famous verse about hiding God\'s word in one\'s heart (v. 11).'
    },
    {
        verse_number: 11,
        translation_code: null,
        note_type: 'general',
        content: 'This is one of the most memorized and quoted verses from Psalm 119. The Hebrew word for "hidden" (צָפַן tsaphan) suggests treasuring or storing something valuable.'
    }
];

// Cross references for sample verses
const crossRefs = [
    { verse_number: 1, reference_text: 'Psalm 1:1-2', link_url: null },
    { verse_number: 1, reference_text: 'Deuteronomy 4:8', link_url: null },
    { verse_number: 1, reference_text: 'Joshua 1:8', link_url: null },
    { verse_number: 1, reference_text: 'Matthew 5:17-20', link_url: null },
    { verse_number: 9, reference_text: '1 Timothy 4:12', link_url: null },
    { verse_number: 11, reference_text: 'Deuteronomy 6:6', link_url: null },
    { verse_number: 11, reference_text: 'Colossians 3:16', link_url: null }
];

// Link Hebrew terms to verses
const verseTermLinks = [
    { verse_number: 1, term_transliteration: 'torah' },
    { verse_number: 1, term_transliteration: 'derek' },
    { verse_number: 1, term_transliteration: 'tamim' },
    { verse_number: 2, term_transliteration: 'edut' },
    { verse_number: 3, term_transliteration: 'derek' },
    { verse_number: 4, term_transliteration: 'piqqud' },
    { verse_number: 5, term_transliteration: 'choq' },
    { verse_number: 6, term_transliteration: 'mitsvah' },
    { verse_number: 7, term_transliteration: 'mishpat' },
    { verse_number: 8, term_transliteration: 'choq' },
    { verse_number: 9, term_transliteration: 'dabar' },
    { verse_number: 9, term_transliteration: 'orach' },
    { verse_number: 10, term_transliteration: 'mitsvah' },
    { verse_number: 11, term_transliteration: 'dabar' },
    { verse_number: 11, term_transliteration: 'imrah' },
    { verse_number: 12, term_transliteration: 'choq' },
    { verse_number: 13, term_transliteration: 'mishpat' },
    { verse_number: 14, term_transliteration: 'edut' },
    { verse_number: 15, term_transliteration: 'piqqud' },
    { verse_number: 16, term_transliteration: 'choq' },
    { verse_number: 16, term_transliteration: 'dabar' }
];

async function seed() {
    console.log('Starting seed process...\n');

    try {
        // Get translation IDs
        const transResult = await db.query('SELECT id, code FROM translations');
        const translations = {};
        transResult.rows.forEach(t => translations[t.code] = t.id);
        console.log('Found translations:', Object.keys(translations).join(', '));

        // Seed verse translations
        console.log('\nSeeding verse translations...');
        for (const verse of verseData) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [verse.number]
            );

            if (verseResult.rows.length === 0) {
                console.log(`  Verse ${verse.number} not found, skipping`);
                continue;
            }

            const verseId = verseResult.rows[0].id;

            // Insert NIV
            if (verse.niv && translations.NIV) {
                await db.query(`
                    INSERT INTO verse_translations (verse_id, translation_id, text)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (verse_id, translation_id) DO UPDATE SET text = EXCLUDED.text
                `, [verseId, translations.NIV, verse.niv]);
            }

            // Insert ESV
            if (verse.esv && translations.ESV) {
                await db.query(`
                    INSERT INTO verse_translations (verse_id, translation_id, text)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (verse_id, translation_id) DO UPDATE SET text = EXCLUDED.text
                `, [verseId, translations.ESV, verse.esv]);
            }

            // Insert NKJV
            if (verse.nkjv && translations.NKJV) {
                await db.query(`
                    INSERT INTO verse_translations (verse_id, translation_id, text)
                    VALUES ($1, $2, $3)
                    ON CONFLICT (verse_id, translation_id) DO UPDATE SET text = EXCLUDED.text
                `, [verseId, translations.NKJV, verse.nkjv]);
            }

            console.log(`  Verse ${verse.number} seeded`);
        }

        // Seed study notes
        console.log('\nSeeding study notes...');
        for (const note of studyNotes) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [note.verse_number]
            );

            if (verseResult.rows.length === 0) continue;

            let transId = null;
            if (note.translation_code && translations[note.translation_code]) {
                transId = translations[note.translation_code];
            }

            await db.query(`
                INSERT INTO study_notes (verse_id, translation_id, note_type, content)
                VALUES ($1, $2, $3, $4)
            `, [verseResult.rows[0].id, transId, note.note_type, note.content]);
        }
        console.log(`  ${studyNotes.length} study notes seeded`);

        // Seed cross references
        console.log('\nSeeding cross references...');
        for (const ref of crossRefs) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [ref.verse_number]
            );

            if (verseResult.rows.length === 0) continue;

            await db.query(`
                INSERT INTO cross_references (verse_id, reference_text, link_url)
                VALUES ($1, $2, $3)
            `, [verseResult.rows[0].id, ref.reference_text, ref.link_url]);
        }
        console.log(`  ${crossRefs.length} cross references seeded`);

        // Link terms to verses
        console.log('\nLinking Hebrew terms to verses...');
        let linkedCount = 0;
        for (const link of verseTermLinks) {
            const verseResult = await db.query(
                'SELECT id FROM verses WHERE verse_number = $1',
                [link.verse_number]
            );

            const termResult = await db.query(
                'SELECT id FROM hebrew_terms WHERE transliteration = $1',
                [link.term_transliteration]
            );

            if (verseResult.rows.length > 0 && termResult.rows.length > 0) {
                await db.query(`
                    INSERT INTO verse_terms (verse_id, term_id)
                    VALUES ($1, $2)
                    ON CONFLICT (verse_id, term_id) DO NOTHING
                `, [verseResult.rows[0].id, termResult.rows[0].id]);
                linkedCount++;
            }
        }
        console.log(`  ${linkedCount} term-verse links created`);

        console.log('\n✓ Seed completed successfully!');
        console.log('\nSummary:');
        console.log(`  - ${verseData.length} verses with translations`);
        console.log(`  - ${studyNotes.length} study notes`);
        console.log(`  - ${crossRefs.length} cross references`);
        console.log(`  - ${linkedCount} term-verse links`);

    } catch (err) {
        console.error('Seed error:', err);
        process.exit(1);
    } finally {
        await db.pool.end();
    }
}

seed();
