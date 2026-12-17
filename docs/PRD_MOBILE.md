# Product Requirements Document (PRD) — Concert-Go Mobile (Customer App)

> **Versi Dokumen:** 1.0 (Mobile Customer Edition)  
> **Tanggal:** 16 Desember 2026  
> **Nama Aplikasi:** Concert Go (`concert-go-mobile`)  
> **Platform:** Android & iOS via React Native + Expo SDK 58 (Expo Go Compatible)  
> **Backend API:** Go (Gin + PostgreSQL + Redis) di `mobile/mobile-be` (`/api/*`)  
> **Identitas Visual:** Warm Editorial (*Espresso, Caramel & Cream*) — selaras 100% dengan Web v2.0

---

## 1. Ringkasan Eksekutif & Tujuan Produk

**Concert-Go Mobile** adalah aplikasi pendamping resmi berbasis React Native (Expo Go) yang difokuskan untuk **Pelanggan (Customer / Penonton Konser)**. Aplikasi ini memindahkan seluruh pengalaman inti pembelian tiket konser dari web `concert-go-fe` ke pengalaman mobile-first yang cepat, responsif, dan siap digunakan langsung di gerbang venue.

### Prinsip Produk
1. **Satu Sumber Data Nyata (*Single Source of Truth*):** Terhubung langsung ke API backend Go (`mobile/mobile-be`). Tidak ada pemisahan "Mode Demo" atau data dummy paralel; seluruh konser, stok tiket, pesanan, pembayaran, dan QR e-ticket bersumber langsung dari backend.
2. **Identitas Visual Konsisten:** Mengadopsi bahasa desain *Warm Editorial (Coklat Krem-an / Espresso, Caramel & Cream)* dari web Concert-Go v2.0 sehingga pengguna merasakan kesinambungan brand di web maupun mobile.
3. **Expo Go First:** Seluruh fitur menggunakan modul native yang sudah dibundel di Expo Go SDK 58 (tanpa perlu custom native build lokal), sehingga mudah diuji di perangkat Android maupun iOS secara instan.
4. **Siap Venue (*Venue-Ready E-Ticket*):** E-Ticket QR Code di-cache secara aman ke penyimpanan lokal (`AsyncStorage`) setelah dimuat dari server agar tetap dapat ditampilkan ketika koneksi seluler di lokasi konser kurang stabil.

---

## 2. Target Pengguna & Hak Akses

| Peran | Deskripsi | Hak Akses di Mobile App |
| :--- | :--- | :--- |
| **Guest (Belum Login)** | Pengunjung yang baru membuka aplikasi | Jelajah daftar konser, pencarian & filter konser, melihat detail konser, melihat kelas tiket & ketersediaan kursi, halaman Login / Register / Lupa Kata Sandi. |
| **Customer (`USER`)** | Pembeli & pemegang tiket yang terautentikasi | Semua akses Guest + memilih & memesan tiket (Checkout), menerapkan voucher, menyelesaikan/membatalkan pembayaran, melihat riwayat pesanan, menampilkan & menyimpan QR Code E-Ticket, serta mengelola profil & keamanan akun. |

> **Catatan Backend RBAC:** Endpoint `POST /api/orders/checkout` dan `POST /api/vouchers/validate` mensyaratkan role **`USER`** (`middleware.RequireRole("USER")`). Jika pengguna login dengan role non-USER (mis. Admin/Organizer/Staff), aplikasi harus memberikan informasi yang jelas ketika mencoba checkout.

---

## 3. Alur Pengguna Utama (*End-to-End Customer Flow*)

```mermaid
flowchart TD
    A[Buka Aplikasi] --> B[Tab Beranda / Daftar Konser]
    B --> C[Detail Konser]
    C --> D[Pilih Kelas Tiket & Fase Harga]
    D --> E{Tipe Kelas Tiket?}
    E -->|AREA| F[Atur Jumlah Tiket]
    E -->|SEATED| G[Pilih Kursi di Seat Map]
    F --> H{Sudah Login USER?}
    G --> H
    H -->|Belum| I[Login / Register + OTP]
    I --> J[Layar Checkout]
    H -->|Sudah| J
    J --> K[Terapkan Voucher & Pilih Metode Bayar]
    K --> L[POST /api/orders/checkout + Idempotency-Key]
    L --> M{Provider Pembayaran}
    M -->|Midtrans| N[WebView Midtrans Snap]
    M -->|Mock Dev| O[Konfirmasi Mock Pay Dev]
    N --> P[Refresh Status Order]
    O --> P
    P --> Q[Tab Pesanan / Detail Pesanan]
    Q -->|Status PAID| R[Tab E-Ticket Saya & QR Code Boarding Pass]
```

---

## 4. Spesifikasi Fungsional Rinci

### 4.1 Autentikasi & Manajemen Sesi (`Register / Login`)
**Tujuan:** Memberikan akses aman berbasis JWT dengan *automatic token refresh* dan penyimpanan terenkripsi.

- **F1.1 Login Email & Kata Sandi**
  - Input: `email` (validasi format email) dan `password` (toggle tampilkan/sembunyikan).
  - Endpoint: `POST /api/auth/login`.
  - Setelah sukses: simpan `accessToken`, `refreshToken`, dan `expiresAt` di `expo-secure-store`, ambil/simpan data user, lalu arahkan ke layar asal (`redirectTo`, mis. Checkout) atau Tab Beranda.
- **F1.2 Register Akun Baru + Verifikasi OTP Email**
  - Form Register: `name` (2–100 karakter), `email` (max 100), `password` (min 8 karakter, indikator kekuatan kata sandi), dan `confirmPassword`.
  - Endpoint: `POST /api/auth/register` → lanjut otomatis ke layar **Verifikasi OTP** (`6 digit`).
  - Endpoint verifikasi: `POST /api/auth/verify-otp` (`{ email, otp }`) → langsung mengembalikan `user` + `tokens` dan meloginkan pengguna.
  - **Kirim Ulang OTP:** Karena backend tidak memiliki endpoint resend khusus, payload registrasi disimpan sementara **di memori saja** (tidak di disk) agar tombol *Kirim Ulang Kode* (dengan cooldown 60 detik) dapat memanggil ulang `POST /api/auth/register`. Jika aplikasi ditutup sebelum verifikasi, pengguna diminta mengisi ulang form pendaftaran.
- **F1.3 Lupa Kata Sandi & Reset Kata Sandi**
  - Langkah 1: input `email` → `POST /api/auth/forgot-password`.
  - Langkah 2: input `otp` (6 digit) + `newPassword` + konfirmasi → `POST /api/auth/reset-password`.
- **F1.4 Auto-Refresh Token & Persistensi Sesi**
  - Saat aplikasi dibuka (*cold start*): cek token di `expo-secure-store` → panggil `GET /api/auth/me` (atau refresh otomatis jika `accessToken` kedaluwarsa via `POST /api/auth/refresh` menggunakan *single-flight promise lock* agar tidak terjadi race condition).
  - Jika `refreshToken` invalid/expired (`400/401/403`), bersihkan sesi lokal dan arahkan ke status Guest dengan notifikasi ramah.
- **F1.5 Profil Ringkas, Ubah Kata Sandi & Logout**
  - Tab Profil menampilkan nama, email, foto profil (`avatarUrl`), tautan edit nama/avatar (`PUT /api/users/me` multipart), ubah kata sandi (`POST /api/auth/change-password`), dan tombol **Keluar** (`POST /api/auth/logout` — membersihkan sesi lokal lebih dulu agar logout selalu responsif).

**Kriteria Penerimaan (AC):**
- Pengguna dapat mendaftar, memverifikasi OTP 6 digit, login, menutup & membuka ulang aplikasi tanpa harus login lagi, serta logout bersih.
- Pesan error validasi dari backend ditampilkan secara jelas dalam bahasa Indonesia.

---

### 4.2 Melihat Daftar Konser (Beranda & Eksplorasi)
**Tujuan:** Memudahkan pelanggan menemukan konser yang sedang dibuka penjualannya dengan cepat.

- **F2.1 Daftar Konser Publik**
  - Endpoint: `GET /api/events?page=1&limit=12&search=&city=&category=&status=PUBLISHED`.
  - Menampilkan **Featured Hero Carousel** (konser pilihan/terdekat di bagian atas) diikuti daftar kartu konser.
  - Setiap kartu konser menampilkan: banner gambar (resolusi otomatis URL relatif `/uploads/...` ke host backend + fallback placeholder), badge kategori/genre, badge status penjualan (*Tersedia* / *Penjualan Ditutup*), judul konser, tanggal & jam mulai, nama venue & kota.
- **F2.2 Pencarian & Filter**
  - Search bar dengan *debounce* 350ms (`search` berdasarkan nama acara/lokasi/kota).
  - Filter horizontal chip untuk **Kota** (Semua, Jakarta, Bandung, Yogyakarta, Solo, Surabaya, Bali) dan **Kategori/Genre** (Semua, Pop Indonesia, Dangdut & Koplo, Indie & Folk, Rock & Alternatif, Jazz & Soul, R&B & Hip-Hop, Orkestra & Etnik Nusantara, EDM & Elektronik).
- **F2.3 Interaksi Mobile Native**
  - *Pull-to-refresh* untuk memuat ulang data konser terbaru.
  - *Pagination / Load More* (`onEndReached`) mengikuti objek `pagination` dari `GlobalResponse`.
  - *Skeleton Loader* saat memuat awal, *Empty State* dengan tombol reset filter, dan *Error State* dengan tombol coba lagi.

---

### 4.3 Detail Konser
**Tujuan:** Menyajikan informasi lengkap konser agar pelanggan yakin sebelum memilih tiket.

- **F3.1 Informasi Utama Konser**
  - Endpoint: `GET /api/events/:id` (dipanggil paralel bersama `GET /api/events/:id/ticket-types`).
  - Header visual poster rasio lebar dengan tombol Kembali & Bagikan (`Share`).
  - Metadata lengkap: judul konser, kategori, status penjualan (`isSalesOpen` & `ticketSummary.soldOut`), tanggal & rentang waktu (`startTime` – `endTime` dalam format WIB/lokal Indonesia), nama venue & kota, serta deskripsi acara lengkap.
- **F3.2 Lineup Artis & Promotor**
  - Daftar **Lineup Artis** (`artists[]`): kartu/chip dengan `avatarUrl`, nama artis, dan bio singkat.
  - Informasi **Promotor** (`leadOrganizer` & `coOrganizers`): nama organisasi & logo.
- **F3.3 Pratinjau Ringkas Harga & Sticky Action Bar**
  - Sticky bottom bar menampilkan *"Mulai dari Rp X"* (`ticketSummary.lowestPrice` atau harga terendah dari fase aktif), sisa total kuota (`ticketSummary.totalAvailable`), dan tombol CTA **"Pilih Tiket"**.
  - Jika `soldOut === true` atau `isSalesOpen === false`, tombol dinonaktifkan dengan label *"Tiket Habis"* atau *"Penjualan Ditutup"*.

---

### 4.4 Memilih Kelas Tiket (& Pemilihan Kursi untuk `SEATED`)
**Tujuan:** Memungkinkan pelanggan memilih kategori tiket, fase harga aktif, kuantitas, serta kursi bernomor jika berlaku.

- **F4.1 Daftar Kelas Tiket & Fase Harga Aktif**
  - Endpoint: `GET /api/events/:id/ticket-types`.
  - Menampilkan setiap `BackendTicketType`:
    - Nama kelas tiket (mis. VIP, Festival, CAT 1), deskripsi, badge tipe (`AREA` / `SEATED`), dan sisa kuota (`availableCount`).
    - Penentuan fase harga aktif (`pricingPhases`): memilih fase dengan `isActive === true` (atau dalam rentang `startAt <= now <= endAt`) dan sisa kuota fase `quota == null ? null : max(0, quota - sold - reserved)`. Jika ada beberapa fase aktif, pengguna dapat melihat nama fase (mis. *Early Bird*, *Presale 1*, *Regular*) dan harganya dalam format Rupiah.
- **F4.2 Pengaturan Jumlah Tiket (`AREA`)**
  - Kontrol stepper `−` / `+` per kelas tiket.
  - Menegakkan batas maksimal tiket per transaksi (default **5 tiket total per order** sesuai `DefaultOrderSettings().MaxTicketsPerOrder = 5` di backend, serta tidak melebihi sisa kuota `availableCount` maupun sisa fase harga).
- **F4.3 Pemilihan Kursi (`SEATED`)**
  - Jika pengguna memilih kelas tiket dengan `seatingType === "SEATED"`, aplikasi memuat peta kursi via `GET /api/ticket-types/:ticketTypeId/seats`.
  - Menampilkan **Seat Map Interaktif**:
    - Indikator posisi **PANGGUNG (STAGE)** di bagian atas.
    - Grid kursi dikelompokkan per `rowLabel` (Baris A, B, C, dst.) dan diurutkan berdasarkan `seatNumber`.
    - Legenda warna jelas: **Tersedia** (`AVAILABLE`), **Dipilih** (`SELECTED` — Caramel/Espresso), **Dipesan/Terjual** (`RESERVED`/`SOLD` — disabled).
    - Jumlah kursi yang dipilih otomatis menyinkronkan `quantity` dan array `seatIds` untuk item tersebut.
- **F4.4 Sticky Ringkasan & Transisi ke Checkout**
  - Sticky bar bawah menampilkan total tiket terpilih & estimasi subtotal + tombol **"Lanjut Checkout"**.
  - Jika pengguna belum login, simpan state pilihan tiket di `checkout.store.ts`, arahkan ke `/(auth)/login?redirect=/checkout`, dan setelah login berhasil langsung kembali ke layar Checkout tanpa kehilangan pilihan tiket.

---

### 4.5 Memesan Tiket (Checkout, Voucher & Pembayaran)
**Tujuan:** Menyelesaikan reservasi tiket secara idempoten, transparan dalam rincian biaya, dan aman terhadap duplikasi transaksi.

- **F5.1 Ringkasan Pesanan & Data Pemesan**
  - Menampilkan detail konser, daftar item (`ticketTypeName`, `pricingPhaseName`, `quantity`, `seatLabels` jika `SEATED`, subtotal), serta data pemesan (`name`, `email`) dari akun aktif.
- **F5.2 Validasi Kode Voucher (Opsional)**
  - Input kode voucher + tombol **"Terapkan"** (dan tombol hapus voucher).
  - Endpoint: `POST /api/vouchers/validate` dengan payload `{ items: [{ ticketTypeId, pricingPhaseId, quantity }], voucherCodes }`.
  - Memperbarui rincian harga secara akurat dari server: `subtotalAmount`, `discountAmount`, `platformFeeAmount` (5%), dan `totalAmount`.
- **F5.3 Pemilihan Metode Pembayaran**
  - Pilihan kanal pembayaran selaras dengan `midtrans-channels.ts`:
    1. `QRIS` — QRIS Instan
    2. `Virtual Account` — BCA, Mandiri, BNI, BRI, Permata, CIMB, BSI
    3. `E-Wallet` — GoPay, ShopeePay, DANA, OVO
    4. `Kartu Kredit / Debit` — Visa, Mastercard, JCB
    5. `Gerai Retail` — Alfamart, Indomaret
    6. `PayLater` — Akulaku, Kredivo
- **F5.4 Pembuatan Pesanan (*Idempotent Checkout*)**
  - Endpoint: `POST /api/orders/checkout` dengan header wajib `Idempotency-Key: <UUID v4>` (menggunakan `expo-crypto` `randomUUID()`).
  - Payload: `{ items: [{ ticketTypeId, pricingPhaseId, quantity, seatIds? }], voucherCodes?, paymentMethod }`.
  - Idempotency key dipertahankan untuk percobaan retry pada keranjang yang sama, dan di-regenerate ketika item/voucher berubah, mencegah *double order*.
- **F5.5 Layar Pembayaran & Status Reservasi**
  - Menampilkan **Timer Hitung Mundur** hingga `order.expiresAt` (default 15 menit dari backend).
  - **Jalur Pembayaran:**
    - **Midtrans (`payment.paymentUrl` tersedia dan provider `midtrans`):** Buka `payment.paymentUrl` di dalam `react-native-webview` (didukung tombol fallback buka di browser sistem `expo-web-browser`), deteksi URL selesai/tutup, lalu panggil ulang `GET /api/orders/:id` untuk menyinkronkan status.
    - **Mock Payment Dev (`payment.provider === "mock"`):** Tampilkan kartu ringkas pembayaran dev dengan tombol **"Konfirmasi Bayar Sekarang"** yang memanggil `POST /api/orders/:id/mock-pay` → status langsung berubah ke `PAID` dan E-Ticket otomatis diterbitkan.
  - **Pembatalan Pesanan:** Tombol **"Batalkan Pesanan"** dengan dialog konfirmasi → `POST /api/orders/:id/cancel` (mengembalikan kuota tiket/kursi di backend).

---

### 4.6 Melihat Riwayat Pesanan
**Tujuan:** Memudahkan pelanggan memantau seluruh transaksi, melanjutkan pembayaran tertunda, atau membuka detail invoice & tiket.

- **F6.1 Daftar Riwayat Pesanan (`Tab Pesanan`)**
  - Endpoint: `GET /api/orders?page=1&limit=15&status=`.
  - Chip filter status: **Semua**, **Menunggu Bayar** (`PENDING`), **Lunas** (`PAID`), **Kedaluwarsa** (`EXPIRED`), **Dibatalkan** (`CANCELLED`), **Refund** (`REFUNDED`).
  - Setiap kartu pesanan menampilkan: `orderCode`, badge status berwarna sesuai design system, tanggal pembuatan, jumlah total (`totalAmount`), dan sisa countdown bayar (khusus status `PENDING`).
  - Mendukung *pull-to-refresh* dan *pagination*.
- **F6.2 Detail Pesanan (`/orders/[id]`)**
  - Endpoint: `GET /api/orders/:id`.
  - Menampilkan:
    - Header status + `orderCode` (dengan tombol salin `expo-clipboard`).
    - Countdown bayar + tombol **"Lanjutkan Pembayaran"** & **"Batalkan Pesanan"** jika status `PENDING`.
    - Rincian item tiket (`items[]`), subtotal, potongan voucher (`discountAmount`), biaya platform (`platformFeeAmount`), dan `totalAmount`.
    - Detail pembayaran (`payment.provider`, `paymentMethod`, `status`, `paidAt`).
    - Daftar E-Ticket yang diterbitkan (`tickets[]`) dengan pintasan langsung ke layar QR Code tiap tiket jika status `PAID`.

---

### 4.7 Melihat QR Code Tiket — Dompet E-Ticket (Bonus)
**Tujuan:** Memberikan pengalaman *boarding pass* digital yang elegan, cepat diakses di gerbang konser, dan tetap terbaca meski sinyal lemah.

- **F7.1 Dompet E-Ticket (`Tab Tiket`)**
  - Memuat daftar pesanan berstatus `PAID` (`GET /api/orders?status=PAID`) dan mengambil detail tiket (`tickets[]`) + metadata konser terkait.
  - Pengelompokan tab kecil: **Aktif (`ISSUED`)** dan **Riwayat (`USED` / `REVOKED`)**.
  - **Offline Cache:** Data E-Ticket terakhir yang berhasil dimuat disimpan di `AsyncStorage` (terikat per `userId`, dibersihkan saat logout) sehingga saat dibuka tanpa koneksi, pengguna tetap dapat melihat tiket & QR Code miliknya dengan indikator kecil *"Mode Offline — Data Tersimpan"*.
- **F7.2 Kartu Boarding Pass & QR Code (`/tickets/[ticketId]`)**
  - Desain *Collectible Boarding Pass* (latar `#FFFDF9`, header `#2A1C14` dengan aksen `#D4A977`, garis perforasi putus-putus).
  - **Render QR Code Asli:** Menggunakan `react-native-qrcode-svg` dengan payload langsung dari `ticket.qrToken` (format yang sama persis dengan yang divalidasi oleh `POST /api/events/:id/tickets/check-in` di Staff Scanner).
  - Latar QR wajib putih bersih (`#FFFFFF`) dengan *quiet zone* memadai agar pemindai kamera bekerja instan.
  - Menampilkan: `ticketCode` (monospace + tombol Salin), nama konser, tanggal & jam, lokasi venue, kelas tiket, label kursi (jika ada), status badge (`Aktif / Siap Scan`, `Sudah Check-In` + timestamp `checkedInAt`, atau `Dibatalkan`), dan tombol **Perbesar QR (Fullscreen Modal)** serta **Bagikan**.

---

## 5. Kontrak API Backend (`mobile/mobile-be`)

Base URL: `EXPO_PUBLIC_API_URL` (contoh: `http://<IP-LAN-PC>:8080/api` untuk HP fisik Expo Go, atau `http://10.0.2.2:8080/api` untuk Android Emulator).
Format respons standar backend (`GlobalResponse<T>`):
```json
{
  "message": "string",
  "data": {},
  "pagination": { "currentPage": 1, "nextPage": 2, "prevPage": null, "totalPage": 5, "totalRecords": 50 },
  "reqId": "uuid",
  "status": "T"
}
```

| Domain | Method & Endpoint | Auth | Kegunaan di Mobile |
| :--- | :--- | :--- | :--- |
| **Auth** | `POST /api/auth/register` | Publik | Pendaftaran akun pelanggan & kirim OTP |
| **Auth** | `POST /api/auth/verify-otp` | Publik | Verifikasi OTP 6 digit & auto-login |
| **Auth** | `POST /api/auth/login` | Publik | Login email & kata sandi |
| **Auth** | `POST /api/auth/refresh` | Publik (Refresh Token) | Perbarui `accessToken` otomatis |
| **Auth** | `POST /api/auth/logout` | Publik (Refresh Token) | Revoke sesi refresh token |
| **Auth** | `POST /api/auth/forgot-password` | Publik | Minta OTP reset kata sandi |
| **Auth** | `POST /api/auth/reset-password` | Publik | Reset kata sandi dengan OTP |
| **Auth** | `GET /api/auth/me` | Bearer JWT | Ambil profil pengguna aktif |
| **Auth** | `POST /api/auth/change-password` | Bearer JWT | Ubah kata sandi akun |
| **User** | `PUT /api/users/me` | Bearer JWT | Ubah nama & avatar (`multipart/form-data`) |
| **Event** | `GET /api/events` | Publik | Katalog konser (`page, limit, search, city, category, status`) |
| **Event** | `GET /api/events/:id` | Publik | Detail konser, lineup artis, promotor, ringkasan harga |
| **Ticket** | `GET /api/events/:id/ticket-types` | Opsional JWT | Daftar kelas tiket, sisa kuota, dan fase harga |
| **Ticket** | `GET /api/ticket-types/:ticketTypeId/seats` | Opsional JWT | Daftar kursi untuk kelas tiket bertipe `SEATED` |
| **Voucher** | `POST /api/vouchers/validate` | Bearer (`USER`) | Validasi kode promo & simulasi rincian total |
| **Order** | `POST /api/orders/checkout` | Bearer (`USER`) + `Idempotency-Key` | Buat pesanan & reservasi kuota/kursi |
| **Order** | `GET /api/orders` | Bearer JWT | Daftar riwayat pesanan milik user (`page, limit, status`) |
| **Order** | `GET /api/orders/:id` | Bearer JWT | Detail pesanan, status bayar, & daftar E-Ticket (`qrToken`) |
| **Order** | `POST /api/orders/:id/cancel` | Bearer JWT | Batalkan pesanan berstatus `PENDING` |
| **Order** | `POST /api/orders/:id/mock-pay` | Bearer JWT (Dev Mock) | Simulasi pelunasan cepat saat `PAYMENT_PROVIDER=mock` |

---

## 6. Sistem Desain & Keselarasan Layout Web → Mobile (*Warm Editorial — Espresso, Caramel & Cream*)

Seluruh tata letak (*layout*) layar mobile dirancang mengikuti komposisi dan identitas visual halaman web `concert-go-fe` (*Coklat Krem-an / Warm Editorial*), diadaptasi secara ergonomis untuk satu kolom layar ponsel:

### 6.1 Pemetaan Layout per Layar (Web → Mobile)
1. **Header & Beranda Editorial (`ConcertGoEditorialLanding` + `HeroTicketSlider` → Tab Beranda):**
   - **Top Bar:** Logo resmi Concert-Go (`Logo.png`) di dalam kotak *brand mark* `#FFFDF9`, judul `Concert-Go` + sublabel `KURASI KONSER RESMI`, serta pintasan cepat status akun / jumlah tiket aktif.
   - **Hero Editorial:** Pil *eyebrow* (`KURASI KONSER RESMI`), judul editorial tebal dengan aksen caramel/terracotta, diikuti **Hero Ticket Slider** (bingkai poster ber-border `#FFFDF9` + kartu *floating* tumpang tindih di bawah poster dengan badge status, venue, garis putus-putus, harga mulai, dan tombol `"Pilih Tiket"`).
   - **Filter Toolbar Panel (`#F3ECE1`):** Kolom pencarian *real-time*, chip filter cepat (`Semua`, `Tersedia`, `VIP`, `< Rp500rb`), strip chip **Kota**, dan strip chip **8 Genre Musik Indonesia**.
   - **Concert Card (`ConcertCard`):** Poster dengan stempel tanggal (*date stamp* hari + bulan di kiri atas), badge status di kiri bawah, kategori caramel uppercase, judul, musisi/promotor, baris ikon `MapPin` & `Clock` berwarna caramel, pemisah garis putus-putus, harga `"Mulai dari Rp ..."` di kiri dan tombol pil espresso `"Pilih Tiket"` di kanan.
   - **Promo Banner Card:** Kartu aksen gelap gradien espresso (`#2A1C14` → `#3E271B`) dengan kotak kode promo garis putus-putus emas (`#D4A977`) dan salin satu sentuhan.
2. **Detail Konser (`EventDetailView` → `/events/[id]`):**
   - Poster editorial penuh dengan stempel tanggal, tombol Kembali & Bagikan, judul + badge status, grid kartu metadata (Tanggal, Jam, Venue & Kota, Promotor), deskripsi acara, kartu *Lineup Artis*, pratinjau kelas tiket, dan sticky bar bawah espresso.
3. **Pemilihan Kelas Tiket & Kursi (`SeatSelectorGrid` → `/events/[id]/tickets`):**
   - Daftar kartu kelas tiket dengan badge fase harga aktif & sisa kuota; untuk kelas `SEATED` menampilkan blok **PANGGUNG (STAGE)**, legenda warna kursi, dan grid kursi per baris (`rowLabel`).
4. **Checkout & Detail Pesanan (`CheckoutView` + `OrderProgressStepper` → `/checkout`, `/orders/[id]`):**
   - Header espresso gelap lengkap dengan **Order Progress Stepper 3 langkah** (*Pesanan Dibuat* → *Pembayaran* → *E-Ticket QR Terbit*) beraksen emas `#D4A977`, kartu rincian item, kotak voucher, kartu 6 metode pembayaran, dan rincian harga transparan.
5. **E-Ticket Boarding Pass (`ConcertTicketPass` → Tab Tiket & `/tickets/[ticketId]`):**
   - Kartu bergaya tiket cetak fisik asli: masthead gelap `CONCERT-GO · OFFICIAL E-TICKET`, stempel status (`ADMIT ONE · VALID` / `CHECKED IN` / `VOID · DICABUT`), grid metadata (`TANGGAL`, `WAKTU`, `VENUE`, `KELAS`, `KURSI`, `PEMEGANG`), garis sobek perforasi dengan lengkungan *notch* kiri-kanan, area sobekan QR Code (`react-native-qrcode-svg`) berlatar putih murni + barcode 1D tipis SVG + kode tiket monospace & tombol salin/perbesar.

### 6.2 Design Tokens Warm Editorial

| Token | Hex | Penggunaan Mobile |
| :--- | :--- | :--- |
| `bgPrimary` | `#FAF6F0` | Latar utama setiap layar (`ScreenContainer`) |
| `bgSecondary` | `#F3ECE1` | Surface filter bar, tab bar, container sekunder |
| `bgCard` | `#FFFDF9` | Kartu konser, kartu kelas tiket, form input, boarding pass |
| `bgMuted` | `#E7DDD0` | Border halus, divider, track skeleton |
| `espresso` | `#2A1C14` | Teks judul utama, tombol primer, header boarding pass, tab aktif |
| `cocoa` | `#4A3426` | Teks isi / subjudul, state hover/pressed tombol primer |
| `mocha` | `#7A5E4B` | Teks sekunder, metadata venue/tanggal, ikon tidak aktif |
| `latte` | `#A58B76` | Placeholder input, teks disabled |
| `caramel` | `#B87A4B` | Aksen interaktif, border aktif/fokus, harga sorotan, kursi dipilih |
| `terracotta` | `#9A5530` | Status hampir habis / error / tombol bahaya |
| `gold` | `#D4A977` | Aksen promo & badge VIP pada permukaan gelap (`espresso`) |
| `sage` | `#5A6E4C` | Status Tersedia / Lunas (`PAID`) / Tiket Aktif (`ISSUED`) |
| `sageBg` | `#EBF0E6` | Latar badge status sukses/tersedia |
| `lowBg` | `#F7E8DE` | Latar badge status peringatan/error lembut |

### Standar Mobile UX & Aksesibilitas
- **Touch Target Minimal:** `44x44 pt` untuk seluruh tombol, chip filter, stepper, dan sel kursi.
- **Safe Area:** Seluruh layar menggunakan `react-native-safe-area-context` agar rapi di notch iOS maupun navigation bar Android.
- **Keyboard Handling:** Form auth & checkout memakai `KeyboardAvoidingView` + `ScrollView` (`keyboardShouldPersistTaps="handled"`).
- **Haptic Feedback:** Getaran halus (`expo-haptics`) saat memilih kursi, menambah tiket, menyalin kode, dan berhasil menyelesaikan pembayaran.
- **Bahasa Antarmuka:** Bahasa Indonesia natural, format tanggal `DD MMM YYYY • HH:mm WIB`, dan format mata uang `Rp 1.250.000`.

---

## 7. Kebutuhan Non-Fungsional & Batasan Teknis

1. **Kompatibilitas Expo Go:** Tidak menambahkan pustaka native di luar daftar modul bawaan Expo Go SDK 58.
2. **Keamanan Token:** `accessToken` dan `refreshToken` disimpan di `expo-secure-store` (Keychain iOS / Keystore Android), bukan plain `AsyncStorage`.
3. **Koneksi Jaringan Lokal:** `EXPO_PUBLIC_API_URL` mudah dikonfigurasi via `.env` tanpa mengubah kode, dan media relatif (`/uploads/...`) otomatis dipetakan ke origin backend (`API_URL` tanpa suffix `/api`).
4. **Kualitas Kode:** 100% lulus `npm run typecheck` (`tsc --noEmit`), `npm run lint` (`expo lint`), dan `npx expo-doctor` (20/20 checks).
5. **Di Luar Cakupan v1.0 (Out of Scope):** Dashboard Admin, Workspace Organizer, Scanner Kamera Staff, Pengajuan Refund kompleks, dan Google OAuth native (dapat ditambahkan pada fase v1.1 jika `GOOGLE_REDIRECT_URL` backend disesuaikan untuk deep-link mobile `concertgo://`).
