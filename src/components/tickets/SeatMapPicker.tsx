import * as Haptics from 'expo-haptics';
import { X } from 'lucide-react-native';
import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { ErrorState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii } from '@/constants/theme';
import { ticketService } from '@/services/ticket.service';
import type { BackendSeat, BackendTicketType } from '@/types/event.types';
import { formatIDR } from '@/utils/format';

interface SeatMapPickerProps {
  visible: boolean;
  ticketType: BackendTicketType | null;
  unitPrice: number;
  initialSeatIds: string[];
  maxSelectable: number;
  onClose: () => void;
  onConfirm: (seats: BackendSeat[]) => void;
}

export function SeatMapPicker({
  visible,
  ticketType,
  unitPrice,
  initialSeatIds,
  maxSelectable,
  onClose,
  onConfirm,
}: SeatMapPickerProps) {
  const [seats, setSeats] = useState<BackendSeat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedIds, setSelectedIds] = useState<string[]>(initialSeatIds);

  useEffect(() => {
    if (!visible || !ticketType) return;
    setSelectedIds(initialSeatIds);
    setLoading(true);
    setError(null);
    ticketService
      .getTicketTypeSeats(ticketType.id)
      .then((res) => {
        setSeats(Array.isArray(res.data) ? res.data : []);
      })
      .catch((err: unknown) => {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat peta kursi dari server.',
        );
      })
      .finally(() => setLoading(false));
  }, [visible, ticketType, initialSeatIds]);

  const groupedRows = useMemo(() => {
    const map = new Map<string, BackendSeat[]>();
    for (const seat of seats) {
      const row = seat.rowLabel || 'A';
      const arr = map.get(row) ?? [];
      arr.push(seat);
      map.set(row, arr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([rowLabel, rowSeats]) => ({
        rowLabel,
        seats: rowSeats.sort((a, b) => a.seatNumber - b.seatNumber),
      }));
  }, [seats]);

  const selectedSeats = useMemo(
    () => seats.filter((s) => selectedIds.includes(s.id)),
    [seats, selectedIds],
  );

  const toggleSeat = (seat: BackendSeat) => {
    if (seat.status !== 'AVAILABLE') return;
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedIds((prev) => {
      if (prev.includes(seat.id)) {
        return prev.filter((id) => id !== seat.id);
      }
      if (prev.length >= maxSelectable) {
        return prev;
      }
      return [...prev, seat.id];
    });
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerKicker}>DENAH KURSI</Text>
            <Text style={styles.headerTitle}>
              {ticketType?.name || 'Pilih Kursi'}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={20} color={Palette.espresso} />
          </Pressable>
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.seatAvailable]} />
            <Text style={styles.legendText}>Tersedia</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.seatSelected]} />
            <Text style={styles.legendText}>Dipilih</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.seatUnavailable]} />
            <Text style={styles.legendText}>Terjual / Dipesan</Text>
          </View>
        </View>

        {/* Stage Indicator */}
        <View style={styles.stageWrap}>
          <View style={styles.stageArc}>
            <Text style={styles.stageText}>PANGGUNG · STAGE</Text>
          </View>
        </View>

        {loading ? (
          <View style={styles.centerBox}>
            <ActivityIndicator size="large" color={Palette.caramel} />
            <Text style={styles.loadingText}>Memuat denah kursi...</Text>
          </View>
        ) : error ? (
          <View style={styles.padBox}>
            <ErrorState message={error} onRetry={onClose} />
          </View>
        ) : groupedRows.length === 0 ? (
          <View style={styles.centerBox}>
            <Text style={styles.loadingText}>
              Belum ada kursi yang terdaftar untuk kelas tiket ini.
            </Text>
          </View>
        ) : (
          <ScrollView
            style={styles.flex}
            contentContainerStyle={styles.gridScroll}
          >
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.rowsContainer}>
                {groupedRows.map((row) => (
                  <View key={row.rowLabel} style={styles.seatRow}>
                    <View style={styles.rowTag}>
                      <Text style={styles.rowTagText}>{row.rowLabel}</Text>
                    </View>
                    <View style={styles.rowSeats}>
                      {row.seats.map((seat) => {
                        const isSelected = selectedIds.includes(seat.id);
                        const isAvailable = seat.status === 'AVAILABLE';
                        return (
                          <Pressable
                            key={seat.id}
                            disabled={!isAvailable}
                            onPress={() => toggleSeat(seat)}
                            accessibilityLabel={`Kursi ${seat.label}`}
                            style={[
                              styles.seatCell,
                              !isAvailable
                                ? styles.seatUnavailable
                                : isSelected
                                  ? styles.seatSelected
                                  : styles.seatAvailable,
                            ]}
                          >
                            <Text
                              style={[
                                styles.seatLabel,
                                !isAvailable && styles.seatLabelDisabled,
                                isSelected && styles.seatLabelSelected,
                              ]}
                            >
                              {seat.seatNumber}
                            </Text>
                          </Pressable>
                        );
                      })}
                    </View>
                  </View>
                ))}
              </View>
            </ScrollView>
          </ScrollView>
        )}

        {/* Bottom Confirm Bar */}
        <View style={styles.footer}>
          <View style={styles.footerInfo}>
            <Text style={styles.footerMeta}>
              {selectedSeats.length}/{maxSelectable} kursi dipilih
              {selectedSeats.length > 0
                ? ` · ${selectedSeats.map((s) => s.label).join(', ')}`
                : ''}
            </Text>
            <Text style={styles.footerTotal}>
              {formatIDR(selectedSeats.length * unitPrice)}
            </Text>
          </View>
          <AppButton
            title="Simpan Pilihan Kursi"
            onPress={() => onConfirm(selectedSeats)}
            variant="caramel"
            fullWidth
            size="md"
          />
        </View>
      </SafeAreaView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  flex: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: Palette.bgMuted,
    backgroundColor: Palette.bgCard,
  },
  headerKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  headerTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 19,
    fontWeight: '800',
    color: Palette.espresso,
  },
  closeBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 12,
    backgroundColor: Palette.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 4, borderWidth: 1 },
  legendText: { fontSize: 12, fontWeight: '600', color: Palette.cocoa },
  stageWrap: {
    paddingHorizontal: 28,
    paddingTop: 18,
    paddingBottom: 10,
  },
  stageArc: {
    backgroundColor: Palette.espresso,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: Palette.gold,
  },
  stageText: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 2,
    color: Palette.gold,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 10,
  },
  padBox: { padding: 20 },
  loadingText: { fontSize: 13.5, color: Palette.mocha, textAlign: 'center' },
  gridScroll: {
    padding: 18,
    paddingBottom: 32,
  },
  rowsContainer: { gap: 10 },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  rowTag: {
    width: 30,
    height: 36,
    borderRadius: 8,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTagText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Palette.cocoa,
  },
  rowSeats: { flexDirection: 'row', gap: 8 },
  seatCell: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seatAvailable: {
    backgroundColor: Palette.bgCard,
    borderColor: Palette.caramel,
  },
  seatSelected: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
  },
  seatUnavailable: {
    backgroundColor: Palette.bgMuted,
    borderColor: Palette.bgMuted,
  },
  seatLabel: {
    fontSize: 12.5,
    fontWeight: '700',
    color: Palette.espresso,
  },
  seatLabelSelected: {
    color: Palette.gold,
  },
  seatLabelDisabled: {
    color: Palette.latte,
  },
  footer: {
    backgroundColor: Palette.espresso,
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 16,
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  footerInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
  },
  footerMeta: {
    flex: 1,
    fontSize: 12.5,
    color: 'rgba(250, 246, 240, 0.8)',
  },
  footerTotal: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.gold,
  },
});
