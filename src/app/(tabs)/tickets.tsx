import { router, useFocusEffect } from 'expo-router';
import { Ticket, WifiOff } from 'lucide-react-native';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BoardingPassCard } from '@/components/tickets/BoardingPassCard';
import { EmptyState, ErrorState } from '@/components/ui/StateViews';
import { Fonts, Palette, Radii } from '@/constants/theme';
import { useAuthStore } from '@/store/auth.store';
import { useTicketCacheStore } from '@/store/ticket-cache.store';

export default function TicketsWalletTabScreen() {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);

  const entries = useTicketCacheStore((s) => s.entries);
  const loading = useTicketCacheStore((s) => s.loading);
  const isOfflineFallback = useTicketCacheStore((s) => s.isOfflineFallback);
  const error = useTicketCacheStore((s) => s.error);
  const loadUserTickets = useTicketCacheStore((s) => s.loadUserTickets);

  const [refreshing, setRefreshing] = useState(false);

  useFocusEffect(
    useCallback(() => {
      if (authStatus === 'authenticated' && user?.id) {
        loadUserTickets(user.id);
      }
    }, [authStatus, user?.id, loadUserTickets]),
  );

  const activeTickets = useMemo(
    () => entries.filter((e) => e.ticket.status === 'ISSUED'),
    [entries],
  );

  if (authStatus !== 'authenticated') {
    return (
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.header}>
          <Text style={styles.kicker}>DOMPET DIGITAL</Text>
          <Text style={styles.title}>E-Ticket QR Saya</Text>
        </View>
        <View style={styles.pad}>
          <EmptyState
            icon={<Ticket size={28} color={Palette.caramel} />}
            title="Masuk untuk membuka E-Ticket"
            description="Simpan dan tampilkan QR Code tiket konser resmi Anda langsung di gerbang venue."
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
        <Text style={styles.kicker}>DOMPET DIGITAL</Text>
        <Text style={styles.title}>E-Ticket QR Saya</Text>
      </View>

      {isOfflineFallback ? (
        <View style={styles.offlineBanner}>
          <WifiOff size={15} color={Palette.cocoa} />
          <Text style={styles.offlineText}>
            Mode Offline — Menampilkan E-Ticket tersimpan di perangkat Anda.
          </Text>
        </View>
      ) : null}

      <FlatList
        data={loading && entries.length === 0 ? [] : activeTickets}
        keyExtractor={(item) => item.ticket.id}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => (
          <BoardingPassCard
            entry={item}
            holderName={user?.name || item.buyerEmail}
            compact
            onPress={() =>
              router.push({
                pathname: '/tickets/[ticketId]',
                params: { ticketId: item.ticket.id, orderId: item.orderId },
              })
            }
          />
        )}
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator size="large" color={Palette.caramel} />
            </View>
          ) : error ? (
            <ErrorState
              message={error}
              onRetry={() => user?.id && loadUserTickets(user.id)}
            />
          ) : (
            <EmptyState
              icon={<Ticket size={28} color={Palette.caramel} />}
              title="Belum ada E-Ticket aktif"
              description="Tiket konser yang sudah dilunasi akan langsung tampil di sini lengkap dengan QR Code resmi."
              actionLabel="Jelajahi Konser"
              onAction={() => router.replace('/(tabs)')}
            />
          )
        }
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              if (!user?.id) return;
              setRefreshing(true);
              await loadUserTickets(user.id);
              setRefreshing(false);
            }}
            tintColor={Palette.caramel}
          />
        }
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
  offlineBanner: {
    marginHorizontal: 16,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: Radii.sm,
    backgroundColor: Palette.vipBg,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  offlineText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: Palette.cocoa,
  },
  listContent: {
    padding: 16,
    paddingBottom: 32,
    gap: 18,
  },
});
