import { router } from 'expo-router';
import { Search, X } from 'lucide-react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { EventCard } from '@/components/events/EventCard';
import { FeaturedHeroSlider, PromoBannerCard } from '@/components/events/FeaturedHeroCard';
import { BrandHeader } from '@/components/ui/BrandHeader';
import { EmptyState, ErrorState, SkeletonCard } from '@/components/ui/StateViews';
import { CONCERT_CITIES, CONCERT_GENRES } from '@/constants/catalog';
import { Fonts, Palette, Radii } from '@/constants/theme';
import { eventService } from '@/services/event.service';
import { useAuthStore } from '@/store/auth.store';
import type { BackendEventListItem } from '@/types/event.types';

export default function HomeCatalogScreen() {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const [events, setEvents] = useState<BackendEventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState('');
  const [selectedCity, setSelectedCity] = useState('Semua');
  const [selectedGenre, setSelectedGenre] = useState('Semua');

  const fetchEvents = useCallback(async (refresh = false) => {
    if (refresh) setRefreshing(true); else setLoading(true);
    setError(null);
    try {
      const res = await eventService.getEvents({
        page: 1,
        limit: 12,
        status: 'PUBLISHED',
        search: searchInput.trim() || undefined,
        city: selectedCity !== 'Semua' ? selectedCity : undefined,
        category: selectedGenre !== 'Semua' ? selectedGenre : undefined,
      });
      setEvents(Array.isArray(res.data) ? res.data : []);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Gagal memuat daftar konser.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchInput, selectedCity, selectedGenre]);

  useEffect(() => { fetchEvents(false); }, [fetchEvents]);

  const openDetail = (event: BackendEventListItem) => router.push({ pathname: '/events/[id]', params: { id: event.id } });
  const openTickets = (event: BackendEventListItem) => router.push({ pathname: '/events/[id]/tickets', params: { id: event.id } });

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader userName={user?.name} isAuthenticated={authStatus === 'authenticated'} />
      <FlatList
        data={loading ? [] : events}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <EventCard event={item} onPress={() => openDetail(item)} onSelectTickets={() => openTickets(item)} />
        )}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={styles.heroTitle}>Temukan Pengalaman Konser Impianmu</Text>
            {events.length > 0 ? <FeaturedHeroSlider events={events} onSelectEvent={openDetail} /> : null}
            <View style={styles.filterPanel}>
              <View style={styles.searchBox}>
                <Search size={17} color={Palette.caramel} />
                <TextInput value={searchInput} onChangeText={setSearchInput} placeholder="Cari konser, kota, atau venue..." style={styles.searchInput} />
                {searchInput ? <Pressable onPress={() => setSearchInput('')}><X size={16} color={Palette.mocha} /></Pressable> : null}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {CONCERT_CITIES.map((city) => (
                  <Pressable key={city} onPress={() => setSelectedCity(city)} style={styles.chip}><Text>{city}</Text></Pressable>
                ))}
              </ScrollView>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                {CONCERT_GENRES.map((genre) => (
                  <Pressable key={genre} onPress={() => setSelectedGenre(genre)} style={styles.chip}><Text>{genre}</Text></Pressable>
                ))}
              </ScrollView>
            </View>
          </View>
        }
        ListEmptyComponent={loading ? <SkeletonCard /> : error ? <ErrorState message={error} onRetry={() => fetchEvents(false)} /> : <EmptyState title="Belum ada konser" description="Coba ubah filter pencarian." />}
        ListFooterComponent={!loading ? <PromoBannerCard /> : null}
        contentContainerStyle={styles.listContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => fetchEvents(true)} />}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  listContent: { paddingHorizontal: 16, paddingBottom: 28 },
  header: { paddingTop: 14, gap: 14, marginBottom: 14 },
  heroTitle: { fontFamily: Fonts?.serif, fontSize: 27, fontWeight: '800', color: Palette.espresso },
  filterPanel: { backgroundColor: Palette.bgSecondary, borderRadius: Radii.lg, padding: 14, gap: 10 },
  searchBox: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: Palette.bgCard, borderRadius: Radii.md, paddingHorizontal: 12 },
  searchInput: { flex: 1, paddingVertical: 10, color: Palette.espresso },
  chipRow: { flexDirection: 'row', gap: 8 },
  chip: { paddingHorizontal: 12, paddingVertical: 7, borderRadius: Radii.pill, backgroundColor: Palette.bgCard },
});
