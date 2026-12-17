import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import {
  Armchair,
  ArrowLeft,
  Minus,
  Plus,
  Ticket,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { SeatMapPicker } from '@/components/tickets/SeatMapPicker';
import { AppButton } from '@/components/ui/AppButton';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { MAX_TICKETS_PER_ORDER } from '@/constants/catalog';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { eventService } from '@/services/event.service';
import { ticketService } from '@/services/ticket.service';
import { useAuthStore } from '@/store/auth.store';
import { useCheckoutStore } from '@/store/checkout.store';
import {
  parseDecimal,
  pickActivePricingPhase,
  pricingPhaseRemaining,
  type BackendEventDetail,
  type BackendPricingPhase,
  type BackendTicketType,
} from '@/types/event.types';
import { formatFullDate, formatIDR } from '@/utils/format';

export default function SelectTicketsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const authStatus = useAuthStore((s) => s.status);
  const setPostAuthRedirect = useAuthStore((s) => s.setPostAuthRedirect);

  const setEvent = useCheckoutStore((s) => s.setEvent);
  const items = useCheckoutStore((s) => s.items);
  const setAreaQuantity = useCheckoutStore((s) => s.setAreaQuantity);
  const setSeatedSelection = useCheckoutStore((s) => s.setSeatedSelection);

  const [event, setLocalEvent] = useState<BackendEventDetail | null>(null);
  const [ticketTypes, setTicketTypes] = useState<BackendTicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [seatPickerTarget, setSeatPickerTarget] = useState<{
    ticketType: BackendTicketType;
    phase: BackendPricingPhase;
  } | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [evRes, ttRes] = await Promise.all([
        eventService.getEventById(id),
        ticketService.getEventTicketTypes(id),
      ]);
      setLocalEvent(evRes.data);
      setEvent(evRes.data);
      setTicketTypes(Array.isArray(ttRes.data) ? ttRes.data : []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat daftar kelas tiket.',
      );
    } finally {
      setLoading(false);
    }
  }, [id, setEvent]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const totalQty = items.reduce((sum, i) => sum + i.quantity, 0);
  const subtotal = items.reduce((sum, i) => sum + i.unitPrice * i.quantity, 0);

  const handleContinue = () => {
    if (totalQty <= 0) return;
    if (authStatus !== 'authenticated') {
      setPostAuthRedirect('/checkout');
      router.push({
        pathname: '/(auth)/login',
        params: { redirect: '/checkout' },
      });
      return;
    }
    router.push('/checkout');
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Palette.espresso} />
        </Pressable>
        <View style={styles.topTitleCol}>
          <Text style={styles.topKicker}>PILIH KELAS TIKET</Text>
          <Text style={styles.topTitle} numberOfLines={1}>
            {event?.name || 'Memuat konser...'}
          </Text>
        </View>
      </View>

      {loading ? (
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Palette.caramel} />
          <Text style={styles.muted}>Memuat kategori & harga tiket...</Text>
        </View>
      ) : error ? (
        <View style={styles.pad}>
          <ErrorState message={error} onRetry={loadData} />
        </View>
      ) : (
        <>
          <ScrollView
            contentContainerStyle={styles.scroll}
            showsVerticalScrollIndicator={false}
          >
            {/* Event Summary Pill */}
            {event ? (
              <View style={styles.eventBanner}>
                <Text style={styles.eventDate}>{formatFullDate(event.startTime)}</Text>
                <Text style={styles.eventLoc}>
                  {event.location}, {event.city}
                </Text>
                <Text style={styles.limitNote}>
                  Maksimal {MAX_TICKETS_PER_ORDER} tiket per transaksi.
                </Text>
              </View>
            ) : null}

            {ticketTypes.length === 0 ? (
              <EmptyState
                icon={<Ticket size={26} color={Palette.caramel} />}
                title="Kelas tiket belum tersedia"
                description="Promotor belum membuka kategori tiket untuk acara ini."
                actionLabel="Kembali"
                onAction={() => router.back()}
              />
            ) : (
              ticketTypes.map((tt) => {
                const phase = pickActivePricingPhase(tt.pricingPhases);
                const unitPrice = phase ? parseDecimal(phase.price) : 0;
                const phaseRem = phase ? pricingPhaseRemaining(phase) : null;
                const effectiveAvail = Math.max(
                  0,
                  phaseRem !== null
                    ? Math.min(tt.availableCount, phaseRem)
                    : tt.availableCount,
                );
                const selected = items.find((i) => i.ticketTypeId === tt.id);
                const currentQty = selected?.quantity ?? 0;
                const remainingOrderCap = MAX_TICKETS_PER_ORDER - (totalQty - currentQty);
                const canAddMore =
                  Boolean(phase) &&
                  currentQty < Math.min(effectiveAvail, remainingOrderCap);
                const isSoldOut = !phase || effectiveAvail <= 0;

                return (
                  <View
                    key={tt.id}
                    style={[
                      styles.tierCard,
                      currentQty > 0 && styles.tierCardSelected,
                    ]}
                  >
                    <View style={styles.tierTop}>
                      <View style={styles.tierTopLeft}>
                        <View style={styles.tierTitleRow}>
                          <Text style={styles.tierName}>{tt.name}</Text>
                          <StatusBadge
                            label={
                              tt.seatingType === 'SEATED'
                                ? 'Kursi Bernomor'
                                : 'Area / Standing'
                            }
                            tone={tt.seatingType === 'SEATED' ? 'vip' : 'neutral'}
                          />
                        </View>
                        {tt.description ? (
                          <Text style={styles.tierDesc}>{tt.description}</Text>
                        ) : null}
                      </View>
                    </View>

                    {/* Active Pricing Phase Info */}
                    <View style={styles.phaseRow}>
                      <View>
                        <Text style={styles.phaseName}>
                          {phase ? `Fase: ${phase.name}` : 'Fase belum aktif'}
                        </Text>
                        <Text style={styles.tierPrice}>
                          {unitPrice > 0 ? formatIDR(unitPrice) : 'Tidak tersedia'}
                        </Text>
                      </View>
                      <StatusBadge
                        label={
                          isSoldOut
                            ? 'Habis'
                            : effectiveAvail <= 15
                              ? `Sisa ${effectiveAvail}`
                              : `${effectiveAvail} Tersedia`
                        }
                        tone={
                          isSoldOut
                            ? 'danger'
                            : effectiveAvail <= 15
                              ? 'low'
                              : 'available'
                        }
                      />
                    </View>

                    {/* Action Area: Stepper (AREA) vs Seat Picker (SEATED) */}
                    <View style={styles.tierActionRow}>
                      {tt.seatingType === 'SEATED' ? (
                        <View style={styles.seatedActionWrap}>
                          {selected && selected.seatLabels.length > 0 ? (
                            <Text style={styles.selectedSeatsText}>
                              Kursi: {selected.seatLabels.join(', ')}
                            </Text>
                          ) : (
                            <Text style={styles.mutedSmall}>
                              Pilih posisi kursi langsung pada denah
                            </Text>
                          )}
                          <AppButton
                            title={
                              currentQty > 0
                                ? `Ubah Kursi (${currentQty})`
                                : 'Pilih Kursi'
                            }
                            onPress={() => {
                              if (!phase) return;
                              setSeatPickerTarget({ ticketType: tt, phase });
                            }}
                            disabled={isSoldOut || remainingOrderCap <= 0}
                            variant={currentQty > 0 ? 'primary' : 'secondary'}
                            size="sm"
                            icon={
                              <Armchair
                                size={15}
                                color={
                                  currentQty > 0
                                    ? Palette.bgPrimary
                                    : Palette.espresso
                                }
                              />
                            }
                          />
                        </View>
                      ) : (
                        <View style={styles.stepperRow}>
                          <Text style={styles.mutedSmall}>Jumlah Tiket</Text>
                          <View style={styles.stepper}>
                            <Pressable
                              onPress={() => {
                                if (!phase || currentQty <= 0) return;
                                if (Platform.OS !== 'web') {
                                  Haptics.selectionAsync().catch(() => {});
                                }
                                setAreaQuantity(tt, phase, currentQty - 1);
                              }}
                              disabled={currentQty <= 0}
                              style={[
                                styles.stepBtn,
                                currentQty <= 0 && styles.stepBtnDisabled,
                              ]}
                              accessibilityLabel={`Kurangi tiket ${tt.name}`}
                            >
                              <Minus size={16} color={Palette.espresso} />
                            </Pressable>
                            <Text style={styles.stepVal}>{currentQty}</Text>
                            <Pressable
                              onPress={() => {
                                if (!phase || !canAddMore) return;
                                if (Platform.OS !== 'web') {
                                  Haptics.selectionAsync().catch(() => {});
                                }
                                setAreaQuantity(tt, phase, currentQty + 1);
                              }}
                              disabled={!canAddMore}
                              style={[
                                styles.stepBtn,
                                !canAddMore && styles.stepBtnDisabled,
                              ]}
                              accessibilityLabel={`Tambah tiket ${tt.name}`}
                            >
                              <Plus size={16} color={Palette.espresso} />
                            </Pressable>
                          </View>
                        </View>
                      )}
                    </View>
                  </View>
                );
              })
            )}
          </ScrollView>

          {/* Sticky Checkout Summary Bar */}
          <View style={styles.stickyFooter}>
            <View style={styles.stickyInfo}>
              <Text style={styles.stickyMeta}>
                {totalQty} tiket dipilih (maks. {MAX_TICKETS_PER_ORDER})
              </Text>
              <Text style={styles.stickyTotal}>{formatIDR(subtotal)}</Text>
            </View>
            <AppButton
              title={
                authStatus === 'authenticated'
                  ? 'Lanjut Checkout'
                  : 'Masuk & Checkout'
              }
              onPress={handleContinue}
              disabled={totalQty <= 0}
              variant="caramel"
              size="md"
              style={styles.checkoutBtn}
            />
          </View>
        </>
      )}

      <SeatMapPicker
        visible={Boolean(seatPickerTarget)}
        ticketType={seatPickerTarget?.ticketType ?? null}
        unitPrice={
          seatPickerTarget ? parseDecimal(seatPickerTarget.phase.price) : 0
        }
        initialSeatIds={
          seatPickerTarget
            ? (items.find(
                (i) => i.ticketTypeId === seatPickerTarget.ticketType.id,
              )?.seatIds ?? [])
            : []
        }
        maxSelectable={
          seatPickerTarget
            ? MAX_TICKETS_PER_ORDER -
              items
                .filter(
                  (i) => i.ticketTypeId !== seatPickerTarget.ticketType.id,
                )
                .reduce((sum, i) => sum + i.quantity, 0)
            : MAX_TICKETS_PER_ORDER
        }
        onClose={() => setSeatPickerTarget(null)}
        onConfirm={(seats) => {
          if (seatPickerTarget) {
            setSeatedSelection(
              seatPickerTarget.ticketType,
              seatPickerTarget.phase,
              seats,
            );
          }
          setSeatPickerTarget(null);
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: Palette.bgCard,
    borderBottomWidth: 1,
    borderBottomColor: Palette.bgMuted,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topTitleCol: { flex: 1 },
  topKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  topTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
  },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  pad: { padding: 18 },
  muted: { fontSize: 13.5, color: Palette.mocha },
  mutedSmall: { fontSize: 12.5, color: Palette.mocha },
  scroll: { padding: 16, paddingBottom: 115, gap: 14 },
  eventBanner: {
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: 14,
    gap: 3,
  },
  eventDate: { fontSize: 13.5, fontWeight: '700', color: Palette.espresso },
  eventLoc: { fontSize: 12.5, color: Palette.mocha },
  limitNote: {
    marginTop: 4,
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  tierCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1.5,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 12,
    ...Shadows.sm,
  },
  tierCardSelected: {
    borderColor: Palette.caramel,
    backgroundColor: '#FFFBF4',
  },
  tierTop: { flexDirection: 'row', justifyContent: 'space-between', gap: 10 },
  tierTopLeft: { flex: 1, gap: 4 },
  tierTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  tierName: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
  },
  tierDesc: { fontSize: 12.5, color: Palette.mocha, lineHeight: 18 },
  phaseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: 10,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
  },
  phaseName: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.mocha,
  },
  tierPrice: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.espresso,
    marginTop: 2,
  },
  tierActionRow: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.borderSubtle,
  },
  stepperRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  stepBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepBtnDisabled: { opacity: 0.4 },
  stepVal: {
    minWidth: 24,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: Palette.espresso,
  },
  seatedActionWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  selectedSeatsText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Palette.espresso,
    paddingHorizontal: 18,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    ...Shadows.lg,
  },
  stickyInfo: { gap: 2 },
  stickyMeta: {
    fontSize: 11.5,
    color: 'rgba(250, 246, 240, 0.74)',
  },
  stickyTotal: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.gold,
  },
  checkoutBtn: { minWidth: 155 },
});
