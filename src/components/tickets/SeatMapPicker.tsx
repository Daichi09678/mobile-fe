import * as Haptics from 'expo-haptics';
import { Sparkles, X } from 'lucide-react-native';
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
  quantity: number;
  initialRowLabel: string;
  onClose: () => void;
  onConfirm: (rowLabel: string) => void;
}

export function SeatMapPicker({
  visible,
  ticketType,
  unitPrice,
  quantity,
  initialRowLabel,
  onClose,
  onConfirm,
}: SeatMapPickerProps) {
  const [seats, setSeats] = useState<BackendSeat[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedRow, setSelectedRow] = useState<string>(initialRowLabel);

  useEffect(() => {
    if (!visible || !ticketType) return;
    setSelectedRow(initialRowLabel);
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
  }, [visible, ticketType, initialRowLabel]);

  const groupedRows = useMemo(() => {
    const map = new Map<string, BackendSeat[]>();
    for (const seat of seats) {
      const row = (seat.rowLabel || 'A').toUpperCase();
      const arr = map.get(row) ?? [];
      arr.push(seat);
      map.set(row, arr);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([rowLabel, rowSeats]) => {
        const sorted = rowSeats.sort((a, b) => a.seatNumber - b.seatNumber);
        const availableCount = sorted.filter(
          (s) => s.status === 'AVAILABLE',
        ).length;
        return {
          rowLabel,
          seats: sorted,
          availableCount,
        };
      });
  }, [seats]);

  const minNeeded = Math.max(1, quantity);

  const selectRow = (rowLabel: string) => {
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setSelectedRow(rowLabel);
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <SafeAreaView style={styles.safe}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.headerKicker}>DENAH KURSI · AUTO-ASSIGN</Text>
            <Text style={styles.headerTitle}>
              {ticketType?.name || 'Pilih Preferensi Baris'}
            </Text>
          </View>
          <Pressable onPress={onClose} style={styles.closeBtn}>
            <X size={20} color={Palette.espresso} />
          </Pressable>
        </View>

        {/* Info Banner */}
        <View style={styles.infoBanner}>
          <Sparkles size={15} color={Palette.caramel} />
          <Text style={styles.infoText}>
            Kursi dialokasikan otomatis oleh sistem (diprioritaskan bersebelahan
            jika memesan &gt;1 tiket). Ketuk baris untuk memilih preferensi
            baris (opsional).
          </Text>
        </View>

        {/* Legend */}
        <View style={styles.legendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.seatAvailable]} />
            <Text style={styles.legendText}>Tersedia</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendDot, styles.seatSelected]} />
            <Text style={styles.legendText}>Baris Dipilih</Text>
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
            {/* Any Row (Auto) Option */}
            <Pressable
              onPress={() => selectRow('')}
              style={[
                styles.autoOption,
                selectedRow === '' && styles.autoOptionSelected,
              ]}
            >
              <Text
                style={[
                  styles.autoOptionText,
                  selectedRow === '' && styles.autoOptionTextSelected,
                ]}
              >
                Otomatis · Semua Baris (Bebas)
              </Text>
              <Text
                style={[
                  styles.autoOptionSub,
                  selectedRow === '' && styles.autoOptionSubSelected,
                ]}
              >
                Dipilihkan acak / bersebelahan dari seluruh baris tersedia
              </Text>
            </Pressable>

            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <View style={styles.rowsContainer}>
                {groupedRows.map((row) => {
                  const isRowSelected = selectedRow === row.rowLabel;
                  const canPickRow = row.availableCount >= minNeeded;
                  return (
                    <Pressable
                      key={row.rowLabel}
                      disabled={!canPickRow}
                      onPress={() =>
                        selectRow(isRowSelected ? '' : row.rowLabel)
                      }
                      style={[
                        styles.seatRow,
                        isRowSelected && styles.seatRowSelected,
                        !canPickRow && styles.seatRowDisabled,
                      ]}
                    >
                      <View
                        style={[
                          styles.rowTag,
                          isRowSelected && styles.rowTagSelected,
                        ]}
                      >
                        <Text
                          style={[
                            styles.rowTagText,
                            isRowSelected && styles.rowTagTextSelected,
                          ]}
                        >
                          {row.rowLabel}
                        </Text>
                        <Text
                          style={[
                            styles.rowAvailText,
                            isRowSelected && styles.rowAvailTextSelected,
                          ]}
                        >
                          {row.availableCount}
                        </Text>
                      </View>
                      <View style={styles.rowSeats}>
                        {row.seats.map((seat) => {
                          const isAvailable = seat.status === 'AVAILABLE';
                          return (
                            <View
                              key={seat.id}
                              style={[
                                styles.seatCell,
                                !isAvailable
                                  ? styles.seatUnavailable
                                  : isRowSelected
                                    ? styles.seatSelected
                                    : styles.seatAvailable,
                              ]}
                            >
                              <Text
                                style={[
                                  styles.seatLabel,
                                  !isAvailable && styles.seatLabelDisabled,
                                  isAvailable &&
                                    isRowSelected &&
                                    styles.seatLabelSelected,
                                ]}
                              >
                                {seat.seatNumber}
                              </Text>
                            </View>
                          );
                        })}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </ScrollView>
          </ScrollView>
        )}

        {/* Bottom Confirm Bar */}
        <View style={styles.footer}>
          <View style={styles.footerInfo}>
            <Text style={styles.footerMeta}>
              {quantity > 0 ? `${quantity} tiket · ` : ''}
              {selectedRow
                ? `Preferensi Baris ${selectedRow} (auto-assign)`
                : 'Semua Baris (auto-assign)'}
            </Text>
            <Text style={styles.footerTotal}>
              {quantity > 0
                ? formatIDR(quantity * unitPrice)
                : formatIDR(unitPrice)}
            </Text>
          </View>
          <AppButton
            title="Simpan Preferensi Baris"
            onPress={() => onConfirm(selectedRow)}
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
  infoBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: Palette.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  infoText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 17,
    color: Palette.mocha,
  },
  legendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 18,
    paddingVertical: 10,
    backgroundColor: Palette.bgSecondary,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendDot: { width: 14, height: 14, borderRadius: 4, borderWidth: 1 },
  legendText: { fontSize: 12, fontWeight: '600', color: Palette.cocoa },
  stageWrap: {
    paddingHorizontal: 28,
    paddingTop: 14,
    paddingBottom: 8,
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
    padding: 16,
    paddingBottom: 32,
    gap: 14,
  },
  autoOption: {
    backgroundColor: Palette.bgCard,
    borderWidth: 1.5,
    borderColor: Palette.bgMuted,
    borderRadius: Radii.md,
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 2,
  },
  autoOptionSelected: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
  },
  autoOptionText: {
    fontSize: 13.5,
    fontWeight: '800',
    color: Palette.espresso,
  },
  autoOptionTextSelected: {
    color: Palette.gold,
  },
  autoOptionSub: {
    fontSize: 11.5,
    color: Palette.mocha,
  },
  autoOptionSubSelected: {
    color: 'rgba(250, 246, 240, 0.78)',
  },
  rowsContainer: { gap: 10 },
  seatRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 6,
    borderRadius: Radii.md,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  seatRowSelected: {
    backgroundColor: 'rgba(198, 124, 78, 0.09)',
    borderColor: Palette.caramel,
  },
  seatRowDisabled: {
    opacity: 0.55,
  },
  rowTag: {
    width: 36,
    paddingVertical: 4,
    borderRadius: 8,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowTagSelected: {
    backgroundColor: Palette.espresso,
  },
  rowTagText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Palette.cocoa,
  },
  rowTagTextSelected: {
    color: Palette.gold,
  },
  rowAvailText: {
    fontSize: 10,
    fontWeight: '700',
    color: Palette.mocha,
  },
  rowAvailTextSelected: {
    color: 'rgba(250, 246, 240, 0.85)',
  },
  rowSeats: { flexDirection: 'row', gap: 8 },
  seatCell: {
    width: 36,
    height: 36,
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
    fontSize: 12,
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
