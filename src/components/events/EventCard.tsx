import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Clock, MapPin } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import type { BackendEventListItem } from '@/types/event.types';
import { formatTimeRange, getDateStamp } from '@/utils/format';
import { resolveEventBannerSource } from '@/utils/media';

interface EventCardProps {
  event: BackendEventListItem;
  onPress: () => void;
  onSelectTickets?: () => void;
}

export function EventCard({ event, onPress, onSelectTickets }: EventCardProps) {
  const bannerSource = resolveEventBannerSource(event.bannerUrl);
  const { day, month } = getDateStamp(event.startTime);
  const timeRange = formatTimeRange(event.startTime, event.endTime);
  const isOpen = event.isSalesOpen !== false && event.status === 'PUBLISHED';

  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={styles.mediaWrap}>
        <Image source={bannerSource} style={styles.poster} contentFit="cover" />
        <LinearGradient colors={['transparent', 'rgba(42, 28, 20, 0.45)']} style={styles.mediaGradient} />
        <View style={styles.dateStamp}>
          <Text style={styles.dateDay}>{day}</Text>
          <Text style={styles.dateMonth}>{month}</Text>
        </View>
        <View style={styles.mediaBottomLeft}>
          <StatusBadge label={isOpen ? 'Penjualan Dibuka' : 'Penjualan Ditutup'} tone={isOpen ? 'available' : 'low'} />
        </View>
      </View>
      <View style={styles.body}>
        <Text style={styles.genre}>{event.category || 'KONSER MUSIK'}</Text>
        <Text style={styles.title} numberOfLines={2}>{event.name}</Text>
        <View style={styles.metaRow}>
          <MapPin size={14} color={Palette.caramel} />
          <Text style={styles.metaText} numberOfLines={1}>{event.location}, {event.city}</Text>
        </View>
        <View style={styles.metaRow}>
          <Clock size={14} color={Palette.caramel} />
          <Text style={styles.metaText} numberOfLines={1}>{timeRange}</Text>
        </View>
        <View style={styles.footer}>
          <Text style={styles.footerValue}>{isOpen ? 'Tiket Tersedia' : 'Segera / Ditutup'}</Text>
          <Pressable onPress={(e) => { e.stopPropagation(); (onSelectTickets ?? onPress)(); }} style={styles.ctaPill}>
            <Text style={styles.ctaText}>Pilih Tiket</Text>
            <ArrowRight size={14} color={Palette.bgPrimary} />
          </Pressable>
        </View>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: Palette.bgCard, borderRadius: Radii.lg, borderWidth: 1, borderColor: Palette.bgMuted, overflow: 'hidden', marginBottom: 16, ...Shadows.sm },
  mediaWrap: { position: 'relative', aspectRatio: 16 / 10, backgroundColor: Palette.espresso },
  poster: { width: '100%', height: '100%' },
  mediaGradient: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '52%' },
  dateStamp: { position: 'absolute', top: 12, left: 12, minWidth: 48, paddingHorizontal: 9, paddingVertical: 6, borderRadius: 12, backgroundColor: 'rgba(255, 253, 249, 0.94)', alignItems: 'center' },
  dateDay: { fontFamily: Fonts?.serif, fontSize: 18, fontWeight: '800', color: Palette.espresso },
  dateMonth: { fontSize: 10, fontWeight: '800', color: Palette.terracotta },
  mediaBottomLeft: { position: 'absolute', left: 12, bottom: 12 },
  body: { padding: 16, gap: 8 },
  genre: { fontSize: 11, fontWeight: '800', color: Palette.caramel },
  title: { fontFamily: Fonts?.serif, fontSize: 18, fontWeight: '800', color: Palette.espresso },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  metaText: { flex: 1, fontSize: 13, color: Palette.mocha },
  footer: { marginTop: 6, paddingTop: 12, borderTopWidth: 1, borderStyle: 'dashed', borderTopColor: Palette.bgMuted, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  footerValue: { fontSize: 13.5, fontWeight: '700', color: Palette.espresso },
  ctaPill: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: Palette.espresso, paddingHorizontal: 15, paddingVertical: 10, borderRadius: Radii.pill },
  ctaText: { fontSize: 12.5, fontWeight: '700', color: Palette.bgPrimary },
});
