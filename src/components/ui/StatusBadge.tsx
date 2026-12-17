import React from 'react';
import { StyleSheet, Text, View, ViewStyle } from 'react-native';
import { Palette, Radii } from '@/constants/theme';

export type BadgeTone = 'available' | 'low' | 'vip' | 'neutral' | 'dark' | 'danger';

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  style?: ViewStyle;
}

export function StatusBadge({
  label,
  tone = 'available',
  style,
}: StatusBadgeProps) {
  return (
    <View style={[styles.badge, styles[`bg_${tone}`], style]}>
      <Text style={[styles.text, styles[`text_${tone}`]]}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.25,
  },
  bg_available: {
    backgroundColor: Palette.sageBg,
  },
  text_available: {
    color: Palette.sage,
  },
  bg_low: {
    backgroundColor: Palette.lowBg,
  },
  text_low: {
    color: Palette.lowText,
  },
  bg_vip: {
    backgroundColor: Palette.vipBg,
  },
  text_vip: {
    color: Palette.vipText,
  },
  bg_neutral: {
    backgroundColor: Palette.bgSecondary,
  },
  text_neutral: {
    color: Palette.cocoa,
  },
  bg_dark: {
    backgroundColor: Palette.espresso,
  },
  text_dark: {
    color: Palette.gold,
  },
  bg_danger: {
    backgroundColor: Palette.dangerBg,
  },
  text_danger: {
    color: Palette.danger,
  },
});
