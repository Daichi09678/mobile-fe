import { create } from 'zustand';
import {
  clearStoredSession,
  hydrateStoredTokens,
  refreshAccessToken,
  setOnSessionCleared,
} from '@/services/api-client';
import { authService } from '@/services/auth.service';
import type {
  LoginPayload,
  RegisterPayload,
  TokenResponse,
  User,
} from '@/types/auth.types';
import {
  STORAGE_KEYS,
  cacheDelete,
  cacheGetJSON,
  cacheSetJSON,
} from '@/utils/storage';

export type AuthStatus = 'hydrating' | 'authenticated' | 'guest';

interface AuthState {
  status: AuthStatus;
  user: User | null;
  postAuthRedirect: string | null;
  setPostAuthRedirect: (path: string | null) => void;
  consumePostAuthRedirect: () => string | null;
  hydrate: () => Promise<void>;
  login: (payload: LoginPayload) => Promise<User>;
  loginWithGoogle: () => Promise<User | null>;
  completeGoogleTokens: (tokens: TokenResponse) => Promise<User>;
  register: (payload: RegisterPayload) => Promise<void>;
  verifyOtp: (email: string, otp: string) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  status: 'hydrating',
  user: null,
  postAuthRedirect: null,

  setPostAuthRedirect: (path) => set({ postAuthRedirect: path }),

  consumePostAuthRedirect: () => {
    const target = get().postAuthRedirect;
    if (target) set({ postAuthRedirect: null });
    return target;
  },

  hydrate: async () => {
    setOnSessionCleared(() => {
      cacheDelete(STORAGE_KEYS.CACHED_USER).catch(() => {});
      set({ status: 'guest', user: null });
    });

    try {
      const { accessToken, refreshToken } = await hydrateStoredTokens();
      if (!accessToken && !refreshToken) {
        set({ status: 'guest', user: null });
        return;
      }

      const cachedUser = await cacheGetJSON<User>(STORAGE_KEYS.CACHED_USER);
      if (cachedUser) {
        set({ status: 'authenticated', user: cachedUser });
      }

      if (!accessToken && refreshToken) {
        const ok = await refreshAccessToken();
        if (!ok) {
          await cacheDelete(STORAGE_KEYS.CACHED_USER);
          set({ status: 'guest', user: null });
          return;
        }
      }

      try {
        const freshUser = await authService.getMe();
        await cacheSetJSON(STORAGE_KEYS.CACHED_USER, freshUser);
        set({ status: 'authenticated', user: freshUser });
      } catch (err: unknown) {
        const status =
          typeof err === 'object' && err !== null && 'status' in err
            ? Number((err as { status?: number }).status)
            : 0;
        if (status === 401 || status === 403) {
          await clearStoredSession(false);
          await cacheDelete(STORAGE_KEYS.CACHED_USER);
          set({ status: 'guest', user: null });
        } else if (cachedUser) {
          // Offline / backend sementara tidak terjangkau: pertahankan user cache agar tiket offline tetap dapat dibuka
          set({ status: 'authenticated', user: cachedUser });
        } else {
          set({ status: 'guest', user: null });
        }
      }
    } catch {
      set({ status: 'guest', user: null });
    }
  },

  login: async (payload) => {
    const res = await authService.login(payload);
    const user = res.user ?? (await authService.getMe());
    await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
    set({ status: 'authenticated', user });
    return user;
  },

  loginWithGoogle: async () => {
    const user = await authService.loginWithGoogle();
    if (!user) return null;
    await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
    set({ status: 'authenticated', user });
    return user;
  },

  completeGoogleTokens: async (tokens) => {
    const user = await authService.completeGoogleTokens(tokens);
    await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
    set({ status: 'authenticated', user });
    return user;
  },

  register: async (payload) => {
    await authService.register(payload);
  },

  verifyOtp: async (email, otp) => {
    const res = await authService.verifyOtp(email, otp);
    const user = res.user ?? (await authService.getMe());
    await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
    set({ status: 'authenticated', user });
    return user;
  },

  refreshUser: async () => {
    try {
      const user = await authService.getMe();
      await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
      set({ status: 'authenticated', user });
      return user;
    } catch {
      return null;
    }
  },

  setUser: async (user) => {
    await cacheSetJSON(STORAGE_KEYS.CACHED_USER, user);
    set({ user });
  },

  logout: async () => {
    const currentUser = get().user;
    await authService.logout();
    await cacheDelete(STORAGE_KEYS.CACHED_USER);
    if (currentUser?.id) {
      await cacheDelete(`${STORAGE_KEYS.TICKET_CACHE_PREFIX}${currentUser.id}`);
    }
    set({ status: 'guest', user: null, postAuthRedirect: null });
  },
}));
