# Asia Dental Lab

Sistem manajemen terpadu untuk laboratorium klinik gigi: pencatatan model gigi
masuk, tracking pengerjaan, manajemen inventori alat, dan verifikasi pengiriman
dengan foto bukti + tanda tangan digital.

## Struktur

```
labs_apps/
├── backend/   Laravel 12 + Sanctum (PHP 8.2, MySQL)
└── frontend/  Next.js 16 + Tailwind (TypeScript, App Router)
```

## Stack

- **Frontend:** Next.js 16, React 19, Tailwind CSS 4, TypeScript
- **Backend:** Laravel 12, Laravel Sanctum (token auth), PHP 8.2
- **Database:** MySQL 8 (via XAMPP) — database `asia_dental_lab`
- **Hosting target:** VPS

## Prasyarat

- XAMPP 8.2 (PHP + MySQL) di `C:\xampp\` (sudah terpasang di mesin ini)
- Composer 2.x di `C:\xampp\php\composer.bat`
- Node.js 20+ dan npm

> **Catatan port:** Backend di-bind ke **8001**, bukan 8000, karena port 8000
> sudah dipakai project `hrd_apps` di mesin ini.

## Menjalankan secara lokal

Pastikan MySQL XAMPP sudah jalan (Control Panel → Start MySQL).

### Backend (Laravel — port 8001)

```powershell
$env:Path = "C:\xampp\php;" + $env:Path
cd D:\labs_apps\backend
php artisan serve --port=8001
```

API base: `http://localhost:8001/api`

### Frontend (Next.js — port 3000)

```powershell
cd D:\labs_apps\frontend
npm run dev
```

UI base: `http://localhost:3000`

## Akun seed (password: `password`)

| Role   | Email                            |
| ------ | -------------------------------- |
| Kepala | kepala@asiadentallab.test        |
| Staf   | staf@asiadentallab.test          |
| Kurir  | kurir@asiadentallab.test         |

Re-seed kapan saja: `php artisan migrate:fresh --seed`

## Endpoint API

Auth (publik):

- `POST /api/auth/register` — body: `name, email, password, role`
- `POST /api/auth/login` — body: `email, password` → returns `{ user, token }`

Auth required (kirim header `Authorization: Bearer <token>`):

- `GET  /api/auth/me`
- `POST /api/auth/logout`
- `GET|POST|PUT|DELETE /api/inventories[/{id}]`
- `GET|POST|PUT|DELETE /api/dental-models[/{id}]`
- `GET|POST|PUT|DELETE /api/deliveries[/{id}]`

Endpoint `dental-models` dan `inventories` sudah berisi logic CRUD penuh
termasuk filter `?q=` dan `?status=`. `deliveries` masih skeleton — perlu
diisi saat membangun fitur upload foto/tanda tangan.

## Skema database

Lihat `backend/database/migrations/`. Tabel utama:

- `users` — id, name, email, password, **role** (`kepala`/`staf`/`kurir`)
- `inventories` — nama_barang, stok_aktual, satuan, keterangan
- `dental_models` — kode_pesanan, asal_klinik, nama_dokter,
  deskripsi_pekerjaan, status, user_id (pencatat), tanggal_masuk
- `deliveries` — dental_model_id, kurir_id, nama_penerima,
  foto_bukti_path, ttd_bukti_path, tanggal_kirim/terima, status

## Halaman yang sudah ada di Frontend

Semua halaman client-side, autentikasi via Sanctum token di `localStorage`.

| Path                              | Fungsi                                              |
| --------------------------------- | --------------------------------------------------- |
| `/`                               | Redirect ke `/dashboard` atau `/login`              |
| `/login`                          | Form login dengan validasi error dari API          |
| `/dashboard`                      | Ringkasan stats + 5 pesanan terbaru                 |
| `/dashboard/dental-models`        | Daftar model gigi + search + filter status         |
| `/dashboard/dental-models/[id]`   | Detail + transisi status + pickup untuk kurir       |
| `/dashboard/dental-models/new`    | **First Win**: form intake model gigi baru          |
| `/dashboard/inventory`            | Daftar inventori dengan low-stock warna             |
| `/dashboard/inventory/new`        | Tambah barang (kepala only)                         |
| `/dashboard/inventory/[id]`       | Detail + edit + hapus barang (kepala only)         |
| `/dashboard/deliveries`           | Daftar pengiriman, filter "Tugas saya" / status     |
| `/dashboard/deliveries/[id]`      | Detail + form selesai pengiriman (foto + tanda tangan) |
| `/dashboard/cari`                 | Pencarian terpadu model + bukti pengiriman (foto+ttd)  |

Modul UI dasar:
- `src/lib/api.ts` — wrapper fetch dengan Bearer token injection
- `src/lib/auth-context.tsx` — `<AuthProvider>` + `useAuth()` hook
- `src/lib/types.ts` — shared TypeScript types untuk payload Laravel
- `src/components/StatusBadge.tsx` — pill badge untuk 6 status pesanan

## Catatan port

Port 3000 sering ditempati oleh project lain (mis. `hrd_apps`). Saat itu
terjadi, Next.js otomatis pindah ke **3001**. CORS backend sudah dibuka untuk
keduanya, jadi tidak perlu ubah konfigurasi.

## Alur pengiriman (sudah berjalan)

1. Staf catat pesanan baru (`status=masuk`)
2. Staf update status lewat halaman detail (`masuk → proses → selesai →
   siap_kirim`)
3. Kurir buka halaman detail pesanan `siap_kirim` → klik **Ambil & antar**
   → backend create `Delivery`, status pesanan jadi `dikirim`
4. Kurir tiba di klinik → buka `/dashboard/deliveries/{id}` → isi nama
   penerima + foto bukti (camera capture, auto-resize 1280px) + tanda
   tangan (canvas pointer events, mouse + touch) → submit
5. Backend simpan foto+ttd ke `storage/app/public/deliveries/{id}/`,
   status delivery jadi `terkirim`, pesanan jadi `terkirim`
6. Halaman detail menampilkan thumbnail bukti + tanggal terima

API: `POST /api/deliveries` (pickup), `POST /api/deliveries/{id}/complete`
(finalize dengan `nama_penerima`, `foto_bukti`, `ttd_bukti` sebagai
base64 data URL).

## Audit log

Setiap perubahan `status` di `dental_models` di-log otomatis ke tabel
`dental_model_audits` lewat [`DentalModelObserver`](backend/app/Observers/DentalModelObserver.php)
(di-attach via attribute `#[ObservedBy]` di model). Yang disimpan:

- `dental_model_id` — pesanan yang diubah
- `user_id` — siapa yang ubah (dari `Auth::id()`)
- `from_status` + `to_status` — transisi (NULL on create)
- `note` — opsional (mis. "Backfilled - status saat ini")
- `created_at` — kapan

API: `GET /api/dental-models/{id}/audits` → array urut terbaru-dulu, eager-load
`user:id,name,role`.

UI: [`<AuditTimeline>`](frontend/src/components/AuditTimeline.tsx) di-mount di
halaman detail model — vertical timeline dengan colored dot per status,
"X → Y oleh Kepala Lab · 29 Mei 2026 15:17". Refetch otomatis tiap
`model.updated_at` berubah (jadi update status langsung muncul di
timeline).

> Catatan: backfill dilakukan via SQL satu kali setelah migration jalan
> (insert satu audit per dental_model yang sudah ada, supaya timeline
> tidak kosong untuk data lama).

## Rate limiting

Dua bucket di [`AppServiceProvider::boot`](backend/app/Providers/AppServiceProvider.php):

| Limiter | Bucket   | Per                    | Dipakai di                          |
| ------- | -------- | ---------------------- | ----------------------------------- |
| `api`   | 240/menit | user.id (atau IP)      | semua route auth:sanctum            |
| `login` | 5/menit   | email + IP (lowercased) | `POST /auth/login` & `/auth/register` |

`api` cukup longgar untuk polling (4 endpoint dashboard × 4 tick/menit = 16,
plus interaksi user) tapi memotong abuse. `login` ketat untuk mitigasi
credential-stuffing, tapi tidak mengunci user yang salah ketik password
beberapa kali. Smoke-tested: 6 percobaan login salah dari email yang sama
menghasilkan 5 × 422 → 1 × 429, sementara email berbeda dari IP yang sama
tetap bisa login.

## Upload foto + tanda tangan (multipart)

Endpoint `POST /api/deliveries/{id}/complete` menerima `multipart/form-data`:

- `nama_penerima` — string
- `foto_bukti` — image file (`jpg`/`jpeg`/`png`/`webp`, max 5 MB) divalidasi
  via Laravel `file|image|mimes:...|max:5120`
- `ttd_bukti` — image file (`png` only, max 1 MB)
- `catatan` — string, opsional

File disimpan ke disk `public` dengan nama hash dari Laravel
(`UploadedFile::store()`), lalu URL-nya dibangun dari `Storage::url()`
lewat accessor `foto_bukti_url` + `ttd_bukti_url` di model. Untuk akses
publik, jalankan `php artisan storage:link` (sudah dilakukan).

Frontend:
- [`api()`](frontend/src/lib/api.ts) deteksi `body instanceof FormData` →
  skip JSON.stringify, skip `Content-Type` header (browser yang set
  boundary multipart-nya).
- [`SignaturePad`](frontend/src/components/SignaturePad.tsx) sekarang
  expose `toBlob(): Promise<Blob | null>` via `canvas.toBlob()`.
- Form delivery convert dataURL foto ke `Blob` via helper `dataURLToBlob`,
  kirim keduanya pakai `FormData.append`.

> Hilang sudah ketergantungan ke base64 yang nambah 33% overhead dan
> bikin payload gampang nubruk default `post_max_size=8M`.

## Push notifications (Web Push, background)

**Real Web Push** — kirim notifikasi ke device walaupun tab tertutup, lewat
Mozilla / FCM / Apple push service.

Backend pakai [`minishlink/web-push`](https://github.com/web-push-libs/web-push-php).
VAPID keypair disimpan di `.env` (`VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY`,
`VAPID_SUBJECT`). Generate fresh keypair untuk tiap environment:

```bash
php -r "require 'vendor/autoload.php'; print_r(Minishlink\WebPush\VAPID::createVapidKeys());"
```

> **Windows XAMPP quirk:** OpenSSL gagal sign EC kalau `OPENSSL_CONF` belum
> diset. [`AppServiceProvider::boot`](backend/app/Providers/AppServiceProvider.php)
> baca `.env` → `putenv()` supaya OpenSSL ext bisa nemu config-nya. Default
> `.env`/`.env.example` sudah set `OPENSSL_CONF=C:\xampp\php\extras\ssl\openssl.cnf`.

### Tabel & endpoint

`push_subscriptions` (`user_id`, `endpoint` TEXT, `endpoint_hash` CHAR(64),
`p256dh`, `auth`). Unique index pakai `endpoint_hash` (SHA-256 dari endpoint)
karena FCM/Mozilla URL panjangnya bisa lewat MySQL InnoDB unique-key limit.

| Endpoint | Fungsi |
| --- | --- |
| `GET /api/push/public-key` | Frontend ambil VAPID public key |
| `POST /api/push/subscriptions` | Daftarkan PushSubscription |
| `DELETE /api/push/subscriptions` | Hapus subscription |

### Dispatcher (queued)

Pemanggil (observer + controller) panggil
[`WebPushService::dispatchToRoles($roles, $payload)`](backend/app/Services/WebPushService.php) —
dispatch [`SendPushNotificationsJob`](backend/app/Jobs/SendPushNotificationsJob.php)
ke queue (`QUEUE_CONNECTION=database`). Request kembalikan langsung tanpa
nunggu round-trip ke FCM/Mozilla (~400ms+ per push).

Queue worker process job → panggil `WebPushService::sendToRoles` (sync
version) → sign VAPID, flush ke push services, prune subscription yang
return **404/410**.

**Jalankan queue worker:**
```bash
php artisan queue:work
# atau test sekali:
php artisan queue:work --once
```

Untuk production: supervisor / systemd di host backend. Lihat
[Laravel queue docs](https://laravel.com/docs/queues#supervisor-configuration).

### Trigger

| Event backend | Yang dipush |
| --- | --- |
| `DentalModel.status` berubah ke `siap_kirim` (lewat observer) | semua `kurir` |
| `DeliveryController::complete` berhasil | semua `kepala` + `staf` |

### Frontend

- [`public/sw.js`](frontend/public/sw.js) — service worker yang handle
  `push` event (`showNotification`) + `notificationclick` (focus + navigate).
- [`src/lib/web-push.ts`](frontend/src/lib/web-push.ts) — `subscribeToPush()`
  register SW, fetch VAPID public key, panggil `pushManager.subscribe`,
  POST hasilnya ke backend.
- [`NotificationPermissionButton`](frontend/src/components/NotificationPermissionButton.tsx)
  panggil `subscribeToPush()` setelah permission `granted` — sekali pas
  pertama enable, lagi otomatis tiap kunjungan untuk refresh subscription
  (backend pakai `updateOrCreate`, jadi idempotent).
- Dashboard layout subscribe ke `serviceWorker` `message` event supaya
  click notifikasi navigate via Next.js router (`event.data.type === "navigate"`).

### Smoke test verified

1. Register fake subscription → 0 jobs di queue
2. Status diubah ke `siap_kirim` → observer dispatch job → **1 job di
   `jobs` table**, request kembali instant (tidak nunggu FCM)
3. `php artisan queue:work --once` → job DONE 425ms (FCM round-trip,
   sekarang out-of-band)
4. WebPush sign via VAPID, POST ke FCM, return **410 Gone** (endpoint
   fake), code log report + delete subscription
5. Jobs left: 0. Subscriptions left: 0. Pipeline E2E jalan.

## In-app notifications (polling, foreground)

[`NotificationManager`](frontend/src/lib/notifications.tsx) di mount di dashboard
layout dan berjalan background tiap **30 detik** (pause saat tab tidak aktif,
langsung refresh saat tab kembali aktif). Untuk tiap role, ada konfigurasi
endpoint dan template pesan:

| Role          | Polled endpoint                         | Diberi tahu saat                  |
| ------------- | --------------------------------------- | --------------------------------- |
| kurir         | `GET /dental-models?status=siap_kirim`  | Ada pesanan baru siap diantar     |
| kepala / staf | `GET /deliveries?status=terkirim`       | Ada delivery yang baru selesai    |

Mekanisme deteksi: setiap tick membandingkan set ID hasil polling dengan
`seenRef` dari tick sebelumnya. ID yang muncul = item baru. **Tick pertama
tidak memicu notifikasi** (hanya merekam baseline), supaya user yang baru
login tidak dihujani notif soal data yang sudah ada.

Output untuk tiap item baru:

1. **Toast in-app** (selalu) — `toast.info(...)` dari [toast-context](frontend/src/lib/toast-context.tsx)
2. **Browser notification** (kalau permission `granted` dan tab tidak fokus) —
   click → fokus window + push ke detail page yang relevan

Permission di-request lewat tombol kecil "Aktifkan notifikasi" di header
([`NotificationPermissionButton`](frontend/src/components/NotificationPermissionButton.tsx))
yang hanya muncul kalau `Notification.permission === "default"`. Tombol
hilang setelah user pilih (granted/denied).

> Catatan: notifikasi hanya jalan saat **ada tab aplikasi yang terbuka**.
> Untuk push beneran (kirim ke device saat browser tertutup), perlu
> service worker + Web Push API + VAPID + backend yang simpan subscription.
> Buat MVP clinic lab, polling cukup karena tab biasanya selalu open.

## Realtime via polling

Halaman utama (dashboard, daftar model, detail model, daftar pengiriman,
detail pengiriman) menarik ulang data setiap **15 detik** lewat hook
[`usePoll`](frontend/src/lib/use-poll.ts). Karakteristik:

- **Tab tidak aktif → polling pause.** Memakai Page Visibility API
  (`document.hidden`) supaya tab background tidak buang bandwidth.
- **Tab kembali aktif → langsung refresh** sekali sebelum kembali ke
  interval normal.
- **Tidak ada loading flicker.** Polling silent — hanya useEffect
  pertama yang menampilkan "Memuat…".
- **Auto-stop saat record final** — halaman detail delivery berhenti
  polling kalau statusnya sudah `terkirim`.
- **Auto-stop saat user submit** — saat kurir submit complete, polling
  pause supaya tidak clobber state.

Setiap halaman ber-polling menampilkan indikator [`<LiveStatus>`](frontend/src/components/LiveStatus.tsx)
(titik hijau berdenyut + "Diperbarui X detik lalu"). Kalau timestamp
berhenti bertambah, ada masalah jaringan ke API.

## Otorisasi per-role (server-side)

Diberlakukan lewat Laravel Policy di `app/Policies/`. UI menyembunyikan
tombol untuk role yang tidak berhak; backend menolak dengan **403** jika
tetap dicoba. Aturan per-resource:

| Resource         | kepala | staf            | kurir                       |
| ---------------- | ------ | --------------- | --------------------------- |
| Inventory view   | ✅     | ✅              | ✅                          |
| Inventory write  | ✅     | ❌ (403)        | ❌ (403)                    |
| DentalModel view | ✅     | ✅              | ✅                          |
| DentalModel write| ✅     | ✅              | ❌ (403)                    |
| Delivery view    | ✅ all | ✅ all          | ✅ hanya milik sendiri      |
| Delivery pickup  | ✅     | ❌ (403)        | ✅                          |
| Delivery update / complete | ✅ | ❌ (403)   | ✅ hanya milik sendiri      |
| Delivery delete  | ✅     | ❌ (403)        | ❌ (403)                    |

Kurir's `index` dipruning di controller (`$query->where('kurir_id', auth()->id())`)
sehingga record orang lain tidak pernah masuk hasil — bukan hanya
disembunyikan UI.

## Deployment

**Split deploy:** Vercel host frontend Next.js, backend Laravel butuh host
PHP terpisah (VPS / Forge / Railway / Fly.io). API berbasis Sanctum token
di `localStorage` — tidak butuh cookie cross-domain, jadi pilihan host
backend bebas.

### Frontend (Vercel)

1. **Push repo ke GitHub** (kalau belum). Vercel mendeteksi project Next.js
   secara otomatis.
2. **Vercel → New Project → Import** repo ini.
3. **Root Directory**: set ke `frontend` (penting — backend tidak perlu
   di-bundle ke Vercel).
4. **Framework Preset**: Next.js (auto-detect dari [vercel.json](frontend/vercel.json)).
5. **Environment Variables**: tambah satu key:
   ```
   NEXT_PUBLIC_API_URL=https://api.your-backend-domain.com/api
   ```
   (Lihat [frontend/.env.example](frontend/.env.example).)
6. **Deploy.** Vercel jalankan `next build` (sudah lulus locally — 12
   route, 9 static + 3 dynamic).

`vercel.json` di frontend menambahkan security headers
(`X-Content-Type-Options`, `X-Frame-Options: DENY`, `Referrer-Policy`,
`Permissions-Policy` dengan `camera=(self)` supaya capture foto kurir
tetap jalan).

### Backend (VPS / Forge / Railway)

Step minimum:

1. PHP 8.2+, MySQL 8 / MariaDB.
2. Clone repo, masuk ke `backend/`, jalankan:
   ```bash
   composer install --no-dev --optimize-autoloader
   cp .env.example .env
   # edit .env: APP_KEY, DB credentials, FRONTEND_URL=<vercel-url>
   php artisan key:generate
   php artisan migrate --force
   php artisan db:seed --force   # opsional
   php artisan storage:link
   php artisan config:cache
   php artisan route:cache
   ```
3. nginx + PHP-FPM serve `public/`. Aktifkan HTTPS (Let's Encrypt).
4. Supervisor untuk queue worker kalau pakai queue (saat ini queue=database,
   tapi belum ada job berjalan — opsional).

### CORS untuk Vercel

Backend `.env` butuh `FRONTEND_URL` yang sesuai. Multi-value pakai koma:

```
FRONTEND_URL=https://asiadentallab.vercel.app,https://staging.asiadentallab.vercel.app
```

Untuk **preview deployments** Vercel (URL acak `*.vercel.app`), set
pattern regex:

```
FRONTEND_PREVIEW_PATTERN="/^https:\\/\\/asiadentallab-[a-z0-9-]+-yourteam\\.vercel\\.app$/"
```

(`config/cors.php` baca dua env ini — fallback ke `localhost:3000/3001`
untuk dev tetap jalan.)

## Hal yang belum dikerjakan

1. **Backend hosting otomatis** — pilihan: Laravel Forge (klik-and-deploy
   ke VPS dengan auto-deploy from GitHub), Railway (PaaS, auto SSL),
   atau VPS DIY. README di atas adalah variant manual VPS.

> ⚠️ Next.js 16 punya breaking changes dari versi sebelumnya. Sebelum
> menulis kode frontend, baca `frontend/AGENTS.md` dan dokumentasi di
> `frontend/node_modules/next/dist/docs/`.
