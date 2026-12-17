export const CONCERT_CITIES = [
  'Semua',
  'Jakarta',
  'Bandung',
  'Yogyakarta',
  'Solo',
  'Semarang',
  'Surabaya',
  'Malang',
  'Bali',
] as const;

export const CONCERT_GENRES = [
  'Semua',
  'Pop Indonesia',
  'Dangdut & Koplo',
  'Indie & Folk',
  'Rock & Alternatif',
  'Jazz & Soul',
  'R&B & Hip-Hop',
  'Orkestra & Etnik Nusantara',
  'EDM & Elektronik',
] as const;

export interface GenreSectionMeta {
  kicker: string;
  subtitle: string;
}

export const GENRE_SECTION_META: Record<string, GenreSectionMeta> = {
  'Pop Indonesia': {
    kicker: 'SING-ALONG & HITS LOKAL',
    subtitle: 'Lagu populer yang bikin satu ruangan ikut bernyanyi',
  },
  'Dangdut & Koplo': {
    kicker: 'GOYANG & PESTA RAKYAT',
    subtitle: 'Irama koplo meriah untuk bergoyang bareng sepuasnya',
  },
  'Indie & Folk': {
    kicker: 'INTIM & AKUSTIK',
    subtitle: 'Panggung hangat penuh cerita dan melodi syahdu',
  },
  'Rock & Alternatif': {
    kicker: 'DISTORSI & ENERGI PENUH',
    subtitle: 'Dentuman gitar keras dan aksi panggung penuh adrenalin',
  },
  'Jazz & Soul': {
    kicker: 'GROOVE & MALAM ELEGAN',
    subtitle: 'Alunan instrumen lembut dan nuansa panggung berkelas',
  },
  'R&B & Hip-Hop': {
    kicker: 'URBAN BEATS & FLOW',
    subtitle: 'Ritme modern, rap tajam, dan energi panggung kota',
  },
  'Orkestra & Etnik Nusantara': {
    kicker: 'SIMFONI & WARISAN BUDAYA',
    subtitle: 'Harmoni orkestra megah berpadu sentuhan tradisi Nusantara',
  },
  'EDM & Elektronik': {
    kicker: 'SYNTH & TATA LAMPU',
    subtitle: 'Dentuman elektronik dan visual panggung spektakuler',
  },
};

export function getGenreSectionMeta(genre: string): GenreSectionMeta {
  return (
    GENRE_SECTION_META[genre] ?? {
      kicker: 'PANGGUNG PILIHAN',
      subtitle: 'Deretan konser pilihan sesuai seleramu',
    }
  );
}

export type QuickFilterValue = 'all' | 'open' | 'soon';

export const QUICK_FILTER_OPTIONS: ReadonlyArray<{
  value: QuickFilterValue;
  label: string;
}> = [
  { value: 'all', label: 'Semua Konser' },
  { value: 'open', label: 'Penjualan Dibuka' },
  { value: 'soon', label: 'Terdekat' },
];

export interface PaymentMethodOption {
  id: string;
  label: string;
  desc: string;
  badge?: string;
}

export const PAYMENT_METHOD_OPTIONS: PaymentMethodOption[] = [
  {
    id: 'QRIS',
    label: 'QRIS Instan',
    desc: 'Scan semua e-wallet & m-banking',
    badge: 'Tercepat',
  },
  {
    id: 'Virtual Account',
    label: 'Virtual Account',
    desc: 'BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI',
  },
  {
    id: 'E-Wallet',
    label: 'E-Wallet',
    desc: 'GoPay, ShopeePay, DANA, OVO',
  },
  {
    id: 'Kartu Kredit / Debit',
    label: 'Kartu Kredit / Debit',
    desc: 'Visa, Mastercard, JCB, Amex',
  },
  {
    id: 'Gerai Retail',
    label: 'Gerai Retail',
    desc: 'Alfamart, Indomaret',
  },
  {
    id: 'PayLater',
    label: 'PayLater / Cicilan',
    desc: 'Akulaku, Kredivo',
  },
];

export const MAX_TICKETS_PER_ORDER = 5;
export const PLATFORM_FEE_PERCENT = 5;
export const DEFAULT_PROMO_CODE = 'COKLAT10';
