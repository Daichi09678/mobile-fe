import { router } from 'expo-router';
import {
  CalendarClock,
  ChevronRight,
  Flame,
  SlidersHorizontal,
  Sparkles,
  Ticket,
} from 'lucide-react-native';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Keyboard,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  CAROUSEL_CARD_GAP,
  EventCarouselSection,
} from '@/components/events/EventCarouselSection';
import {
  FeaturedHeroSlider,
  PromoBannerCard,
} from '@/components/events/FeaturedHeroCard';
import { BrandHeader } from '@/components/ui/BrandHeader';
import {
  EmptyState,
  ErrorState,
  SkeletonCard,
} from '@/components/ui/StateViews';
import {
  CONCERT_CITIES,
  CONCERT_GENRES,
  getGenreSectionMeta,
  QUICK_FILTER_OPTIONS,
  type QuickFilterValue,
} from '@/constants/catalog';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { eventService } from '@/services/event.service';
import { useAuthStore } from '@/store/auth.store';
import { parseDecimal, type BackendEventListItem } from '@/types/event.types';

const PAGE_LIMIT = 20;
const MAX_FETCH_PAGES = 10;

function mergeUniqueEvents(
  items: BackendEventListItem[],
): BackendEventListItem[] {
  const map = new Map<string, BackendEventListItem>();
  for (const item of items) {
    if (item?.id) map.set(item.id, item);
  }
  return Array.from(map.values());
}

function renderQuickFilterIcon(value: QuickFilterValue, active: boolean) {
  const color = active ? Palette.bgPrimary : Palette.caramel;
  if (value === 'open') return <Flame size={13.5} color={color} />;
  if (value === 'soon') return <CalendarClock size={13.5} color={color} />;
  return <Sparkles size={13.5} color={color} />;
}

export default function HomeCatalogScreen() {
  const user = useAuthStore((s) => s.user);
  const authStatus = useAuthStore((s) => s.status);
  const { width: windowWidth } = useWindowDimensions();

  const carouselCardWidth = useMemo(
    () => Math.max(248, Math.min(Math.round(windowWidth * 0.76), 304)),
    [windowWidth],
  );

  const [events, setEvents] = useState<BackendEventListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [selectedCity, setSelectedCity] = useState<string>('Semua');
  const [selectedGenre, setSelectedGenre] = useState<string>('Semua');
  const [quickFilter, setQuickFilter] = useState<QuickFilterValue>('all');

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      setDebouncedSearch(searchInput.trim());
    }, 250);
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, [searchInput]);

  const fetchAllEvents = useCallback(
    async (mode: 'initial' | 'refresh') => {
      const reqId = ++requestIdRef.current;
      if (mode === 'initial') setLoading(true);
      if (mode === 'refresh') setRefreshing(true);
      setError(null);

      try {
        const collected: BackendEventListItem[] = [];
        let nextPage: number | null = 1;
        let fetchedPages = 0;

        while (nextPage !== null && fetchedPages < MAX_FETCH_PAGES) {
          const res = await eventService.getEvents({
            page: nextPage,
            limit: PAGE_LIMIT,
            status: 'PUBLISHED',
            search: debouncedSearch || undefined,
            city: selectedCity !== 'Semua' ? selectedCity : undefined,
            category: selectedGenre !== 'Semua' ? selectedGenre : undefined,
          });
          if (reqId !== requestIdRef.current) return;

          const pageItems = Array.isArray(res.data) ? res.data : [];
          collected.push(...pageItems);
          fetchedPages += 1;

          const candidateNext = res.pagination?.nextPage ?? null;
          if (!candidateNext || candidateNext <= nextPage || pageItems.length === 0) {
            nextPage = null;
          } else {
            nextPage = candidateNext;
          }
        }

        if (reqId !== requestIdRef.current) return;
        setEvents(mergeUniqueEvents(collected));
      } catch (err: unknown) {
        if (reqId !== requestIdRef.current) return;
        setError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat daftar konser dari server.',
        );
      } finally {
        if (reqId === requestIdRef.current) {
          setLoading(false);
          setRefreshing(false);
        }
      }
    },
    [debouncedSearch, selectedCity, selectedGenre],
  );

  useEffect(() => {
    fetchAllEvents('initial');
  }, [fetchAllEvents]);

  const displayedEvents = useMemo(() => {
    let list = [...events];
    if (quickFilter === 'open') {
      list = list.filter((e) => e.isSalesOpen !== false && !e.soldOut);
    } else if (quickFilter === 'soon') {
      list.sort(
        (a, b) =>
          (Date.parse(a.startTime) || Number.MAX_SAFE_INTEGER) -
          (Date.parse(b.startTime) || Number.MAX_SAFE_INTEGER),
      );
    }
    return list;
  }, [events, quickFilter]);

  const upcomingEvents = useMemo(() => {
    return [...displayedEvents].sort(
      (a, b) =>
        (Date.parse(a.startTime) || Number.MAX_SAFE_INTEGER) -
        (Date.parse(b.startTime) || Number.MAX_SAFE_INTEGER),
    );
  }, [displayedEvents]);

  const affordableEvents = useMemo(() => {
    return displayedEvents
      .filter((e) => e.lowestPrice != null && parseDecimal(e.lowestPrice) > 0)
      .sort(
        (a, b) => parseDecimal(a.lowestPrice) - parseDecimal(b.lowestPrice),
      );
  }, [displayedEvents]);

  const limitedSeatEvents = useMemo(() => {
    return displayedEvents
      .filter(
        (e) =>
          e.isSalesOpen !== false &&
          !e.soldOut &&
          typeof e.totalAvailable === 'number' &&
          e.totalAvailable > 0,
      )
      .sort((a, b) => (a.totalAvailable ?? 0) - (b.totalAvailable ?? 0));
  }, [displayedEvents]);

  const genreSections = useMemo(() => {
    const grouped = new Map<string, BackendEventListItem[]>();
    for (const ev of displayedEvents) {
      const key = ev.category?.trim() || 'Lainnya';
      const bucket = grouped.get(key);
      if (bucket) {
        bucket.push(ev);
      } else {
        grouped.set(key, [ev]);
      }
    }

    const ordered: Array<{ genre: string; items: BackendEventListItem[] }> = [];
    for (const genre of CONCERT_GENRES) {
      if (genre === 'Semua') continue;
      const items = grouped.get(genre);
      if (items && items.length > 0) {
        ordered.push({ genre, items });
        grouped.delete(genre);
      }
    }
    for (const [genre, items] of grouped.entries()) {
      if (items.length > 0) {
        ordered.push({ genre, items });
      }
    }
    return ordered;
  }, [displayedEvents]);

  const hasFacetFilter =
    Boolean(debouncedSearch) ||
    selectedCity !== 'Semua' ||
    selectedGenre !== 'Semua';

  const hasActiveFilter = hasFacetFilter || quickFilter !== 'all';

  const filteredTitle = useMemo(() => {
    if (debouncedSearch) return `Hasil "${debouncedSearch}"`;
    if (selectedGenre !== 'Semua' && selectedCity !== 'Semua') {
      return `${selectedGenre} · ${selectedCity}`;
    }
    if (selectedCity !== 'Semua') return `Konser di ${selectedCity}`;
    if (selectedGenre !== 'Semua') return selectedGenre;
    return 'Hasil Pencarian';
  }, [debouncedSearch, selectedCity, selectedGenre]);

  const resetFilters = () => {
    setSearchInput('');
    setDebouncedSearch('');
    setSelectedCity('Semua');
    setSelectedGenre('Semua');
    setQuickFilter('all');
  };

  const openDetail = useCallback((event: BackendEventListItem) => {
    router.push({ pathname: '/events/[id]', params: { id: event.id } });
  }, []);

  const openTickets = useCallback((event: BackendEventListItem) => {
    router.push({ pathname: '/events/[id]/tickets', params: { id: event.id } });
  }, []);

  const quickFilterStrip = (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={styles.bleedScroll}
      contentContainerStyle={styles.quickFilterRow}
    >
      {QUICK_FILTER_OPTIONS.map((opt) => {
        const active = quickFilter === opt.value;
        return (
          <Pressable
            key={opt.value}
            onPress={() => setQuickFilter(opt.value)}
            style={[styles.quickChip, active && styles.quickChipActive]}
          >
            {renderQuickFilterIcon(opt.value, active)}
            <Text
              style={[
                styles.quickChipText,
                active && styles.quickChipTextActive,
              ]}
            >
              {opt.label}
            </Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  const resetButton = hasActiveFilter ? (
    <Pressable onPress={resetFilters} style={styles.resetPill}>
      <SlidersHorizontal size={12.5} color={Palette.terracotta} />
      <Text style={styles.resetText}>Reset</Text>
    </Pressable>
  ) : null;

  const trimmedSearch = searchInput.trim();
  const isSearching = trimmedSearch.length > 0;
  const isSearchPending = isSearching && (loading || trimmedSearch !== debouncedSearch);

  const searchPlaceholder = useMemo(() => {
    if (selectedCity !== 'Semua' && selectedGenre !== 'Semua') {
      return `Cari ${selectedGenre} di ${selectedCity}...`;
    }
    if (selectedCity !== 'Semua') {
      return `Cari konser atau musisi di ${selectedCity}...`;
    }
    if (selectedGenre !== 'Semua') {
      return `Cari konser ${selectedGenre} atau musisi...`;
    }
    return 'Cari nama konser, musisi, atau venue...';
  }, [selectedCity, selectedGenre]);

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <BrandHeader
        userName={user?.name}
        isAuthenticated={authStatus === 'authenticated'}
        showSearch
        searchValue={searchInput}
        onChangeSearch={setSearchInput}
        searchPlaceholder={searchPlaceholder}
      />

      {isSearching ? (
        <FlatList
          data={isSearchPending ? [] : displayedEvents}
          keyExtractor={(item) => `search-${item.id}`}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.searchResultsContent}
          showsVerticalScrollIndicator={false}
          renderItem={({ item, index }) => (
            <Pressable
              onPress={() => {
                Keyboard.dismiss();
                openDetail(item);
              }}
              style={({ pressed }) => [
                styles.searchResultRow,
                index === 0 && styles.searchResultRowFirst,
                index === displayedEvents.length - 1 && styles.searchResultRowLast,
                pressed && styles.searchResultRowPressed,
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Buka tiket ${item.name}`}
            >
              <View style={styles.searchResultIcon}>
                <Ticket size={15} color={Palette.caramel} />
              </View>
              <Text style={styles.searchResultTitle} numberOfLines={2}>
                {item.name}
              </Text>
              <ChevronRight size={17} color={Palette.latte} />
            </Pressable>
          )}
          ListEmptyComponent={
            isSearchPending ? (
              <View style={styles.searchLoadingBox}>
                <ActivityIndicator size="small" color={Palette.caramel} />
                <Text style={styles.searchLoadingText}>Mencari tiket...</Text>
              </View>
            ) : error ? (
              <ErrorState
                message={error}
                onRetry={() => fetchAllEvents('initial')}
              />
            ) : (
              <EmptyState
                title="Tiket tidak ditemukan"
                description={`Tidak ada tiket yang cocok dengan "${trimmedSearch}".`}
                actionLabel="Hapus Pencarian"
                onAction={() => {
                  setSearchInput('');
                  setDebouncedSearch('');
                }}
              />
            )
          }
        />
      ) : (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => fetchAllEvents('refresh')}
              tintColor={Palette.caramel}
              colors={[Palette.caramel]}
            />
          }
        >
        {/* Editorial Hero Intro */}
        <View style={styles.heroIntro}>
          <Text style={{ fontSize: 10.5, fontWeight: "700", color: Palette.cocoa }}>KURASI KONSER RESMI INDONESIA</Text>
          <Text style={styles.heroTitle}>
            Temukan Pengalaman{' '}
            <Text style={styles.heroTitleAccent}>Konser Impianmu</Text>
          </Text>
          <Text style={styles.heroSub}>
            Pesan tiket konser resmi dengan transparansi kuota, pilihan kursi nyata, dan E-Ticket QR langsung di genggaman.
          </Text>
        </View>

        {/* Hero Featured Slider when no search/city/genre filter active */}
        {!hasFacetFilter && events.length > 0 ? (
          <FeaturedHeroSlider events={events} onSelectEvent={openDetail} />
        ) : null}

        {/* City & Genre Filter Panel */}
        <View style={styles.filterPanel}>
          {/* City Strip */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterGroupLabel}>KOTA</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {CONCERT_CITIES.map((city) => {
                const active = selectedCity === city;
                return (
                  <Pressable
                    key={city}
                    onPress={() => setSelectedCity(city)}
                    style={[styles.chipSoft, active && styles.chipCaramel]}
                  >
                    <Text
                      style={[
                        styles.chipSoftText,
                        active && styles.chipCaramelText,
                      ]}
                    >
                      {city}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          {/* Genre Quick Strip */}
          <View style={styles.filterGroup}>
            <Text style={styles.filterGroupLabel}>GENRE MUSIK</Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipRow}
            >
              {CONCERT_GENRES.map((genre) => {
                const active = selectedGenre === genre;
                return (
                  <Pressable
                    key={genre}
                    onPress={() => setSelectedGenre(genre)}
                    style={[styles.chipSoft, active && styles.chipActive]}
                  >
                    <Text
                      style={[
                        styles.chipSoftText,
                        active && styles.chipTextActive,
                      ]}
                    >
                      {genre}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>

        {/* Main Multi-Section Horizontal Catalog */}
        {loading ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.bleedScroll}
            contentContainerStyle={styles.skeletonTrack}
          >
            <View style={{ width: carouselCardWidth }}>
              <SkeletonCard />
            </View>
            <View style={{ width: carouselCardWidth }}>
              <SkeletonCard />
            </View>
          </ScrollView>
        ) : error ? (
          <ErrorState
            message={error}
            onRetry={() => fetchAllEvents('initial')}
          />
        ) : displayedEvents.length === 0 ? (
          <EmptyState
            title="Belum ada konser yang cocok"
            description={
              hasActiveFilter
                ? 'Coba ubah kata kunci pencarian, kota, atau genre untuk melihat konser lainnya.'
                : 'Belum ada konser yang dipublikasikan oleh backend saat ini.'
            }
            actionLabel={hasActiveFilter ? 'Reset Filter' : 'Muat Ulang'}
            onAction={
              hasActiveFilter ? resetFilters : () => fetchAllEvents('initial')
            }
          />
        ) : hasFacetFilter ? (
          <View style={styles.sectionsStack}>
            <EventCarouselSection
              sectionKey="filtered"
              kicker={
                selectedGenre !== 'Semua'
                  ? getGenreSectionMeta(selectedGenre).kicker
                  : selectedCity !== 'Semua'
                    ? 'EKSPLORASI KOTA'
                    : 'HASIL PENCARIAN'
              }
              title={filteredTitle}
              subtitle={
                selectedGenre !== 'Semua'
                  ? getGenreSectionMeta(selectedGenre).subtitle
                  : undefined
              }
              events={displayedEvents}
              cardWidth={carouselCardWidth}
              onSelectEvent={openDetail}
              onSelectTickets={openTickets}
              headerRight={resetButton}
              subHeader={quickFilterStrip}
            />

            {selectedGenre === 'Semua' && genreSections.length > 1
              ? genreSections.map(({ genre, items }) => {
                  const meta = getGenreSectionMeta(genre);
                  return (
                    <EventCarouselSection
                      key={`filtered-genre-${genre}`}
                      sectionKey={`filtered-genre-${genre}`}
                      kicker={meta.kicker}
                      title={genre}
                      subtitle={meta.subtitle}
                      events={items}
                      cardWidth={carouselCardWidth}
                      onSelectEvent={openDetail}
                      onSelectTickets={openTickets}
                    />
                  );
                })
              : null}
          </View>
        ) : (
          <View style={styles.sectionsStack}>
            {/* 1. Curated Top Picks (all events swipeable) */}
            <EventCarouselSection
              sectionKey="top-picks"
              kicker="REKOMENDASI KURASI"
              title="Pilihan Untukmu"
              subtitle="Geser untuk menjelajahi seluruh konser resmi"
              events={displayedEvents}
              cardWidth={carouselCardWidth}
              onSelectEvent={openDetail}
              onSelectTickets={openTickets}
              headerRight={resetButton}
              subHeader={quickFilterStrip}
            />

            {/* 2. Upcoming Schedule */}
            <EventCarouselSection
              sectionKey="upcoming"
              kicker="JADWAL TERDEKAT"
              title="Segera Berlangsung"
              subtitle="Konser yang paling dekat jadwal panggungnya"
              events={upcomingEvents}
              cardWidth={carouselCardWidth}
              onSelectEvent={openDetail}
              onSelectTickets={openTickets}
            />

            {/* 3. Budget-Friendly / Lowest Starting Price */}
            <EventCarouselSection
              sectionKey="affordable"
              kicker="PILIHAN HEMAT"
              title="Harga Mulai Terjangkau"
              subtitle="Diurutkan dari harga tiket terendah"
              events={affordableEvents}
              cardWidth={carouselCardWidth}
              onSelectEvent={openDetail}
              onSelectTickets={openTickets}
            />

            {/* 4. Limited Quota / High Demand */}
            <EventCarouselSection
              sectionKey="limited"
              kicker="PALING DIMINATI"
              title="Kuota Terbatas"
              subtitle="Segera amankan sebelum tiket habis"
              events={limitedSeatEvents}
              cardWidth={carouselCardWidth}
              onSelectEvent={openDetail}
              onSelectTickets={openTickets}
            />

            {/* 5. Dynamic Genre Sections */}
            {genreSections.map(({ genre, items }) => {
              const meta = getGenreSectionMeta(genre);
              return (
                <EventCarouselSection
                  key={`genre-${genre}`}
                  sectionKey={`genre-${genre}`}
                  kicker={meta.kicker}
                  title={genre}
                  subtitle={meta.subtitle}
                  events={items}
                  cardWidth={carouselCardWidth}
                  onSelectEvent={openDetail}
                  onSelectTickets={openTickets}
                />
              );
            })}
          </View>
        )}

        {!loading ? <PromoBannerCard /> : null}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: Palette.bgPrimary,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
    gap: 18,
  },
  heroIntro: {
    gap: 6,
  },
  heroTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 27,
    fontWeight: '800',
    color: Palette.espresso,
    lineHeight: 33,
    letterSpacing: -0.5,
  },
  heroTitleAccent: {
    color: Palette.terracotta,
  },
  heroSub: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.cocoa,
  },
  filterPanel: {
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: 14,
    gap: 12,
    ...Shadows.sm,
  },
  filterGroup: {
    gap: 6,
  },
  filterGroupLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.mocha,
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    paddingRight: 12,
  },
  chipActive: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
  },
  chipTextActive: {
    color: Palette.bgPrimary,
    fontWeight: '700',
  },
  chipSoft: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
  },
  chipSoftText: {
    fontSize: 12,
    fontWeight: '600',
    color: Palette.cocoa,
  },
  chipCaramel: {
    backgroundColor: Palette.caramel,
    borderColor: Palette.caramel,
  },
  chipCaramelText: {
    color: Palette.white,
    fontWeight: '700',
  },
  sectionsStack: {
    gap: 22,
  },
  bleedScroll: {
    marginHorizontal: -16,
  },
  quickFilterRow: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 2,
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    ...Shadows.sm,
  },
  quickChipActive: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
  },
  quickChipText: {
    fontSize: 12.5,
    fontWeight: '600',
    color: Palette.cocoa,
  },
  quickChipTextActive: {
    color: Palette.bgPrimary,
    fontWeight: '700',
  },
  resetPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
    backgroundColor: Palette.lowBg,
  },
  resetText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  skeletonTrack: {
    flexDirection: 'row',
    gap: CAROUSEL_CARD_GAP,
    paddingHorizontal: 16,
  },
  searchResultsContent: {
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 28,
  },
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: Palette.bgCard,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderLeftWidth: 1,
    borderRightWidth: 1,
    borderBottomWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  searchResultRowFirst: {
    borderTopWidth: 1,
    borderTopLeftRadius: Radii.md,
    borderTopRightRadius: Radii.md,
  },
  searchResultRowLast: {
    borderBottomLeftRadius: Radii.md,
    borderBottomRightRadius: Radii.md,
  },
  searchResultRowPressed: {
    backgroundColor: Palette.bgSecondary,
  },
  searchResultIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchResultTitle: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '700',
    color: Palette.espresso,
    lineHeight: 20,
  },
  searchLoadingBox: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    paddingVertical: 28,
  },
  searchLoadingText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.mocha,
  },
});
