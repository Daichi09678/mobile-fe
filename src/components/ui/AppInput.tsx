import { Eye, EyeOff } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  TextInputProps,
  View,
} from 'react-native';
import { Palette, Radii } from '@/constants/theme';

interface AppInputProps extends TextInputProps {
  label?: string;
  error?: string | null;
  helper?: string;
  isPassword?: boolean;
  leftIcon?: React.ReactNode;
}

export function AppInput({
  label,
  error,
  helper,
  isPassword = false,
  leftIcon,
  style,
  ...rest
}: AppInputProps) {
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(isPassword);

  return (
    <View style={styles.wrapper}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View
        style={[
          styles.inputBox,
          focused && styles.inputBoxFocused,
          Boolean(error) && styles.inputBoxError,
        ]}
      >
        {leftIcon ? <View style={styles.leftIcon}>{leftIcon}</View> : null}
        <TextInput
          {...rest}
          secureTextEntry={isPassword ? hidden : rest.secureTextEntry}
          placeholderTextColor={Palette.latte}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          style={[styles.input, style]}
        />
        {isPassword ? (
          <Pressable
            onPress={() => setHidden((prev) => !prev)}
            accessibilityLabel={hidden ? 'Tampilkan kata sandi' : 'Sembunyikan kata sandi'}
            style={styles.eyeButton}
          >
            {hidden ? (
              <Eye size={18} color={Palette.mocha} />
            ) : (
              <EyeOff size={18} color={Palette.mocha} />
            )}
          </Pressable>
        ) : null}
      </View>
      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helper ? (
        <Text style={styles.helperText}>{helper}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: 6,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.cocoa,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    borderRadius: Radii.sm + 2,
    backgroundColor: Palette.bgCard,
    paddingHorizontal: 14,
    gap: 10,
  },
  inputBoxFocused: {
    borderColor: Palette.caramel,
  },
  inputBoxError: {
    borderColor: Palette.terracotta,
  },
  leftIcon: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: Palette.espresso,
    paddingVertical: 10,
  },
  eyeButton: {
    padding: 6,
  },
  errorText: {
    fontSize: 12,
    color: Palette.terracotta,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
    color: Palette.mocha,
  },
});
