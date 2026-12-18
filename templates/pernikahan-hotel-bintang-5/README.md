# Undangan Walimah di Hotel Bintang 5 (2.5D, satu scene)

Konsep dan mesinnya sama dengan template **Pernikahan Kartun 3D** (sprite pixel-art 2.5D tanpa wajah di dunia low-poly Three.js,
siang-malam, audio sintetis, joystick di HP, dialog sinematik, room obrolan antar tamu), tetapi dunianya hanya **satu scene**:
sebuah **hotel bintang lima yang disewa untuk acara**, dengan **ruang tamu pria dan wanita yang dipisah**.

Tanpa dependensi dan tanpa langkah build: cukup file statis (room tamu butuh `server.js`, lihat README di root repo).

## Ruangannya

| Bagian | Isi |
|---|---|
| **Kaca depan & gapura bunga** | Tamu tiba dari pintu kaca hotel (pemandangan kota senja, atau siang bila acara berlangsung 06.30-16.50), disambut Pak Bram dan gapura bunga. |
| **Lobi** | Lantai marmer dengan medali emas, **air mancur** (air beriak, mangkuk bertingkat dengan tirai air yang jatuh, pancuran lengkung, teratai mengapung), kolom emas, kandelir kristal, ruang duduk, troli bellboy, dan **meja penerima tamu** (buku tamu, konfirmasi hadir). |
| **Dua pintu ruang** | Pintu kiri = **Ruang Tamu Pria** (Pak Hendra), pintu kanan = **Ruang Tamu Wanita** (Mbak Nadia). Pintu hanya terbuka bagi tamu yang sudah memilih ruangnya. |
| **Grand Ballroom** | Plafon berpanel emas, 6 kandelir kristal, jendela lengkung berpemandangan kota, tirai beludru, hujan kelopak dan kilau, dan **sekat tengah berukir** motif bintang dari lobi sampai pelaminan. Sisi pria bernuansa **hijau zamrud**, sisi wanita bernuansa **mawar blush**. |
| **Tiap sisi** | 8 meja bundar (6 kursi emas chiavari yang bisa diduduki), prasmanan sepanjang dinding, rangkaian bunga menggantung, pembawa acara, fotografer, dan tamu. Sisi pria punya sudut kopi, sisi wanita punya dinding foto bunga. |
| **Panggung pelaminan** | Latar bunga raksasa dengan monogram, dua lengkung bunga dan dua sofa takhta: **mempelai pria + para ayah di sisi pria**, **mempelai wanita (jilbab besar hitam dan cadar, tanpa mata dan wajah) + para ibu di sisi wanita**. |

## Alur tamu

(Tidak ada pill "Misi", penanda "!", atau sasaran di peta kecil; alurnya dituntun lewat percakapan.)

1. Sinematik pembuka (bisa dilewati): jalan orang pertama melewati gapura dan air mancur ke meja penerima tamu.
2. **Mbak Sinta** menanyakan ruang: *tamu pria* atau *tamu wanita*. Pilihan bisa diganti kapan saja lewat menu dialognya.
3. Masuk lewat pintu ruangmu. Pintu lawannya tertutup dan penjaganya menuntun tamu ke pintu yang benar.
4. Sapa **mempelai dan pembawa acara di sisimu** (2 dari 2). Acara "dibuka" dan **kartu undangan** muncul.

Kemajuan tersimpan otomatis di `localStorage` (tombol **Lanjutkan** muncul saat undangan dibuka lagi). Tamu bisa duduk di kursi mana saja
di sisinya, mengambil foto (diunduh sebagai gambar berbingkai), dan menulis buku tamu.

## Mengganti isi undangan

**Edit satu file saja: [`config.js`](config.js)**, atau lewat halaman admin (*Undangan > Data*). Nama mempelai, orang tua, tanggal, jam,
tempat, tautan peta, nomor WhatsApp, hidangan, susunan acara, warna amplop, dan percakapan NPC semuanya dibaca dari sana.

Khusus template ini:

```js
hotel: { nama: 'The Royal Aurelia Hotel', ruang: 'Grand Ballroom' },   // papan resepsi, kaca depan, sapaan penerima tamu
babNama: ['Lainnya', 'Lobi Hotel & Pintu Ruang', 'Ruang Tamu Pria', 'Ruang Tamu Wanita', 'Pelaminan (kedua sisi)'],   // nama kelompok di admin
```

`hotel` boleh dikosongkan: namanya diambil dari tempat acara utama. Variabel di dalam teks dialog: `{tamu} {pria} {wanita} {tanggal} {jam} {tempat} {alamat}`
dan, per kalimat, `{hotel} {ruang} {hidangan} {rundown} {dresscode} {mulai} {sisi} {mempelai}`. Teks bawaan ada di `js/dialog.js`.

Warna amplop pembuka, personalisasi tamu (`?to=Nama`), karakter (NPC) dan studio pratinjau (`karakter-studio.html`) bekerja seperti template Kartun 3D.
23 NPC bisa diganti nama, peran, tampilan, dan spritenya: staf hotel (resepsionis, penjaga pintu, bellboy, dua penjaga pintu ruang), dua pembawa acara,
dua fotografer, kedua mempelai dan orang tua, serta tamu.

## Sinematik, room, dan speaker

- **Sinematik tidak bisa dilewati (bawaan).** Jalan masuk lobi + sapaan penerima tamu di awal, dan pembukaan acara di akhir, tidak punya tombol Lewati dan tidak bisa
  dibatalkan dengan Esc atau ketukan layar. Admin boleh mengizinkannya: *Undangan > Data > Sinematik*, atau `sinematik: { lewati: true }` di `config.js`.
  Percakapan biasa dengan NPC tetap bisa dilewati.
- **Room maksimal 10 tamu dan obrolan suara aktif; mikrofon TIDAK menyala otomatis.** Bawaan ini ditulis di `template.json` (`"room": { "max": 10, "voice": true, "micAuto": false }`)
  dan dipakai untuk undangan baru dari template ini (dan demo-nya). Tamu menyalakan mikrofon sendiri lewat tombolnya (atau tombol V); tamu yang mikrofonnya mati tetap bisa
  **mendengar** tamu lain. Admin dapat membuat mikrofon langsung menyala per undangan: *Room & obrolan > Pengaturan room > Mikrofon langsung menyala*.
- **Jarak dengar suara** diatur di `config.js` (`multi.suara`: penuh sampai 6, hening di 70; ballroom 64 x 76), dan suara tetap sampai lewat server bila sambungan P2P gagal.
- **Foto.** Berfoto di spot foto, di depan gapura bunga, atau lewat fotografer menghasilkan gambar beresolusi tinggi (sekitar 2x layar) dengan pita keterangan yang muat di lebar gambar. Hasilnya tampil di jendela pratinjau: *Simpan foto* (di HP membuka lembar bagikan), *Foto lagi*; di iPhone tekan lama gambar untuk menyimpan.
- **Font.** Semua tulisan (kartu undangan, tombol, judul, papan nama dan logo di dunia 3D, label NPC) memakai satu font: **Poppins** (bawaan). Admin dapat menggantinya di *Undangan > Data > Font* (atau `tema.font` di `config.js`;
  pilihan: Poppins, Inter, Montserrat, Nunito, DM Sans, Raleway, Quicksand, Playfair Display, Lora, Cormorant Garamond). Tulisan Arab (basmalah, ayat) tetap Amiri karena Poppins tidak punya huruf Arab.
- **Layar penuh otomatis.** Membuka amplop masuk ke layar penuh (di HP dikunci tegak). Di HP, bila layar belum penuh (atau baru keluar tanpa menekan tombol layar penuh),
  ketukan berikutnya memasukkannya lagi; berhenti bila tamu sendiri keluar lewat tombol layar penuh di menu. iPhone Safari tidak mendukung layar penuh untuk halaman web.
- **Speaker.** Empat speaker terpasang (dua di panggung, dua di dinding ballroom). Bawaannya **diam**: `speaker.url` di `config.js` kosong. Admin dapat mengunggah
  MP3/M4A/OGG/WAV (maks 12 MB) di *Undangan > Data > Speaker* (volume dan "ulangi terus" juga di sana). Musik mulai setelah tamu masuk ke dunia undangan,
  makin jauh dari speaker makin pelan (hening di jarak sekitar 34 satuan dunia, mis. di lobi), woofer berdenyut mengikuti suara, dan tamu bisa mematikannya untuk dirinya sendiri (tekan Aksi di dekat speaker atau tombol suara di HUD).
  Berkas tersimpan di `undangan/<alamat>/assets/audio/`. Unggah hanya tersedia untuk undangan yang sudah dibuat (bukan demo).
- **Semua benda besar padat.** Sofa takhta, kolam air mancur, meja jamuan, prasmanan, meja resepsi, speaker, podium, dan sofa lobi tidak bisa ditembus atau dipijak (kursi tamu tetap bisa diduduki).

## Kontrol

| Aksi | Keyboard | HP |
|---|---|---|
| Jalan / lari | WASD atau panah / Shift | joystick melayang di separuh kiri layar |
| Kamera | seret mouse, Q / R, roda mouse zoom | geser layar kanan |
| Lompat | Spasi | tombol Lompat |
| Bicara / aksi (duduk, buku tamu, foto) | E atau Enter | tombol Aksi |
| Lewati dialog | Esc | tombol "Lewati" |
| Sembunyikan tombol | H | ikon kotak-kotak |
| Mikrofon (bila obrolan suara aktif) | V | tombol mikrofon |

## Dibuat agar ringan

- Mesh statis digabung per material, kandelir kristal, bunga, daun, piring, dan lampu kelap-kelip memakai `InstancedMesh`, semua cahaya satu `Points`.
  Terukur sekitar 100-170 draw call dan 135 ribu segitiga (render software). Pada **mode ringan** (otomatis di layar sentuh) kristal dan lampu kelap-kelip dikurangi separuh.
- Cahaya ruangan tetap hangat dan tidak mengikuti siang-malam di luar (`S.light` di `js/scenes.js`); hanya pemandangan di balik jendela yang mengikuti jam acara.
- Semua gambar adalah tekstur kanvas prosedural (marmer, wallpaper damask, plafon berpanel, panel lubang motif bintang, pemandangan kota), tanpa berkas gambar.
- Satu scene dibangun saat dimuat: tidak ada layar pindah tempat.

## Struktur

```
index.html        markup dan CSS (kartu, HUD, dialog)
config.js         DATA UNDANGAN, edit di sini
js/core.js        mesin: renderer, partikel, audio, input, dialog, manajer scene (mendukung S.light untuk interior)
js/sprites.js     pixel-art manusia (tanpa wajah) dan hewan, termasuk tampilan staf hotel
js/scenes.js      scene `ballroom` (lobi + Grand Ballroom + panggung) dan pembangunnya
js/dialog.js      teks bawaan percakapan 18 kelompok NPC
js/speaker.js     musik speaker (diam bawaan), volume menurut jarak, level untuk woofer
js/story.js       skenario: penerima tamu, pilih ruang, pintu, pelaminan, kartu undangan, buku tamu, RSVP
vendor/           Three.js r128 (lisensi MIT)
```

Menambah NPC: panggil `W.addNPC(S, {id, key, name, role, look, x, z, talk})` di `build()` scene dan tulis dialognya di `story.js`
dengan `await sayL(n, 'idnpc', 'idbaris')`. Tampilan baru ditambah di `W.LOOKS` pada `sprites.js`.
Penghalang fisika memakai `W.addCircle` / `W.addOBB` (ketuk **⋯ > Garis fisika** untuk melihatnya); pintu ruang memakai `S.gates` yang dibuka/ditutup menurut pilihan tamu.
