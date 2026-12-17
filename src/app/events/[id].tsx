import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Building2,
  Calendar,
  Clock,
  MapPin,
  Mic2,
  Share2,
  ShieldCheck,
  Ticket,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { ErrorState } from '@/components/ui/StateViews';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { resolveMediaUrl } from '@/services/api-client';
import { eventService } from '@/services/event.service';
import { ticketService } from '@/services/ticket.service';
import {
  parseDecimal,
  pickActivePricingPhase,
  type BackendEventDetail,
  type BackendTicketType,
} from '@/types/event.types';
import {
  formatFullDate,
  formatIDR,
  formatTimeRange,
  getDateStamp,
} from '@/utils/format';
import { resolveEventBannerSource } from '@/utils/media';

export default function EventDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [event, setEvent] = useState<BackendEventDetail | null>(null);
  const [ticketTypes, setTicketTypes] = useState<BackendTicketType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [evRes, ttRes] = await Promise.all([
        eventService.getEventById(id),
        ticketService.getEventTicketTypes(id).catch(() => ({
          data: [] as BackendTicketType[],
        })),
      ]);
      setEvent(evRes.data);
      setTicketTypes(Array.isArray(ttRes.data) ? ttRes.data : []);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat detail konser dari server.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const lowestPrice = useMemo(() => {
    if (event?.ticketSummary?.lowestPrice != null) {
      return parseDecimal(event.ticketSummary.lowestPrice);
    }
    const prices = ticketTypes
      .map((tt) => {
        const phase = pickActivePricingPhase(tt.pricingPhases);
        return phase ? parseDecimal(phase.price) : 0;
      })
      .filter((p) => p > 0);
    return prices.length > 0 ? Math.min(...prices) : 0;
  }, [event, ticketTypes]);

  const totalAvailable = useMemo(() => {
    if (typeof event?.ticketSummary?.totalAvailable === 'number') {
      return event.ticketSummary.totalAvailable;
    }
    return ticketTypes.reduce((sum, tt) => sum + Math.max(0, tt.availableCount), 0);
  }, [event, ticketTypes]);

  const isSoldOut = Boolean(event?.ticketSummary?.soldOut) || totalAvailable <= 0;
  const isSalesOpen = event?.isSalesOpen !== false && event?.status === 'PUBLISHED';
  const canOrder = isSalesOpen && !isSoldOut;

  const handleShare = async () => {
    if (!event) return;
    await Share.share({
      message: `${event.name} — ${formatFullDate(event.startTime)} di ${event.location}, ${event.city}. Pesan tiket resminya di Concert-Go!`,
    }).catch(() => {});
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.centerBox}>
          <ActivityIndicator size="large" color={Palette.caramel} />
          <Text style={styles.loadingText}>Memuat detail konser...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !event) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.errorWrap}>
          <Pressable onPress={() => router.back()} style={styles.inlineBack}>
            <ArrowLeft size={20} color={Palette.espresso} />
            <Text style={styles.inlineBackText}>Kembali</Text>
          </Pressable>
          <ErrorState
            title="Konser tidak dapat dimuat"
            message={error || 'Detail konser tidak ditemukan.'}
            onRetry={loadData}
          />
        </View>
      </SafeAreaView>
    );
  }

  const bannerSource = resolveEventBannerSource(event.bannerUrl);
  const { day, month } = getDateStamp(event.startTime);

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Full Poster Hero */}
        <View style={styles.heroWrap}>
          <Image
            source={bannerSource}
            style={styles.heroImage}
            contentFit="cover"
          />
          <LinearGradient
            colors={['rgba(42,28,20,0.52)', 'transparent', 'rgba(42,28,20,0.72)']}
            style={styles.heroOverlay}
          />

          <View style={styles.topControls}>
            <Pressable
              onPress={() => router.back()}
              style={styles.circleBtn}
              accessibilityLabel="Kembali"
            >
              <ArrowLeft size={20} color={Palette.bgPrimary} />
            </Pressable>
            <Pressable
              onPress={handleShare}
              style={styles.circleBtn}
              accessibilityLabel="Bagikan konser"
            >
              <Share2 size={18} color={Palette.bgPrimary} />
            </Pressable>
          </View>

          <View style={styles.heroBottom}>
            <View style={styles.dateStamp}>
              <Text style={styles.dateDay}>{day}</Text>
              <Text style={styles.dateMonth}>{month}</Text>
            </View>
            <View style={styles.heroBadges}>
              <StatusBadge
                label={
                  !isSalesOpen
                    ? 'Penjualan Ditutup'
                    : isSoldOut
                      ? 'Tiket Habis'
                      : totalAvailable < 30
                        ? `Sisa ${totalAvailable} Tiket`
                        : 'Tiket Tersedia'
                }
                tone={!canOrder ? 'low' : totalAvailable < 30 ? 'vip' : 'available'}
              />
            </View>
          </View>
        </View>

        <View style={styles.body}>
          {/* Editorial Title & Category */}
          <Text style={styles.category}>{event.category}</Text>
          <Text style={styles.title}>{event.name}</Text>

          {/* 2x2 Editorial Metadata Grid */}
          <View style={styles.metaGrid}>
            <View style={styles.metaCard}>
              <Calendar size={16} color={Palette.caramel} />
              <Text style={styles.metaCardLabel}>Tanggal</Text>
              <Text style={styles.metaCardValue}>{formatFullDate(event.startTime)}</Text>
            </View>

            <View style={styles.metaCard}>
              <Clock size={16} color={Palette.caramel} />
              <Text style={styles.metaCardLabel}>Waktu</Text>
              <Text style={styles.metaCardValue}>
                {formatTimeRange(event.startTime, event.endTime)}
              </Text>
            </View>

            <View style={styles.metaCard}>
              <MapPin size={16} color={Palette.caramel} />
              <Text style={styles.metaCardLabel}>Lokasi Venue</Text>
              <Text style={styles.metaCardValue}>
                {event.location}, {event.city}
              </Text>
            </View>

            <View style={styles.metaCard}>
              <Building2 size={16} color={Palette.caramel} />
              <Text style={styles.metaCardLabel}>Promotor Resmi</Text>
              <Text style={styles.metaCardValue}>
                {event.leadOrganizer?.orgName || 'Concert-Go Official'}
              </Text>
            </View>
          </View>

          {/* About / Synopsis Card */}
          <View style={styles.sectionCard}>
            <Text style={styles.sectionKicker}>TENTANG KONSER</Text>
            <Text style={styles.description}>
              {event.description || 'Belum ada deskripsi tambahan untuk konser ini.'}
            </Text>
          </View>

          {/* Lineup Artists */}
          {event.artists && event.artists.length > 0 ? (
            <View style={styles.sectionCard}>
              <View style={styles.sectionTitleRow}>
                <Mic2 size={16} color={Palette.caramel} />
                <Text style={styles.sectionKicker}>LINEUP ARTIS</Text>
              </View>
              <View style={styles.artistList}>
                {event.artists.map((artist) => {
                  const avatarUri = resolveMediaUrl(artist.avatarUrl);
                  return (
                    <View key={artist.id} style={styles.artistRow}>
                      {avatarUri ? (
                        <Image
                          source={{ uri: avatarUri }}
                          style={styles.artistAvatar}
                          contentFit="cover"
                        />
                      ) : (
                        <View style={styles.artistAvatarFallback}>
                          <Text style={styles.artistInitial}>
                            {artist.name[0]?.toUpperCase() || 'A'}
                          </Text>
                        </View>
                      )}
                      <View style={styles.artistInfo}>
                        <Text style={styles.artistName}>{artist.name}</Text>
                        {artist.bio ? (
                          <Text style={styles.artistBio} numberOfLines={2}>
                            {artist.bio}
                          </Text>
                        ) : null}
                      </View>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          {/* Ticket Tiers Preview */}
          <View style={styles.sectionCard}>
            <View style={styles.sectionTitleRow}>
              <Ticket size={16} color={Palette.caramel} />
              <Text style={styles.sectionKicker}>KELAS TIKET TERSEDIA</Text>
            </View>

            {ticketTypes.length === 0 ? (
              <Text style={styles.mutedText}>
                Kategori tiket belum dibuka untuk acara ini.
              </Text>
            ) : (
              <View style={styles.tierPreviewList}>
                {ticketTypes.map((tt) => {
                  const activePhase = pickActivePricingPhase(tt.pricingPhases);
                  const price = activePhase ? parseDecimal(activePhase.price) : 0;
                  return (
                    <View key={tt.id} style={styles.tierPreviewRow}>
                      <View style={styles.tierPreviewLeft}>
                        <View style={styles.tierNameRow}>
                          <Text style={styles.tierName}>{tt.name}</Text>
                          <StatusBadge
                            label={tt.seatingType === 'SEATED' ? 'Kursi Bernomor' : 'Area / GA'}
                            tone={tt.seatingType === 'SEATED' ? 'vip' : 'neutral'}
                          />
                        </View>
                        <Text style={styles.tierSub}>
                          {activePhase ? `Fase ${activePhase.name} · ` : ''}
                          Sisa {Math.max(0, tt.availableCount)} tiket
                        </Text>
                      </View>
                      <Text style={styles.tierPrice}>
                        {price > 0 ? formatIDR(price) : 'TBD'}
                      </Text>
                    </View>
                  );
                })}
              </View>
            )}
          </View>

          {/* Buyer Guarantee Strip */}
          <View style={styles.guaranteeBox}>
            <ShieldCheck size={18} color={Palette.sage} />
            <Text style={styles.guaranteeText}>
              Tiket resmi terverifikasi dengan QR Code unik untuk validasi gerbang venue.
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Espresso Bottom Bar */}
      <View style={styles.stickyBar}>
        <View style={styles.stickyPriceCol}>
          <Text style={styles.stickyLabel}>Mulai Dari</Text>
          <Text style={styles.stickyPrice}>
            {lowestPrice > 0 ? formatIDR(lowestPrice) : 'Lihat Kelas'}
          </Text>
        </View>
        <AppButton
          title={
            !isSalesOpen
              ? 'Penjualan Ditutup'
              : isSoldOut
                ? 'Tiket Habis'
                : 'Pilih Kelas Tiket'
          }
          onPress={() =>
            router.push({
              pathname: '/events/[id]/tickets',
              params: { id: event.id },
            })
          }
          disabled={!canOrder}
          variant="caramel"
          size="md"
          style={styles.stickyBtn}
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  centerBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  loadingText: { fontSize: 14, color: Palette.mocha },
  errorWrap: { padding: 20, gap: 16 },
  inlineBack: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  inlineBackText: { fontSize: 14, fontWeight: '600', color: Palette.espresso },
  scrollContent: { paddingBottom: 110 },
  heroWrap: {
    position: 'relative',
    aspectRatio: 4 / 3,
    backgroundColor: Palette.espresso,
  },
  heroImage: { width: '100%', height: '100%' },
  heroOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  topControls: {
    position: 'absolute',
    top: 14,
    left: 16,
    right: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  circleBtn: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: 'rgba(42, 28, 20, 0.62)',
    borderWidth: 1,
    borderColor: 'rgba(250, 246, 240, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroBottom: {
    position: 'absolute',
    left: 16,
    right: 16,
    bottom: 14,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  dateStamp: {
    minWidth: 54,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: 12,
    backgroundColor: Palette.bgCard,
    alignItems: 'center',
    ...Shadows.sm,
  },
  dateDay: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 22,
  },
  dateMonth: {
    fontSize: 10,
    fontWeight: '800',
    color: Palette.terracotta,
    letterSpacing: 0.7,
  },
  heroBadges: { flexDirection: 'row', gap: 8 },
  body: {
    padding: 18,
    gap: 16,
  },
  category: {
    fontSize: 11.5,
    fontWeight: '800',
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: Palette.caramel,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 26,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 32,
    letterSpacing: -0.4,
    marginTop: -6,
  },
  metaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  metaCard: {
    width: '48%',
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 13,
    gap: 4,
  },
  metaCardLabel: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.latte,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginTop: 2,
  },
  metaCardValue: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.espresso,
    lineHeight: 18,
  },
  sectionCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 10,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  sectionKicker: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: Palette.cocoa,
  },
  artistList: { gap: 12 },
  artistRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 10,
    borderRadius: Radii.md,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  artistAvatar: { width: 46, height: 46, borderRadius: 23 },
  artistAvatarFallback: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: Palette.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  artistInitial: { fontSize: 16, fontWeight: '800', color: Palette.gold },
  artistInfo: { flex: 1, gap: 2 },
  artistName: { fontSize: 14.5, fontWeight: '700', color: Palette.espresso },
  artistBio: { fontSize: 12.5, color: Palette.mocha, lineHeight: 17 },
  tierPreviewList: { gap: 10 },
  tierPreviewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderBottomColor: Palette.bgMuted,
  },
  tierPreviewLeft: { flex: 1, gap: 3 },
  tierNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  tierName: { fontSize: 14.5, fontWeight: '700', color: Palette.espresso },
  tierSub: { fontSize: 12, color: Palette.mocha },
  tierPrice: {
    fontFamily: Fonts?.serif,
    fontSize: 14.5,
    fontWeight: '800',
    color: Palette.espresso,
  },
  mutedText: { fontSize: 13.5, color: Palette.mocha },
  guaranteeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: Palette.sageBg,
    borderRadius: Radii.md,
    padding: 13,
  },
  guaranteeText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    color: Palette.sage,
    fontWeight: '600',
  },
  stickyBar: {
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
    gap: 14,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    ...Shadows.lg,
  },
  stickyPriceCol: { gap: 2 },
  stickyLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: 'rgba(250, 246, 240, 0.72)',
  },
  stickyPrice: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.gold,
  },
  stickyBtn: {
    minWidth: 165,
  },
});
