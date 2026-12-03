# Rencana Integrasi Multi-Akun, Profil, Kelas Saya & Bank Soal

Menghadirkan sistem akun terintegrasi di mana setiap pengguna Gmail memiliki ruang kerja pribadi—mencakup **Profil & Riwayat Kuis**, **Kelas Saya (CRUD & Akses Admin Penuh)**, dan **Bank Soal Pribadi (CRUD & Berbagi Paket Soal via Kode)**—yang terhubung mulus melalui bilah navigasi atas yang ringkas.

---

## User Review & Critical Decisions

> [!IMPORTANT]
> Seluruh keputusan inti di bawah ini telah disesuaikan dengan jawaban Anda pada tahap klarifikasi sebelumnya. Silakan tinjau poin pelengkap agar siap dieksekusi.

- **Aturan Akses Admin (Terkonfirmasi)**: Setiap akun Gmail menjadi **Admin penuh di kelas buatannya sendiri** (dapat langsung membuka Dashboard Admin kelas miliknya tanpa PIN tambahan), sementara akses ke kelas milik pengguna lain hanya sebagai peserta melalui kode kelas (kecuali pemilik membuka akses dengan PIN ruang).
- **Cakupan Halaman & CRUD Akun (Terkonfirmasi)**:
  1. **Profil Akun**: Edit nama tampilan, pilih lencana/layar kapal default, lihat ringkasan statistik bermain, serta kelola riwayat kuis, skor, pembahasan, dan unduh ulang sertifikat PNG pribadi.
  2. **Kelas Saya**: Buat kelas baru (dengan kode ruang unik), edit konfigurasi/nama kelas, buka panel Admin kelas, salin tautan & kode QR undangan, dan hapus kelas milik sendiri.
  3. **Bank Soal Pribadi**: Buat, ubah, impor/ekspor CSV, dan hapus paket soal pribadi, terapkan langsung ke salah satu kelas milik sendiri, serta buat kode berbagi paket soal.
- **Integrasi Antar Akun (Terkonfirmasi)**: Antar akun terhubung melalui **gabung kelas via kode ruang** dan **berbagi paket soal via kode** (akun penerima dapat melihat pratinjau lalu menyalin paket soal tersebut ke Bank Soal pribadinya).
- **Tata Letak Navigasi (Terkonfirmasi)**: **Bilah navigasi atas ringkas** muncul setelah pengguna masuk (login Gmail atau Mode Tamu), disembunyikan saat kuis sedang berlangsung agar arena bermain tetap fokus.
- **Default Perilaku Mode Tamu (Untuk Konfirmasi)**: Pengguna **Mode Tamu** tetap dapat langsung berlatih dan bergabung ke kelas via kode ruang, sementara fitur yang membutuhkan kepemilikan akun permanen (**Kelas Saya**, **Bank Soal Cloud**, dan **Sinkronisasi Riwayat Antar Perangkat**) menampilkan ajakan masuk Gmail yang ringkas.

---

## 1. Overview & Core Concept

- **Apa yang Dibangun**:
  Transformasi aplikasi dari satu ruang kuis terpusat menjadi platform pembelajaran interaktif multi-penyelenggara. Setiap guru, fasilitator, atau siswa yang masuk dengan akun Gmail mendapatkan identitas persisten, ruang kelas buatannya sendiri, pustaka paket soal pribadi yang dapat dipakai ulang lintas kelas, serta arsip riwayat kuis dan sertifikat PNG.
- **Target Pengguna**:
  - *Penyelenggara / Guru / Pembuat Kuis*: Membuat banyak kelas (misalnya `IPA-8A`, `SEJARAH-PAGI`), mengelola bank soal sendiri, memantau klasemen real-time, dan berbagi paket soal ke sesama pengajar melalui kode.
  - *Peserta / Siswa*: Bergabung ke kelas mana pun via kode atau QR, menyimpan hasil permainan dan sertifikat ke profil pribadinya, serta dapat pula membuat kelas latihan sendiri.
  - *Pengguna Tamu*: Tetap bisa ikut kuis di perangkat kelas tanpa wajib login.
- **Nilai Utama**:
  Tidak ada lagi konflik antar penyelenggara pada satu ruang yang sama, bank soal tidak hilang saat berganti kelas, dan setiap peserta memiliki rekam jejak pencapaian serta sertifikat yang selalu dapat diakses kembali.

---

## 2. User Experience & Visual Design

### A. Alur Pengguna Utama (User Flows)

1. **Masuk & Bilah Navigasi Atas**:
   - Setelah melewati layar login (Gmail atau Mode Tamu), pengguna melihat **Bilah Navigasi Atas** 3-zona satu baris:
     - *Kiri*: Identitas `Kuis Nusantara`.
     - *Tengah*: 5 tautan ringkas satu baris — `Beranda`, `Kelas Saya`, `Bank Soal`, `Galeri`, `Profil`.
     - *Kanan*: 1 tombol aksi akun (Avatar & nama tampilan menuju Profil saat sudah login, atau `Masuk Gmail` untuk Tamu).
   - Pada layar ponsel (`< 768px`), navigasi tetap ringkas dan satu baris tanpa menumpuk lebih dari 15% tinggi layar, serta otomatis tersembunyi selama layar **Kuis Aktif** atau **Ruang Tunggu** agar fokus peserta tidak terpecah.

2. **Alur "Kelas Saya" (CRUD Kelas & Kepemilikan Admin)**:
   - Di halaman **Kelas Saya**, pemilik akun melihat daftar kelas yang ia buat beserta ringkasan mode (`Klasik` / `Berlayar`), jumlah soal, status sesi (`Menunggu Admin`, `Berlangsung`, `Selesai`), dan jumlah peserta.
   - **Buat Kelas**: Modal/formulir bersih untuk mengisi *Judul Kelas*, *Kode Kelas* (bisa ketik manual atau generate acak sekaligus mengecek ketersediaan kode agar tidak menimpa kelas milik akun lain), *Mode Permainan*, dan *Sumber Soal Awal* (30 soal bawaan atau pilih dari Bank Soal Pribadi).
   - **Edit & Kelola**: Setiap kartu kelas memiliki aksi *Kelola Kelas (Admin)* (langsung masuk ke Dashboard Admin ruang tersebut tanpa perlu mengetik PIN), *Salin Kode / QR Undangan*, *Edit Info Kelas*, dan *Hapus Kelas* (dengan konfirmasi inline, tanpa dialog browser).
   - Di bagian yang sama, tersedia pula daftar *Kelas yang Pernah Diikuti* agar peserta mudah masuk kembali.

3. **Alur "Bank Soal Pribadi" & Berbagi Antar Akun**:
   - **Daftar Paket Soal**: Pengguna dapat membuat banyak paket soal (misalnya *Latihan Sains Bab 3*, *Cerdas Cermat Nusantara*), mengedit metadata paket, menduplikasi, atau menghapus paket.
   - **Editor Soal Lengkap**: Di dalam sebuah paket, pengguna dapat menambah, mengubah, dan menghapus soal (`MC`, `TF`, `MS`, `Isian`), serta mengimpor atau mengekspor CSV.
   - **Terapkan ke Kelas**: Satu klik tombol *Terapkan ke Kelas* untuk menyalin isi paket soal langsung ke ruang kelas aktif milik pengguna.
   - **Berbagi Antar Akun via Kode**: Pemilik paket dapat mengaktifkan sakelar *Bagikan via Kode* untuk memperoleh kode paket unik (misalnya `SOAL-7K9M`). Akun lain cukup memasukkan kode tersebut pada kotak *Ambil Paket Soal dari Kode*, melihat pratinjau judul, pembuat, dan daftar contoh soal, lalu menekan *Salin ke Bank Soal Saya*.

4. **Alur "Profil & Riwayat Kuis Pribadi"**:
   - Pengguna dapat mengubah *Nama Tampilan*, *Instansi / Catatan Singkat*, serta *Lencana / Layar Kapal Default* yang otomatis terisi di Lobby dan sertifikat PNG.
   - Panel **Ringkasan Performa** menampilkan angka tabular: total kuis selesai, rata-rata akurasi, skor tertinggi, dan jumlah kelas dibuat.
   - Daftar **Riwayat Kuis & Sertifikat** mencatat setiap sesi yang selesai di kelas mana pun, dilengkapi modal detail pembahasan soal (benar/salah) dan tombol *Unduh Sertifikat PNG* kapan saja.

### B. Identitas Visual & Aturan Desain

- **Tema & Palet Warna (60-30-10)**:
  Mempertahankan sistem desain *Nusantara Navy Slate* yang konsisten dengan aplikasi saat ini:
  - *60% Kanvas Utama*: Deep Navy (`#0B1120`) untuk latar belakang aplikasi dan area kerja.
  - *30% Permukaan Struktural*: Slate Card (`#131C31`) dengan garis batas tipis (`1px solid #23304C`)—maksimal 1 level elevasi tanpa kartu bersarang berlebihan atau garis aksen kiri yang tebal.
  - *10% Aksen Aksi*: Amber Emas (`#fbbf24`) untuk aksi utama & lencana prestasi, serta Biru Langit (`#38bdf8`) untuk navigasi ruang kelas & mode berlayar.
- **Tipografi & Penataan Data**:
  - Mempertahankan pasangan huruf `Plus Jakarta Sans` untuk judul/teks antarmuka dan `JetBrains Mono` dengan `tabular-nums` untuk kode kelas, skor, akurasi, dan peringkat agar kolom sejajar rapi.
  - Metadata kartu (jumlah soal, tanggal, mode, akurasi) ditampilkan sebagai teks bersih dengan pemisah tipografis (`·`), tanpa kapsul/pil warna-warni yang ramai.
- **Keterjangkauan & Gerak**:
  - Setiap kontrol menggunakan elemen tombol/tautan native dengan `focus-visible` yang jelas, target sentuh minimal `40px` (`44px` di mobile), status loading/kosong/error yang informatif, serta animasi ringan yang tunduk pada `prefers-reduced-motion`.

---

## 3. Key Product Decisions & Trade-Offs

- **Keputusan 1 — Registrasi Kode Ruangan Unik untuk Mencegah Perebutan Kelas**:
  - *Pendekatan*: Menambahkan koleksi indeks kepemilikan ruang (`/rooms/{roomCode}`) di atas koleksi ruang kuis yang sudah ada. Saat akun membuat kelas dengan kode tertentu, sistem mengklaim dokumen ruang dengan `hostUid` pemilik sehingga akun lain tidak bisa mengklaim ulang kode yang sama atau mengubah pengaturan/bank soal di ruang tersebut.
  - *Alasan*: Sebelumnya, pengaturan dan bank soal per ruang hanya bergantung pada dokumen sesi yang bisa kosong sebelum sesi dimulai. Indeks ruang memastikan kepemilikan akun terkunci sejak kelas pertama kali dibuat.
  - *Alternatif yang Dilewati*: Mengubah seluruh jalur ruang menjadi subkoleksi di bawah UID pemilik. Cara itu akan memecah kompatibilitas tautan `?room=KODE` yang pendek dan membuat ekspor HTML mandiri perlu menebak UID host. Indeks ruang menjaga kode pendek `?room=KODE` tetap bekerja mulus.

- **Keputusan 2 — Pemisahan Paket Soal Pribadi vs Snapshot Berbagi Antar Akun**:
  - *Pendekatan*: Paket soal pribadi disimpan di subkoleksi privat milik pengguna (`/users/{uid}/question_packs/{packId}`). Saat pemilik mengaktifkan berbagi, sistem menulis salinan baca-saja ke koleksi `/shared_packs/{shareCode}` yang dapat dibaca oleh akun terautentikasi lainnya untuk disalin (*clone*) ke koleksi pribadi mereka.
  - *Alasan*: Menjaga privasi draf soal pengguna sekaligus menjamin penerima tidak dapat memodifikasi bank soal asli milik pembuat, serta menghindari daftar publik yang tidak terkontrol.
  - *Alternatif yang Dilewati*: Membuka akses baca ke seluruh subkoleksi pengguna lain. Cara itu berisiko membocorkan draf soal yang belum siap dibagikan.

- **Keputusan 3 — Pemisahan Riwayat Kuis Pribadi untuk Konsistensi & Privasi**:
  - *Pendekatan*: Ketika pengguna Gmail menyelesaikan kuis di kelas mana pun, selain menyimpan skor ke leaderboard ruang kelas tersebut, aplikasi juga menyimpan arsip lengkapnya ke `/users/{uid}/quiz_history/{recordId}` milik peserta.
  - *Alasan*: Meskipun penyelenggara kelas mereset leaderboard ruang atau menutup kelas, peserta tetap memiliki arsip skor, pembahasan jawaban, dan sertifikat PNG di halaman Profilnya.

- **Keputusan 4 — Akses Admin Kontekstual vs PIN Darurat**:
  - *Pendekatan*: Pemilik kelas (`hostUid === authUser.uid`) atau Admin utama dapat masuk ke Dashboard Admin kelasnya dengan satu klik dari **Kelas Saya** maupun tombol Admin. PIN Ruang tetap dipertahankan sebagai cadangan khusus apabila penyelenggara perlu membuka panel dari perangkat proyektor terpisah atau mode tamu lokal.
  - *Alasan*: Menghilangkan friksi PIN bagi pemilik akun yang terverifikasi Gmail tanpa memutus alur penggunaan perangkat kelas bersama.

---

## 4. Technical Architecture & Data Strategy

### A. Diagram Arsitektur & Alur Data

```text
┌─────────────────────────────────────────────────────────────────────────┐
│                       App Shell & Auth Context                          │
│         (Firebase Auth Gmail + Mode Tamu + State Ruang Aktif)           │
└───────────────────────────────┬─────────────────────────────────────────┘
                                │
             ┌──────────────────┴──────────────────┐
             ▼                                     ▼
┌─────────────────────────┐           ┌───────────────────────────────────┐
│   Login Screen          │           │  3-Zone Top Navigation Bar        │
│   (Gmail / Tamu)        │           │  [Brand] [Nav Links] [Account]    │
└─────────────────────────┘           └─────────────────┬─────────────────┘
                                                        │
      ┌──────────────┬──────────────┬──────────────┬────┴──────────┐
      ▼              ▼              ▼              ▼               ▼
┌──────────┐  ┌─────────────┐ ┌────────────┐ ┌──────────┐  ┌──────────────┐
│ Beranda  │  │ Kelas Saya  │ │ Bank Soal  │ │  Galeri  │  │    Profil    │
│ & Gerbang│  │ (CRUD Ruang)│ │  Pribadi   │ │  Kelas   │  │ & Riwayat    │
│ Kode     │  │             │ │ (CRUD+Kode)│ │  Selesai │  │ Sertifikat   │
└────┬─────┘  └──────┬──────┘ └──────┬─────┘ └──────────┘  └──────┬───────┘
     │               │               │                            │
     │      ┌────────▼────────┐      │ (Terapkan ke kelas         │ (Lihat detail
     │      │ Admin Dashboard │◄─────┘  atau Salin via kode)      │  & Unduh PNG)
     │      │ (Milik Pembuat  │                                   │
     │      │  Kelas / PIN)   │                                   │
     │      └────────┬────────┘                                   │
     ▼               ▼                                            ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                     Cloud Firestore Data Layer                          │
│  • /users/{uid}                      → Profil pribadi & preferensi      │
│  • /users/{uid}/question_packs/{id}  → Paket soal pribadi (CRUD)        │
│  • /users/{uid}/quiz_history/{id}    → Arsip skor & pembahasan pribadi  │
│  • /rooms/{roomCode}                 → Registri pemilik & info kelas    │
│  • /shared_packs/{shareCode}         → Snapshot paket soal berbagi      │
│  • /artifacts/{roomAppId}/public/... → Sesi real-time, soal & skor      │
└─────────────────────────────────────────────────────────────────────────┘
```

### B. Entitas Data & Jaminan Keamanan

- **Entitas Profil & Riwayat Pengguna**:
  - *UserProfile*: Menyimpan `uid`, `email`, `displayName`, `photoURL`, `bio`, `institution`, `defaultAvatarId`, `role`, `lastRoomCode`, dan `updatedAt`. Hanya dapat dibaca dan diubah oleh pemilik akun tersebut atau Admin utama.
  - *UserQuizHistory*: Menyimpan `id`, `ownerUid`, `roomCode`, `displayRoom`, `playerName`, `teamName`, `avatarId`, `gameplayMode`, `score`, `correct`, `totalQuestions`, `accuracyPct`, `bestStreak`, `avgTimeSec`, `history`, dan `completedAt`. Hanya pemilik akun yang dapat membaca, menambah, atau menghapus riwayat pribadinya.
- **Entitas Kelas & Paket Soal**:
  - *OwnedRoom*: Menyimpan `roomCode`, `hostUid`, `hostName`, `title`, `description`, `gameplayMode`, `questionCount`, `createdAt`, dan `updatedAt`. Dokumen baru hanya bisa dibuat oleh pengguna Gmail terverifikasi dengan `hostUid == request.auth.uid`; pembaruan dan penghapusan dikunci ketat pada pemilik (`hostUid`) atau Admin utama, mencegah pengguna lain menimpa atau mengambil alih kode kelas yang sudah terdaftar.
  - *QuestionPack*: Menyimpan `id`, `ownerUid`, `title`, `description`, `categoryTag`, `items`, `shareCode`, `isShared`, `createdAt`, dan `updatedAt` di bawah koleksi pengguna masing-masing.
  - *SharedQuestionPack*: Menyimpan `shareCode`, `authorUid`, `authorName`, `title`, `description`, `categoryTag`, `items`, `questionCount`, dan `updatedAt`. Dapat dibaca oleh akun terverifikasi yang memiliki kode berbagi, dan hanya dapat diperbarui atau dihapus oleh pembuat aslinya (`authorUid`).

- **Perlindungan Keamanan Inti**:
  - Seluruh penulisan data lintas akun mewajibkan autentikasi Google dengan email terverifikasi (`email_verified == true`), pengecekan kepemilikan UID di sisi Firestore Rules, serta validasi daftar field dan batas panjang data untuk mencegah injeksi field liar.
  - Data email pengguna tetap terisolasi hanya pada dokumen profil pribadi pemiliknya dan tidak disebarkan ke daftar publik kelas atau paket soal berbagi.
  - Kumpulan aturan Firestore (`firestore.rules`) dan skema (`firebase-blueprint.json`) akan diperbarui sinkron, diuji dengan linter aturan keamanan Firebase, dan dideploy langsung setelah perubahan selesai.

### C. Pemetaan Interaksi Antar Komponen

- **Sinkronisasi Identitas Profil**: Mengubah nama tampilan atau avatar default di halaman **Profil** memperbarui dokumen profil di Cloud sekaligus langsung menyegarkan nama & avatar aktif di state aplikasi (termasuk Lobby dan generator sertifikat PNG).
- **Sinkronisasi Kelas Saya <-> Admin**: Membuat kelas baru di **Kelas Saya** otomatis mendaftarkan dokumen kelas, menyimpan pengaturan awal, serta mengisi soal awal (default atau dari paket soal pilihan) sebelum membuka Admin Dashboard atau menyalin link undangan. Menghapus kelas membersihkan registri ruang milik pengguna beserta konfigurasi sesinya dengan aman.
- **Sinkronisasi Bank Soal <-> Berbagi Kode <-> Kelas**: Mengubah status berbagi pada paket soal langsung menerbitkan atau mencabut dokumen di `/shared_packs/{shareCode}`. Memasukkan kode berbagi milik akun lain memuat pratinjau paket dan tombol *Salin ke Bank Soal Saya* yang langsung menambahkannya ke daftar pribadi pengguna.
- **Verifikasi End-to-End**: Logika murni (validasi kode ruang, pembuatan kode berbagi, konversi paket soal, dan kalkulasi statistik profil) akan diuji lewat unit test (`node:test`), diikuti uji visual & alur klik nyata di browser Chromium (desktop & mobile) serta pemeriksaan linter dan deployment aturan Firestore.
