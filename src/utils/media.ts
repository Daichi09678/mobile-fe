import type { ImageSource } from 'expo-image';
import { resolveMediaUrl } from '@/services/api-client';

const FALLBACK_POSTER = require('@/assets/images/Logo.png');

export function resolveEventBannerSource(bannerUrl?: string | null): ImageSource {
  if (!bannerUrl) return FALLBACK_POSTER;
  const trimmed = bannerUrl.trim();
  if (!trimmed) return FALLBACK_POSTER;

  // Local concert poster assets were removed; fallback to Logo.png for /assets/* paths.
  if (trimmed.startsWith('/assets/')) return FALLBACK_POSTER;

  const remote = resolveMediaUrl(trimmed);
  return remote ? { uri: remote } : FALLBACK_POSTER;
}
