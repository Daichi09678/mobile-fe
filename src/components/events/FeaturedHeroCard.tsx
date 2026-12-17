import * as Clipboard from 'expo-clipboard';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Check, ChevronLeft, ChevronRight, Copy, MapPin } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DEFAULT_PROMO_CODE } from '@/constants/catalog';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import type { BackendEventListItem } from '@/types/event.types';
import { formatShortDate } from '@/utils/format';
import { resolveEventBannerSource } from '@/utils/media';

interface FeaturedHeroSliderProps {
  events: BackendEventListItem[];
  onSelectEvent: (event: BackendEventListItem) => void;
}

export function FeaturedHeroSlider({ events, onSelectEvent }: FeaturedHeroSliderProps) {
  const featured = events.slice(0, 4);
  const [index, setIndex] = useState(0);
  if (featured.length === 0) return null;
  const safeIndex = index % featured.length;
  const current = featured[safeIndex];
  const isOpen = current.isSalesOpen !== false && current.status === 'PUBLISHED';

  return (
    <View style={styles.heroWrap}>
      <View style={styles.frame}>
        <Image source={resolveEventBannerSource(current.bannerUrl)} style={styles.frameImage} contentFit="cover" />
        <View style={styles.arrowsRow}>
          <Pressable onPress={() => setIndex((p) => (p - 1 + featured.length) % featured.length)} style={styles.arrowBtn}>
            <ChevronLeft size={18} color={Palette.bgPrimary} />
          </Pressable>
          <Pressable onPress={() => setIndex((p) => (p + 1) % featured.length)} style={styles.arrowBtn}>
            <ChevronRight size={18} color={Palette.bgPrimary} />
          </Pressable>
        </View>
      </View>
      <Pressable onPress={() => onSelectEvent(current)} style={styles.floatingCard}>
        <View style={styles.floatingTop}>
          <StatusBadge label={isOpen ? 'Tersedia · Sorotan' : 'Segera Hadir'} tone={isOpen ? 'available' : 'vip'} />
          <Text style={styles.monoDate}>{formatShortDate(current.startTime)}</Text>
        </View>
        <Text style={styles.floatingTitle} numberOfLines={2}>{current.name}</Text>
        <View style={styles.floatingVenueRow}>
          <MapPin size={13} color={Palette.caramel} />
          <Text style={styles.floatingVenue} numberOfLines={1}>{current.location}, {current.city}</Text>
        </View>
        <View style={styles.floatingBottom}>
          <Text style={styles.floatingCategory}>{current.category}</Text>
          <View style={styles.floatingCta}>
            <Text style={styles.floatingCtaText}>Detail</Text>
            <ArrowRight size={14} color={Palette.bgPrimary} />
          </View>
        </View>
      </Pressable>
    </View>
  );
}

export function PromoBannerCard() {
  const [copied, setCopied] = useState(false);
  const handleCopy = async () => {
    await Clipboard.setStringAsync(DEFAULT_PROMO_CODE);
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };
  return (
    <LinearGradient colors={[Palette.espresso, Palette.espressoMid, Palette.espresso]} style={styles.promoCard}>
      <View style={styles.promoKicker}><Text style={styles.promoKickerText}>KODE PROMO PELANGGAN</Text></View>
      <Text style={styles.promoTitle}>Hemat tiket konser pilihan dengan kode Voucher Resmi</Text>
      <Pressable onPress={handleCopy} style={styles.promoCodeBox}>
        <Text style={styles.promoCodeVal}>{DEFAULT_PROMO_CODE}</Text>
        <View style={styles.promoCopyPill}>
          {copied ? <Check size={14} color={Palette.bgPrimary} /> : <Copy size={14} color={Palette.bgPrimary} />}
          <Text style={styles.promoCopyText}>{copied ? 'Tersalin' : 'Salin'}</Text>
        </View>
      </Pressable>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  heroWrap: { alignItems: 'center', marginBottom: 8 },
  frame: { width: '100%', aspectRatio: 16 / 10, borderRadius: Radii.lg, overflow: 'hidden', backgroundColor: Palette.espresso },
  frameImage: { width: '100%', height: '100%' },
  arrowsRow: { position: 'absolute', top: 12, right: 12, flexDirection: 'row', gap: 8 },
  arrowBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: 'rgba(42, 28, 20, 0.65)', alignItems: 'center', justifyContent: 'center' },
  floatingCard: { width: '92%', marginTop: -24, backgroundColor: Palette.bgCard, borderRadius: Radii.md, padding: 15, gap: 6, ...Shadows.lg },
  floatingTop: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  monoDate: { fontSize: 11.5, fontWeight: '700', color: Palette.mocha },
  floatingTitle: { fontFamily: Fonts?.serif, fontSize: 17, fontWeight: '800', color: Palette.espresso },
  floatingVenueRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  floatingVenue: { flex: 1, fontSize: 12.5, color: Palette.mocha },
  floatingBottom: { paddingTop: 10, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  floatingCategory: { fontSize: 11, fontWeight: '800', color: Palette.caramel },
  floatingCta: { flexDirection: 'row', alignItems: 'center', gap: 5, backgroundColor: Palette.espresso, paddingHorizontal: 14, paddingVertical: 8, borderRadius: Radii.pill },
  floatingCtaText: { fontSize: 12, fontWeight: '700', color: Palette.bgPrimary },
  promoCard: { borderRadius: Radii.lg, padding: 20, gap: 10, marginTop: 8, marginBottom: 24 },
  promoKicker: { alignSelf: 'flex-start', paddingVertical: 4, paddingHorizontal: 11, borderRadius: Radii.pill, backgroundColor: Palette.goldSoft },
  promoKickerText: { fontSize: 10.5, fontWeight: '800', color: Palette.gold },
  promoTitle: { fontFamily: Fonts?.serif, fontSize: 20, fontWeight: '800', color: Palette.bgPrimary },
  promoCodeBox: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12, borderRadius: 14, borderWidth: 1.5, borderStyle: 'dashed', borderColor: Palette.gold },
  promoCodeVal: { fontFamily: Fonts?.mono, fontSize: 17, fontWeight: '800', color: Palette.gold },
  promoCopyPill: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  promoCopyText: { fontSize: 12, fontWeight: '700', color: Palette.bgPrimary },
});
