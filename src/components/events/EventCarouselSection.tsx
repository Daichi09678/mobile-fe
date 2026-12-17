import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  View,
  type ListRenderItemInfo,
} from 'react-native';
import { EventCard } from '@/components/events/EventCard';
import { Fonts, Palette } from '@/constants/theme';
import type { BackendEventListItem } from '@/types/event.types';

export const CAROUSEL_CARD_GAP = 12;

function CarouselSeparator() {
  return <View style={styles.separator} />;
}

interface EventCarouselSectionProps {
  kicker: string;
  title: string;
  subtitle?: string;
  events: BackendEventListItem[];
  cardWidth: number;
  onSelectEvent: (event: BackendEventListItem) => void;
  onSelectTickets: (event: BackendEventListItem) => void;
  headerRight?: React.ReactNode;
  subHeader?: React.ReactNode;
  sectionKey: string;
}

export function EventCarouselSection({
  kicker,
  title,
  subtitle,
  events,
  cardWidth,
  onSelectEvent,
  onSelectTickets,
  headerRight,
  subHeader,
  sectionKey,
}: EventCarouselSectionProps) {
  if (events.length === 0) return null;

  const snapInterval = cardWidth + CAROUSEL_CARD_GAP;

  const renderItem = ({ item }: ListRenderItemInfo<BackendEventListItem>) => (
    <EventCard
      event={item}
      variant="carousel"
      cardWidth={cardWidth}
      onPress={() => onSelectEvent(item)}
      onSelectTickets={() => onSelectTickets(item)}
    />
  );

  return (
    <View style={styles.section}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Text style={styles.kicker} numberOfLines={1}>
            {kicker}
          </Text>
          <Text style={styles.title} numberOfLines={1}>
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>

        <View style={styles.headerRight}>
          {headerRight}
          <View style={{ paddingHorizontal: 10, paddingVertical: 5, borderRadius: 9999, backgroundColor: Palette.bgSecondary }}>
            <Text style={{ fontSize: 11.5, fontWeight: '700', color: Palette.cocoa }}>{events.length} konser</Text>
          </View>
        </View>
      </View>

      {subHeader}

      <FlatList
        horizontal
        data={events}
        keyExtractor={(item) => `${sectionKey}-${item.id}`}
        renderItem={renderItem}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={snapInterval}
        snapToAlignment="start"
        style={styles.bleedList}
        contentContainerStyle={styles.track}
        ItemSeparatorComponent={CarouselSeparator}
        initialNumToRender={4}
        maxToRenderPerBatch={5}
        windowSize={5}
        nestedScrollEnabled
      />
    </View>
  );
}

const styles = StyleSheet.create({
  section: {
    gap: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flex: 1,
    minWidth: 0,
  },
  kicker: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.9,
    color: Palette.caramel,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 20,
    fontWeight: '800',
    color: Palette.espresso,
    marginTop: 1,
  },
  subtitle: {
    fontSize: 12,
    color: Palette.mocha,
    marginTop: 2,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  bleedList: {
    marginHorizontal: -16,
  },
  track: {
    paddingHorizontal: 16,
    paddingTop: 4,
    paddingBottom: 10,
  },
  separator: {
    width: CAROUSEL_CARD_GAP,
  },
});
