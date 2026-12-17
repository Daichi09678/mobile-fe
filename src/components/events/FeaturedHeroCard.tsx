import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowRight,
  Check,
  Copy,
  MapPin,
  TicketPercent,
} from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  FlatList,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { DEFAULT_PROMO_CODE } from '@/constants/catalog';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { parseDecimal, type BackendEventListItem } from '@/types/event.types';
import { formatIDR, formatShortDate } from '@/utils/format';
import { resolveEventBannerSource } from '@/utils/media';

interface FeaturedHeroSliderProps {
  events: BackendEventListItem[];
  onSelectEvent: (event: BackendEventListItem) => void;
}

const AUTO_SLIDE_INTERVAL_MS = 4000;
const MAX_VISIBLE_DOTS = 3;

/**
 * Auto-rotating hero ticket slider covering all available events without manual arrow buttons.
 */
export function FeaturedHeroSlider({
  events,
  onSelectEvent,
}: FeaturedHeroSliderProps) {
  const featured = events;
  const [index, setIndex] = useState(0);
  const [containerWidth, setContainerWidth] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const flatListRef = useRef<FlatList<BackendEventListItem>>(null);
  const indexRef = useRef(0);

  const total = featured.length;
  const safeIndex = total > 0 ? index % total : 0;

  useEffect(() => {
    if (total === 0) {
      indexRef.current = 0;
      setIndex(0);
      return;
    }
    if (index >= total) {
      indexRef.current = 0;
      setIndex(0);
      if (containerWidth > 0) {
        flatListRef.current?.scrollToOffset({ offset: 0, animated: false });
      }
    }
  }, [total, index, containerWidth]);

  useEffect(() => {
    if (total <= 1 || containerWidth <= 0 || isDragging) return;

    const timer = setInterval(() => {
      const next = (indexRef.current + 1) % total;
      indexRef.current = next;
      setIndex(next);
      flatListRef.current?.scrollToOffset({
        offset: next * containerWidth,
        animated: true,
      });
    }, AUTO_SLIDE_INTERVAL_MS);

    return () => clearInterval(timer);
  }, [total, containerWidth, isDragging]);

  if (total === 0) return null;

  const handleLayout = (e: LayoutChangeEvent) => {
    const nextWidth = Math.round(e.nativeEvent.layout.width);
    if (nextWidth > 0 && nextWidth !== containerWidth) {
      setContainerWidth(nextWidth);
    }
  };

  const syncFromOffset = (offsetX: number) => {
    if (containerWidth <= 0) return;
    const nextIdx = Math.max(
      0,
      Math.min(total - 1, Math.round(offsetX / containerWidth)),
    );
    indexRef.current = nextIdx;
    setIndex(nextIdx);
  };

  const handleScrollEndDrag = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const vx = Math.abs(e.nativeEvent.velocity?.x ?? 0);
    if (vx < 0.05) {
      syncFromOffset(e.nativeEvent.contentOffset.x);
      setIsDragging(false);
    }
  };

  const handleMomentumEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    syncFromOffset(e.nativeEvent.contentOffset.x);
    setIsDragging(false);
  };

  const jumpToIndex = (targetIdx: number) => {
    const clamped = Math.max(0, Math.min(total - 1, targetIdx));
    indexRef.current = clamped;
    setIndex(clamped);
    if (containerWidth > 0) {
      flatListRef.current?.scrollToOffset({
        offset: clamped * containerWidth,
        animated: true,
      });
    }
  };

  const dotCount = Math.min(total, MAX_VISIBLE_DOTS);
  const activeDotIdx = dotCount > 0 ? safeIndex % dotCount : 0;

  const handleDotPress = (dotIdx: number) => {
    if (total <= MAX_VISIBLE_DOTS) {
      jumpToIndex(dotIdx);
      return;
    }
    const base = safeIndex - (safeIndex % MAX_VISIBLE_DOTS);
    const candidate = Math.min(total - 1, base + dotIdx);
    jumpToIndex(candidate);
  };

  return (
    <View style={styles.heroWrap} onLayout={handleLayout}>
      {containerWidth > 0 ? (
        <FlatList
          ref={flatListRef}
          horizontal
          pagingEnabled
          data={featured}
          keyExtractor={(item) => `hero-${item.id}`}
          showsHorizontalScrollIndicator={false}
          decelerationRate="fast"
          snapToInterval={containerWidth}
          snapToAlignment="start"
          disableIntervalMomentum
          getItemLayout={(_, idx) => ({
            length: containerWidth,
            offset: containerWidth * idx,
            index: idx,
          })}
          onScrollBeginDrag={() => setIsDragging(true)}
          onScrollEndDrag={handleScrollEndDrag}
          onMomentumScrollEnd={handleMomentumEnd}
          onScrollToIndexFailed={() => {}}
          renderItem={({ item }) => {
            const bannerSource = resolveEventBannerSource(item.bannerUrl);
            const isOpen =
              item.isSalesOpen !== false && item.status === 'PUBLISHED';
            const lowestPriceNum =
              item.lowestPrice != null ? parseDecimal(item.lowestPrice) : 0;

            return (
              <View style={[styles.slideItem, { width: containerWidth }]}>
                {/* Framed Poster (clean, no top-right arrows) */}
                <View style={styles.frame}>
                  <Image
                    source={bannerSource}
                    style={styles.frameImage}
                    contentFit="cover"
                    transition={220}
                  />
                  <LinearGradient
                    colors={['transparent', 'rgba(42, 28, 20, 0.35)']}
                    style={styles.frameOverlay}
                  />
                </View>

                {/* Overlapping Floating Cream Card */}
                <Pressable
                  onPress={() => onSelectEvent(item)}
                  style={styles.floatingCard}
                >
                  <View style={styles.floatingTop}>
                    {isOpen ? (
                      <Text style={styles.floatingCategory} numberOfLines={1}>
                        {item.category}
                      </Text>
                    ) : (
                      <StatusBadge label="Segera Hadir" tone="vip" />
                    )}
                    <Text style={styles.monoDate}>
                      {formatShortDate(item.startTime)}
                    </Text>
                  </View>

                  <Text style={styles.floatingTitle} numberOfLines={2}>
                    {item.name}
                  </Text>

                  <View style={styles.floatingVenueRow}>
                    <MapPin size={13} color={Palette.caramel} />
                    <Text style={styles.floatingVenue} numberOfLines={1}>
                      {item.location}, {item.city}
                    </Text>
                  </View>

                  <View style={styles.floatingBottom}>
                    <View style={styles.floatingInfoLeft}>
                      <Text style={styles.floatingPriceLabel}>
                        {lowestPriceNum > 0 ? 'Mulai dari' : 'Info Tiket'}
                      </Text>
                      <Text style={styles.floatingPriceVal} numberOfLines={1}>
                        {lowestPriceNum > 0
                          ? formatIDR(lowestPriceNum)
                          : 'Lihat jadwal & kelas tiket'}
                      </Text>
                    </View>
                    <View style={styles.floatingCta}>
                      <Text style={styles.floatingCtaText}>Detail</Text>
                      <ArrowRight size={14} color={Palette.bgPrimary} />
                    </View>
                  </View>
                </Pressable>
              </View>
            );
          }}
        />
      ) : null}

      {/* 3-Dot Auto-Rotating Indicator */}
      {total > 1 ? (
        <View style={styles.dotsRow}>
          {Array.from({ length: dotCount }, (_, dotIdx) => (
            <Pressable
              key={`dot-${dotIdx}`}
              onPress={() => handleDotPress(dotIdx)}
              style={[styles.dot, dotIdx === activeDotIdx && styles.dotActive]}
              accessibilityLabel={`Indikator slide ${dotIdx + 1}`}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

/**
 * Compact ticket-stub voucher card with one-tap copy.
 */
export function PromoBannerCard() {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await Clipboard.setStringAsync(DEFAULT_PROMO_CODE);
    if (Platform.OS !== 'web') {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
        () => {},
      );
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2200);
  };

  return (
    <View style={styles.promoOuter}>
      <LinearGradient
        colors={[Palette.espresso, Palette.espressoMid]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.promoCard}
      >
        {/* Top Header Row */}
        <View style={styles.promoHeader}>
          <View style={styles.promoIconBox}>
            <TicketPercent size={20} color={Palette.gold} />
          </View>
          <View style={styles.promoHeaderText}>
            <Text style={styles.promoTitle}>
              Voucher Resmi <Text style={styles.promoTitleGold}>Pelanggan</Text>
            </Text>
            <Text style={styles.promoDesc} numberOfLines={2}>
              Gunakan kode ini di halaman checkout untuk potongan harga tiket resmi.
            </Text>
          </View>
        </View>

        {/* Ticket Perforation Divider with Side Notches */}
        <View style={styles.promoDividerWrap}>
          <View style={[styles.promoNotch, styles.promoNotchLeft]} />
          <View style={styles.promoDashedLine} />
          <View style={[styles.promoNotch, styles.promoNotchRight]} />
        </View>

        {/* Bottom Voucher Code & Copy Action */}
        <Pressable
          onPress={handleCopy}
          style={({ pressed }) => [
            styles.promoFooter,
            pressed && styles.promoFooterPressed,
          ]}
          accessibilityRole="button"
          accessibilityLabel={`Salin kode promo ${DEFAULT_PROMO_CODE}`}
        >
          <View>
            <Text style={styles.promoCodeLabel}>KODE VOUCHER</Text>
            <Text style={styles.promoCodeVal}>{DEFAULT_PROMO_CODE}</Text>
          </View>

          <View
            style={[
              styles.promoCopyBtn,
              copied && styles.promoCopyBtnCopied,
            ]}
          >
            {copied ? (
              <Check size={14} color={Palette.espresso} />
            ) : (
              <Copy size={14} color={Palette.espresso} />
            )}
            <Text style={styles.promoCopyText}>
              {copied ? 'Tersalin' : 'Salin Kode'}
            </Text>
          </View>
        </Pressable>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  heroWrap: {
    width: '100%',
    alignItems: 'center',
    marginBottom: 8,
  },
  slideItem: {
    alignItems: 'center',
    paddingBottom: 6,
  },
  frame: {
    width: '100%',
    aspectRatio: 16 / 10,
    borderRadius: Radii.lg,
    overflow: 'hidden',
    borderWidth: 4,
    borderColor: Palette.bgCard,
    backgroundColor: Palette.espresso,
    ...Shadows.lg,
  },
  frameImage: {
    width: '100%',
    height: '100%',
  },
  frameOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  floatingCard: {
    width: '92%',
    marginTop: -24,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: 15,
    gap: 6,
    ...Shadows.lg,
  },
  floatingTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  monoDate: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.mocha,
  },
  floatingTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 22,
  },
  floatingVenueRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    marginBottom: 4,
  },
  floatingVenue: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.mocha,
  },
  floatingBottom: {
    paddingTop: 10,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.borderSubtle,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  floatingInfoLeft: {
    flex: 1,
    minWidth: 0,
  },
  floatingCategory: {
    flex: 1,
    fontSize: 11,
    fontWeight: '800',
    color: Palette.caramel,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  floatingPriceLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Palette.latte,
  },
  floatingPriceVal: {
    fontSize: 14.5,
    fontWeight: '800',
    color: Palette.terracotta,
    marginTop: 1,
  },
  floatingCta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.espresso,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  floatingCtaText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.bgPrimary,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    marginTop: 10,
  },
  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: Palette.bgMuted,
  },
  dotActive: {
    width: 22,
    backgroundColor: Palette.caramel,
  },
  promoOuter: {
    marginTop: 6,
    marginBottom: 18,
    borderRadius: Radii.lg,
    ...Shadows.md,
  },
  promoCard: {
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.goldBorder,
    overflow: 'hidden',
  },
  promoHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 14,
  },
  promoIconBox: {
    width: 42,
    height: 42,
    borderRadius: 13,
    backgroundColor: 'rgba(212, 169, 119, 0.16)',
    borderWidth: 1,
    borderColor: Palette.goldBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  promoHeaderText: {
    flex: 1,
    gap: 3,
  },
  promoTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.bgPrimary,
    lineHeight: 22,
  },
  promoTitleGold: {
    color: Palette.gold,
  },
  promoDesc: {
    fontSize: 12,
    lineHeight: 17,
    color: 'rgba(250, 246, 240, 0.75)',
  },
  promoDividerWrap: {
    position: 'relative',
    height: 16,
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  promoDashedLine: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: 'rgba(212, 169, 119, 0.38)',
  },
  promoNotch: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: Palette.bgPrimary,
  },
  promoNotchLeft: {
    left: -8,
  },
  promoNotchRight: {
    right: -8,
  },
  promoFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 15,
    backgroundColor: 'rgba(250, 246, 240, 0.05)',
  },
  promoFooterPressed: {
    backgroundColor: 'rgba(250, 246, 240, 0.1)',
  },
  promoCodeLabel: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 0.9,
    color: 'rgba(250, 246, 240, 0.6)',
  },
  promoCodeVal: {
    fontFamily: Fonts?.mono,
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: 1.6,
    color: Palette.gold,
    marginTop: 2,
  },
  promoCopyBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: Radii.pill,
    backgroundColor: Palette.gold,
  },
  promoCopyBtnCopied: {
    backgroundColor: Palette.bgPrimary,
  },
  promoCopyText: {
    fontSize: 12.5,
    fontWeight: '800',
    color: Palette.espresso,
  },
});
