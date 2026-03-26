// Drop Bear Bingo — Bingo Card Generator
// Generates a weighted 5×5 card from species in SQLite

import { BingoCard, BingoSquare, RarityTier, SpeciesCategory, Species } from '../types';
import { getSpeciesForRegion, saveCard, saveSquares, SpeciesRow } from './schema';
import vicBirdsData from '../data/vic-birds.json';

// ─── Rarity weights ──────────────────────────────────────────────────────────
// Higher weight = more likely to appear on a card.
// Rare species should appear less often (smaller weight).
const RARITY_WEIGHTS: Record<RarityTier, number> = {
  backyard:      10,
  squiz_worthy:  7,
  woop_woop:     4,
  sparrows_fart: 2,
  drop_bear:     1,
};

const GRID_SIZE = 25;      // 5×5
const FREE_SPACE_POS = 12; // Centre of the 5×5 grid (0-indexed)

// ─── Helpers ─────────────────────────────────────────────────────────────────

function weightedSample<T extends { rarity_tier: RarityTier }>(
  pool: T[],
  count: number
): T[] {
  if (pool.length <= count) return [...pool];

  const selected: T[] = [];
  const remaining = [...pool];

  for (let i = 0; i < count && remaining.length > 0; i++) {
    // Build cumulative weight array
    const totalWeight = remaining.reduce((sum, s) => sum + RARITY_WEIGHTS[s.rarity_tier], 0);
    let rand = Math.random() * totalWeight;

    let picked = 0;
    for (let j = 0; j < remaining.length; j++) {
      rand -= RARITY_WEIGHTS[remaining[j].rarity_tier];
      if (rand <= 0) {
        picked = j;
        break;
      }
    }

    selected.push(remaining[picked]);
    remaining.splice(picked, 1);
  }

  return selected;
}

function speciesRowToSpecies(row: SpeciesRow): Species {
  return {
    id: row.id,
    common_name: row.common_name,
    scientific_name: row.scientific_name,
    category: row.category,
    rarity_tier: row.rarity_tier,
    region_ids: JSON.parse(row.region_ids || '[]'),
    image_path: row.image_path,
    ala_taxon_id: row.ala_taxon_id,
    occurrence_count: row.occurrence_count,
  };
}

// ─── Fallback: use JSON data directly (for when DB isn't seeded yet) ─────────

function speciesFromJson(category: SpeciesCategory): Species[] {
  return (vicBirdsData.species as any[])
    .filter(s => s.category === category)
    .map(s => ({
      id: s.id,
      common_name: s.common_name,
      scientific_name: s.scientific_name,
      category: s.category as SpeciesCategory,
      rarity_tier: s.rarity_tier as RarityTier,
      region_ids: s.region_ids || [1],
      image_path: s.image_path || null,
      ala_taxon_id: s.ala_taxon_id || null,
      occurrence_count: s.occurrence_count || null,
    }));
}

// ─── Main generator ───────────────────────────────────────────────────────────

export function generateBingoCard(
  regionId: number,
  category: SpeciesCategory,
  useJsonFallback: boolean = true
): BingoCard {
  let allSpecies: Species[] = [];

  // Try SQLite first
  try {
    const rows = getSpeciesForRegion(regionId, category);
    if (rows.length >= 24) {
      allSpecies = rows.map(speciesRowToSpecies);
    }
  } catch (e) {
    console.log('[CardGen] SQLite not ready, using JSON fallback');
  }

  // Fall back to JSON if insufficient species in DB
  if (allSpecies.length < 24 && useJsonFallback) {
    allSpecies = speciesFromJson(category);
  }

  if (allSpecies.length < 24) {
    throw new Error(
      `Not enough species to generate a card. Need 24, have ${allSpecies.length}. ` +
      `Category: ${category}, Region: ${regionId}`
    );
  }

  // Pick 24 species weighted by rarity (25th position = FREE SPACE)
  const picked = weightedSample(allSpecies, 24);

  // Shuffle the picked array so every card is different
  for (let i = picked.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [picked[i], picked[j]] = [picked[j], picked[i]];
  }

  // Build 25 squares: insert FREE SPACE at position 12
  const squares: BingoSquare[] = [];
  let speciesIdx = 0;

  for (let pos = 0; pos < GRID_SIZE; pos++) {
    if (pos === FREE_SPACE_POS) {
      squares.push({
        id: pos,
        card_id: 0, // Will be updated when saved to DB
        species_id: null,
        position: pos,
        is_marked: true, // FREE SPACE is always marked
        marked_at: new Date().toISOString(),
      });
    } else {
      const sp = picked[speciesIdx++];
      squares.push({
        id: pos,
        card_id: 0,
        species_id: sp.id,
        position: pos,
        is_marked: false,
        marked_at: null,
        species: sp,
      });
    }
  }

  const card: BingoCard = {
    id: 0,
    region_id: regionId,
    category,
    generated_at: new Date().toISOString(),
    squares,
  };

  // Try to persist to DB (non-blocking — app works even if this fails)
  try {
    const cardId = saveCard(regionId, category);
    card.id = cardId;
    const squareData = squares.map(sq => ({
      speciesId: sq.species_id,
      position: sq.position,
    }));
    saveSquares(cardId, squareData);
    // Update card_id on squares
    squares.forEach(sq => { sq.card_id = cardId; });
  } catch (e) {
    console.log('[CardGen] DB save skipped (DB not ready):', e);
  }

  return card;
}

// ─── Win detection ────────────────────────────────────────────────────────────

export function detectWin(squares: BingoSquare[]): {
  isWin: boolean;
  winLines: number[][];
  winTypes: ('row' | 'column' | 'diagonal')[];
} {
  const marked = new Set(squares.filter(sq => sq.is_marked).map(sq => sq.position));

  const winLines: number[][] = [];
  const winTypes: ('row' | 'column' | 'diagonal')[] = [];

  // Check rows (0–4)
  for (let row = 0; row < 5; row++) {
    const line = [0, 1, 2, 3, 4].map(col => row * 5 + col);
    if (line.every(pos => marked.has(pos))) {
      winLines.push(line);
      winTypes.push('row');
    }
  }

  // Check columns (0–4)
  for (let col = 0; col < 5; col++) {
    const line = [0, 1, 2, 3, 4].map(row => row * 5 + col);
    if (line.every(pos => marked.has(pos))) {
      winLines.push(line);
      winTypes.push('column');
    }
  }

  // Check diagonals
  const diag1 = [0, 6, 12, 18, 24];  // top-left → bottom-right
  const diag2 = [4, 8, 12, 16, 20];  // top-right → bottom-left
  if (diag1.every(pos => marked.has(pos))) { winLines.push(diag1); winTypes.push('diagonal'); }
  if (diag2.every(pos => marked.has(pos))) { winLines.push(diag2); winTypes.push('diagonal'); }

  return {
    isWin: winLines.length > 0,
    winLines,
    winTypes,
  };
}

// ─── Seed species from JSON into SQLite ───────────────────────────────────────

export function seedSpeciesFromJson(): void {
  try {
    const { insertSpeciesBatch } = require('./schema');
    const birds = speciesFromJson('birds');
    const rows = birds.map(sp => ({
      common_name: sp.common_name,
      scientific_name: sp.scientific_name,
      category: sp.category,
      rarity_tier: sp.rarity_tier,
      region_ids: JSON.stringify(sp.region_ids),
      image_path: sp.image_path,
      ala_taxon_id: sp.ala_taxon_id,
      occurrence_count: sp.occurrence_count,
    }));
    insertSpeciesBatch(rows, 1); // region 1 = VIC general
    console.log(`[CardGen] Seeded ${rows.length} VIC birds into SQLite`);
  } catch (e) {
    console.log('[CardGen] Could not seed species:', e);
  }
}
