import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import {
  API_URL,
  apiClient,
  clearStoredSession,
  getRefreshToken,
  saveTokens,
} from '@/services/api-client';
import type {
  AuthResponse,
  LoginPayload,
  RegisterPayload,
  TokenResponse,
  User,
} from '@/types/auth.types';

WebBrowser.maybeCompleteAuthSession();

let pendingRegistration: RegisterPayload | null = null;

export const authService = {
  getPendingRegistration(): RegisterPayload | null {
    return pendingRegistration;
  },

  clearPendingRegistration(): void {
    pendingRegistration = null;
  },

  async register(data: RegisterPayload): Promise<void> {
    await apiClient('/auth/register', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify(data),
    });
    pendingRegistration = { ...data };
  },

  async resendOtp(email: string): Promise<void> {
    if (!pendingRegistration || pendingRegistration.email !== email) {
      throw new Error(
        'Untuk mengirim kode baru, kembali ke halaman pendaftaran dan isi formulir lagi. Kode sebelumnya tetap berlaku selama belum kedaluwarsa.',
      );
    }
    await authService.register(pendingRegistration);
  },

  async verifyOtp(email: string, otp: string): Promise<AuthResponse> {
    const res = await apiClient<AuthResponse>('/auth/verify-otp', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify({ email, otp }),
    });
    pendingRegistration = null;
    await saveTokens(res.data.tokens);
    return res.data;
  },

  async login(data: LoginPayload): Promise<AuthResponse> {
    const res = await apiClient<AuthResponse>('/auth/login', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify(data),
    });
    await saveTokens(res.data.tokens);
    return res.data;
  },

  async getMe(): Promise<User> {
    const res = await apiClient<User>('/auth/me', { method: 'GET' });
    return res.data;
  },

  async forgotPassword(email: string): Promise<void> {
    await apiClient('/auth/forgot-password', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify({ email }),
    });
  },

  async resetPassword(
    email: string,
    otp: string,
    newPassword: string,
  ): Promise<void> {
    await apiClient('/auth/reset-password', {
      method: 'POST',
      authenticated: false,
      body: JSON.stringify({ email, otp, newPassword }),
    });
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
    confirmNewPassword: string,
  ): Promise<void> {
    await apiClient('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({
        currentPassword,
        newPassword,
        confirmNewPassword,
      }),
    });
  },

  async loginWithGoogle(): Promise<User | null> {
    const redirectUrl = Linking.createURL('auth/callback');
    const authUrl = `${API_URL}/auth/google/login?mobile_redirect=${encodeURIComponent(redirectUrl)}`;

    const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
    if (result.type === 'cancel' || result.type === 'dismiss') {
      return null;
    }
    if (result.type !== 'success' || !result.url) {
      throw new Error(
        'Login Google dibatalkan atau gagal kembali ke aplikasi.',
      );
    }

    const parsed = Linking.parse(result.url);
    const params = parsed.queryParams ?? {};
    const accessToken =
      typeof params.accessToken === 'string' ? params.accessToken : '';
    const refreshToken =
      typeof params.refreshToken === 'string' ? params.refreshToken : '';
    const expiresIn =
      typeof params.expiresIn === 'string' ? Number(params.expiresIn) || 900 : 900;

    if (accessToken && refreshToken) {
      return authService.completeGoogleTokens({
        accessToken,
        refreshToken,
        tokenType: 'Bearer',
        expiresIn,
      });
    }

    const code = typeof params.code === 'string' ? params.code : '';
    const state = typeof params.state === 'string' ? params.state : '';
    if (code && state) {
      const qs = new URLSearchParams({ code, state }).toString();
      const res = await apiClient<AuthResponse>(`/auth/google/callback?${qs}`, {
        method: 'GET',
        authenticated: false,
      });
      await saveTokens(res.data.tokens);
      return res.data.user ?? (await authService.getMe());
    }

    const errMsg =
      typeof params.error === 'string'
        ? params.error
        : 'Login Google tidak mengembalikan sesi yang valid.';
    throw new Error(errMsg);
  },

  async completeGoogleTokens(tokens: TokenResponse): Promise<User> {
    await saveTokens(tokens);
    const user = await authService.getMe();
    if (!user?.id || !user.email) {
      await clearStoredSession(false);
      throw new Error('Identitas akun Google tidak valid.');
    }
    return user;
  },

  async logout(): Promise<void> {
    const refreshToken = getRefreshToken();
    pendingRegistration = null;
    await clearStoredSession(false);
    if (!refreshToken) return;
    try {
      await apiClient('/auth/logout', {
        method: 'POST',
        authenticated: false,
        body: JSON.stringify({ refreshToken }),
      });
    } catch {
      // Sesi lokal sudah dibersihkan agar logout tetap instan.
    }
  },
};
