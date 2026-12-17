import { router, useLocalSearchParams } from 'expo-router';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ErrorState } from '@/components/ui/StateViews';
import { Palette } from '@/constants/theme';
import { apiClient, saveTokens } from '@/services/api-client';
import { useAuthStore } from '@/store/auth.store';
import type { AuthResponse } from '@/types/auth.types';

export default function AuthCallbackScreen() {
  const params = useLocalSearchParams<{
    code?: string;
    state?: string;
    accessToken?: string;
    refreshToken?: string;
    expiresIn?: string;
    error?: string;
  }>();
  const completeGoogleTokens = useAuthStore((s) => s.completeGoogleTokens);
  const refreshUser = useAuthStore((s) => s.refreshUser);
  const consumePostAuthRedirect = useAuthStore((s) => s.consumePostAuthRedirect);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const run = async () => {
      if (params.error) {
        if (active) setError(params.error);
        return;
      }
      try {
        if (params.accessToken && params.refreshToken) {
          await completeGoogleTokens({
            accessToken: params.accessToken,
            refreshToken: params.refreshToken,
            tokenType: 'Bearer',
            expiresIn: Number(params.expiresIn) || 900,
          });
        } else if (params.code && params.state) {
          const qs = new URLSearchParams({
            code: params.code,
            state: params.state,
          }).toString();
          const res = await apiClient<AuthResponse>(
            `/auth/google/callback?${qs}`,
            { method: 'GET', authenticated: false },
          );
          await saveTokens(res.data.tokens);
          await refreshUser();
        } else {
          if (active) {
            setError('Parameter callback login Google tidak lengkap.');
          }
          return;
        }
        if (!active) return;
        const redirect = consumePostAuthRedirect();
        router.replace((redirect || '/(tabs)') as never);
      } catch (err: unknown) {
        if (active) {
          setError(
            err instanceof Error
              ? err.message
              : 'Gagal menyelesaikan login Google.',
          );
        }
      }
    };
    run();
    return () => {
      active = false;
    };
  }, [
    params.code,
    params.state,
    params.accessToken,
    params.refreshToken,
    params.expiresIn,
    params.error,
    completeGoogleTokens,
    refreshUser,
    consumePostAuthRedirect,
  ]);

  return (
    <SafeAreaView style={styles.safe}>
      {error ? (
        <View style={styles.pad}>
          <ErrorState
            title="Login Google Gagal"
            message={error}
            onRetry={() => router.replace('/(auth)/login')}
          />
        </View>
      ) : (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={Palette.caramel} />
          <Text style={styles.text}>Menyelesaikan login Google...</Text>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: Palette.bgPrimary },
  pad: { flex: 1, justifyContent: 'center', padding: 20 },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  text: { fontSize: 14, color: Palette.mocha, fontWeight: '600' },
});
