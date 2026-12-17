# Implementation Plan — Concert-Go Mobile (Customer App)

> **Target Folder:** `mobile/mobile-fe`  
> **Backend Terhubung:** `mobile/mobile-be` (`http://<host>:8080/api`)  
> **Referensi PRD:** [PRD_MOBILE.md](./PRD_MOBILE.md)

---

## 1. Arsitektur Folder & Navigasi Expo Router

Seluruh kode aplikasi ditempatkan di `mobile/mobile-fe/src/` sesuai konvensi Expo SDK 58 (`@/*` → `./src/*`):

```text
mobile/mobile-fe/
├── assets/
│   └── images/
│       ├── Logo.png                   # Disalin dari concert-go-fe/public/image/Logo.png
│       └── hero-concert.jpg           # Fallback banner lokal dari concert-go-fe
├── docs/
│   ├── PRD_MOBILE.md
│   └── IMPLEMENTATION_PLAN.md
└── src/
    ├── app/
    │   ├── _layout.tsx                # Root Stack + Auth hydration + Theme & SafeArea
    │   ├── (tabs)/
    │   │   ├── _layout.tsx            # Bottom Tab Navigator (Beranda, Pesanan, Tiket, Profil)
    │   │   ├── index.tsx              # Daftar Konser (Beranda & Katalog + Search/Filter)
    │   │   ├── orders.tsx             # Riwayat Pesanan Pelanggan
    │   │   ├── tickets.tsx            # Dompet E-Ticket QR (Bonus)
    │   │   └── profile.tsx            # Profil, Pengaturan Akun & Logout
    │   ├── (auth)/
    │   │   ├── _layout.tsx            # Stack Auth modal/screen
    │   │   ├── login.tsx              # Login Email & Password
    │   │   ├── register.tsx           # Register Akun Baru
    │   │   ├── verify-otp.tsx         # Verifikasi OTP 6 Digit + Resend Cooldown
    │   │   ├── forgot-password.tsx    # Minta OTP Reset Password
    │   │   └── reset-password.tsx     # Input OTP & Password Baru
    │   ├── events/
    │   │   ├── [id].tsx               # Detail Konser (Poster, Info, Lineup, Promotor, CTA)
    │   │   └── [id]/
    │   │       └── tickets.tsx        # Pilih Kelas Tiket, Fase Harga & Seat Map (SEATED)
    │   ├── checkout.tsx               # Checkout, Validasi Voucher & Pilih Metode Bayar
    │   ├── payment/
    │   │   └── [orderId].tsx          # Pembayaran (Midtrans WebView / Mock Pay Dev) & Timer
    │   ├── orders/
    │   │   └── [id].tsx               # Detail Pesanan, Invoice, Aksi Bayar/Batal & Tiket
    │   └── tickets/
    │       └── [ticketId].tsx         # Detail E-Ticket Boarding Pass + QR Code Fullscreen
    ├── components/
    │   ├── ui/                        # Primitives: Button, Card, Badge, Input, Screen, EmptyState, Skeleton
    │   ├── events/                    # EventCard, FeaturedHeroCard, FilterChips, LineupList
    │   ├── tickets/                   # TicketTierCard, SeatMapPicker, BoardingPassCard, QrFullscreenModal
    │   └── orders/                    # OrderCard, OrderStatusBadge, CountdownTimer, PaymentMethodSelector
    ├── constants/
    │   ├── theme.ts                   # Palet Warm Editorial (Espresso, Caramel & Cream), spacing, radii
    │   └── catalog.ts                 # Daftar kota, genre, dan opsi metode pembayaran Midtrans
    ├── services/
    │   ├── api-client.ts              # Fetch client, SecureStore JWT, auto-refresh lock, resolveMediaUrl
    │   ├── auth.service.ts            # Register, Verify OTP, Login, Refresh, Logout, Forgot/Reset, Me
    │   ├── event.service.ts           # GetEvents, GetEventById
    │   ├── ticket.service.ts          # GetEventTicketTypes, GetTicketTypeSeats
    │   ├── voucher.service.ts         # ValidateVouchers
    │   ├── order.service.ts           # Checkout (Idempotency-Key), GetMyOrders, GetOrderDetail, Cancel, MockPay
    │   └── user.service.ts            # UpdateProfile (multipart), ChangePassword
    ├── store/
    │   ├── auth.store.ts              # Zustand: user, status hydration, login/logout/refresh actions
    │   ├── checkout.store.ts          # Zustand: selectedEvent, selectedItems (tier/phase/qty/seats), voucher, idempotencyKey
    │   └── ticket-cache.store.ts      # Zustand + AsyncStorage: cache offline E-Ticket per userId
    ├── types/
    │   ├── common.types.ts            # GlobalResponse, Pagination, ErrorResponse
    │   ├── auth.types.ts              # TokenResponse, AuthResponse, User
    │   ├── event.types.ts             # BackendEventListItem, BackendEventDetail, Artist, TicketType, Seat
    │   ├── order.types.ts             # CheckoutRequest, OrderSummary, OrderDetail, Payment, Ticket
    │   └── voucher.types.ts           # ValidateVouchersPayload, ValidateVouchersResponse
    └── utils/
        ├── format.ts                  # Format Rupiah (IDR), tanggal WIB, sisa waktu countdown
        └── storage.ts                 # Wrapper SecureStore (native) + fallback web, AsyncStorage helper
```

---

## 2. Rencana Eksekusi Bertahap (*Phased Implementation*)

### Fase 1 — Fondasi, Asset Brand, Theme System & Core Services
**Tujuan:** Menyiapkan pondasi teknis yang bersih, type-safe, dan selaras dengan desain web Concert-Go.
1. Salin `Logo.png` dan gambar fallback konser dari `concert-go-fe/public/` ke `mobile/mobile-fe/assets/images/`.
2. Buat design tokens Warm Editorial di `src/constants/theme.ts` dan konstanta katalog/pembayaran di `src/constants/catalog.ts`.
3. Definisikan seluruh TypeScript DTO di `src/types/` yang 100% cocok dengan struct JSON backend `mobile/mobile-be`.
4. Bangun `src/utils/storage.ts` (wrapper aman `expo-secure-store` untuk token & `AsyncStorage` untuk cache), `src/utils/format.ts` (format IDR, tanggal Indonesia, countdown), dan `src/services/api-client.ts`:
   - Manajemen `EXPO_PUBLIC_API_URL` + helper `resolveMediaUrl(path)`.
   - Injeksi otomatis header `Authorization: Bearer <token>`.
   - *Single-flight refresh lock* saat response `401` → memanggil `POST /api/auth/refresh` lalu retry request asli sekali.
   - Timeout request (15 detik) & parsing `ApiError` terstruktur.
5. Bangun komponen UI dasar (`src/components/ui/`): `AppButton`, `AppInput`, `AppCard`, `StatusBadge`, `ScreenHeader`, `EmptyState`, `ErrorState`, `SkeletonBox`.

**Output Verifikasi Fase 1:** `npm run typecheck` lulus 0 error.

---

### Fase 2 — Autentikasi Pelanggan (`Register / Login / OTP / Reset Password`)
**Tujuan:** Melengkapi seluruh alur akun pelanggan dengan sesi persisten dan redirect pasca-login.
1. Implementasi `src/services/auth.service.ts` dan `src/store/auth.store.ts`:
   - State `status`: `'hydrating' | 'authenticated' | 'guest'`.
   - Menyimpan payload registrasi sementara *hanya di memori* untuk fitur kirim ulang OTP.
   - Mendukung `postAuthRedirect` agar pengguna yang login di tengah proses checkout otomatis kembali ke `/checkout`.
2. Buat layar-layar di `src/app/(auth)/`:
   - `login.tsx`: Logo Concert-Go, input email & password, tombol masuk, tautan daftar & lupa sandi.
   - `register.tsx`: Input nama, email, password (dengan checklist kriteria minimal 8 karakter), konfirmasi password.
   - `verify-otp.tsx`: Input OTP 6 kotak/digit yang nyaman di mobile, tombol verifikasi, timer hitung mundur 60 detik untuk kirim ulang OTP.
   - `forgot-password.tsx` & `reset-password.tsx`: Alur 2 langkah lupa kata sandi → masukkan OTP + kata sandi baru.
3. Setup `src/app/_layout.tsx` untuk hidrasi sesi otomatis saat app dibuka + splash screen handling.

**Output Verifikasi Fase 2:** Alur Register → OTP → Login → Cold Restart (tetap login) → Logout berjalan mulus terhadap `mobile-be`.

---

### Fase 3 — Navigasi Tab, Daftar Konser & Detail Konser
**Tujuan:** Menghadirkan pengalaman eksplorasi konser yang cepat, visualnya hangat, dan informatif.
1. Setup Bottom Tab Navigator di `src/app/(tabs)/_layout.tsx` dengan 4 tab:
   - **Beranda** (`index.tsx` — ikon `Compass` / `Music`)
   - **Pesanan** (`orders.tsx` — ikon `Receipt`)
   - **Tiket** (`tickets.tsx` — ikon `Ticket` + badge jumlah tiket aktif)
   - **Profil** (`profile.tsx` — ikon `User`)
2. Implementasi `src/services/event.service.ts` (`getEvents`, `getEventById`).
3. Bangun layar **Beranda / Daftar Konser** (`src/app/(tabs)/index.tsx`):
   - Header brand Concert-Go + sapaan personal user (atau tombol *Masuk* untuk Guest).
   - Search bar debounced + chip filter Kota & Genre.
   - Featured Headliner card + FlatList kartu konser (`EventCard`) dengan `RefreshControl` & `onEndReached` pagination.
4. Bangun layar **Detail Konser** (`src/app/events/[id].tsx`):
   - Hero poster penuh, tombol kembali & bagikan (`Share`), status badge penjualan, tanggal/jam, venue & kota.
   - Deskripsi acara, komponen `LineupList` (artis & bio), info promotor, serta ringkasan kelas tiket yang tersedia.
   - Sticky bottom bar dengan harga termurah & tombol **"Pilih Tiket"** → navigasi ke `/events/[id]/tickets`.

**Output Verifikasi Fase 3:** Daftar konser termuat dari `mobile-be`, pencarian & filter kota/genre berfungsi, detail konser menampilkan lineup & promotor lengkap.

---

### Fase 4 — Pemilihan Kelas Tiket, Fase Harga & Seat Map (`SEATED`)
**Tujuan:** Memungkinkan pemilihan kategori tiket (`AREA` maupun `SEATED`) secara akurat sebelum checkout.
1. Implementasi `src/services/ticket.service.ts` (`getEventTicketTypes`, `getTicketTypeSeats`) dan `src/store/checkout.store.ts`.
2. Bangun layar `src/app/events/[id]/tickets.tsx`:
   - Memuat semua `ticket-types` untuk event terkait.
   - Komponen `TicketTierCard`: menampilkan nama kelas, deskripsi, fase harga aktif (`pricingPhases` yang sedang berjalan), harga IDR, sisa kuota, dan kontrol stepper kuantitas (`AREA`) atau tombol **"Pilih Kursi"** (`SEATED`).
   - Komponen `SeatMapPicker` (modal/sheet atau section expandable):
     - Mengambil `GET /api/ticket-types/:ticketTypeId/seats`.
     - Menampilkan label PANGGUNG + grid kursi per baris (`rowLabel`) yang dapat di-scroll horizontal/vertikal.
     - Validasi batas total maksimal 5 tiket per order (termasuk gabungan beberapa kelas tiket).
   - Sticky footer menampilkan ringkasan jumlah tiket, daftar kursi terpilih, subtotal, dan CTA **"Lanjut Checkout"**.
   - Auth guard: jika belum login, simpan pilihan di `checkout.store` dan arahkan ke `/(auth)/login?redirect=/checkout`.

**Output Verifikasi Fase 4:** Pemilihan tiket `AREA` & `SEATED` menghitung subtotal akurat, mencegah melebihi stok/batas 5 tiket, dan mempertahankan keranjang melewati proses login.

---

### Fase 5 — Checkout, Voucher & Pembayaran (Midtrans WebView & Mock Pay)
**Tujuan:** Menyelesaikan transaksi pemesanan secara idempoten dengan rincian biaya transparan dan alur pembayaran lengkap.
1. Implementasi `src/services/voucher.service.ts` (`validateVouchers`) dan `src/services/order.service.ts` (`checkout`, `getMyOrders`, `getOrderDetail`, `cancelOrder`, `mockPayOrder`).
2. Bangun layar **Checkout** (`src/app/checkout.tsx`):
   - Cek role user (peringatkan ramah jika bukan role `USER`).
   - Ringkasan konser, daftar item & kursi, info pembeli (nama & email).
   - Seksi **Kode Voucher**: input kode + tombol Terapkan → memanggil `POST /api/vouchers/validate` dan menampilkan rincian diskon.
   - Seksi **Metode Pembayaran** (`PaymentMethodSelector`): 6 kanal pembayaran standar Concert-Go.
   - Rincian biaya transparan: Subtotal, Diskon Voucher, Biaya Layanan Platform (5%), dan Total Pembayaran.
   - Tombol **"Buat Pesanan & Bayar"**: kirim `POST /api/orders/checkout` dengan `Idempotency-Key` (UUID v4) → kosongkan draft keranjang → arahkan ke `/payment/[orderId]`.
3. Bangun layar **Pembayaran** (`src/app/payment/[orderId].tsx`):
   - Memuat detail pesanan (`GET /api/orders/:id`) & komponen `CountdownTimer` menuju `expiresAt`.
   - **Mode Midtrans (`payment.paymentUrl` ada & provider ≠ `mock`):** Render `WebView` untuk menyelesaikan pembayaran + tombol *Cek Status Pembayaran* & fallback *Buka di Browser*.
   - **Mode Mock Dev (`payment.provider === 'mock'`):** Kartu ringkas simulasi pembayaran dengan tombol **"Bayar Sekarang (Mock Dev)"** (`POST /api/orders/:id/mock-pay`).
   - Tombol **"Batalkan Pesanan"** (`POST /api/orders/:id/cancel`) dengan dialog konfirmasi.
   - Saat status berubah menjadi `PAID`, tampilkan layar/banner sukses dengan tombol **"Lihat E-Ticket QR"** dan **"Lihat Detail Pesanan"**.

**Output Verifikasi Fase 5:** Checkout idempoten berhasil membuat pesanan `PENDING`, voucher valid mengurangi total, mock-pay/Midtrans melunasi pesanan menjadi `PAID` dan menerbitkan tiket, atau cancel mengembalikan status `CANCELLED`.

---

### Fase 6 — Riwayat Pesanan & Dompet E-Ticket QR Code (Bonus)
**Tujuan:** Memberikan akses cepat ke seluruh riwayat transaksi dan dompet E-Ticket QR yang siap dipindai di venue.
1. Bangun layar **Riwayat Pesanan** (`src/app/(tabs)/orders.tsx`):
   - Prompt ramah untuk login jika Guest.
   - Chip filter status (`Semua`, `PENDING`, `PAID`, `EXPIRED`, `CANCELLED`, `REFUNDED`).
   - FlatList `OrderCard` dengan `OrderStatusBadge`, `orderCode`, tanggal, total IDR, countdown khusus `PENDING`, *pull-to-refresh*, dan pagination.
2. Bangun layar **Detail Pesanan** (`src/app/orders/[id].tsx`):
   - Ringkasan invoice, detail item & rincian harga, info transaksi pembayaran, tombol *Lanjutkan Pembayaran* / *Batalkan* (jika `PENDING`), dan daftar kartu tiket siap klik (jika `PAID`).
3. Implementasi `src/store/ticket-cache.store.ts` (cache lokal per `userId` via `AsyncStorage`) dan bangun **Dompet E-Ticket** (`src/app/(tabs)/tickets.tsx`):
   - Mengambil pesanan `PAID` + detail tiket (`tickets[]`), memisahkan tab **Aktif (`ISSUED`)** dan **Riwayat (`USED`/`REVOKED`)**.
   - Fallback otomatis ke cache lokal saat perangkat offline.
4. Bangun layar **Boarding Pass & QR Code** (`src/app/tickets/[ticketId].tsx`):
   - Komponen `BoardingPassCard` bergaya Warm Editorial (header espresso-gold, pemisah perforasi, metadata lengkap konser & kursi).
   - Render QR Code asli dari `ticket.qrToken` menggunakan `react-native-qrcode-svg` di atas bidang putih kontras tinggi.
   - Tombol **Salin Kode Tiket** (`expo-clipboard` + feedback haptic), **Perbesar QR** (`QrFullscreenModal`), dan **Bagikan**.

**Output Verifikasi Fase 6:** Seluruh pesanan tampil dengan filter status akurat; tiket `PAID` menampilkan QR Code asli yang valid jika dipindai di Staff Scanner, dan tetap muncul saat jaringan dimatikan setelah pernah dimuat.

---

### Fase 7 — Profil Pelanggan, Polish UX & Verifikasi Menyeluruh
**Tujuan:** Menyelesaikan halaman akun, memastikan kualitas kode bersih, dan menguji alur E2E di Expo Go.
1. Implementasi `src/services/user.service.ts` dan layar **Profil** (`src/app/(tabs)/profile.tsx`):
   - Info pengguna (avatar, nama, email), edit profil + pilih foto via `expo-image-picker`, modal/layar ubah kata sandi, tampilan URL API aktif (untuk memudahkan debugging koneksi lokal), dan tombol Keluar.
2. Hapus file boilerplate bawaan template Expo yang tidak terpakai (`explore.tsx`, `animated-icon.*`, `web-badge.tsx`, dll.) agar tidak ada dead code.
3. Audit kualitas & verifikasi:
   - Jalankan `npm run typecheck` (`tsc --noEmit`) — wajib 0 error.
   - Jalankan `npm run lint` (`expo lint`) — wajib 0 error.
   - Jalankan `npx expo-doctor` — wajib 20/20 checks passed.
   - Smoke test alur lengkap terhadap `mobile/mobile-be` yang berjalan:
     1. Register → Verify OTP → Login → Cold Reload
     2. Browse Konser → Search & Filter → Detail Konser
     3. Pilih Kelas Tiket (`AREA` & `SEATED`) → Checkout + Voucher
     4. Bayar (`mock-pay` / Midtrans) → Cek Riwayat Pesanan
     5. Buka Dompet E-Ticket → Tampilkan QR Code & Fullscreen QR → Cek offline cache.

---

## 3. Catatan Penting Konfigurasi Lingkungan & Risiko

| Risiko / Tantangan | Mitigasi dalam Rencana |
| :--- | :--- |
| **HP fisik Expo Go tidak bisa mengakses `localhost:8080`** | `.env.example` dan dokumentasi secara jelas memandu pengisian `EXPO_PUBLIC_API_URL=http://<IP-LAN-PC>:8080/api` (HP fisik) atau `http://10.0.2.2:8080/api` (Android Emulator). |
| **URL Banner & Avatar relatif (`/uploads/...`)** | Helper `resolveMediaUrl()` otomatis menggabungkan origin backend dengan path relatif sehingga gambar selalu tampil di mobile. |
| **Double Checkout akibat tap ganda / jaringan lambat** | Setiap request `POST /api/orders/checkout` menyertakan `Idempotency-Key` UUID v4 + tombol dikunci (*disabled & loading*) selama request berjalan. |
| **Koneksi lambat / hilang di pintu gerbang konser** | Dompet E-Ticket menyimpan snapshot tiket terakhir di `AsyncStorage` per akun agar QR Code tetap bisa dibuka secara offline. |
| **Resend OTP tidak punya endpoint terpisah di backend** | Form register disimpan sementara di memori (`auth.store`) selama sesi verifikasi untuk memanggil ulang `POST /api/auth/register` dengan cooldown 60 detik. |
