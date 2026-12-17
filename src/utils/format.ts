import { parseDecimal } from '@/types/event.types';

const MONTHS_SHORT_ID = [
  'JAN',
  'FEB',
  'MAR',
  'APR',
  'MEI',
  'JUN',
  'JUL',
  'AGU',
  'SEP',
  'OKT',
  'NOV',
  'DES',
];

const MONTHS_FULL_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const DAYS_FULL_ID = [
  'Minggu',
  'Senin',
  'Selasa',
  'Rabu',
  'Kamis',
  'Jumat',
  'Sabtu',
];

export function formatIDR(value: string | number | null | undefined): string {
  const amount = Math.round(parseDecimal(value));
  const sign = amount < 0 ? '-' : '';
  const abs = Math.abs(amount);
  const formatted = abs.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${sign}Rp ${formatted}`;
}

export function getDateStamp(iso: string | null | undefined): {
  day: string;
  month: string;
  year: string;
} {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) {
    return { day: '--', month: 'TBD', year: '' };
  }
  return {
    day: String(date.getDate()).padStart(2, '0'),
    month: MONTHS_SHORT_ID[date.getMonth()] ?? 'TBD',
    year: String(date.getFullYear()),
  };
}

export function formatFullDate(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Jadwal belum tersedia';
  const dayName = DAYS_FULL_ID[date.getDay()];
  const day = date.getDate();
  const month = MONTHS_FULL_ID[date.getMonth()];
  const year = date.getFullYear();
  return `${dayName}, ${day} ${month} ${year}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '-';
  return `${date.getDate()} ${MONTHS_SHORT_ID[date.getMonth()]} ${date.getFullYear()}`;
}

export function formatTime(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '--:--';
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function formatTimeRange(
  startIso: string | null | undefined,
  endIso?: string | null,
): string {
  const start = formatTime(startIso);
  if (!endIso) return `${start} WIB`;
  const end = formatTime(endIso);
  if (end === '--:--') return `${start} WIB`;
  return `${start} – ${end} WIB`;
}

const MONTHS_TITLE_ID = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

export function formatDateTime(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return '-';
  return `${formatShortDate(iso)} · ${formatTime(iso)} WIB`;
}

export function formatCompactEventDateTime(iso: string | null | undefined): string {
  const date = iso ? new Date(iso) : null;
  if (!date || Number.isNaN(date.getTime())) return 'Jadwal menyusul';
  const day = date.getDate();
  const month = MONTHS_TITLE_ID[date.getMonth()] ?? '';
  const shortYear = String(date.getFullYear()).slice(-2);
  const hh = String(date.getHours()).padStart(2, '0');
  const mm = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} '${shortYear} · ${hh}.${mm} WIB`;
}

export function formatCountdown(expiresAtIso: string | null | undefined, nowMs = Date.now()): {
  expired: boolean;
  label: string;
  remainingSeconds: number;
} {
  if (!expiresAtIso) {
    return { expired: true, label: '00:00', remainingSeconds: 0 };
  }
  const target = Date.parse(expiresAtIso);
  if (Number.isNaN(target)) {
    return { expired: true, label: '00:00', remainingSeconds: 0 };
  }
  const diffSec = Math.max(0, Math.floor((target - nowMs) / 1000));
  if (diffSec <= 0) {
    return { expired: true, label: '00:00', remainingSeconds: 0 };
  }
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  const label =
    hours > 0 ? `${pad(hours)}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  return { expired: false, label, remainingSeconds: diffSec };
}
