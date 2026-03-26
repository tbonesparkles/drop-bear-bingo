// Drop Bear Bingo — Core TypeScript Types
// Designed from day one to support Indigenous Country/language group regions

export type RarityTier =
  | 'backyard'       // 🟢 Common — see it anywhere
  | 'squiz_worthy'   // 🔵 Uncommon — nice find
  | 'woop_woop'      // 🟡 You went looking, off the beaten track
  | 'sparrows_fart'  // 🟠 Rare — serious early/late effort required
  | 'drop_bear';     // 🔴 Mythical rarity — brag-worthy, screenshot-worthy

export type SpeciesCategory = 'birds' | 'insects' | 'plants' | 'trees' | 'animals';

export interface Species {
  id: number;
  common_name: string;
  scientific_name: string;
  category: SpeciesCategory;
  rarity_tier: RarityTier;
  region_ids: number[];  // which regions this species appears in
  image_path: string | null;
  ala_taxon_id: string | null;
  occurrence_count: number | null;  // from ALA, used to derive rarity
}

// Regions designed to support Indigenous Country/language group areas from day one
export interface Region {
  id: number;
  name: string;                    // e.g. "Boonwurrung Country"
  country_name: string | null;     // Traditional Country name
  language_group: string | null;   // Language group name
  state: string | null;            // Australian state code e.g. "VIC"
  boundary_geojson: string | null; // Placeholder for Native Land Digital data (M2)
  display_label: string;           // Dual-labelled: "Boonwurrung Country (Mornington Peninsula)"
}

export interface BingoSquare {
  id: number;
  card_id: number;
  species_id: number | null;  // null = FREE SPACE
  position: number;           // 0-24, position 12 = centre FREE SPACE
  is_marked: boolean;
  marked_at: string | null;   // ISO timestamp
  species?: Species;          // joined data
}

export interface BingoCard {
  id: number;
  region_id: number;
  category: SpeciesCategory;
  generated_at: string;       // ISO timestamp
  squares: BingoSquare[];
  region?: Region;
}

export interface CardTemplate {
  id: number;
  name: string;
  category: SpeciesCategory;
  region_id: number | null;   // null = any region
  description: string | null;
  layout_json: string;        // JSON defining layout rules
}

// Win detection result
export interface WinResult {
  isWin: boolean;
  winLines: number[][];       // Array of winning position sets e.g. [[0,1,2,3,4]]
  winType: ('row' | 'column' | 'diagonal')[];
}

// Rarity display config
export const RARITY_CONFIG: Record<RarityTier, { label: string; colour: string; points: number }> = {
  backyard:      { label: 'Backyard',       colour: '#4CAF50', points: 1  },
  squiz_worthy:  { label: 'Squiz Worthy',   colour: '#2196F3', points: 3  },
  woop_woop:     { label: 'Woop Woop',      colour: '#FFC107', points: 5  },
  sparrows_fart: { label: "Sparrow's Fart", colour: '#FF9800', points: 10 },
  drop_bear:     { label: 'Drop Bear',      colour: '#F44336', points: 25 },
};
