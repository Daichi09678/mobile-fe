import * as Haptics from 'expo-haptics';
import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuthBackgroundWatermark } from '@/components/auth/AuthHeroBanner';
import { AppButton } from '@/components/ui/AppButton';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { authService } from '@/services/auth.service';
import { useAuthStore } from '@/store/auth.store';

const OTP_LENGTH = 6;
const OTP_SLOTS = [0, 1, 2, 3, 4, 5] as const;

export default function VerifyOtpScreen() {
  const params = useLocalSearchParams<{ email?: string; redirect?: string }>();
  const email = params.email ?? '';
  const verifyOtp = useAuthStore((s) => s.verifyOtp);
  const consumePostAuthRedirect = useAuthStore((s) => s.consumePostAuthRedirect);

  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);
  const [otp, setOtp] = useState('');
  const [focused, setFocused] = useState(true);
  const [cooldown, setCooldown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleOtpChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, OTP_LENGTH);
    if (clean.length > otp.length && Platform.OS !== 'web') {
      Haptics.selectionAsync().catch(() => {});
    }
    setOtp(clean);
    if (error) setError(null);
  };

  const handleVerify = async () => {
    const cleanOtp = otp.replace(/\D/g, '');
    if (!email) {
      setError('Email tidak ditemukan. Kembali ke pendaftaran.');
      return;
    }
    if (cleanOtp.length !== OTP_LENGTH) {
      setError('Masukkan 6 digit kode verifikasi.');
      inputRef.current?.focus();
      return;
    }

    setError(null);
    setNotice(null);
    setLoading(true);
    try {
      await verifyOtp(email, cleanOtp);
      if (Platform.OS !== 'web') {
        Haptics.notificationAsync(
          Haptics.NotificationFeedbackType.Success,
        ).catch(() => {});
      }
      const redirect = params.redirect || consumePostAuthRedirect();
      if (redirect) {
        router.replace(redirect as never);
      } else {
        router.replace('/(tabs)');
      }
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Kode OTP tidak valid atau sudah kedaluwarsa.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resending) return;
    setError(null);
    setNotice(null);
    setResending(true);
    try {
      await authService.resendOtp(email);
      setCooldown(60);
      setNotice('Kode baru telah dikirim ke email Anda.');
    } catch (err: unknown) {
      setError(
        err instanceof Error ? err.message : 'Gagal mengirim ulang kode.',
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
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
          <Pressable
            onPress={() => router.back()}
            style={styles.backBtn}
            accessibilityLabel="Kembali"
          >
            <ArrowLeft size={20} color={Palette.espresso} />
            <Text style={styles.backText}>Kembali</Text>
          </Pressable>

          {/* Clean Minimal Header */}
          <View style={styles.header}>
            <Text style={styles.title}>Verifikasi Email</Text>
            <Text style={styles.subtitle}>
              Masukkan 6 digit kode yang kami kirim ke{' '}
              <Text style={styles.emailText}>{email || 'email Anda'}</Text>
            </Text>
          </View>

          {/* Clean Single Card */}
          <View style={styles.card}>
            {error ? (
              <Text style={styles.errorText}>{error}</Text>
            ) : notice ? (
              <Text style={styles.noticeText}>{notice}</Text>
            ) : null}

            <Pressable
              onPress={() => inputRef.current?.focus()}
              style={styles.otpRow}
              accessibilityLabel="Masukkan 6 digit kode OTP"
            >
              {OTP_SLOTS.map((idx) => {
                const digit = otp[idx] ?? '';
                const isActive =
                  focused &&
                  (idx === otp.length ||
                    (otp.length === OTP_LENGTH && idx === OTP_LENGTH - 1));
                return (
                  <View
                    key={idx}
                    style={[
                      styles.otpBox,
                      Boolean(digit) && styles.otpBoxFilled,
                      isActive && styles.otpBoxActive,
                    ]}
                  >
                    <Text style={styles.otpDigit}>{digit}</Text>
                  </View>
                );
              })}

              <TextInput
                ref={inputRef}
                value={otp}
                onChangeText={handleOtpChange}
                onFocus={() => setFocused(true)}
                onBlur={() => setFocused(false)}
                keyboardType="number-pad"
                textContentType="oneTimeCode"
                autoComplete="sms-otp"
                maxLength={OTP_LENGTH}
                autoFocus
                caretHidden
                style={styles.hiddenInput}
              />
            </Pressable>

            <AppButton
              title="Verifikasi"
              onPress={handleVerify}
              loading={loading}
              disabled={otp.length !== OTP_LENGTH}
              fullWidth
              size="lg"
            />

            <View style={styles.resendRow}>
              <Text style={styles.resendHint}>Belum dapat kode? </Text>
              <Pressable
                onPress={handleResend}
                disabled={cooldown > 0 || resending}
              >
                <Text
                  style={[
                    styles.resendLink,
                    (cooldown > 0 || resending) && styles.resendDisabled,
                  ]}
                >
                  {cooldown > 0
                    ? `Kirim ulang (${cooldown}s)`
                    : resending
                      ? 'Mengirim...'
                      : 'Kirim ulang'}
                </Text>
              </Pressable>
            </View>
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
    padding: 22,
    paddingBottom: 96,
    gap: 24,
  },
  backBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    paddingVertical: 4,
  },
  backText: { fontSize: 14, fontWeight: '600', color: Palette.espresso },
  header: {
    gap: 8,
    marginTop: 8,
  },
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 28,
    fontWeight: '800',
    color: Palette.espresso,
    letterSpacing: -0.4,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.mocha,
  },
  emailText: {
    color: Palette.espresso,
    fontWeight: '700',
  },
  card: {
    zIndex: 2,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 20,
    gap: 20,
    ...Shadows.sm,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.terracotta,
    textAlign: 'center',
  },
  noticeText: {
    fontSize: 13,
    fontWeight: '600',
    color: Palette.sage,
    textAlign: 'center',
  },
  otpRow: {
    position: 'relative',
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  otpBox: {
    flex: 1,
    height: 54,
    borderRadius: Radii.sm + 2,
    borderWidth: 1.5,
    borderColor: Palette.bgMuted,
    backgroundColor: Palette.bgPrimary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: {
    borderColor: Palette.espresso,
    backgroundColor: Palette.bgCard,
  },
  otpBoxActive: {
    borderColor: Palette.caramel,
  },
  otpDigit: {
    fontFamily: Fonts?.mono,
    fontSize: 22,
    fontWeight: '800',
    color: Palette.espresso,
  },
  hiddenInput: {
    position: 'absolute',
    opacity: 0.01,
    width: '100%',
    height: '100%',
  },
  resendRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  resendHint: {
    fontSize: 13,
    color: Palette.mocha,
  },
  resendLink: {
    fontSize: 13,
    fontWeight: '700',
    color: Palette.terracotta,
  },
  resendDisabled: {
    color: Palette.latte,
  },
});
