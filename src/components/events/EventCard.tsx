import { Image } from 'expo-image';
import {
  ArrowRight,
  Building2,
  Calendar,
  MapPin,
} from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { parseDecimal, type BackendEventListItem } from '@/types/event.types';
import { formatCompactEventDateTime, formatIDR } from '@/utils/format';
import { resolveEventBannerSource } from '@/utils/media';

export type EventCardVariant = 'list' | 'carousel';

interface EventCardProps {
  event: BackendEventListItem;
  onPress: () => void;
  onSelectTickets?: () => void;
  variant?: EventCardVariant;
  cardWidth?: number;
}

export function EventCard({
  event,
  onPress,
  onSelectTickets,
  variant = 'list',
  cardWidth,
}: EventCardProps) {
  const bannerSource = resolveEventBannerSource(event.bannerUrl);
  const compactDateTime = formatCompactEventDateTime(event.startTime);
  const isSalesOpen =
    event.isSalesOpen !== false && event.status === 'PUBLISHED';
  const isSoldOut = Boolean(event.soldOut);
  const isPurchasable = isSalesOpen && !isSoldOut;

  const lowestPriceNum =
    event.lowestPrice != null ? parseDecimal(event.lowestPrice) : 0;
  const hasPrice = lowestPriceNum > 0;

  const organizerLabel =
    event.organizerName?.trim() || 'Promotor Resmi Concert-Go';
  const locationLabel = event.city
    ? `${event.city} · ${event.location}`
    : event.location;

  const availabilityLabel = !isSalesOpen
    ? 'Penjualan ditutup'
    : isSoldOut
      ? 'Tiket habis terjual'
      : typeof event.totalAvailable === 'number' && event.totalAvailable > 0
        ? event.totalAvailable <= 30
          ? `Tersisa ${event.totalAvailable} tiket`
          : `${event.totalAvailable} tiket tersedia`
        : 'Tiket tersedia';

  const isCarousel = variant === 'carousel';

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        isCarousel && styles.cardCarousel,
        isCarousel && cardWidth ? { width: cardWidth } : null,
        pressed && styles.cardPressed,
      ]}
      accessibilityRole="button"
      accessibilityLabel={`Detail konser ${event.name}`}
    >
      {/* Clean Poster Media */}
      <View
        style={[
          styles.mediaWrap,
          isCarousel ? styles.mediaCarousel : styles.mediaList,
        ]}
      >
        <Image
          source={bannerSource}
          style={styles.poster}
          contentFit="cover"
          transition={200}
        />

        {/* Category Pill */}
        <View style={{ position: 'absolute', top: 10, left: 10, paddingHorizontal: 10, paddingVertical: 4, borderRadius: Radii.pill, backgroundColor: 'rgba(255, 253, 249, 0.92)' }}>
          <Text style={{ fontSize: 10.5, fontWeight: '700', color: Palette.espresso }} numberOfLines={1}>{event.category || 'Konser Musik'}</Text>
        </View>
        {/* Only show status pill on image when closed/sold out to keep artwork clean */}
        {!isPurchasable ? (
          <View style={styles.closedBadge}>
            <Text style={styles.closedBadgeText}>
              {isSoldOut ? 'Habis' : 'Ditutup'}
            </Text>
          </View>
        ) : null}
      </View>

      {/* Structured Product Body */}
      <View style={[styles.body, isCarousel && styles.bodyCarousel]}>
        <Text
          style={[styles.title, isCarousel && styles.titleCarousel]}
          numberOfLines={2}
        >
          {event.name}
        </Text>

        {/* Iconized Metadata Stack (Promoter -> Location -> Date/Time) */}
        <View style={styles.metaStack}>
          <View style={styles.metaRow}>
            <Building2 size={13.5} color={Palette.caramel} />
            <Text style={styles.organizerText} numberOfLines={1}>
              {organizerLabel}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <MapPin size={13.5} color={Palette.caramel} />
            <Text style={styles.metaText} numberOfLines={1}>
              {locationLabel}
            </Text>
          </View>

          <View style={styles.metaRow}>
            <Calendar size={13.5} color={Palette.caramel} />
            <Text style={styles.metaText} numberOfLines={1}>
              {compactDateTime}
            </Text>
          </View>
        </View>

        {/* Clean Availability Strip */}
        <View style={styles.highlightStrip}>
          <View
            style={[
              styles.statusDot,
              isPurchasable ? styles.statusDotOpen : styles.statusDotClosed,
            ]}
          />
          <Text
            style={[
              styles.statusText,
              !isPurchasable && styles.statusTextClosed,
            ]}
            numberOfLines={1}
          >
            {availabilityLabel}
          </Text>
        </View>

        {/* Bottom Price & Action Footer */}
        <View style={styles.footer}>
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              (onSelectTickets ?? onPress)();
            }}
            style={({ pressed }) => [
              styles.ctaBtn,
              !isPurchasable && styles.ctaBtnMuted,
              pressed && styles.ctaBtnPressed,
            ]}
            accessibilityRole="button"
            accessibilityLabel={`Pilih tiket ${event.name}`}
          >
            <Text
              style={[
                styles.ctaBtnText,
                !isPurchasable && styles.ctaBtnTextMuted,
              ]}
            >
              {isPurchasable ? 'Pilih Tiket' : 'Lihat Detail'}
            </Text>
            <ArrowRight
              size={13}
              color={isPurchasable ? Palette.bgPrimary : Palette.cocoa}
            />
          </Pressable>

          <View style={styles.priceBox}>
            <Text style={styles.priceLabel}>
              {hasPrice ? 'Mulai dari' : 'Harga Tiket'}
            </Text>
            <Text
              style={[
                styles.priceValue,
                !hasPrice && styles.priceValueFallback,
              ]}
              numberOfLines={1}
            >
              {hasPrice
                ? formatIDR(lowestPriceNum)
                : isPurchasable
                  ? 'Cek Kelas'
                  : 'Belum Dibuka'}
            </Text>
          </View>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: Palette.bgCard,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    overflow: 'hidden',
    marginBottom: 16,
    ...Shadows.md,
  },
  cardCarousel: {
    marginBottom: 0,
  },
  cardPressed: {
    opacity: 0.95,
    transform: [{ scale: 0.992 }],
  },
  mediaWrap: {
    position: 'relative',
    width: '100%',
    backgroundColor: Palette.espresso,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  mediaList: {
    aspectRatio: 16 / 9.5,
  },
  mediaCarousel: {
    aspectRatio: 16 / 10.5,
  },
  poster: {
    width: '100%',
    height: '100%',
  },
  closedBadge: {
    position: 'absolute',
    top: 10,
    right: 10,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(42, 28, 20, 0.82)',
  },
  closedBadgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.gold,
  },
  body: {
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    gap: 10,
  },
  bodyCarousel: {
    paddingHorizontal: 13,
    paddingTop: 11,
    paddingBottom: 13,
    gap: 9,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 22.5,
    letterSpacing: -0.2,
  },
  titleCarousel: {
    fontSize: 15.5,
    lineHeight: 20.5,
    minHeight: 41,
  },
  metaStack: {
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
  },
  organizerText: {
    flex: 1,
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.cocoa,
  },
  metaText: {
    flex: 1,
    fontSize: 12.5,
    color: Palette.mocha,
  },
  highlightStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.pill,
    paddingVertical: 6,
    paddingHorizontal: 11,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  statusDotOpen: {
    backgroundColor: Palette.sage,
  },
  statusDotClosed: {
    backgroundColor: Palette.terracotta,
  },
  statusText: {
    flex: 1,
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.cocoa,
  },
  statusTextClosed: {
    color: Palette.terracotta,
  },
  footer: {
    marginTop: 2,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: Palette.borderSubtle,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  ctaBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: Palette.espresso,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
  },
  ctaBtnMuted: {
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  ctaBtnPressed: {
    opacity: 0.85,
  },
  ctaBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.bgPrimary,
  },
  ctaBtnTextMuted: {
    color: Palette.cocoa,
  },
  priceBox: {
    alignItems: 'flex-end',
    flexShrink: 1,
  },
  priceLabel: {
    fontSize: 10.5,
    fontWeight: '600',
    color: Palette.latte,
    marginBottom: 1,
  },
  priceValue: {
    fontSize: 15.5,
    fontWeight: '800',
    color: Palette.terracotta,
    letterSpacing: -0.2,
  },
  priceValueFallback: {
    fontSize: 13.5,
    color: Palette.espresso,
  },
});
