import { router } from 'expo-router';
import { ArrowLeft, KeyRound, Mail } from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { authService } from '@/services/auth.service';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const trimmed = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setError('Masukkan alamat email terdaftar yang valid.');
      return;
    }
    setError(null);
    setLoading(true);
    try {
      await authService.forgotPassword(trimmed);
      router.push({
        pathname: '/(auth)/reset-password',
        params: { email: trimmed },
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengirim kode pemulihan kata sandi.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Pressable onPress={() => router.back()} style={styles.backBtn}>
            <ArrowLeft size={20} color={Palette.espresso} />
            <Text style={styles.backText}>Kembali</Text>
          </Pressable>

          <View style={styles.iconCircle}>
            <KeyRound size={26} color={Palette.caramel} />
          </View>
          <Text style={styles.title}>Lupa Kata Sandi</Text>
          <Text style={styles.subtitle}>
            Masukkan email akun Anda. Kami akan mengirimkan kode OTP 6 digit untuk mengatur ulang kata sandi.
          </Text>

          <View style={styles.card}>
            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <AppInput
              label="Email Terdaftar"
              value={email}
              onChangeText={setEmail}
              placeholder="nama@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              leftIcon={<Mail size={17} color={Palette.caramel} />}
            />

            <AppButton
              title="Kirim Kode OTP Reset"
              onPress={handleSubmit}
              loading={loading}
              fullWidth
              size="lg"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  flex: { flex: 1 },
  scroll: { padding: 20, gap: 14 },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 6,
  },
  backText: { fontSize: 14, fontWeight: '600', color: Palette.espresso },
  iconCircle: {
    width: 56,
    height: 56,
    borderRadius: 16,
    backgroundColor: Palette.bgSecondary,
    borderWidth: 1,
    borderColor: Palette.borderSubtle,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 26,
    fontWeight: '800',
    color: Palette.espresso,
  },
  subtitle: { fontSize: 14, lineHeight: 21, color: Palette.mocha },
  card: {
    marginTop: 8,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 20,
    gap: 16,
    ...Shadows.md,
  },
  errorBanner: {
    backgroundColor: Palette.lowBg,
    borderRadius: Radii.sm,
    padding: 12,
  },
  errorText: { fontSize: 13, color: Palette.terracotta, fontWeight: '600' },
});
