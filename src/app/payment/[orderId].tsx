import * as Haptics from 'expo-haptics';
import * as WebBrowser from 'expo-web-browser';
import { router, useLocalSearchParams } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  RefreshCw,
  Ticket,
  XCircle,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { WebView } from 'react-native-webview';
import {
  CountdownTimer,
  OrderProgressStepper,
  OrderStatusBadge,
} from '@/components/orders/OrderComponents';
import { AppButton } from '@/components/ui/AppButton';
import { ErrorState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { orderService } from '@/services/order.service';
import type { OrderDetailResponse } from '@/types/order.types';
import { formatIDR } from '@/utils/format';

export default function PaymentScreen() {
  const { orderId } = useLocalSearchParams<{ orderId: string }>();

  const [order, setOrder] = useState<OrderDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<'pay' | 'cancel' | 'sync' | null>(
    null,
  );
  const [webViewOpen, setWebViewOpen] = useState(false);

  const loadOrder = useCallback(
    async (silent = false) => {
      if (!orderId) return;
      if (!silent) setLoading(true);
      setError(null);
      try {
        const res = await orderService.getOrderDetail(orderId);
        setOrder(res.data);
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat detail pembayaran pesanan.',
        );
      } finally {
        setLoading(false);
      }
    },
    [orderId],
  );

  useEffect(() => {
    loadOrder(false);
  }, [loadOrder]);

  // Auto-poll status setiap 4 detik selama order masih PENDING (agar begitu Midtrans lunas langsung berubah PAID)
  useEffect(() => {
    if (!order || order.status !== 'PENDING') return;
    const timer = setInterval(() => {
      loadOrder(true);
    }, 4000);
    return () => clearInterval(timer);
  }, [order, loadOrder]);

  const handleMockPay = async () => {
    if (!order) return;
    setBusyAction('pay');
    try {
      const res = await orderService.mockPayOrder(order.id);
      setOrder(res.data);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
    } catch (err: unknown) {
      Alert.alert(
        'Pembayaran Gagal',
        err instanceof Error
          ? err.message
          : 'Tidak dapat memproses konfirmasi pembayaran.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleConfirmSandbox = async () => {
    if (!order) return;
    setBusyAction('pay');
    try {
      const res = await orderService.confirmSandboxOrder(order.id);
      setOrder(res.data);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
    } catch (err: unknown) {
      Alert.alert(
        'Konfirmasi Gagal',
        err instanceof Error
          ? err.message
          : 'Tidak dapat mengonfirmasi status pembayaran.',
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenExternalBrowser = async () => {
    const url = order?.payment?.paymentUrl;
    if (!url) return;
    await WebBrowser.openBrowserAsync(url);
    setBusyAction('sync');
    await loadOrder(true);
    setBusyAction(null);
  };

  const handleCancelOrder = () => {
    if (!order) return;
    Alert.alert(
      'Batalkan Pesanan?',
      'Kuota tiket dan kursi yang sedang dipesan akan dilepas kembali.',
      [
        { text: 'Kembali', style: 'cancel' },
        {
          text: 'Ya, Batalkan',
          style: 'destructive',
          onPress: async () => {
            setBusyAction('cancel');
            try {
              const res = await orderService.cancelOrder(order.id);
              setOrder(res.data);
            } catch (err: unknown) {
              Alert.alert(
                'Gagal Membatalkan',
                err instanceof Error
                  ? err.message
                  : 'Pesanan tidak dapat dibatalkan.',
              );
            } finally {
              setBusyAction(null);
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
          <Text style={styles.muted}>Memuat status pembayaran...</Text>
        </View>
      </SafeAreaView>
    );
  }

  if (error || !order) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.pad}>
          <ErrorState message={error || 'Pesanan tidak ditemukan.'} onRetry={() => loadOrder(false)} />
        </View>
      </SafeAreaView>
    );
  }

  const isPending = order.status === 'PENDING';
  const isPaid = order.status === 'PAID';
  const paymentUrl = order.payment?.paymentUrl;
  const isMockProvider =
    (order.payment?.provider || '').toLowerCase() === 'mock';
  const firstTicket = order.tickets?.[0];

  return (
    <SafeAreaView style={styles.safe} edges={['top', 'bottom']}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => router.replace('/(tabs)/orders')}
          style={styles.backBtn}
        >
          <ArrowLeft size={20} color={Palette.espresso} />
        </Pressable>
        <View style={styles.flex}>
          <Text style={styles.topKicker}>PEMBAYARAN PESANAN</Text>
          <Text style={styles.topTitle}>{order.orderCode}</Text>
        </View>
        <OrderStatusBadge status={order.status} />
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Dark Espresso Progress Card matching Web OrderDetailView */}
        <View style={styles.espressoCard}>
          <View style={styles.espressoTop}>
            <View>
              <Text style={styles.espressoLabel}>TOTAL TAGIHAN</Text>
              <Text style={styles.espressoAmount}>
                {formatIDR(order.totalAmount)}
              </Text>
            </View>
            {isPending ? (
              <CountdownTimer
                expiresAt={order.expiresAt}
                light
                onExpire={() => loadOrder(true)}
              />
            ) : null}
          </View>

          <OrderProgressStepper
            createdAt={order.createdAt}
            status={order.status}
            ticketsCount={order.tickets?.length ?? 0}
          />
        </View>

        {/* Paid Celebration Card */}
        {isPaid ? (
          <View style={styles.successCard}>
            <CheckCircle2 size={44} color={Palette.sage} />
            <Text style={styles.successTitle}>Pembayaran Berhasil!</Text>
            <Text style={styles.successDesc}>
              Pesanan Anda sudah lunas dan {order.tickets?.length ?? 0} E-Ticket QR resmi telah diterbitkan.
            </Text>
            {firstTicket ? (
              <AppButton
                title="Buka QR Code E-Ticket"
                onPress={() =>
                  router.replace({
                    pathname: '/tickets/[ticketId]',
                    params: { ticketId: firstTicket.id, orderId: order.id },
                  })
                }
                variant="primary"
                fullWidth
                size="lg"
                icon={<Ticket size={18} color={Palette.bgPrimary} />}
              />
            ) : (
              <AppButton
                title="Buka Dompet E-Ticket"
                onPress={() => router.replace('/(tabs)/tickets')}
                variant="primary"
                fullWidth
                size="lg"
              />
            )}
            <AppButton
              title="Lihat Detail Pesanan"
              onPress={() =>
                router.replace({
                  pathname: '/orders/[id]',
                  params: { id: order.id },
                })
              }
              variant="secondary"
              fullWidth
            />
          </View>
        ) : null}

        {/* Pending Payment Execution Box */}
        {isPending ? (
          <View style={styles.card}>
            <View style={styles.cardHeadRow}>
              <CreditCard size={18} color={Palette.caramel} />
              <Text style={styles.cardTitle}>
                Metode: {order.payment?.paymentMethod || 'QRIS'}
              </Text>
            </View>

            {isMockProvider ? (
              <>
                <Text style={styles.cardDesc}>
                  Backend berjalan dalam mode pembayaran pengembangan (`PAYMENT_PROVIDER=mock`). Tekan tombol di bawah untuk menyimulasikan pelunasan instan dan menerbitkan E-Ticket QR asli.
                </Text>
                <AppButton
                  title="Konfirmasi Bayar Sekarang"
                  onPress={handleMockPay}
                  loading={busyAction === 'pay'}
                  variant="caramel"
                  fullWidth
                  size="lg"
                />
              </>
            ) : paymentUrl ? (
              <>
                <Text style={styles.cardDesc}>
                  Lanjutkan pembayaran resmi melalui gerbang Midtrans Snap sebelum timer reservasi habis.
                </Text>
                <AppButton
                  title="Bayar via Midtrans"
                  onPress={() => setWebViewOpen(true)}
                  variant="caramel"
                  fullWidth
                  size="lg"
                />
                <AppButton
                  title="Saya Sudah Bayar (Terbitkan E-Ticket)"
                  onPress={handleConfirmSandbox}
                  loading={busyAction === 'pay'}
                  variant="primary"
                  fullWidth
                  size="md"
                  icon={<CheckCircle2 size={16} color={Palette.bgPrimary} />}
                />
                <AppButton
                  title="Buka di Browser Eksternal"
                  onPress={handleOpenExternalBrowser}
                  variant="secondary"
                  fullWidth
                  icon={<ExternalLink size={16} color={Palette.espresso} />}
                />
              </>
            ) : (
              <Text style={styles.cardDesc}>
                Menunggu tautan pembayaran dari provider. Tekan perbarui status untuk mengecek ulang.
              </Text>
            )}

            <View style={styles.secondaryActions}>
              <AppButton
                title="Cek Status Bayar"
                onPress={async () => {
                  setBusyAction('sync');
                  await loadOrder(true);
                  setBusyAction(null);
                }}
                loading={busyAction === 'sync'}
                variant="ghost"
                size="sm"
                icon={<RefreshCw size={15} color={Palette.espresso} />}
                style={styles.flex}
              />
              <AppButton
                title="Batalkan"
                onPress={handleCancelOrder}
                loading={busyAction === 'cancel'}
                variant="danger"
                size="sm"
                icon={<XCircle size={15} color={Palette.terracotta} />}
                style={styles.flex}
              />
            </View>
          </View>
        ) : null}

        {/* Cancelled / Expired Box */}
        {!isPending && !isPaid ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Pesanan Tidak Aktif</Text>
            <Text style={styles.cardDesc}>
              Status pesanan saat ini adalah {order.status}. Anda dapat kembali ke katalog untuk memesan tiket baru.
            </Text>
            <AppButton
              title="Kembali ke Daftar Konser"
              onPress={() => router.replace('/(tabs)')}
              fullWidth
            />
          </View>
        ) : null}

        {/* Itemized Summary */}
        <View style={styles.card}>
          <Text style={styles.sectionKicker}>DETAIL ITEM</Text>
          {order.items.map((item) => (
            <View key={item.id} style={styles.itemRow}>
              <View style={styles.flex}>
                <Text style={styles.itemName}>
                  {item.ticketTypeName} × {item.quantity}
                </Text>
                <Text style={styles.itemSub}>{item.pricingPhaseName}</Text>
              </View>
              <Text style={styles.itemPrice}>{formatIDR(item.subtotal)}</Text>
            </View>
          ))}
        </View>
      </ScrollView>

      {/* Midtrans Snap WebView Modal */}
      <Modal
        visible={webViewOpen && Boolean(paymentUrl)}
        animationType="slide"
        onRequestClose={() => {
          setWebViewOpen(false);
          loadOrder(true);
        }}
      >
        <SafeAreaView style={styles.safe}>
          <View style={styles.topBar}>
            <Pressable
              onPress={() => {
                setWebViewOpen(false);
                loadOrder(true);
              }}
              style={styles.backBtn}
            >
              <ArrowLeft size={20} color={Palette.espresso} />
            </Pressable>
            <View style={styles.flex}>
              <Text style={styles.topKicker}>MIDTRANS SNAP</Text>
              <Text style={styles.topTitle}>{order.orderCode}</Text>
            </View>
            <AppButton
              title="Selesai"
              size="sm"
              variant="secondary"
              onPress={() => {
                setWebViewOpen(false);
                loadOrder(true);
              }}
            />
          </View>
          {paymentUrl ? (
            <WebView
              source={{ uri: paymentUrl }}
              startInLoadingState
              onNavigationStateChange={(navState) => {
                const url = navState.url || '';
                if (
                  url.includes('/payment/finish') ||
                  url.includes('transaction_status=settlement') ||
                  url.includes('transaction_status=capture') ||
                  url.includes('status_code=200')
                ) {
                  setWebViewOpen(false);
                  handleConfirmSandbox();
                }
              }}
            />
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  flex: { flex: 1 },
  pad: { padding: 20 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  muted: { fontSize: 13.5, color: Palette.mocha },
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
  espressoTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  espressoLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: 'rgba(250, 246, 240, 0.65)',
  },
  espressoAmount: {
    fontFamily: Fonts?.serif,
    fontSize: 24,
    fontWeight: '800',
    color: Palette.gold,
    marginTop: 2,
  },
  successCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 22,
    alignItems: 'center',
    gap: 12,
    ...Shadows.md,
  },
  successTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 22,
    fontWeight: '800',
    color: Palette.espresso,
  },
  successDesc: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.mocha,
    textAlign: 'center',
    marginBottom: 4,
  },
  card: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 12,
    ...Shadows.sm,
  },
  cardHeadRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  cardTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
  },
  cardDesc: { fontSize: 13.5, lineHeight: 20, color: Palette.mocha },
  secondaryActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  sectionKicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderStyle: 'dashed',
    borderBottomColor: Palette.bgMuted,
  },
  itemName: { fontSize: 14, fontWeight: '700', color: Palette.espresso },
  itemSub: { fontSize: 12, color: Palette.mocha },
  itemPrice: { fontSize: 14, fontWeight: '800', color: Palette.espresso },
});
