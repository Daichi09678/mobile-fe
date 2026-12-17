import { router, useFocusEffect } from 'expo-router';
import { ChevronRight, Receipt } from 'lucide-react-native';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CountdownTimer,
  OrderStatusBadge,
} from '@/components/orders/OrderComponents';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { orderService } from '@/services/order.service';
import { useAuthStore } from '@/store/auth.store';
import type {
  BackendOrderStatus,
  OrderSummaryResponse,
} from '@/types/order.types';
import { formatDateTime, formatIDR } from '@/utils/format';

const STATUS_FILTERS: ReadonlyArray<{
  value: BackendOrderStatus | '';
  label: string;
}> = [
  { value: '', label: 'Semua' },
  { value: 'PENDING', label: 'Menunggu Bayar' },
  { value: 'PAID', label: 'Lunas' },
  { value: 'EXPIRED', label: 'Kedaluwarsa' },
  { value: 'CANCELLED', label: 'Dibatalkan' },
  { value: 'REFUNDED', label: 'Refund' },
];

function mergeUniqueOrders(
  prev: OrderSummaryResponse[],
  incoming: OrderSummaryResponse[],
): OrderSummaryResponse[] {
  const map = new Map<string, OrderSummaryResponse>();
  for (const item of prev) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of incoming) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

export default function OrdersTabScreen() {
  const authStatus = useAuthStore((s) => s.status);

  const [statusFilter, setStatusFilter] = useState<BackendOrderStatus | ''>('');
  const [orders, setOrders] = useState<OrderSummaryResponse[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inFlightRef = React.useRef(false);

  const fetchOrders = useCallback(
    async (targetPage: number, mode: 'initial' | 'refresh' | 'more') => {
      if (authStatus !== 'authenticated') return;
      if (mode === 'more' && inFlightRef.current) return;
      inFlightRef.current = true;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      if (mode === 'more') setLoadingMore(true);
      setError(null);

      try {
        const res = await orderService.getMyOrders({
          page: targetPage,
          limit: 15,
          status: statusFilter,
        });
        const list = Array.isArray(res.data) ? res.data : [];
        setOrders((prev) =>
          targetPage === 1
            ? mergeUniqueOrders([], list)
            : mergeUniqueOrders(prev, list),
        );
        setPage(targetPage);
        setHasMore(Boolean(res.pagination?.nextPage));
      } catch (err: unknown) {
        if (targetPage === 1) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal memuat riwayat pesanan.',
          );
        }
      } finally {
        inFlightRef.current = false;
        setLoading(false);
        setRefreshing(false);
        setLoadingMore(false);
      }
    },
    [authStatus, statusFilter],
  );

  useFocusEffect(
    useCallback(() => {
      if (authStatus === 'authenticated') {
        fetchOrders(1, 'initial');
      }
    }, [authStatus, fetchOrders]),
  );

  if (authStatus !== 'authenticated') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.kicker}>TRANSAKSI SAYA</Text>
          <Text style={styles.title}>Riwayat Pesanan</Text>
        </View>
        <View style={styles.pad}>
          <EmptyState
            icon={<Receipt size={28} color={Palette.caramel} />}
            title="Masuk untuk melihat pesanan"
            description="Masuk ke akun Concert-Go Anda untuk memantau status pembayaran, invoice, dan riwayat pembelian tiket."
            actionLabel="Masuk ke Akun"
            onAction={() => router.push('/(auth)/login')}
          />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <View style={styles.header}>
        <Text style={styles.kicker}>TRANSAKSI SAYA</Text>
        <Text style={styles.title}>Riwayat Pesanan</Text>
      </View>

      {/* Filter Status Chips */}
      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.chipRow}
        >
          {STATUS_FILTERS.map((f) => {
            const active = statusFilter === f.value;
            return (
              <Pressable
                key={f.label}
                onPress={() => setStatusFilter(f.value)}
                style={[styles.chip, active && styles.chipActive]}
              >
                <Text style={[styles.chipText, active && styles.chipTextActive]}>
                  {f.label}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <FlatList
        data={loading ? [] : orders}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/orders/[id]', params: { id: item.id } })
            }
            style={({ pressed }) => [styles.orderCard, pressed && { opacity: 0.94 }]}
          >
            <View style={styles.cardTop}>
              <Text style={styles.orderCode}>{item.orderCode}</Text>
              <OrderStatusBadge status={item.status} />
            </View>

            <Text style={styles.orderDate}>
              Dibuat {formatDateTime(item.createdAt)}
            </Text>

            {item.status === 'PENDING' ? (
              <CountdownTimer expiresAt={item.expiresAt} />
            ) : null}

            <View style={styles.cardBottom}>
              <View>
                <Text style={styles.totalLabel}>Total Pembayaran</Text>
                <Text style={styles.totalAmount}>
                  {formatIDR(item.totalAmount)}
                </Text>
              </View>
              <View style={styles.detailLink}>
                <Text style={styles.detailLinkText}>
                  {item.status === 'PENDING' ? 'Bayar / Detail' : 'Lihat Detail'}
                </Text>
                <ChevronRight size={16} color={Palette.espresso} />
              </View>
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={Palette.caramel} />
            </View>
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => fetchOrders(1, 'initial')}
            />
          ) : (
            <EmptyState
              icon={<Receipt size={28} color={Palette.caramel} />}
              title="Belum ada pesanan"
              description={
                statusFilter
                  ? 'Tidak ada pesanan dengan status yang dipilih.'
                  : 'Anda belum pernah memesan tiket konser. Yuk jelajahi konser terbaru!'
              }
              actionLabel={statusFilter ? 'Tampilkan Semua' : 'Jelajahi Konser'}
              onAction={() =>
                statusFilter ? setStatusFilter('') : router.replace('/(tabs)')
              }
            />
          )
        }
        ListFooterComponent={
          loadingMore ? (
            <View style={styles.moreWrap}>
              <ActivityIndicator color={Palette.caramel} />
            </View>
          ) : undefined
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => fetchOrders(1, 'refresh')}
            tintColor={Palette.caramel}
          />
        }
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (hasMore && !loadingMore && !loading) {
            fetchOrders(page + 1, 'more');
          }
        }}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  pad: { padding: 18 },
  center: { paddingVertical: 48, alignItems: 'center' },
  header: {
    paddingHorizontal: 18,
    paddingTop: 14,
    paddingBottom: 10,
    backgroundColor: Palette.bgPrimary,
  },
  kicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 25,
    fontWeight: '800',
    color: Palette.espresso,
  },
  filterBar: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  chipRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
  },
  chipActive: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
  },
  chipText: { fontSize: 12.5, fontWeight: '600', color: Palette.cocoa },
  chipTextActive: { color: Palette.bgPrimary, fontWeight: '700' },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 12,
  },
  orderCard: {
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 16,
    gap: 10,
    ...Shadows.sm,
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  orderCode: {
    fontFamily: Fonts?.mono,
    fontSize: 14,
    fontWeight: '800',
    color: Palette.espresso,
  },
  orderDate: {
    fontSize: 12.5,
    color: Palette.mocha,
  },
  cardBottom: {
    marginTop: 2,
    paddingTop: 12,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    borderTopColor: Palette.bgMuted,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalLabel: {
    fontSize: 11,
    color: Palette.latte,
    fontWeight: '600',
  },
  totalAmount: {
    fontFamily: Fonts?.serif,
    fontSize: 17,
    fontWeight: '800',
    color: Palette.espresso,
  },
  detailLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgSecondary,
  },
  detailLinkText: {
    fontSize: 12,
    fontWeight: '700',
    color: Palette.espresso,
  },
  moreWrap: { paddingVertical: 14, alignItems: 'center' },
});
