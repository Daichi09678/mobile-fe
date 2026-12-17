import { Image } from 'expo-image';
import { router } from 'expo-router';
import { Search, Ticket, User, X } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';

const LOGO_ASSET = require('@/assets/images/Logo.png');

interface BrandHeaderProps {
  userName?: string | null;
  activeTicketCount?: number;
  isAuthenticated?: boolean;
  showSearch?: boolean;
  searchValue?: string;
  onChangeSearch?: (value: string) => void;
  searchPlaceholder?: string;
}

export function BrandHeader({
  userName,
  activeTicketCount = 0,
  isAuthenticated = false,
  showSearch = false,
  searchValue = '',
  onChangeSearch,
  searchPlaceholder = 'Cari konser, musisi, venue, atau kota...',
}: BrandHeaderProps) {
  const initial = userName?.trim()?.[0]?.toUpperCase() || 'U';

  return (
    <View style={styles.header}>
      <View style={styles.topRow}>
        <View style={styles.brandRow}>
          <View style={styles.brandMark}>
            <Image
              source={LOGO_ASSET}
              style={styles.logo}
              contentFit="contain"
            />
          </View>
          <View>
            <Text style={styles.brandTitle}>Concert-Go</Text>
            <Text style={styles.brandSub}>KURASI KONSER RESMI</Text>
          </View>
        </View>

        <View style={styles.actions}>
          {isAuthenticated ? (
            <>
              <Pressable
                onPress={() => router.push('/(tabs)/tickets')}
                style={styles.ticketPill}
                accessibilityLabel="Tiket Saya"
              >
                <Ticket size={15} color={Palette.espresso} />
                {activeTicketCount > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{activeTicketCount}</Text>
                  </View>
                ) : null}
              </Pressable>
              <Pressable
                onPress={() => router.push('/(tabs)/profile')}
                style={styles.avatarButton}
                accessibilityLabel="Profil Saya"
              >
                <Text style={styles.avatarText}>{initial}</Text>
              </Pressable>
            </>
          ) : (
            <Pressable
              onPress={() => router.push('/(auth)/login')}
              style={styles.loginPill}
              accessibilityLabel="Masuk atau Daftar"
            >
              <User size={14} color={Palette.bgPrimary} />
              <Text style={styles.loginText}>Masuk</Text>
            </Pressable>
          )}
        </View>
      </View>

      {showSearch && onChangeSearch ? (
        <View style={styles.searchBar}>
          <Search size={16.5} color={Palette.caramel} />
          <TextInput
            value={searchValue}
            onChangeText={onChangeSearch}
            placeholder={searchPlaceholder}
            placeholderTextColor={Palette.latte}
            style={styles.searchInput}
            returnKeyType="search"
            autoCorrect={false}
            clearButtonMode="never"
            accessibilityLabel={searchPlaceholder}
          />
          {searchValue.length > 0 ? (
            <Pressable
              onPress={() => onChangeSearch('')}
              style={styles.clearBtn}
              hitSlop={8}
              accessibilityLabel="Hapus pencarian"
            >
              <X size={15} color={Palette.mocha} />
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 16,
    paddingTop: 10,
    paddingBottom: 12,
    gap: 10,
    backgroundColor: Palette.bgPrimary,
    borderBottomWidth: 1,
    borderBottomColor: Palette.borderSubtle,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandMark: {
    width: 38,
    height: 38,
    borderRadius: 11,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
    ...Shadows.sm,
  },
  logo: {
    width: '100%',
    height: '100%',
  },
  brandTitle: {
    fontFamily: Fonts?.serif,
    fontSize: 17.5,
    fontWeight: '700',
    color: Palette.espresso,
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 9,
    fontWeight: '700',
    color: Palette.mocha,
    letterSpacing: 0.9,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  ticketPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    height: 36,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  badge: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: Palette.caramel,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: Palette.white,
  },
  avatarButton: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: Palette.espresso,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.gold,
  },
  loginPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    height: 36,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Palette.espresso,
  },
  loginText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.bgPrimary,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 9,
    minHeight: 44,
    paddingHorizontal: 14,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgCard,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    ...Shadows.sm,
  },
  searchInput: {
    flex: 1,
    fontSize: 13.5,
    color: Palette.espresso,
    paddingVertical: 8,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: Palette.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
