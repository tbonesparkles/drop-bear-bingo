// Drop Bear Bingo — SQLite Schema & Database Initialisation
// Uses expo-sqlite v14 (SDK 55 API)

import * as SQLite from 'expo-sqlite';
import { RarityTier, SpeciesCategory } from '../types';

let _db: SQLite.SQLiteDatabase | null = null;

export function getDatabase(): SQLite.SQLiteDatabase {
  if (!_db) {
    _db = SQLite.openDatabaseSync('drop-bear.db');
  }
  return _db;
}

// ─── Schema SQL ─────────────────────────────────────────────────────────────

const CREATE_REGIONS = `
  CREATE TABLE IF NOT EXISTS regions (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    name             TEXT NOT NULL,
    country_name     TEXT,
    language_group   TEXT,
    state            TEXT,
    boundary_geojson TEXT,
    display_label    TEXT NOT NULL
  );
`;

// Seed the VIC placeholder region so M1 works immediately
const SEED_VIC_REGION = `
  INSERT OR IGNORE INTO regions (id, name, country_name, language_group, state, display_label)
  VALUES
    (1, 'Victoria', 'Various Countries', NULL, 'VIC', 'Victoria (Various Countries)'),
    (2, 'Boonwurrung Country', 'Boonwurrung', 'Boonwurrung', 'VIC', 'Boonwurrung Country (Mornington Peninsula / Port Phillip)'),
    (3, 'Wurundjeri Country', 'Wurundjeri', 'Woi wurrung', 'VIC', 'Wurundjeri Country (Greater Melbourne / Yarra Valley)'),
    (4, 'Wadawurrung Country', 'Wadawurrung', 'Wadawurrung', 'VIC', 'Wadawurrung Country (Geelong / Surf Coast)');
`;

const CREATE_SPECIES = `
  CREATE TABLE IF NOT EXISTS species (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    common_name      TEXT NOT NULL,
    scientific_name  TEXT NOT NULL,
    category         TEXT NOT NULL CHECK(category IN ('birds','insects','plants','trees','animals')),
    rarity_tier      TEXT NOT NULL CHECK(rarity_tier IN ('backyard','squiz_worthy','woop_woop','sparrows_fart','drop_bear')),
    region_ids       TEXT NOT NULL DEFAULT '[]',
    image_path       TEXT,
    ala_taxon_id     TEXT,
    occurrence_count INTEGER
  );
`;

const CREATE_SPECIES_REGION = `
  CREATE TABLE IF NOT EXISTS species_region (
    species_id INTEGER NOT NULL,
    region_id  INTEGER NOT NULL,
    PRIMARY KEY (species_id, region_id),
    FOREIGN KEY (species_id) REFERENCES species(id),
    FOREIGN KEY (region_id)  REFERENCES regions(id)
  );
`;

const CREATE_BINGO_CARD = `
  CREATE TABLE IF NOT EXISTS bingo_cards (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    region_id    INTEGER NOT NULL,
    category     TEXT NOT NULL,
    generated_at TEXT NOT NULL,
    FOREIGN KEY (region_id) REFERENCES regions(id)
  );
`;

const CREATE_BINGO_SQUARE = `
  CREATE TABLE IF NOT EXISTS bingo_squares (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    card_id    INTEGER NOT NULL,
    species_id INTEGER,
    position   INTEGER NOT NULL CHECK(position BETWEEN 0 AND 24),
    is_marked  INTEGER NOT NULL DEFAULT 0,
    marked_at  TEXT,
    FOREIGN KEY (card_id)    REFERENCES bingo_cards(id),
    FOREIGN KEY (species_id) REFERENCES species(id)
  );
`;

const CREATE_CARD_TEMPLATE = `
  CREATE TABLE IF NOT EXISTS card_templates (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL,
    category    TEXT NOT NULL,
    region_id   INTEGER,
    description TEXT,
    layout_json TEXT NOT NULL DEFAULT '{}',
    FOREIGN KEY (region_id) REFERENCES regions(id)
  );
`;

// ─── Initialise DB ──────────────────────────────────────────────────────────

export async function initDatabase(): Promise<void> {
  const db = getDatabase();

  // Create all tables
  db.execSync(CREATE_REGIONS);
  db.execSync(CREATE_SPECIES);
  db.execSync(CREATE_SPECIES_REGION);
  db.execSync(CREATE_BINGO_CARD);
  db.execSync(CREATE_BINGO_SQUARE);
  db.execSync(CREATE_CARD_TEMPLATE);

  // Seed base regions
  db.execSync(SEED_VIC_REGION);

  console.log('[DB] Schema initialised');
}

// ─── Species helpers ────────────────────────────────────────────────────────

export interface SpeciesRow {
  id: number;
  common_name: string;
  scientific_name: string;
  category: SpeciesCategory;
  rarity_tier: RarityTier;
  region_ids: string;
  image_path: string | null;
  ala_taxon_id: string | null;
  occurrence_count: number | null;
}

export function getSpeciesForRegion(regionId: number, category: SpeciesCategory): SpeciesRow[] {
  const db = getDatabase();
  return db.getAllSync<SpeciesRow>(
    `SELECT s.* FROM species s
     JOIN species_region sr ON sr.species_id = s.id
     WHERE sr.region_id = ? AND s.category = ?
     ORDER BY s.common_name`,
    [regionId, category]
  );
}

export function insertSpeciesBatch(
  species: Omit<SpeciesRow, 'id'>[],
  regionId: number
): void {
  const db = getDatabase();

  for (const sp of species) {
    const existing = db.getFirstSync<{ id: number }>(
      'SELECT id FROM species WHERE ala_taxon_id = ? OR (common_name = ? AND scientific_name = ?)',
      [sp.ala_taxon_id ?? '', sp.common_name, sp.scientific_name]
    );

    let speciesId: number;

    if (existing) {
      speciesId = existing.id;
    } else {
      db.runSync(
        `INSERT INTO species (common_name, scientific_name, category, rarity_tier, region_ids, image_path, ala_taxon_id, occurrence_count)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [sp.common_name, sp.scientific_name, sp.category, sp.rarity_tier, sp.region_ids, sp.image_path, sp.ala_taxon_id, sp.occurrence_count]
      );
      const inserted = db.getFirstSync<{ id: number }>('SELECT last_insert_rowid() as id');
      speciesId = inserted?.id ?? 0;
    }

    if (speciesId) {
      db.runSync(
        'INSERT OR IGNORE INTO species_region (species_id, region_id) VALUES (?, ?)',
        [speciesId, regionId]
      );
    }
  }
}

// ─── Card/Square helpers ────────────────────────────────────────────────────

export function saveCard(regionId: number, category: SpeciesCategory): number {
  const db = getDatabase();
  db.runSync(
    'INSERT INTO bingo_cards (region_id, category, generated_at) VALUES (?, ?, ?)',
    [regionId, category, new Date().toISOString()]
  );
  const result = db.getFirstSync<{ id: number }>('SELECT last_insert_rowid() as id');
  return result?.id ?? 0;
}

export function saveSquares(cardId: number, squares: Array<{ speciesId: number | null; position: number }>): void {
  const db = getDatabase();
  for (const sq of squares) {
    db.runSync(
      'INSERT INTO bingo_squares (card_id, species_id, position, is_marked) VALUES (?, ?, ?, 0)',
      [cardId, sq.speciesId, sq.position]
    );
  }
}

export function toggleSquare(squareId: number, currentlyMarked: boolean): void {
  const db = getDatabase();
  db.runSync(
    'UPDATE bingo_squares SET is_marked = ?, marked_at = ? WHERE id = ?',
    [currentlyMarked ? 0 : 1, currentlyMarked ? null : new Date().toISOString(), squareId]
  );
}
