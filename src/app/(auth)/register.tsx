import { router, useLocalSearchParams } from 'expo-router';
import { Lock, Mail, User } from 'lucide-react-native';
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
import {
  AuthBackgroundWatermark,
  AuthHeroBanner,
} from '@/components/auth/AuthHeroBanner';
import { GoogleAuthButton } from '@/components/auth/GoogleAuthButton';
import { PasswordChecklist } from '@/components/auth/PasswordChecklist';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { Palette, Radii, Shadows } from '@/constants/theme';
import { useAuthStore } from '@/store/auth.store';
import {
  isValidEmailWithTld,
  validatePasswordError,
} from '@/utils/password';

export default function RegisterScreen() {
  const params = useLocalSearchParams<{ redirect?: string }>();
  const register = useAuthStore((s) => s.register);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const consumePostAuthRedirect = useAuthStore((s) => s.consumePostAuthRedirect);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const handleSubmit = async () => {
    const trimmedName = name.trim();
    const trimmedEmail = email.trim().toLowerCase();

    if (trimmedName.length < 2) {
      setError('Nama lengkap minimal 2 karakter.');
      return;
    }
    if (!isValidEmailWithTld(trimmedEmail)) {
      setError('Masukkan alamat email yang valid (contoh: nama@gmail.com).');
      return;
    }
    const passwordErr = validatePasswordError(password);
    if (passwordErr) {
      setError(passwordErr);
      return;
    }
    if (password !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await register({
        name: trimmedName,
        email: trimmedEmail,
        password,
      });
      router.push({
        pathname: '/(auth)/verify-otp',
        params: {
          email: trimmedEmail,
          ...(params.redirect ? { redirect: params.redirect } : {}),
        },
      });
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Pendaftaran gagal. Silakan coba beberapa saat lagi.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleRegister = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      if (user) {
        const redirect = params.redirect || consumePostAuthRedirect();
        if (redirect) {
          router.replace(redirect as never);
        } else {
          router.replace('/(tabs)');
        }
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mendaftar dengan Google. Silakan coba lagi.',
      );
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Transparent Logo Watermark anchored at bottom-left screen background */}
      <AuthBackgroundWatermark />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <AuthHeroBanner
            title="Buat Akun Baru"
            subtitle="Daftar gratis untuk menikmati pemesanan tiket resmi dan dompet E-Ticket QR Concert-Go."
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)')
            }
          />

          {/* Solid Opaque Registration Card */}
          <View style={styles.card}>
            <View style={styles.authTabs}>
              <Pressable
                onPress={() =>
                  router.replace({
                    pathname: '/(auth)/login',
                    params: params.redirect ? { redirect: params.redirect } : {},
                  })
                }
                style={styles.authTab}
              >
                <Text style={styles.authTabText}>Masuk</Text>
              </Pressable>
              <View style={[styles.authTab, styles.authTabActive]}>
                <Text style={styles.authTabTextActive}>Daftar Akun</Text>
              </View>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fields}>
              <AppInput
                label="Nama Lengkap"
                value={name}
                onChangeText={setName}
                placeholder="Contoh: Amane Pratama"
                autoCapitalize="words"
                leftIcon={<User size={17} color={Palette.caramel} />}
              />

              <AppInput
                label="Email"
                value={email}
                onChangeText={setEmail}
                placeholder="nama@email.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                leftIcon={<Mail size={17} color={Palette.caramel} />}
              />

              <AppInput
                label="Kata Sandi"
                value={password}
                onChangeText={setPassword}
                placeholder="Contoh: Konser2026!"
                isPassword
                leftIcon={<Lock size={17} color={Palette.caramel} />}
              />

              <AppInput
                label="Konfirmasi Kata Sandi"
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Ulangi kata sandi"
                isPassword
                leftIcon={<Lock size={17} color={Palette.caramel} />}
              />

              <PasswordChecklist
                password={password}
                confirmPassword={confirmPassword}
              />
            </View>

            <AppButton
              title="Daftar & Kirim Kode OTP"
              onPress={handleSubmit}
              loading={loading}
              disabled={googleLoading}
              fullWidth
              size="lg"
            />

            <GoogleAuthButton
              label="Daftar dengan Google"
              loading={googleLoading}
              disabled={loading}
              onPress={handleGoogleRegister}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary, overflow: 'hidden' },
  flex: { flex: 1, zIndex: 1 },
  scroll: { flexGrow: 1, padding: 20, paddingBottom: 96, gap: 18 },
  card: {
    zIndex: 2,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 20,
    gap: 16,
    ...Shadows.md,
  },
  authTabs: {
    flexDirection: 'row',
    backgroundColor: Palette.bgSecondary,
    borderRadius: Radii.pill,
    padding: 4,
  },
  authTab: {
    flex: 1,
    minHeight: 40,
    borderRadius: Radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  authTabActive: { backgroundColor: Palette.espresso },
  authTabText: { fontSize: 13.5, fontWeight: '600', color: Palette.mocha },
  authTabTextActive: { fontSize: 13.5, fontWeight: '700', color: Palette.bgPrimary },
  errorBanner: {
    backgroundColor: Palette.lowBg,
    borderColor: 'rgba(154, 85, 48, 0.3)',
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: 12,
  },
  errorBannerText: { fontSize: 13, color: Palette.terracotta, fontWeight: '600' },
  fields: { gap: 14 },
});
