import { router, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, CheckCircle2, Lock, ShieldCheck } from 'lucide-react-native';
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
import { PasswordChecklist } from '@/components/auth/PasswordChecklist';
import { AppButton } from '@/components/ui/AppButton';
import { AppInput } from '@/components/ui/AppInput';
import { Fonts, Palette, Radii, Shadows } from '@/constants/theme';
import { authService } from '@/services/auth.service';
import { validatePasswordError } from '@/utils/password';

export default function ResetPasswordScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const email = params.email ?? '';

  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async () => {
    const cleanOtp = otp.replace(/\D/g, '');
    if (cleanOtp.length !== 6) {
      setError('Masukkan 6 digit kode OTP.');
      return;
    }
    const passwordErr = validatePasswordError(newPassword);
    if (passwordErr) {
      setError(passwordErr);
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setError(null);
    setLoading(true);
    try {
      await authService.resetPassword(email, cleanOtp, newPassword);
      setDone(true);
    } catch (err: unknown) {
      setError(
        err instanceof Error
          ? err.message
          : 'Gagal mengatur ulang kata sandi. Periksa kembali kode OTP Anda.',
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

          {done ? (
            <View style={styles.successCard}>
              <CheckCircle2 size={46} color={Palette.sage} />
              <Text style={styles.title}>Kata Sandi Diperbarui</Text>
              <Text style={styles.subtitleCenter}>
                Kata sandi akun Anda berhasil diatur ulang. Silakan masuk kembali menggunakan kata sandi baru.
              </Text>
              <AppButton
                title="Masuk ke Akun"
                onPress={() =>
                  router.replace({
                    pathname: '/(auth)/login',
                    params: { email },
                  })
                }
                fullWidth
                size="lg"
              />
            </View>
          ) : (
            <>
              <Text style={styles.title}>Atur Kata Sandi Baru</Text>
              <Text style={styles.subtitle}>
                Masukkan kode OTP yang dikirim ke{' '}
                <Text style={styles.emailBold}>{email || 'email Anda'}</Text> beserta kata sandi baru.
              </Text>

              <View style={styles.card}>
                {error ? (
                  <View style={styles.errorBanner}>
                    <Text style={styles.errorText}>{error}</Text>
                  </View>
                ) : null}

                <AppInput
                  label="Kode OTP (6 Digit)"
                  value={otp}
                  onChangeText={(v) => setOtp(v.replace(/\D/g, '').slice(0, 6))}
                  keyboardType="number-pad"
                  maxLength={6}
                  placeholder="123456"
                  leftIcon={<ShieldCheck size={17} color={Palette.caramel} />}
                />

                <AppInput
                  label="Kata Sandi Baru"
                  value={newPassword}
                  onChangeText={setNewPassword}
                  placeholder="Contoh: Konser2026!"
                  isPassword
                  leftIcon={<Lock size={17} color={Palette.caramel} />}
                />

                <AppInput
                  label="Konfirmasi Kata Sandi Baru"
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  placeholder="Ulangi kata sandi baru"
                  isPassword
                  leftIcon={<Lock size={17} color={Palette.caramel} />}
                />

                <PasswordChecklist
                  password={newPassword}
                  confirmPassword={confirmPassword}
                />

                <AppButton
                  title="Simpan Kata Sandi Baru"
                  onPress={handleSubmit}
                  loading={loading}
                  fullWidth
                  size="lg"
                />
              </View>
            </>
          )}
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
  title: {
    fontFamily: Fonts?.serif,
    fontSize: 26,
    fontWeight: '800',
    color: Palette.espresso,
  },
  subtitle: { fontSize: 14, lineHeight: 21, color: Palette.mocha },
  subtitleCenter: {
    fontSize: 14,
    lineHeight: 21,
    color: Palette.mocha,
    textAlign: 'center',
  },
  emailBold: { color: Palette.espresso, fontWeight: '700' },
  card: {
    marginTop: 6,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 20,
    gap: 14,
    ...Shadows.md,
  },
  successCard: {
    marginTop: 24,
    backgroundColor: Palette.bgCard,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.bgMuted,
    padding: 28,
    alignItems: 'center',
    gap: 14,
    ...Shadows.md,
  },
  errorBanner: {
    backgroundColor: Palette.lowBg,
    borderRadius: Radii.sm,
    padding: 12,
  },
  errorText: { fontSize: 13, color: Palette.terracotta, fontWeight: '600' },
});
