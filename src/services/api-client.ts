import Constants from 'expo-constants';
import { Platform } from 'react-native';
import type { TokenResponse } from '@/types/auth.types';
import type { GlobalResponse } from '@/types/common.types';
import {
  STORAGE_KEYS,
  secureDelete,
  secureGet,
  secureSet,
} from '@/utils/storage';

function inferDevApiUrl(): string {
  const hostUri =
    Constants.expoConfig?.hostUri ||
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
      .manifest2?.extra?.expoClient?.hostUri;
  if (hostUri && Platform.OS !== 'web') {
    const host = hostUri.split(':')[0];
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:8080/api`;
    }
  }
  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8080/api'
    : 'http://localhost:8080/api';
}

export const API_URL = (
  process.env.EXPO_PUBLIC_API_URL?.trim() || inferDevApiUrl()
).replace(/\/$/, '');

export const BACKEND_ORIGIN = API_URL.replace(/\/api$/i, '');

export function resolveMediaUrl(url?: string | null): string | null {
  if (!url) return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (trimmed.startsWith('/')) return `${BACKEND_ORIGIN}${trimmed}`;
  return `${BACKEND_ORIGIN}/${trimmed}`;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public reqId?: string,
    public details?: unknown,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let memoryAccessToken: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryExpiresAt = 0;
let refreshPromise: Promise<boolean> | null = null;
let sessionRevision = 0;
let onSessionClearedListener: (() => void) | null = null;

export function setOnSessionCleared(listener: (() => void) | null) {
  onSessionClearedListener = listener;
}

export function getAccessToken(): string | null {
  return memoryAccessToken;
}

export function getRefreshToken(): string | null {
  return memoryRefreshToken;
}

export function getAccessTokenExpiresAt(): number {
  return memoryExpiresAt;
}

export async function hydrateStoredTokens(): Promise<{
  accessToken: string | null;
  refreshToken: string | null;
}> {
  const [access, refresh, expRaw] = await Promise.all([
    secureGet(STORAGE_KEYS.ACCESS_TOKEN),
    secureGet(STORAGE_KEYS.REFRESH_TOKEN),
    secureGet(STORAGE_KEYS.ACCESS_EXPIRES_AT),
  ]);
  memoryAccessToken = access;
  memoryRefreshToken = refresh;
  memoryExpiresAt = expRaw ? Number(expRaw) || 0 : 0;
  return { accessToken: access, refreshToken: refresh };
}

export async function saveTokens(tokens: TokenResponse): Promise<void> {
  if (!tokens?.accessToken || !tokens?.refreshToken) {
    throw new ApiError('Respons token backend tidak valid.', 502);
  }
  sessionRevision++;
  memoryAccessToken = tokens.accessToken;
  memoryRefreshToken = tokens.refreshToken;
  memoryExpiresAt =
    tokens.expiresIn > 0 ? Date.now() + tokens.expiresIn * 1000 : 0;

  await Promise.all([
    secureSet(STORAGE_KEYS.ACCESS_TOKEN, tokens.accessToken),
    secureSet(STORAGE_KEYS.REFRESH_TOKEN, tokens.refreshToken),
    memoryExpiresAt > 0
      ? secureSet(STORAGE_KEYS.ACCESS_EXPIRES_AT, String(memoryExpiresAt))
      : secureDelete(STORAGE_KEYS.ACCESS_EXPIRES_AT),
  ]);
}

export async function clearStoredSession(notify = true): Promise<void> {
  sessionRevision++;
  memoryAccessToken = null;
  memoryRefreshToken = null;
  memoryExpiresAt = 0;
  await Promise.all([
    secureDelete(STORAGE_KEYS.ACCESS_TOKEN),
    secureDelete(STORAGE_KEYS.REFRESH_TOKEN),
    secureDelete(STORAGE_KEYS.ACCESS_EXPIRES_AT),
  ]);
  if (notify) {
    onSessionClearedListener?.();
  }
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit,
  timeoutMs = 15000,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      throw new ApiError(
        'Koneksi ke server melebihi batas waktu. Periksa jaringan dan alamat API backend.',
        408,
      );
    }
    throw new ApiError(
      'Tidak dapat terhubung ke server Concert-Go. Pastikan backend aktif dan berada di jaringan yang sama.',
      0,
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function refreshAccessToken(): Promise<boolean> {
  if (!memoryRefreshToken) {
    const stored = await secureGet(STORAGE_KEYS.REFRESH_TOKEN);
    memoryRefreshToken = stored;
  }
  if (!memoryRefreshToken) return false;

  if (!refreshPromise) {
    const revision = sessionRevision;
    const tokenToUse = memoryRefreshToken;
    refreshPromise = (async () => {
      try {
        const response = await fetchWithTimeout(
          `${API_URL}/auth/refresh`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ refreshToken: tokenToUse }),
          },
          10000,
        );
        if (!response.ok) {
          if (
            revision === sessionRevision &&
            [400, 401, 403].includes(response.status)
          ) {
            await clearStoredSession(true);
          }
          return false;
        }
        const json = (await response.json()) as GlobalResponse<TokenResponse>;
        if (revision !== sessionRevision) return false;
        if (!json.data?.accessToken || !json.data?.refreshToken) return false;
        await saveTokens(json.data);
        return true;
      } catch {
        return false;
      } finally {
        refreshPromise = null;
      }
    })();
  }
  return refreshPromise;
}

export interface ApiRequestOptions extends RequestInit {
  authenticated?: boolean;
  timeoutMs?: number;
}

export async function apiClient<T>(
  path: string,
  options: ApiRequestOptions = {},
): Promise<GlobalResponse<T>> {
  const { authenticated = true, timeoutMs = 15000, headers, body, ...rest } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_URL}${normalizedPath}`;

  if (
    authenticated &&
    memoryAccessToken &&
    memoryExpiresAt > 0 &&
    Date.now() > memoryExpiresAt - 30_000
  ) {
    await refreshAccessToken();
  }

  const buildHeaders = (): Record<string, string> => {
    const isFormData =
      typeof FormData !== 'undefined' && body instanceof FormData;
    const base: Record<string, string> = {};
    if (!isFormData) {
      base['Content-Type'] = 'application/json';
    }
    if (headers) {
      const h = new Headers(headers);
      h.forEach((value, key) => {
        base[key] = value;
      });
    }
    if (authenticated && memoryAccessToken) {
      base.Authorization = `Bearer ${memoryAccessToken}`;
    }
    return base;
  };

  let response = await fetchWithTimeout(
    url,
    { ...rest, headers: buildHeaders(), body },
    timeoutMs,
  );

  if (response.status === 401 && authenticated && memoryRefreshToken) {
    const refreshed = await refreshAccessToken();
    if (refreshed) {
      response = await fetchWithTimeout(
        url,
        { ...rest, headers: buildHeaders(), body },
        timeoutMs,
      );
    }
  }

  const rawText = await response.text();
  let parsed: GlobalResponse<T> | null = null;
  if (rawText) {
    try {
      parsed = JSON.parse(rawText) as GlobalResponse<T>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok || (parsed && parsed.status === 'F')) {
    const message =
      parsed?.message ||
      (response.status === 401
        ? 'Sesi Anda telah berakhir. Silakan masuk kembali.'
        : response.status === 403
          ? 'Anda tidak memiliki izin untuk melakukan tindakan ini.'
          : response.status === 404
            ? 'Data tidak ditemukan.'
            : `Terjadi kesalahan server (${response.status}).`);
    throw new ApiError(message, response.status, parsed?.reqId, parsed?.data);
  }

  if (!parsed) {
    throw new ApiError('Respons server tidak berformat JSON yang valid.', 502);
  }

  return parsed;
}
