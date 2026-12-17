import type { ImageSource } from 'expo-image';
import { resolveMediaUrl } from '@/services/api-client';

const FALLBACK_POSTER = require('@/assets/images/hero-concert.jpg');

const LOCAL_POSTER_MAP: Record<string, ImageSource> = {
  '/assets/hero-concert.jpg': require('@/assets/images/hero-concert.jpg'),
  '/assets/concert-edm-live.jpg': require('@/assets/images/concert-edm-live.jpg'),
  '/assets/concert-indie-folk.jpg': require('@/assets/images/concert-indie-folk.jpg'),
  '/assets/concert-jazz.jpg': require('@/assets/images/concert-jazz.jpg'),
  '/assets/concert-koplo-fest.jpg': require('@/assets/images/concert-koplo-fest.jpg'),
  '/assets/concert-orchestra.jpg': require('@/assets/images/concert-orchestra.jpg'),
  '/assets/concert-pop-stage.jpg': require('@/assets/images/concert-pop-stage.jpg'),
  '/assets/concert-rnb-soul.jpg': require('@/assets/images/concert-rnb-soul.jpg'),
  '/assets/concert-rock-live.jpg': require('@/assets/images/concert-rock-live.jpg'),
};

export function resolveEventBannerSource(bannerUrl?: string | null): ImageSource {
  if (!bannerUrl) return FALLBACK_POSTER;
  const trimmed = bannerUrl.trim();
  if (!trimmed) return FALLBACK_POSTER;

  const localMatch = LOCAL_POSTER_MAP[trimmed];
  if (localMatch) return localMatch;

  const remote = resolveMediaUrl(trimmed);
  return remote ? { uri: remote } : FALLBACK_POSTER;
}
