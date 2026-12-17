import * as Haptics from 'expo-haptics';
import React from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  ViewStyle,
} from 'react-native';
import { Palette, Radii, Shadows } from '@/constants/theme';

export type ButtonVariant = 'primary' | 'secondary' | 'caramel' | 'ghost' | 'danger';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface AppButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  icon?: React.ReactNode;
  style?: ViewStyle;
}

export function AppButton({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  disabled = false,
  loading = false,
  fullWidth = false,
  icon,
  style,
}: AppButtonProps) {
  const isDisabled = disabled || loading;

  const handlePress = () => {
    if (isDisabled) return;
    if (Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    onPress();
  };

  const spinnerColor =
    variant === 'primary' || variant === 'caramel'
      ? Palette.bgPrimary
      : variant === 'danger'
        ? Palette.terracotta
        : Palette.espresso;

  return (
    <Pressable
      onPress={handlePress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        styles[`size_${size}`],
        styles[`variant_${variant}`],
        fullWidth && styles.fullWidth,
        pressed && !isDisabled && styles.pressed,
        isDisabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={spinnerColor} />
      ) : (
        <>
          {icon}
          <Text style={[styles.textBase, styles[`text_${variant}`], styles[`textSize_${size}`]]}>
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    minHeight: 44,
  },
  fullWidth: {
    width: '100%',
  },
  size_sm: {
    minHeight: 38,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  size_md: {
    minHeight: 46,
    paddingHorizontal: 20,
    paddingVertical: 11,
  },
  size_lg: {
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 14,
  },
  variant_primary: {
    backgroundColor: Palette.espresso,
    borderColor: Palette.espresso,
    ...Shadows.sm,
  },
  variant_caramel: {
    backgroundColor: Palette.caramel,
    borderColor: Palette.caramel,
    ...Shadows.sm,
  },
  variant_secondary: {
    backgroundColor: Palette.bgSecondary,
    borderColor: Palette.borderStrong,
  },
  variant_ghost: {
    backgroundColor: 'transparent',
    borderColor: Palette.borderSubtle,
  },
  variant_danger: {
    backgroundColor: 'rgba(154, 85, 48, 0.12)',
    borderColor: 'rgba(154, 85, 48, 0.32)',
  },
  pressed: {
    opacity: 0.88,
    transform: [{ scale: 0.985 }],
  },
  disabled: {
    opacity: 0.48,
  },
  textBase: {
    fontWeight: '700',
    letterSpacing: 0.1,
  },
  textSize_sm: {
    fontSize: 13,
  },
  textSize_md: {
    fontSize: 14,
  },
  textSize_lg: {
    fontSize: 15,
  },
  text_primary: {
    color: Palette.bgPrimary,
  },
  text_caramel: {
    color: Palette.white,
  },
  text_secondary: {
    color: Palette.espresso,
  },
  text_ghost: {
    color: Palette.espresso,
  },
  text_danger: {
    color: Palette.terracotta,
  },
});
