import { Image } from 'expo-image';
import { ArrowLeft } from 'lucide-react-native';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Fonts, Palette, Radii } from '@/constants/theme';

const LOGO_ASSET = require('@/assets/images/Logo.png');

/**
 * Watermark logo Concert-Go transparan di pojok kiri bawah latar layar (zIndex: 0).
 * Karena kartu form menggunakan latar solid (#FFFDF9) di zIndex lebih tinggi,
 * logo hanya terlihat di area background belakang dan tidak tembus ke dalam form.
 */
export function AuthBackgroundWatermark() {
  return (
    <View style={styles.watermarkContainer} pointerEvents="none">
      <Image
        source={LOGO_ASSET}
        style={styles.watermarkLogo}
        contentFit="contain"
      />
    </View>
  );
}

interface AuthHeroBannerProps {
  kicker?: string;
  title: string;
  subtitle: string;
  onBack: () => void;
}

export function AuthHeroBanner({
  kicker = 'CONCERT-GO PELANGGAN',
  title,
  subtitle,
  onBack,
}: AuthHeroBannerProps) {
  return (
    <View style={styles.heroHeader}>
      <Pressable
        onPress={onBack}
        style={styles.backBtn}
        accessibilityLabel="Kembali"
      >
        <ArrowLeft size={19} color={Palette.espresso} />
        <Text style={styles.backText}>Kembali</Text>
      </Pressable>

      <View style={styles.kickerPill}>
        <View style={styles.kickerLine} />
        <Text style={styles.kickerText}>{kicker}</Text>
      </View>

      <Text style={styles.title}>{title}</Text>
      <Text style={styles.subtitle}>{subtitle}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  watermarkContainer: {
    position: 'absolute',
    left: -38,
    bottom: -26,
    width: 260,
    height: 260,
    zIndex: 0,
    opacity: 0.14,
    justifyContent: 'flex-end',
    alignItems: 'flex-start',
  },
  watermarkLogo: {
    width: 250,
    height: 250,
    transform: [{ rotate: '-18deg' }],
  },
  heroHeader: {
    gap: 10,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
    marginBottom: 2,
  },
  backText: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Palette.espresso,
  },
  kickerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    alignSelf: 'flex-start',
    paddingVertical: 5,
    paddingHorizontal: 11,
    borderRadius: Radii.pill,
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
  },
  kickerLine: {
    width: 14,
    height: 2,
    backgroundColor: Palette.caramel,
  },
  kickerText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.8,
    color: Palette.cocoa,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 27,
    fontWeight: '800',
    color: Palette.espresso,
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13.5,
    lineHeight: 20,
    color: Palette.mocha,
  },
});
