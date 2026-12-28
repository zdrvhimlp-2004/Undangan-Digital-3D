# Undangan Kartun

Tiga hal dalam satu repo, tanpa dependency (cukup Node.js 18+):

1. **Landing page** (`index.html`) untuk menjual undangan pernikahan kartun, lengkap dengan contoh dan tombol
   WhatsApp penjual (**0821-3250-3180**).
2. **Server** (`server.js`) yang menyajikan semuanya, menyediakan API, dan menjalankan **room**: tamu yang membuka
   undangan bisa saling bertemu dan ngobrol. Minimal dan maksimal tamu per room diatur dari admin.
3. **Halaman admin** (`/admin`) untuk menggandakan template menjadi undangan, mengunggah undangan, dan mengatur room.

## Menjalankan

```bash
node server.js            # atau: npm start
PORT=8080 node server.js
```

Pertama kali membuka `/admin`, kamu langsung diminta **membuat password baru** (pengguna: `admin`), lalu otomatis
masuk. Tidak ada password bawaan. Buka `/admin` segera setelah deploy, sebelum orang lain, karena siapa pun yang
membukanya pertama bisa membuat password. Ganti kapan saja di `/admin` › Pengaturan.

Untuk menentukan password sendiri dan melewati layar pembuatan: `ADMIN_PASSWORD=... node server.js` (hanya dipakai
saat akun dibuat pertama kali). Lupa password: hapus `data/data.json` (undangan dan room ikut hilang), jalankan
ulang, lalu buat password baru.

| URL | Isi |
|---|---|
| `/` | landing page penjualan |
| `/admin` | halaman admin |
| `/edit` | halaman pemilik undangan (username + password undangan) |
| `/templates/<id>/` | template (sekaligus demo di landing page) |
| `/undangan/<slug>/` | undangan pelanggan |

| Env | Fungsi | Bawaan |
|---|---|---|
| `PORT`, `HOST` | alamat server | `3000`, `0.0.0.0` |
| `DATA_FILE` | berkas data (admin, undangan, room) | `data/data.json` |
| `INVITES_DIR` | folder undangan | `undangan/` |
| `TEMPLATES_DIR` | folder template | `templates/` |
| `MAX_UPLOAD_MB` | batas ukuran ZIP | `60` |
| `ADMIN_USER`, `ADMIN_PASSWORD` | akun admin awal | `admin`, dibuat di halaman admin |
| `TRUST_PROXY=1` | pakai `X-Forwarded-For` di belakang reverse proxy | mati |

**Obrolan suara tidak tersambung / ikon bicara tidak muncul.** Suara mengalir langsung antar-peramban (WebRTC); di jaringan tertentu (data seluler, WiFi kantor atau kampus)
sambungan langsung itu gagal tanpa server TURN. Isi server TURN di admin: *Pengaturan > Server suara (TURN/STUN)* (daftar JSON, mis. coturn di VPS sendiri); server mengirimnya ke tamu saat bergabung
(atau tulis `multi: { ice: [...] }` di `config.js`). Tamu yang sambungannya gagal otomatis dicoba ulang dan mendapat pemberitahuan. Ikon bicara di atas kepala tamu lain kini juga dikirim lewat WebSocket
(`vox`), jadi tetap muncul walau suara P2P belum tersambung.
**Audio cadangan lewat server.** Bila sambungan P2P dengan seorang tamu tidak tersambung (tanpa TURN), suara tetap sampai lewat server: potongan 100 ms (16 kHz mono, μ-law, sekitar 16 KB/dtk per pembicara)
dikirim lewat WebSocket hanya saat sedang bicara dan hanya ke tamu yang tidak tersambung P2P, lalu diputar dengan volume menurut jarak. Begitu P2P tersambung, cadangan berhenti otomatis (tidak dobel).
Jarak dengar diatur di `config.js`: `multi: { suara: { dekat: 6, jauh: 70 } }` (penuh sampai `dekat`, hening di `jauh`; bawaan 2,5 dan 30).

**Bawaan room per template.** `template.json` boleh memuat `"room": { "max": 10, "voice": true, "micAuto": true }` (juga `min`, `chat`); nilai itu menjadi bawaan
undangan baru dari template tersebut dan demo-nya. `micAuto` = mikrofon langsung menyala saat tamu masuk room (perlu `voice`; peramban tetap meminta izin).
Audio untuk template yang mendukungnya (mis. speaker di template hotel) diunggah admin lewat `POST /api/admin/invitations/<slug>/audio` (MP3/M4A/OGG/WAV, maks 12 MB)
dan disajikan dengan dukungan Range (dibutuhkan Safari/iOS).

Di belakang reverse proxy (Nginx, Caddy) pastikan **WebSocket** diteruskan untuk path `/ws`.

## Struktur

```
index.html                  landing page (root)
admin.html                  halaman admin (dilayani di /admin)
server.js                   server, API, room WebSocket
assets/                     gambar landing page (tangkapan layar asli) dan ikon
templates/<id>/             template: index.html + aset (+ config.js, template.json)
  pernikahan-kartun-3d/     template bawaan: undangan kartun 2.5D
  pernikahan-hotel-bintang-5/  template satu scene: Grand Ballroom hotel bintang 5, ruang tamu pria dan wanita dipisah
undangan/<slug>/            undangan pelanggan (diisi dari admin; tidak masuk git)
data/data.json              akun admin, daftar undangan, room (tidak masuk git)
```

Landing page tetap utuh di hosting statis (GitHub Pages dan sejenisnya); yang butuh server hanya admin, room, dan
daftar contoh tambahan.

## Membuat undangan

Di `/admin` ada tiga cara:

- **Gandakan template**: tab Undangan › *Buat dari template*. Pilih template, isi nama, tanggal, tempat, dan seterusnya
  (kolom cepat atau JSON lengkap). Server menyalin template ke `undangan/<slug>/` dan menulis `config.js`.
- **Unggah ZIP**: tab Undangan › *Unggah ZIP*. ZIP berisi `index.html` (boleh di dalam satu folder). Diekstrak ke
  `undangan/<slug>/`.
- **Taruh folder langsung**: salin folder (harus ada `index.html`) ke `undangan/` lewat FTP/scp. Otomatis terdaftar
  dan muncul di admin.

Tautan undangan: `https://domainmu/undangan/<slug>/`. Nama tamu: tambahkan `?to=Budi+Santoso`. Di admin ada
pembuat tautan per tamu beserta tombol kirim WhatsApp.

**Kirim ke siapa** (admin dan `/edit`, tab *Kirim & info*): tulis satu nama per baris (boleh `Nama, 0812...`), tiap
teman mendapat tautan sendiri dengan tombol WhatsApp. Saat tautan dibuka, nama (maks 40 huruf) sudah terisi dan
terkunci, jadi tamu tidak perlu mengetik. Daftar disimpan di peramban pengirim, bukan di server. Undangan yang dibuat
sebelum pembaruan ini tetap terisi namanya, tetapi kolomnya belum terkunci.

Template baru: tab Template › *Unggah template (ZIP)*. Agar bisa diisi lewat admin, sertakan `config.js` yang
mendefinisikan `window.UNDANGAN = {...}`. Template yang belum punya `config.js` tetap bisa digandakan apa adanya.

## Sidebar

Landing page, `/admin`, dan `/edit` memakai satu menu samping (`assets/sidebar.js`): landing page dan bagiannya, login
pemilik, admin, demo template, dan WhatsApp penjual. Di layar lebar, admin dan pemilik melihatnya terus; di HP dan di
landing page dibuka lewat tombol ☰. Di hosting statis, tautan login disembunyikan.

## Tamu hadir

Tab *Tamu hadir* (admin dan `/edit`) mencatat pengunjung tiap undangan: nama, waktu pertama dan terakhir, jumlah
kunjungan, lama membuka, IP, jenis perangkat, ukuran layar, dan ID acak peramban. Bisa dicari, diunduh sebagai CSV, atau dikosongkan.

- "masuk" berarti tamu menekan *Jelajahi Dunia* atau membuka kartu; "hanya membuka" berarti sekadar membuka tautan.
  Ini bukan konfirmasi kehadiran di acara (RSVP tetap lewat WhatsApp).
- Lama membuka dihitung selama undangan tampil di layar (dijumlah dari semua kunjungan, dilaporkan tiap 30 detik);
  layar yang dibiarkan menyala tetap terhitung.
- Maksimal 1000 data per undangan (yang terlama dibuang), dan 300 data per IP.
- Peramban tidak memberikan IMEI atau nomor seri. ID perangkat berubah bila data peramban dihapus, dan banyak HP
  Android hanya melaporkan "Android".
- Demo, serta kunjungan admin dan pemilik yang sedang masuk, tidak dicatat.
- Disimpan di `data/hadir/<slug>.json`. Di belakang reverse proxy pakai `TRUST_PROXY=1` agar IP tamu yang tercatat.
- IP dan nama adalah data pribadi; sebaiknya beri tahu tamu bahwa kunjungan dicatat.

**Tombol ikon** (`assets/ikon.js`): tombol tampil sebagai ikon SVG saja. Ikon dipilih dari teks tombol, dan teksnya
dipakai sebagai tooltip serta keterangan pembaca layar. Menekan lama sebuah tombol ikon memunculkan namanya
tanpa menjalankan tombol itu. Untuk teks tombol baru, tambahkan aturannya di `ATURAN`.

## Masa aktif

Saat membuat undangan (template atau ZIP), dan kapan saja di `/admin` › Kelola › *Masa aktif & akun*, admin mengisi
tiga rentang **dari - sampai**. Kosong = tanpa batas. Jam mengikuti zona waktu perangkat yang mengisi.

| Rentang | Di luar rentang |
|---|---|
| Undangan bisa dibuka | tamu melihat halaman "belum dibuka" / "sudah berakhir"; admin dan pemiliknya tetap bisa membuka untuk memeriksa |
| Fitur bertemu (room) | room tidak bisa dimasuki; tamu yang sedang di dalam dikeluarkan dan menjelajah sendiri |
| Fitur ngobrol | chat teks dan suara mati (tamu tetap bisa saling melihat) |

Berlaku hanya bila undangan disajikan lewat `server.js` (bukan hosting statis). Demo template tidak dibatasi. Tamu yang
pernah membuka undangan masih bisa melihat salinan di perangkatnya saat offline. Undangan lama yang dibuat sebelum fitur
ini tetap patuh pada batas waktu, tetapi tidak tersambung sendiri saat room dibuka (tamu perlu memuat ulang).

## Akun pemilik undangan

Setiap undangan punya satu username dan password, diisi saat dibuat (password acak sudah disiapkan) dan ditampilkan
sekali untuk dikirim ke pelanggan. Pemilik masuk di `/edit` dan hanya melihat undangannya sendiri: data dan karakter,
judul, room dan obrolan, daftar tamu online, serta ganti password. **Tidak bisa** diubah pemilik: masa aktif, username,
tampil di landing page, menghapus undangan, serta bagian `multi` dan `promo` di data. Teks yang disimpan pemilik
dibersihkan dari `<` `>` dan tautan `javascript:`. Lupa password: admin mengisi yang baru di *Masa aktif & akun*.
Undangan lama belum punya akun sampai admin mengisinya di tab yang sama.

## Room: bertemu dan ngobrol

Setiap undangan punya satu atau lebih room. Tamu otomatis masuk ke room pertama yang belum penuh. Pengaturan
(admin › Undangan › Kelola › *Room & obrolan*):

| Pengaturan | Arti |
|---|---|
| Aktif | mati = undangan berjalan sendiri tanpa room |
| **Minimal tamu** | selama tamu di room kurang dari ini, room "menunggu": tamu lain belum terlihat dan chat belum terbuka |
| **Maksimal tamu** | kapasitas room (1 sampai 200). Yang penuh menolak tamu baru |
| Buat room otomatis | bila semua room penuh dibuatkan room baru (sampai batas jumlah room); room otomatis dihapus saat kosong |
| Obrolan | mati = tamu hanya saling melihat |
| Panjang pesan | batas karakter per pesan |
| **Obrolan suara** | bawaan **mati**. Bila dinyalakan, tamu bisa bicara lewat mikrofon: makin dekat karakternya makin keras, makin jauh makin pelan, dan ikon mikrofon muncul di atas kepala yang sedang bicara. Bisa diatur per undangan, saat membuat undangan dari template, dan sebagai bawaan (Pengaturan › Bawaan room) |

**Obrolan suara** memakai WebRTC: audio mengalir langsung antar-peramban (P2P) dan `server.js` hanya meneruskan pesan sinyal
(`{t:'rtc', to, d}`), sehingga hampir tidak menambah beban server. Syarat dan batasan: tamu perlu **HTTPS** (atau localhost) dan izin mikrofon;
bentuknya mesh (tiap tamu terhubung ke tiap tamu lain, maksimal 12 sambungan per tamu), jadi paling pas untuk room kecil
(sekitar 12 tamu, atur *Maksimal tamu*); tanpa server TURN sebagian jaringan (NAT ketat, jaringan kantor) tidak bisa saling terhubung. Server TURN sendiri
bisa dipasang lewat `multi.ice` di `config.js` template.

Admin juga bisa menambah, mengganti nama, mengubah min/maks, dan menutup room tertentu, melihat tamu yang sedang
online, dan mengeluarkan tamu. Menurunkan maksimal di bawah jumlah tamu saat ini tidak mengeluarkan siapa pun;
hanya menahan tamu baru.

Tamu dapat menyalin tautan room (`?room=ID`) untuk mengajak teman ke room yang sama. Demo di landing page juga
memakai room (`demo-<id-template>`), jadi pengunjung demo bisa saling bertemu. Atur atau matikan lewat admin
(Undangan › Demo ...) bila tidak diinginkan.

## API

### Publik

| | |
|---|---|
| `GET /api/katalog` | `{whatsapp, templates[], contoh[]}`: dipakai landing page |
| `GET /api/rooms/<slug>` | `{enabled, chat, chatMax, voice, rooms:[{id,name,n,min,max,active,full}]}` |
| `WS /ws` | protokol room di bawah |

### Protokol WebSocket (JSON)

Klien → server

| Pesan | Fungsi |
|---|---|
| `{t:'join', inv, room?, name, look, scene}` | masuk (tanpa `room` = otomatis; mengirim lagi = pindah room) |
| `{t:'pos', s, x, y, z, fx, fz, mv}` | posisi, arah, dan status berjalan (±10 kali per detik) |
| `{t:'chat', m}` | kirim pesan |
| `{t:'wave'}` | lambaikan tangan |

Server → klien: `welcome` (id, room, tamu lain, riwayat), `join`, `leave`, `state` (jumlah, aktif/menunggu),
`snap` (posisi tamu di scene yang sama), `chat`, `wave`, `err` (`full`, `waiting`, `slow`, `nochat`, `disabled`,
`notfound`), `kicked`, `closed`.

Batas di server: pesan maksimal 4 KB, pesan chat dibatasi laju, posisi dibatasi ±25 kali per detik, koneksi per
IP dibatasi, wajib `join` dalam 10 detik, teks dibersihkan dari karakter kontrol dan `<` `>`.

### Admin (`/api/admin/...`, cookie sesi + header `X-Admin: 1`)

`status` (GET, publik), `setup` (POST, hanya sebelum password pertama dibuat), `login`, `logout`, `me`, `password`,
`overview`, `settings`; `templates/upload`, `templates/<id>` (DELETE),
`templates/<id>/data`; `invitations` (POST dari template), `invitations/upload` (POST ZIP),
`invitations/<slug>` (PUT/DELETE), `invitations/<slug>/data` (GET/PUT);
`invitations/<slug>/rooms`, `.../rooms/<id>` (PUT/DELETE), `.../rooms/<id>/kick`.

### Pemilik (`/api/user/...`, cookie `uid` + header `X-Admin: 1`)

`login`, `logout`, `me`, `password`, `overview`, dan rute `invitations/<slug>/...` yang sama dengan admin, tetapi hanya
untuk undangan milik akun itu.

## Keamanan

- Admin memakai cookie `HttpOnly; SameSite=Strict`, password di-hash (scrypt), percobaan login dibatasi.
- Server hanya menyajikan `index.html`, `/admin`, `templates/`, `undangan/`, dan `assets/`; berkas dengan awalan
  titik tidak dilayani. ZIP diperiksa (tanpa `..`, symlink, atau terenkripsi; batas jumlah dan ukuran isi) dan
  diekstrak ke folder sementara lebih dulu.
- **Hanya unggah ZIP dan template yang kamu percayai.** Skrip di dalamnya berjalan di browser tamu, satu origin
  dengan admin, dan `config.js` dibaca server dalam sandbox `vm` (bukan batas keamanan yang kuat).
- Pasang HTTPS di depan server (reverse proxy) untuk produksi.

## Pengujian

`server.js` tidak punya suite uji di repo. Alur API, ZIP (termasuk ZIP berbahaya), room (min/maks, penuh,
pindah otomatis, kick, tutup), dan klien browser dua sampai tiga tamu sudah diuji manual dengan skrip sementara.

## Teks dibacakan

Di **Data undangan > Teks dibacakan** (juga saat membuat undangan dari template) bisa diaktifkan pembacaan percakapan
warga dan kartu undangan (`assets/baca.js`, `baca: { aktif: true }` di `config.js`). Huruf Arab dibaca dengan
suara `ar-SA`. Bahasa untuk huruf Latin dipilih sendiri (`bahasa`, bawaan `id-ID`; dari hurufnya saja Indonesia dan
Inggris tidak bisa dibedakan) dan kecepatannya bisa diatur 0,5 sampai 2 (`kecepatan`). Suaranya bawaan perangkat tamu: bila perangkat tidak punya suara Arab, bagian itu
bisa terlewat. Tombol suara di dalam undangan juga mematikan pembacaan.

## Daftar undangan di admin

Daftar undangan dan daftar template tampil sama: satu per baris dan tertutup, hanya nomor urut dan nama. Klik barisnya untuk membuka rincian dan tombolnya.
Nomor halaman tampil di atas dan bawah daftar, termasuk bila hanya satu halaman.

Daftar Room, Tamu hadir, dan Kirim ke siapa juga bernomor, rapat, dan bernomor halaman di atas dan bawah (tanpa buka-tutup).

## Letak slug di alamat

**Pengaturan > Alamat undangan** di admin:

- **Di belakang** (bawaan): `domain.com/undangan/budi/`. Jalan di hosting mana pun, termasuk LiteSpeed.
- **Di depan**: `budi.domain.com`. Butuh DNS wildcard `*.domain.com`, SSL wildcard, dan server depan (mis. Nginx/Caddy)
  yang meneruskan semua subdomain ke aplikasi dengan header `Host` asli. Alamat model belakang tetap bisa dibuka.
  Slug yang memakai titik atau garis bawah (dan `www`) tetap memakai alamat model belakang.

## Konfirmasi

Hapus (undangan, template, daftar tamu, audio, sprite) meminta mengetik `hapus`. Keluar, unduh CSV, kembalikan ke
bawaan, tutup room, keluarkan tamu, ganti password, simpan akun pemilik, dan ubah letak slug meminta konfirmasi.

## RSVP dan buku tamu

Konfirmasi kehadiran (saat tamu menekan "Kirim lewat WhatsApp" atau "Salin pesan") dan ucapan buku tamu juga disimpan di
server, di tab **RSVP** dan **Buku tamu** pada Kelola undangan (admin dan pemilik). Bisa dicari, diunduh CSV, dan dihapus.
Demo template tidak dicatat.

## Cadangan data

**Pengaturan > Cadangan data > Unduh cadangan** menghasilkan satu ZIP berisi `data/` dan `undangan/`. Untuk memulihkan:
hentikan server, ekstrak ZIP di folder aplikasi (menimpa `data/` dan `undangan/`), lalu jalankan lagi.
