import { router, useLocalSearchParams } from 'expo-router';
import { Lock, Mail } from 'lucide-react-native';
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
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { Palette, Radii, Shadows } from '@/constants/theme';
import { useAuthStore } from '@/store/auth.store';

export default function LoginScreen() {
  const params = useLocalSearchParams<{ redirect?: string; email?: string }>();
  const login = useAuthStore((s) => s.login);
  const loginWithGoogle = useAuthStore((s) => s.loginWithGoogle);
  const consumePostAuthRedirect = useAuthStore((s) => s.consumePostAuthRedirect);

  const [email, setEmail] = useState(params.email ?? '');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const finishAuthNavigation = () => {
    const redirect = params.redirect || consumePostAuthRedirect();
    if (redirect) {
      router.replace(redirect as never);
    } else {
      router.replace('/(tabs)');
    }
  };

  const handleSubmit = async () => {
    const trimmedEmail = email.trim().toLowerCase();
    if (!trimmedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Masukkan alamat email yang valid.');
      return;
    }
    if (!password) {
      setError('Kata sandi wajib diisi.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await login({ email: trimmedEmail, password });
      finishAuthNavigation();
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk. Periksa kembali email dan kata sandi Anda.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    setError(null);
    setGoogleLoading(true);
    try {
      const user = await loginWithGoogle();
      if (user) {
        finishAuthNavigation();
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.',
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
            title="Masuk ke Akun Anda"
            subtitle="Pesan tiket konser resmi, pantau riwayat transaksi, dan simpan E-Ticket QR dalam satu tempat."
            onBack={() =>
              router.canGoBack() ? router.back() : router.replace('/(tabs)')
            }
          />

          {/* Solid Opaque Form Card (watermark never bleeds into the form) */}
          <View style={styles.card}>
            <View style={styles.authTabs}>
              <View style={[styles.authTab, styles.authTabActive]}>
                <Text style={styles.authTabTextActive}>Masuk</Text>
              </View>
              <Pressable
                onPress={() =>
                  router.replace({
                    pathname: '/(auth)/register',
                    params: params.redirect ? { redirect: params.redirect } : {},
                  })
                }
                style={styles.authTab}
              >
                <Text style={styles.authTabText}>Daftar Akun</Text>
              </Pressable>
            </View>

            {error ? (
              <View style={styles.errorBanner}>
                <Text style={styles.errorBannerText}>{error}</Text>
              </View>
            ) : null}

            <View style={styles.fields}>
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
                placeholder="Masukkan kata sandi"
                isPassword
                autoComplete="password"
                leftIcon={<Lock size={17} color={Palette.caramel} />}
              />
            </View>

            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotText}>Lupa kata sandi?</Text>
            </Pressable>

            <AppButton
              title="Masuk Sekarang"
              onPress={handleSubmit}
              loading={loading}
              disabled={googleLoading}
              fullWidth
              size="lg"
            />

            <GoogleAuthButton
              label="Masuk dengan Google"
              loading={googleLoading}
              disabled={loading}
              onPress={handleGoogleLogin}
            />
          </View>

          <View style={styles.footerRow}>
            <Text style={styles.footerText}>Belum punya akun Concert-Go?</Text>
            <Pressable
              onPress={() =>
                router.replace({
                  pathname: '/(auth)/register',
                  params: params.redirect ? { redirect: params.redirect } : {},
                })
              }
            >
              <Text style={styles.footerLink}>Daftar di sini</Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary, overflow: 'hidden' },
  flex: { flex: 1, zIndex: 1 },
  scroll: {
    flexGrow: 1,
    padding: 20,
    paddingBottom: 96,
    gap: 18,
  },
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
  authTabActive: {
    backgroundColor: Palette.espresso,
  },
  authTabText: {
    fontSize: 13.5,
    fontWeight: '600',
    color: Palette.mocha,
  },
  authTabTextActive: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Palette.bgPrimary,
  },
  errorBanner: {
    backgroundColor: Palette.lowBg,
    borderColor: 'rgba(154, 85, 48, 0.3)',
    borderWidth: 1,
    borderRadius: Radii.sm,
    padding: 12,
  },
  errorBannerText: {
    fontSize: 13,
    color: Palette.terracotta,
    fontWeight: '600',
    lineHeight: 19,
  },
  fields: { gap: 14 },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: 4,
  },
  forgotText: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 6,
  },
  footerText: { fontSize: 13.5, color: Palette.mocha },
  footerLink: {
    fontSize: 13.5,
    fontWeight: '700',
    color: Palette.espresso,
    textDecorationLine: 'underline',
  },
});
