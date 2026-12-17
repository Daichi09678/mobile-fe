import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, Share2, ShieldCheck } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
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
import { BoardingPassCard } from '@/components/tickets/BoardingPassCard';
import { ErrorState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii } from '@/constants/theme';
import { eventService } from '@/services/event.service';
import { orderService } from '@/services/order.service';
import { useAuthStore } from '@/store/auth.store';
import { useTicketCacheStore } from '@/store/ticket-cache.store';
import type { CachedTicketEntry } from '@/types/order.types';
import { formatShortDate } from '@/utils/format';

export default function TicketDetailScreen() {
  const { ticketId, orderId } = useLocalSearchParams<{
    ticketId: string;
    orderId?: string;
  }>();
  const user = useAuthStore((s) => s.user);
  const findTicketById = useTicketCacheStore((s) => s.findTicketById);

  const [entry, setEntry] = useState<CachedTicketEntry | null>(() =>
    ticketId ? (findTicketById(ticketId) ?? null) : null,
  );
  const [loading, setLoading] = useState(!entry);
  const [error, setError] = useState<string | null>(null);

  const loadTicket = useCallback(async () => {
    if (!ticketId) return;
    const cached = findTicketById(ticketId);
    if (cached) {
      setEntry(cached);
      setLoading(false);
    }

    if (!orderId) {
      if (!cached) {
        setError('Data tiket tidak ditemukan. Buka ulang dari Dompet E-Ticket.');
        setLoading(false);
      }
      return;
    }

    if (!cached) setLoading(true);
    setError(null);
    try {
      const orderRes = await orderService.getOrderDetail(orderId);
      const order = orderRes.data;
      const ticket = order.tickets?.find((t) => t.id === ticketId);
      if (!ticket) {
        setError('Tiket tidak ditemukan pada pesanan ini.');
        return;
      }
      const evRes = await eventService
        .getEventById(order.eventId)
        .catch(() => null);
      const ev = evRes?.data;
      const matchedItem = order.items.find((i) => i.id === ticket.orderItemId);

      setEntry({
        ticket,
        orderId: order.id,
        orderCode: order.orderCode,
        paymentMethod: order.payment?.paymentMethod,
        buyerEmail: order.buyerEmail,
        eventId: order.eventId,
        eventName: ev?.name ?? `Konser (${order.orderCode})`,
        eventDate: ev?.startTime ?? order.createdAt,
        eventEndDate: ev?.endTime,
        eventVenue: ev?.location ?? 'Venue Konser',
        eventCity: ev?.city ?? '',
        eventBannerUrl: ev?.bannerUrl,
        ticketTypeName: matchedItem?.ticketTypeName ?? 'Tiket Konser',
        unitPrice: matchedItem?.unitPrice,
        seatLabel: ticket.seatId ? 'Kursi Terdaftar' : null,
      });
    } catch (err: unknown) {
      if (!cached) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail E-Ticket.',
        );
      }
    } finally {
      setLoading(false);
    }
  }, [ticketId, orderId, findTicketById]);

  useEffect(() => {
    loadTicket();
  }, [loadTicket]);

  const handleShare = async () => {
    if (!entry) return;
    await Share.share({
      message: `E-Ticket Concert-Go\nKonser: ${entry.eventName}\nTanggal: ${formatShortDate(entry.eventDate)}\nVenue: ${entry.eventVenue}\nKelas: ${entry.ticketTypeName}\nKode Tiket: ${entry.ticket.ticketCode}`,
    }).catch(() => {});
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.iconBtn}>
          <ArrowLeft size={20} color={Palette.espresso} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.topKicker}>BOARDING PASS</Text>
          <Text style={styles.topTitle}>E-Ticket QR Resmi</Text>
        </View>
        {entry ? (
          <Pressable onPress={handleShare} style={styles.iconBtn}>
            <Share2 size={18} color={Palette.espresso} />
          </Pressable>
        ) : null}
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Palette.caramel} />
        </View>
      ) : error || !entry ? (
        <View style={styles.pad}>
          <ErrorState
            message={error || 'E-Ticket tidak ditemukan.'}
            onRetry={loadTicket}
          />
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <BoardingPassCard
            entry={entry}
            holderName={user?.name || entry.buyerEmail}
          />

          <View style={styles.tipBox}>
            <ShieldCheck size={18} color={Palette.sage} />
            <Text style={styles.tipText}>
              Naikkan kecerahan layar saat di gerbang masuk. Jangan bagikan tangkapan layar QR Code kepada orang lain sebelum check-in.
            </Text>
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  flex: { flex: 1 },
  pad: { padding: 20 },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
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
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topKicker: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  topTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.espresso,
  },
  scroll: { padding: 16, paddingBottom: 36, gap: 16 },
  tipBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 14,
    borderRadius: Radii.md,
    backgroundColor: Palette.sageBg,
  },
  tipText: {
    flex: 1,
    fontSize: 12.5,
    lineHeight: 18,
    fontWeight: '600',
    color: Palette.sage,
  },
});
