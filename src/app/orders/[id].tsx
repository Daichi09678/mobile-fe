import * as Clipboard from 'expo-clipboard';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  CreditCard,
  QrCode,
  XCircle,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CountdownTimer,
  OrderProgressStepper,
  OrderStatusBadge,
} from '@/components/orders/OrderComponents';
import { AppButton } from '@/components/ui/AppButton';
import { ErrorState } from '@/components/ui/StateViews';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { eventService } from '@/services/event.service';
import { orderService } from '@/services/order.service';
import type { BackendEventDetail } from '@/types/event.types';
import { parseDecimal } from '@/types/event.types';
import type { OrderDetailResponse } from '@/types/order.types';
import { formatDateTime, formatFullDate, formatIDR } from '@/utils/format';

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();

  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [event, setEvent] = useState<BackendEventDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const orderRes = await orderService.getOrderDetail(id);
      setOrder(orderRes.data);
      const evRes = await eventService
        .getEventById(orderRes.data.eventId)
        .catch(() => null);
      setEvent(evRes?.data ?? null);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal memuat detail pesanan.',
      );
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleCopyOrderCode = async () => {
    if (!order) return;
    await Clipboard.setStringAsync(order.orderCode);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 1800);
  };

  const handleCancel = () => {
    if (!order) return;
    Alert.alert(
      'Batalkan Pesanan?',
      'Pesanan akan dibatalkan dan kuota tiket akan dilepaskan kembali.',
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: async () => {
            setCancelling(true);
            try {
              const res = await orderService.cancelOrder(order.id);
              setOrder(res.data);
            } catch (err: unknown) {
              Alert.alert(
                'Gagal',
                err instanceof Error ? err.message : 'Gagal membatalkan pesanan.',
              );
            } finally {
              setCancelling(false);
            }
          },
        },
      ],
    );
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Palette.caramel} />
        </View>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.pad}>
          <ErrorState
            message={error || 'Detail pesanan tidak ditemukan.'}
            onRetry={loadData}
          />
        </View>
      </SafeAreaView>
    );
  }

  const discountAmount = parseDecimal(order.discountAmount);
  const tickets = order.tickets ?? [];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable onPress={() => router.back()} style={styles.backBtn}>
          <ArrowLeft size={20} color={Palette.espresso} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.topKicker}>DETAIL PESANAN</Text>
          <Pressable onPress={handleCopyOrderCode} style={styles.codeCopyRow}>
            <Text style={styles.topTitle}>{order.orderCode}</Text>
            {copiedCode ? (
              <Check size={14} color={Palette.sage} />
            ) : (
              <Copy size={14} color={Palette.mocha} />
            )}
          </Pressable>
        </View>
        <OrderStatusBadge status={order.status} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Espresso Progress Header */}
        <View style={styles.espressoCard}>
          <View style={styles.espressoTop}>
            <View style={styles.flex}>
              <Text style={styles.espressoLabel}>KONSER</Text>
              <Text style={styles.espressoEvent}>
                {event?.name || `Acara #${order.eventId.slice(0, 8)}`}
              </Text>
              {event ? (
                <Text style={styles.espressoSub}>
                  {formatFullDate(event.startTime)} · {event.location}
                </Text>
              ) : null}
            </View>
          </View>

          {order.status === 'PENDING' ? (
            <View style={{ marginTop: 10 }}>
              <CountdownTimer
                expiresAt={order.expiresAt}
                light
                onExpire={loadData}
              />
            </View>
          ) : null}

          <OrderProgressStepper
            createdAt={order.createdAt}
            status={order.status}
            ticketsCount={tickets.length}
          />
        </View>

        {/* Actions if PENDING */}
        {order.status === 'PENDING' ? (
          <View style={styles.pendingBox}>
            <AppButton
              title="Lanjutkan Pembayaran"
              onPress={() =>
                router.push({
                  pathname: '/payment/[orderId]',
                  params: { orderId: order.id },
                })
              }
              variant="caramel"
              fullWidth
              size="lg"
              icon={<CreditCard size={18} color={Palette.white} />}
            />
            <AppButton
              title="Batalkan Pesanan"
              onPress={handleCancel}
              loading={cancelling}
              variant="danger"
              fullWidth
              icon={<XCircle size={16} color={Palette.terracotta} />}
            />
          </View>
        ) : null}

        {/* Issued E-Tickets if PAID */}
        {order.status === 'PAID' && tickets.length > 0 ? (
          <View style={styles.card}>
            <Text style={styles.sectionKicker}>
              E-TICKET QR TERBIT ({tickets.length})
            </Text>
            {tickets.map((t, idx) => (
              <Pressable
                key={t.id}
                onPress={() =>
                  router.push({
                    pathname: '/tickets/[ticketId]',
                    params: { ticketId: t.id, orderId: order.id },
                  })
                }
                style={styles.ticketLinkRow}
              >
                <View style={styles.qrIconBox}>
                  <QrCode size={20} color={Palette.espresso} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.ticketCode}>{t.ticketCode}</Text>
                  <Text style={styles.ticketSub}>
                    Tiket #{idx + 1}
                    {t.seatLabel ? ` · Kursi ${t.seatLabel}` : ''} · Ketuk untuk buka QR Boarding Pass
                  </Text>
                </View>
                <StatusBadge
                  label={
                    t.status === 'ISSUED'
                      ? 'Aktif'
                      : t.status === 'USED'
                        ? 'Check-In'
                        : 'Dicabut'
                  }
                  tone={
                    t.status === 'ISSUED'
                      ? 'available'
                      : t.status === 'USED'
                        ? 'neutral'
                        : 'danger'
                  }
                />
                <ChevronRight size={16} color={Palette.mocha} />
              </Pressable>
            ))}
          </View>
        ) : null}

        {/* Itemized Breakdown */}
        <View style={styles.card}>
          <Text style={styles.sectionKicker}>RINCIAN TIKET & BIAYA</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.flex}>
                <Text style={styles.itemName}>
                  {item.ticketTypeName} × {item.quantity}
                </Text>
                <Text style={styles.itemSub}>
                  Fase {item.pricingPhaseName} · {formatIDR(item.unitPrice)}
                </Text>
              </View>
              <Text style={styles.itemPrice}>{formatIDR(item.subtotal)}</Text>
            </View>
          ))}

          {order.assignedSeats && order.assignedSeats.length > 0 ? (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Kursi Ditetapkan</Text>
              <Text style={styles.billVal}>
                {order.assignedSeats.map((s) => s.label).join(', ')}
              </Text>
            </View>
          ) : null}

          <View style={styles.divider} />

          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Subtotal</Text>
            <Text style={styles.billVal}>{formatIDR(order.subtotalAmount)}</Text>
          </View>
          {discountAmount > 0 ? (
            <View style={styles.billRow}>
              <Text style={[styles.billLabel, { color: Palette.sage }]}>
                Diskon Voucher
              </Text>
              <Text style={[styles.billVal, { color: Palette.sage }]}>
                -{formatIDR(discountAmount)}
              </Text>
            </View>
          ) : null}
          <View style={styles.billRow}>
            <Text style={styles.billLabel}>Biaya Layanan Platform</Text>
            <Text style={styles.billVal}>
              {formatIDR(order.platformFeeAmount)}
            </Text>
          </View>
          {order.assignedSeats && order.assignedSeats.length > 0 ? (
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Kursi Ditetapkan</Text>
              <Text style={styles.billVal}>
                {order.assignedSeats.map((s) => s.label).join(', ')}
              </Text>
            </View>
          ) : null}

          <View style={styles.divider} />
          <View style={styles.billRow}>
            <Text style={styles.billTotalLabel}>Total Pembayaran</Text>
            <Text style={styles.billTotalVal}>
              {formatIDR(order.totalAmount)}
            </Text>
          </View>
        </View>

        {/* Payment Metadata */}
        {order.payment ? (
          <View style={styles.card}>
            <Text style={styles.sectionKicker}>INFORMASI PEMBAYARAN</Text>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Metode</Text>
              <Text style={styles.billVal}>{order.payment.paymentMethod}</Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Provider</Text>
              <Text style={styles.billVal}>
                {order.payment.provider.toUpperCase()}
              </Text>
            </View>
            <View style={styles.billRow}>
              <Text style={styles.billLabel}>Status Bayar</Text>
              <Text style={styles.billVal}>{order.payment.status}</Text>
            </View>
            {order.payment.paidAt ? (
              <View style={styles.billRow}>
                <Text style={styles.billLabel}>Waktu Lunas</Text>
                <Text style={styles.billVal}>
                  {formatDateTime(order.payment.paidAt)}
                </Text>
              </View>
            ) : null}
          </View>
        ) : null}
      </ScrollView>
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
  backBtn: {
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
  codeCopyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  topTitle: {
    fontFamily: Fonts?.mono,
    fontSize: 15,
    fontWeight: '800',
    color: Palette.espresso,
  },
  scroll: { padding: 16, paddingBottom: 36, gap: 14 },
  espressoCard: {
    backgroundColor: Palette.espresso,
    borderRadius: Radii.lg,
    padding: 18,
    borderWidth: 1,
    borderColor: Palette.goldBorder,
    ...Shadows.lg,
  },
  espressoTop: { flexDirection: 'row', justifyContent: 'space-between' },
  espressoLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.gold,
  },
  espressoEvent: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    fontWeight: '800',
    color: Palette.bgPrimary,
    marginTop: 2,
  },
  espressoSub: {
    fontSize: 12.5,
    color: 'rgba(250, 246, 240, 0.74)',
    marginTop: 3,
  },
  pendingBox: { gap: 10 },
  card: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 10,
    ...Shadows.sm,
  },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  ticketLinkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 12,
    borderRadius: Radii.md,
    backgroundColor: Palette.bgPrimary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  qrIconBox: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ticketCode: {
    fontFamily: Fonts?.mono,
    fontSize: 13,
    fontWeight: '800',
    color: Palette.espresso,
  },
  ticketSub: { fontSize: 11.5, color: Palette.mocha },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 10,
  },
  itemName: { fontSize: 14, fontWeight: '700', color: Palette.espresso },
  itemSub: { fontSize: 12, color: Palette.mocha },
  itemPrice: { fontSize: 14, fontWeight: '800', color: Palette.espresso },
  divider: {
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
    marginVertical: 4,
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billLabel: { fontSize: 13.5, color: Palette.cocoa },
  billVal: { fontSize: 13.5, fontWeight: '700', color: Palette.espresso },
  billTotalLabel: { fontSize: 15, fontWeight: '800', color: Palette.espresso },
  billTotalVal: {
    fontFamily: Fonts?.serif,
    fontSize: 18,
    fontWeight: '800',
    color: Palette.espresso,
  },
});
