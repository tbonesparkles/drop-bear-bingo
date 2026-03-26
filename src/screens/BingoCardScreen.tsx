// Drop Bear Bingo — Bingo Card Screen
// M1: 5×5 grid, tap to mark, win detection, zero internet

import React, { useCallback, useEffect, useState } from 'react';
import {
  Dimensions,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { BingoCard, BingoSquare, RARITY_CONFIG, RarityTier } from '../types';
import { generateBingoCard, detectWin, seedSpeciesFromJson } from '../db/cardGenerator';
import { initDatabase, toggleSquare } from '../db/schema';

const { width: SCREEN_WIDTH } = Dimensions.get('window');
const GRID_PADDING = 12;
const CELL_MARGIN = 3;
const CELL_SIZE = Math.floor((SCREEN_WIDTH - GRID_PADDING * 2 - CELL_MARGIN * 10) / 5);

// ─── Rarity dot ───────────────────────────────────────────────────────────────
function RarityDot({ tier }: { tier: RarityTier }) {
  return (
    <View
      style={[styles.rarityDot, { backgroundColor: RARITY_CONFIG[tier].colour }]}
    />
  );
}

// ─── Bingo cell ───────────────────────────────────────────────────────────────
interface CellProps {
  square: BingoSquare;
  isWinCell: boolean;
  onPress: (square: BingoSquare) => void;
}

function BingoCell({ square, isWinCell, onPress }: CellProps) {
  const isFreeSpace = square.species_id === null;
  const species = square.species;

  const cellStyle = [
    styles.cell,
    square.is_marked && styles.cellMarked,
    isFreeSpace && styles.cellFreeSpace,
    isWinCell && styles.cellWin,
  ];

  return (
    <TouchableOpacity
      style={cellStyle}
      onPress={() => !isFreeSpace && onPress(square)}
      activeOpacity={isFreeSpace ? 1 : 0.7}
    >
      {isFreeSpace ? (
        <Text style={styles.freeSpaceText}>FREE{'\n'}SPACE</Text>
      ) : (
        <>
          {species && <RarityDot tier={species.rarity_tier} />}
          <Text
            style={[styles.cellText, square.is_marked && styles.cellTextMarked]}
            numberOfLines={3}
            adjustsFontSizeToFit
            minimumFontScale={0.6}
          >
            {species?.common_name ?? '???'}
          </Text>
          {square.is_marked && <Text style={styles.tickMark}>✓</Text>}
        </>
      )}
    </TouchableOpacity>
  );
}

// ─── Win Modal ────────────────────────────────────────────────────────────────
function WinModal({ visible, onDismiss, onNewCard }: {
  visible: boolean;
  onDismiss: () => void;
  onNewCard: () => void;
}) {
  return (
    <Modal transparent visible={visible} animationType="fade">
      <View style={styles.modalOverlay}>
        <View style={styles.modalBox}>
          <Text style={styles.modalEmoji}>🎉</Text>
          <Text style={styles.modalTitle}>BINGO!</Text>
          <Text style={styles.modalSubtitle}>
            You ripper! You got a line!{'\n'}Drop Bear Bingo champion.
          </Text>
          <TouchableOpacity style={styles.modalButton} onPress={onDismiss}>
            <Text style={styles.modalButtonText}>Keep Going</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modalButton, styles.modalButtonSecondary]}
            onPress={onNewCard}
          >
            <Text style={[styles.modalButtonText, styles.modalButtonTextSecondary]}>
              New Card
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

// ─── Main Screen ──────────────────────────────────────────────────────────────
export default function BingoCardScreen() {
  const [card, setCard] = useState<BingoCard | null>(null);
  const [squares, setSquares] = useState<BingoSquare[]>([]);
  const [winLines, setWinLines] = useState<number[][]>([]);
  const [showWin, setShowWin] = useState(false);
  const [winAlreadyShown, setWinAlreadyShown] = useState(false);
  const [dbReady, setDbReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Initialise DB on mount
  useEffect(() => {
    (async () => {
      try {
        await initDatabase();
        seedSpeciesFromJson();
        setDbReady(true);
      } catch (e: any) {
        console.log('[Screen] DB init error (non-fatal):', e.message);
        setDbReady(true); // JSON fallback will still work
      }
    })();
  }, []);

  // Generate card once DB is ready
  useEffect(() => {
    if (dbReady) {
      generateNewCard();
    }
  }, [dbReady]);

  const generateNewCard = useCallback(() => {
    try {
      const newCard = generateBingoCard(1, 'birds'); // VIC region, birds
      setCard(newCard);
      setSquares([...newCard.squares]);
      setWinLines([]);
      setShowWin(false);
      setWinAlreadyShown(false);
      setError(null);
    } catch (e: any) {
      setError(e.message);
    }
  }, []);

  const handleCellPress = useCallback((square: BingoSquare) => {
    setSquares(prev => {
      const updated = prev.map(sq =>
        sq.position === square.position
          ? { ...sq, is_marked: !sq.is_marked, marked_at: !sq.is_marked ? new Date().toISOString() : null }
          : sq
      );

      // Win detection
      const { isWin, winLines: lines } = detectWin(updated);
      setWinLines(lines);
      if (isWin && !winAlreadyShown) {
        setShowWin(true);
        setWinAlreadyShown(true);
      }

      // Persist to DB (best-effort)
      try {
        toggleSquare(square.id, square.is_marked);
      } catch (_) {}

      return updated;
    });
  }, [winAlreadyShown]);

  const winCellSet = new Set(winLines.flat());

  if (error) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>😬 Couldn't generate card:{'\n'}{error}</Text>
        <TouchableOpacity style={styles.newCardButton} onPress={generateNewCard}>
          <Text style={styles.newCardButtonText}>Try Again</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!card) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.loadingText}>🦘 Loading your card...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🐨 Drop Bear Bingo</Text>
        <Text style={styles.headerSubtitle}>VIC Birds — tap what you spot!</Text>
      </View>

      {/* Grid */}
      <View style={styles.grid}>
        {/* Column headers B I N G O */}
        <View style={styles.headerRow}>
          {['B', 'I', 'N', 'G', 'O'].map(letter => (
            <View key={letter} style={styles.headerCell}>
              <Text style={styles.headerLetter}>{letter}</Text>
            </View>
          ))}
        </View>

        {/* 5 rows × 5 cols */}
        {[0, 1, 2, 3, 4].map(row => (
          <View key={row} style={styles.gridRow}>
            {[0, 1, 2, 3, 4].map(col => {
              const pos = row * 5 + col;
              const square = squares[pos];
              if (!square) return <View key={pos} style={styles.cell} />;
              return (
                <BingoCell
                  key={pos}
                  square={square}
                  isWinCell={winCellSet.has(pos)}
                  onPress={handleCellPress}
                />
              );
            })}
          </View>
        ))}
      </View>

      {/* Rarity legend */}
      <ScrollView horizontal style={styles.legendScroll} showsHorizontalScrollIndicator={false}>
        <View style={styles.legend}>
          {(Object.entries(RARITY_CONFIG) as [RarityTier, typeof RARITY_CONFIG[RarityTier]][]).map(
            ([tier, cfg]) => (
              <View key={tier} style={styles.legendItem}>
                <View style={[styles.legendDot, { backgroundColor: cfg.colour }]} />
                <Text style={styles.legendLabel}>{cfg.label}</Text>
              </View>
            )
          )}
        </View>
      </ScrollView>

      {/* New Card button */}
      <TouchableOpacity style={styles.newCardButton} onPress={generateNewCard}>
        <Text style={styles.newCardButtonText}>🃏 New Card</Text>
      </TouchableOpacity>

      {/* Win modal */}
      <WinModal
        visible={showWin}
        onDismiss={() => setShowWin(false)}
        onNewCard={() => { setShowWin(false); generateNewCard(); }}
      />
    </View>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    paddingTop: 50,
    paddingHorizontal: GRID_PADDING,
  },
  centerContainer: {
    flex: 1,
    backgroundColor: '#1a1a2e',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    marginBottom: 12,
    alignItems: 'center',
  },
  headerTitle: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
    letterSpacing: 1,
  },
  headerSubtitle: {
    color: '#aaa',
    fontSize: 13,
    marginTop: 2,
  },
  grid: {
    width: '100%',
  },
  headerRow: {
    flexDirection: 'row',
    marginBottom: 4,
  },
  headerCell: {
    width: CELL_SIZE,
    marginHorizontal: CELL_MARGIN,
    alignItems: 'center',
  },
  headerLetter: {
    color: '#FFD700',
    fontSize: 20,
    fontWeight: 'bold',
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: CELL_MARGIN,
  },
  cell: {
    width: CELL_SIZE,
    height: CELL_SIZE,
    marginHorizontal: CELL_MARGIN,
    backgroundColor: '#16213e',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 4,
    borderWidth: 1,
    borderColor: '#2d3561',
    overflow: 'hidden',
  },
  cellMarked: {
    backgroundColor: '#0f3460',
    borderColor: '#e94560',
  },
  cellFreeSpace: {
    backgroundColor: '#533483',
    borderColor: '#9b59b6',
  },
  cellWin: {
    backgroundColor: '#1a5c38',
    borderColor: '#2ecc71',
    borderWidth: 2,
  },
  cellText: {
    color: '#ccc',
    fontSize: 10,
    textAlign: 'center',
    lineHeight: 13,
  },
  cellTextMarked: {
    color: '#fff',
    fontWeight: '600',
  },
  freeSpaceText: {
    color: '#fff',
    fontSize: 11,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  tickMark: {
    position: 'absolute',
    top: 2,
    right: 4,
    color: '#e94560',
    fontSize: 12,
    fontWeight: 'bold',
  },
  rarityDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginBottom: 3,
  },
  legendScroll: {
    marginTop: 12,
    flexShrink: 0,
  },
  legend: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 4,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 14,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 5,
  },
  legendLabel: {
    color: '#aaa',
    fontSize: 11,
  },
  newCardButton: {
    marginTop: 12,
    marginBottom: 8,
    backgroundColor: '#533483',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  newCardButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  loadingText: {
    color: '#aaa',
    fontSize: 16,
    textAlign: 'center',
  },
  errorText: {
    color: '#e94560',
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 16,
    lineHeight: 20,
  },
  // Win Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.75)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBox: {
    backgroundColor: '#16213e',
    borderRadius: 20,
    padding: 32,
    alignItems: 'center',
    marginHorizontal: 24,
    borderWidth: 2,
    borderColor: '#FFD700',
    width: '80%',
  },
  modalEmoji: {
    fontSize: 60,
    marginBottom: 8,
  },
  modalTitle: {
    color: '#FFD700',
    fontSize: 42,
    fontWeight: 'bold',
    letterSpacing: 6,
  },
  modalSubtitle: {
    color: '#ccc',
    fontSize: 15,
    textAlign: 'center',
    marginTop: 10,
    marginBottom: 24,
    lineHeight: 22,
  },
  modalButton: {
    backgroundColor: '#533483',
    borderRadius: 10,
    paddingVertical: 12,
    paddingHorizontal: 28,
    marginBottom: 10,
    width: '100%',
    alignItems: 'center',
  },
  modalButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#533483',
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  modalButtonTextSecondary: {
    color: '#9b8ab8',
  },
});
