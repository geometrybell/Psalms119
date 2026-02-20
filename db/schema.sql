-- Psalm 119 Study Dashboard Database Schema
-- Run with: psql -d psalm119 -f db/schema.sql

-- Drop existing tables (in reverse order of dependencies)
DROP TABLE IF EXISTS custom_cells CASCADE;
DROP TABLE IF EXISTS custom_rows CASCADE;
DROP TABLE IF EXISTS custom_columns CASCADE;
DROP TABLE IF EXISTS custom_tables CASCADE;
DROP TABLE IF EXISTS user_notes CASCADE;
DROP TABLE IF EXISTS cross_references CASCADE;
DROP TABLE IF EXISTS study_notes CASCADE;
DROP TABLE IF EXISTS verse_terms CASCADE;
DROP TABLE IF EXISTS hebrew_terms CASCADE;
DROP TABLE IF EXISTS verse_translations CASCADE;
DROP TABLE IF EXISTS translations CASCADE;
DROP TABLE IF EXISTS verses CASCADE;
DROP TABLE IF EXISTS stanzas CASCADE;
DROP TABLE IF EXISTS users CASCADE;

-- Users & Authentication
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(100),
    role VARCHAR(20) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 22 Hebrew letter stanzas
CREATE TABLE stanzas (
    id SERIAL PRIMARY KEY,
    letter_hebrew VARCHAR(5) NOT NULL,
    letter_name VARCHAR(20) NOT NULL,
    start_verse INT NOT NULL,
    end_verse INT NOT NULL,
    theme VARCHAR(200)
);

-- 176 verses
CREATE TABLE verses (
    id SERIAL PRIMARY KEY,
    verse_number INT UNIQUE NOT NULL CHECK (verse_number >= 1 AND verse_number <= 176),
    stanza_id INT REFERENCES stanzas(id) ON DELETE CASCADE
);

-- Translation texts (NIV, ESV, NKJV, etc.)
CREATE TABLE translations (
    id SERIAL PRIMARY KEY,
    code VARCHAR(10) UNIQUE NOT NULL,
    name VARCHAR(100) NOT NULL,
    full_name VARCHAR(200),
    accent_color VARCHAR(7)
);

-- Verse text for each translation
CREATE TABLE verse_translations (
    id SERIAL PRIMARY KEY,
    verse_id INT REFERENCES verses(id) ON DELETE CASCADE,
    translation_id INT REFERENCES translations(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    text_html TEXT,  -- Text with highlighted terms
    UNIQUE(verse_id, translation_id)
);

-- Hebrew word studies
CREATE TABLE hebrew_terms (
    id SERIAL PRIMARY KEY,
    hebrew VARCHAR(50) NOT NULL,
    transliteration VARCHAR(50) NOT NULL,
    english_term VARCHAR(100) NOT NULL,
    definition TEXT,
    occurrences INT DEFAULT 0,
    key_verse VARCHAR(50)
);

-- Link verses to Hebrew terms
CREATE TABLE verse_terms (
    id SERIAL PRIMARY KEY,
    verse_id INT REFERENCES verses(id) ON DELETE CASCADE,
    term_id INT REFERENCES hebrew_terms(id) ON DELETE CASCADE,
    position INT,
    UNIQUE(verse_id, term_id)
);

-- Study notes (per translation or general)
CREATE TABLE study_notes (
    id SERIAL PRIMARY KEY,
    verse_id INT REFERENCES verses(id) ON DELETE CASCADE,
    translation_id INT REFERENCES translations(id) ON DELETE SET NULL,
    note_type VARCHAR(50) DEFAULT 'general' CHECK (note_type IN ('translation_note', 'commentary', 'general', 'cross_reference')),
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

-- Cross references
CREATE TABLE cross_references (
    id SERIAL PRIMARY KEY,
    verse_id INT REFERENCES verses(id) ON DELETE CASCADE,
    reference_text VARCHAR(100) NOT NULL,
    link_url VARCHAR(255)
);

-- User personal notes
CREATE TABLE user_notes (
    id SERIAL PRIMARY KEY,
    user_id INT REFERENCES users(id) ON DELETE CASCADE,
    verse_id INT REFERENCES verses(id) ON DELETE CASCADE,
    content TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);

-- Custom/Dynamic Tables (for extensibility)
CREATE TABLE custom_tables (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    created_by INT REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE custom_columns (
    id SERIAL PRIMARY KEY,
    table_id INT REFERENCES custom_tables(id) ON DELETE CASCADE,
    column_name VARCHAR(100) NOT NULL,
    column_type VARCHAR(50) NOT NULL CHECK (column_type IN ('text', 'number', 'boolean', 'date', 'html')),
    column_order INT DEFAULT 0,
    UNIQUE(table_id, column_name)
);

CREATE TABLE custom_rows (
    id SERIAL PRIMARY KEY,
    table_id INT REFERENCES custom_tables(id) ON DELETE CASCADE,
    verse_id INT REFERENCES verses(id) ON DELETE SET NULL,
    row_order INT DEFAULT 0,
    created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE custom_cells (
    id SERIAL PRIMARY KEY,
    row_id INT REFERENCES custom_rows(id) ON DELETE CASCADE,
    column_id INT REFERENCES custom_columns(id) ON DELETE CASCADE,
    value TEXT,
    UNIQUE(row_id, column_id)
);

-- Indexes for performance
CREATE INDEX idx_verses_stanza ON verses(stanza_id);
CREATE INDEX idx_verse_translations_verse ON verse_translations(verse_id);
CREATE INDEX idx_verse_translations_translation ON verse_translations(translation_id);
CREATE INDEX idx_verse_terms_verse ON verse_terms(verse_id);
CREATE INDEX idx_verse_terms_term ON verse_terms(term_id);
CREATE INDEX idx_study_notes_verse ON study_notes(verse_id);
CREATE INDEX idx_cross_references_verse ON cross_references(verse_id);
CREATE INDEX idx_user_notes_user ON user_notes(user_id);
CREATE INDEX idx_user_notes_verse ON user_notes(verse_id);
CREATE INDEX idx_custom_rows_table ON custom_rows(table_id);
CREATE INDEX idx_custom_cells_row ON custom_cells(row_id);

-- Insert initial translations
INSERT INTO translations (code, name, full_name, accent_color) VALUES
    ('NIV', 'NIV', 'New International Version', '#1e4a7a'),
    ('ESV', 'ESV', 'English Standard Version', '#2d5a3d'),
    ('NKJV', 'NKJV', 'New King James Version (Radmacher)', '#6b2d1e');

-- Insert 22 Hebrew stanzas
INSERT INTO stanzas (letter_hebrew, letter_name, start_verse, end_verse, theme) VALUES
    ('א', 'Aleph', 1, 8, 'The Blessedness of an Obedient Life'),
    ('ב', 'Beth', 9, 16, 'Cleansing through the Word'),
    ('ג', 'Gimel', 17, 24, 'Longing for God''s Word'),
    ('ד', 'Daleth', 25, 32, 'Revive Me According to Your Word'),
    ('ה', 'He', 33, 40, 'Teach Me Your Statutes'),
    ('ו', 'Vav', 41, 48, 'Walking in Liberty'),
    ('ז', 'Zayin', 49, 56, 'Comfort in Affliction'),
    ('ח', 'Cheth', 57, 64, 'The Lord Is My Portion'),
    ('ט', 'Teth', 65, 72, 'Affliction Is Good'),
    ('י', 'Yodh', 73, 80, 'God''s Hands Made Me'),
    ('כ', 'Kaph', 81, 88, 'Longing for Salvation'),
    ('ל', 'Lamedh', 89, 96, 'The Eternal Word'),
    ('מ', 'Mem', 97, 104, 'Love for God''s Law'),
    ('נ', 'Nun', 105, 112, 'A Lamp to My Feet'),
    ('ס', 'Samekh', 113, 120, 'Uphold Me'),
    ('ע', 'Ayin', 121, 128, 'Deal with Your Servant'),
    ('פ', 'Pe', 129, 136, 'Wonderful Testimonies'),
    ('צ', 'Tsadhe', 137, 144, 'Righteous Are You, Lord'),
    ('ק', 'Qoph', 145, 152, 'I Call with My Whole Heart'),
    ('ר', 'Resh', 153, 160, 'Look upon My Affliction'),
    ('ש', 'Shin', 161, 168, 'Great Peace'),
    ('ת', 'Tav', 169, 176, 'Final Prayer for Help');

-- Insert all 176 verses (linked to stanzas)
INSERT INTO verses (verse_number, stanza_id)
SELECT v, s.id
FROM generate_series(1, 176) AS v
JOIN stanzas s ON v BETWEEN s.start_verse AND s.end_verse;

-- Insert Hebrew terms
INSERT INTO hebrew_terms (hebrew, transliteration, english_term, definition, occurrences, key_verse) VALUES
    ('תּוֹרָה', 'torah', 'Law / Instruction', 'The instruction, teaching, or direction the Lord reveals to his people. Refers broadly to God''s revealed will, not merely legal codes.', 25, 'v. 44'),
    ('דָּבָר', 'dabar', 'Word', 'A spoken word, matter, or thing. Used of God''s revealed word and promises.', 24, 'v. 89'),
    ('מִשְׁפָּט', 'mishpat', 'Judgments / Ordinances', 'A verdict, judicial decision, or legal ordinance. God''s righteous rulings.', 23, 'v. 7'),
    ('עֵדוּת', 'edut', 'Testimonies / Statutes', 'A testimony, witness, or decree. The solemn declarations of God''s will.', 23, 'v. 2'),
    ('מִצְוָה', 'mitsvah', 'Commands / Commandments', 'A command or commandment. Direct instructions from God.', 22, 'v. 6'),
    ('פִּקּוּד', 'piqqud', 'Precepts', 'Mandates or charges. Detailed instructions requiring attention.', 21, 'v. 4'),
    ('חֹק', 'choq', 'Statutes / Decrees', 'An enactment, decree, or statute. A prescribed limit or boundary.', 21, 'v. 5'),
    ('אִמְרָה', 'imrah', 'Word / Promise', 'An utterance, speech, or promise. Often poetic for God''s word.', 19, 'v. 11'),
    ('דֶּרֶךְ', 'derek', 'Way / Path', 'A road, journey, or manner of life. Used figuratively for one''s moral and spiritual conduct.', 13, 'v. 1'),
    ('אֹרַח', 'orach', 'Path', 'A well-worn path or way of life. The course one follows.', 5, 'v. 9'),
    ('תָּמִים', 'tamim', 'Blameless / Upright', 'Complete, whole, without defect. Moral integrity and wholeness.', 4, 'v. 1');

-- Create default admin user (password: admin123 - change in production!)
-- Password hash for 'admin123' using bcrypt
INSERT INTO users (email, password_hash, name, role) VALUES
    ('admin@psalm119.app', '$2b$10$rQZ8K.RqYQGCHPAhEQKXOuuFGqOCgxSxqZxF3POxKH7IqZVLNQzPe', 'Admin', 'admin');

COMMENT ON TABLE users IS 'User accounts for authentication and personal notes';
COMMENT ON TABLE stanzas IS 'The 22 Hebrew letter stanzas of Psalm 119';
COMMENT ON TABLE verses IS 'All 176 verses of Psalm 119';
COMMENT ON TABLE translations IS 'Bible translations (NIV, ESV, NKJV, etc.)';
COMMENT ON TABLE verse_translations IS 'Verse text for each translation';
COMMENT ON TABLE hebrew_terms IS 'Hebrew word studies with definitions';
COMMENT ON TABLE verse_terms IS 'Links verses to Hebrew terms appearing in them';
COMMENT ON TABLE study_notes IS 'Study notes from various sources';
COMMENT ON TABLE cross_references IS 'Cross-reference links to other Scripture';
COMMENT ON TABLE user_notes IS 'Personal notes created by users';
COMMENT ON TABLE custom_tables IS 'User-defined custom data tables';
COMMENT ON TABLE custom_columns IS 'Columns for custom tables';
COMMENT ON TABLE custom_rows IS 'Rows in custom tables';
COMMENT ON TABLE custom_cells IS 'Cell values in custom tables';
