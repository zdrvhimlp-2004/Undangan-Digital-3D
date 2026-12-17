# Undangan Walimah 3D (2.5D)

Undangan pernikahan berupa **dunia kecil yang bisa dijelajahi**, dibuat dengan gaya yang sama seperti
[Digital War](https://github.com/zdrvhimlp-2004/Digital-War-): sprite pixel-art 2.5D (karakter **tanpa wajah**,
8 arah pandang) di atas dunia low-poly Three.js, dengan siklus siang-malam, audio sintetis, joystick di HP,
tombol aksi `E`, dan dialog sinematik dengan teks mengetik.

Tamu "berjalan" menuju acara walimah: bicara dengan warga, membuka gerbang, mengelus kelinci,
mengisi buku tamu, lalu sampai di pelaminan dan bertemu kedua mempelai. Di akhir, kartu undangan resmi
(tanggal, tempat, hitung mundur, peta, kalender, konfirmasi WhatsApp) terbuka.

Tanpa dependensi dan tanpa langkah build: cukup file statis.

## Mengganti isi undangan

**Edit satu file saja: [`config.js`](config.js).** Nama mempelai, orang tua, tanggal, jam, tempat, alamat,
tautan peta, nomor WhatsApp, kisah, hidangan, dan susunan acara semuanya dibaca dari sana. Data di dalamnya
hanyalah contoh.

**Warna amplop pembuka.** Layar awal berupa amplop yang diketuk untuk dibuka. Warnanya diatur lewat `tema.amplop`
di `config.js` (bawaan **putih**): `'putih'`, `'biru'` (biru muda), `'pink'`, `'hijau'`, `'krem'`, `'lavender'`, atau
kode warna sendiri seperti `'#cfe8ff'` (palet tombolnya dibuat otomatis). Di halaman admin, pilih lewat bulatan warna
pada kolom cepat **Warna amplop pembuka** saat membuat atau mengedit undangan.

**Percakapan NPC.** Semua ucapan NPC (89 kalimat di 20 NPC, termasuk teks pilihan jawaban) bisa diubah. Di halaman admin:
*Undangan > Data > Percakapan NPC*, lalu ubah teks tiap kalimat (ada tombol *Kembalikan bawaan* dan pencarian).
Isinya disimpan di `config.js` pada `dialog[npc].baris[].teks`. Kapan sebuah kalimat muncul (alur misi) tetap diatur
`js/story.js`; teks bawaan ada di `js/dialog.js`, jadi kalimat yang dikosongkan atau tidak ada di `config.js` memakai
teks bawaan. Variabel di dalam teks: `{tamu} {pria} {wanita} {tanggal} {jam} {tempat} {alamat}`.

**Karakter (NPC).** Nama, keterangan, tampilan, warna pakaian, dan sprite 25 NPC bisa diganti. Di halaman admin:
*Undangan > Data > Karakter (NPC)*; buka sebuah karakter untuk memakai **studio pratinjau** (`karakter-studio.html`):
pilih tampilan dasar (59 pilihan), ubah warna kulit/rambut/baju/bawahan/sepatu/penutup/jenggot, jenis penutup kepala,
panjang pakaian, dan tongkat. Hasilnya disimpan di `config.js` pada `karakter[id]`.
Sprite sendiri bisa **diunggah** (PNG/WebP/JPEG, maks 800 KB): satu gambar karakter untuk semua pose, atau lembar sprite
8 kolom × 6 baris berbingkai 18:26 (mis. 288×312 piksel; unduh lembar contoh dari studio). Berkasnya disimpan di
`undangan/<alamat>/assets/karakter/`. Unggah hanya tersedia untuk undangan yang sudah dibuat (bukan demo).
Undangan yang dibuat dari versi template lama belum punya dukungan ini; buat ulang dari template terbaru.

**Air Terjun (tempat bonus).** Di luar jalur utama ada scene `falls`: kolam di kaki air terjun yang dalam, jadi tamu
**berenang** di sana (air lebih dalam dari 0,85 = berenang; badan tenggelam sebatas bahu, kecepatan melambat, ada riak dan
percikan). Lompat dari batu di sisi barat untuk terjun. Pintunya lewat jalan setapak di sudut timur laut Taman Kelinci
(papan "Air Terjun"). Scene lain bisa dibuat berenang juga: cukup beri
`S.waterAt=(x,z)=>tinggiAir|null` di scene itu (lihat `js/scenes.js`, `W.scenes.falls`). Titik simpan memperlakukan Air Terjun
sebagai Taman Kelinci.

**Nama mempelai & orang tua.** Semua yang tampil di dunia 3D mengikuti `config.js` (tidak ada nama yang tertanam di kode): papan
di gerbang dan tenda, latar pelaminan, nama NPC mempelai dan orang tua, judul tab, kartu undangan, pesan WhatsApp, dan variabel
dialog `{pria} {wanita} {ayah_pria} {ibu_pria} {ayah_wanita} {ibu_wanita}`. Di halaman admin, buka *Undangan > Data > Kolom cepat*:
nama lengkap, panggilan, ayah, ibu, dan teks orang tua tiap mempelai bisa diubah lalu disimpan; muat ulang undangan untuk melihatnya.
`pria.ayah`/`pria.ibu` (dan `wanita.*`) boleh dikosongkan: nama diambil dari teks `ortu` ("Bapak X & Ibu Y"). Rupa karakter mempelai
dan orang tua diatur di *Karakter (NPC)*. Tidak ada menu lompat tempat: tamu berjalan sendiri dari satu tempat ke tempat berikutnya.

Nama tamu bisa dipersonalisasi lewat tautan:

```
https://domainmu/index.html?to=Budi+Santoso
```

Jam di dalam dunia adalah **simulasi menuju jam acara**: Gerbang Walimah dimulai 3 jam sebelum acara dan Pelaminan tepat pada
jam acara (jika acara sore atau malam, langitnya ikut senja atau malam dan lampu-lampu menyala).
Hitung mundur di layar memakai tanggal asli acara.

## Menjalankan

Buka lewat server statis apa pun (tidak bisa dari `file://` karena browser membatasi beberapa fitur).

```bash
python3 -m http.server 8080      # lalu buka http://localhost:8080
# atau: npx serve .
```

Untuk dipublikasikan: **GitHub Pages**, Netlify, Cloudflare Pages, atau hosting statis lain. Seluruh isi folder ini
diunggah apa adanya (Three.js sudah disertakan di `vendor/`). Font Poppins, Playfair Display, dan Amiri dimuat dari
Google Fonts; bila gagal, tampilan memakai font cadangan.

## Skenario

| Urutan | Tempat | Yang terjadi |
|---|---|---|
| 1 | **Gerbang Walimah** | Sinematik pembuka (jalan sudut pandang orang pertama) lalu bicara dengan Pak Salim. Kunci gerbang dibawa Dito: elus 2 kelinci, ambil kunci, buka gerbang. |
| 2 | **Taman Kelinci** | Temui Bu Rina di kios bunga (syarat untuk lanjut). Kakek Hasan bercerita tentang mempelai, makna walimah, dan doa. Ada kolam, bebek, ikan koi, kucing, kincir angin, dan ayunan. |
| 3 | **Halaman Walimah** | Mbak Rani (penerima tamu): informasi acara, **buku tamu**, **konfirmasi kehadiran** lewat WhatsApp. Ada hidangan, kandang kambing, dan photobooth (foto bisa diunduh). |
| 4 | **Pelaminan** | Sapa mempelai pria, **mempelai wanita (jilbab besar hitam dan cadar, tanpa mata dan wajah)**, orang tua, dan pembawa acara. Acara "dibuka" tepat pada jam acara dan **kartu undangan** muncul. |

Tombol di kanan atas tersembunyi secara bawaan (hanya jam yang selalu tampil): tekan tombol kecil **⋯** untuk memunculkan atau menyembunyikannya.

Di dalam tenda (Pelaminan) kamera selalu **orang pertama** (geser layar kanan untuk melihat sekeliling). Saat masuk pertama kali ada skenario pembuka: jalan menyusuri karpet lalu disambut Pak Anton, bisa dilewati dengan tombol **Lewati**.

Kemajuan (tempat, misi, dan pencapaian) tersimpan otomatis di `localStorage` peramban. Saat undangan dibuka lagi, tombol masuk berubah menjadi **Lanjutkan · nama tempat** dan sinematik pembuka dilewati; tombol **Mulai dari awal** menghapus simpanan. Simpanan dipisah per undangan (berdasarkan alamat halaman, nama mempelai, dan tanggal acara).

Kursi di meja tamu (halaman dan tenda) bisa **diduduki**: dekati kursi lalu tekan **Aksi/E** ("Duduk"). Saat duduk, karakter menghadap meja; geser joystick, tekan WASD/Spasi, atau tekan Aksi lagi ("Berdiri") untuk bangun. Di room tamu (server.js), satu kursi hanya bisa diduduki satu tamu: kursi yang terisi menampilkan "Kursi sedang dipakai", dan bila dua tamu menekan bersamaan, server memilih yang pertama.

Ada 37 pilihan penampilan di layar awal (kakek dan nenek bertongkat, koko, sarung, jubah putih/hitam/biru dengan kopiah, songkok, atau sorban, batik, jas, baju hitam/putih, cadar hitam/biru, hijab dan gamis). Setiap tombol yang disentuh mengeluarkan suara (ikut sakelar "Efek suara").

Menu (ikon ☰) memuat kartu undangan dan pengaturan suara alam, efek suara, serta kualitas.

## Kontrol

| Aksi | Keyboard | HP |
|---|---|---|
| Jalan / lari | WASD atau panah / Shift | joystick melayang: sentuh di mana saja pada separuh kiri layar (atau lingkaran di pojok kiri bawah), geser makin jauh = makin cepat |
| Kamera | seret mouse, Q / R, roda mouse zoom | geser layar kanan |
| Lompat | Spasi | tombol Lompat |
| Bicara / aksi | E atau Enter | tombol Aksi |
| Lanjut dialog / pilih jawaban | Spasi, Enter, E / angka 1-4 | ketuk kotak dialog |
| Lewati dialog | Esc | tombol "Lewati" |
| Sembunyikan tombol | H | ikon kotak-kotak |
| Garis fisika (debug) | P | tombol ⋯ > **Garis fisika** |
| Mikrofon (bila obrolan suara aktif) | V | tombol mikrofon |

## Fisika dan tombol "Garis fisika"

Semua benda padat punya badan fisika (lingkaran atau kotak, lihat `W.addCircle` / `W.addOBB` di `js/core.js`). Pemain, NPC, dan hewan darat
tidak boleh menembus meja, kursi, pagar, tiang, papan, pohon, batu, dan dinding tenda. Benda yang diberi tinggi (`h`) **bisa dipijak**:
meja, kursi, batu, jerami, pot, kursi pelaminan, keranjang piknik (lompat ke atasnya). Pagar, rumah, gerbang, dan pintu sengaja
**tidak** bisa dipijak supaya jalur cerita tidak bisa dilewati dengan melompat. NPC dan hewan tidak melompat, jadi bagi mereka semua benda padat adalah dinding.
Bebek menghindari dermaga lewat `W.addMobOBB` (penghalang khusus hewan).

Untuk melihat badan fisika, ketuk **⋯ > Garis fisika** (atau tekan **P**): semuanya digambar sebagai kerangka garis 3D tembus pandang.
Merah = padat, hijau = bisa dipijak (lingkaran kecil di atasnya = permukaan pijakan), jingga = NPC, kuning = hewan, cyan = pemain,
biru = batas dunia, ungu = kursi, magenta = pintu pindah scene, jaring abu-hijau = permukaan tanah di sekitar pemain.
Saat membuat scene atau benda baru, cukup panggil `W.addCircle` / `W.addOBB` lalu nyalakan garis fisika untuk memastikan bentuknya pas.


## Dibuat agar ringan

- **Setiap scene dibangun saat dimasuki dan dibuang saat ditinggalkan** (geometri, material, dan tekstur dilepas),
  jadi memori tidak menumpuk. Hanya satu scene yang hidup pada satu waktu.
- Mesh statis digabung per material saat scene selesai dibangun, pohon dan bunga memakai `InstancedMesh`, semua
  bayangan makhluk satu `InstancedMesh`, semua cahaya lampu satu `Points`, semua partikel satu `Points`.
  Ukuran terukur (render software, bukan GPU): sekitar 50-75 draw call per scene.
- **Mode ringan** (otomatis pada layar sentuh; bisa diubah di layar awal atau menu): tanpa antialias, resolusi 1x,
  pohon, bunga, dan hewan dikurangi sekitar 45%, kelopak bunga lebih jarang.
- Tanpa musik: latar hanya suara alam (angin yang terus berhembus, kicau burung di siang hari, jangkrik di malam hari, gemerisik daun) plus efek suara. Semuanya dibuat langsung dengan WebAudio, tanpa berkas audio. Suara alam dan efek suara punya sakelar sendiri di menu.
- Semua gambar adalah pixel-art prosedural yang digambar lewat kode, tanpa berkas gambar.

## Struktur

```
index.html        markup dan CSS (kartu, HUD, dialog)
config.js         DATA UNDANGAN, edit di sini
js/core.js        mesin: renderer, siang-malam, partikel, audio, input, dialog, manajer scene, AI hewan
js/sprites.js     pixel-art manusia (tanpa wajah) dan hewan
js/scenes.js      empat scene dunia
js/story.js       skenario, dialog NPC, quest, kartu undangan, buku tamu, RSVP
vendor/           Three.js r128 (lisensi MIT)
```

Menambah NPC: panggil `W.addNPC(S, {name, role, look, x, z, talk})` di scene dan tulis dialognya di `story.js`
dengan `await say(npc, '...')` dan `await W.choose([...])`. Tampilan baru ditambah di `W.LOOKS` pada `sprites.js`.

## Room tamu (butuh server.js)

`js/multi.js` membuat tamu yang membuka undangan bisa saling bertemu dan ngobrol. Tamu lain muncul sebagai karakter
(dengan nama dan gelembung ucapan) di scene yang sama, ada tombol obrolan di kanan atas (atau tekan `T`), tombol
lambaikan tangan, pindah ruang, dan salin tautan ruang (`?room=ID`). Jumlah minimal dan maksimal tamu diatur di admin.
Di hosting statis (tanpa `server.js`) modul ini otomatis diam dan undangan berjalan seperti biasa.

**Menghadap lawan bicara:** saat seorang tamu mengobrol (mengirim pesan atau berbicara lewat suara), karakternya menoleh ke tamu **segender** yang terdekat (laki-laki ke laki-laki, perempuan ke perempuan, dalam jarak 14 m dan satu tempat). Tamu segender yang menyapa juga dibalas dengan menoleh. Tamu lawan jenis tidak dihadapi. Gender dibaca dari nama tampilan (`W.lookGender` di `sprites.js`: gamis, cadar, hijab, nenek = perempuan). Menoleh dibatalkan bila tamu mulai berjalan, duduk, atau memakai kamera orang pertama.

**Obrolan suara** (`js/voice.js`, bawaan **mati**; admin menyalakannya per undangan, saat membuat undangan dari template, atau lewat bawaan room).
Bila aktif muncul tombol mikrofon di kanan atas (atau tekan `V`). Suara tamu lain makin keras bila karakternya makin dekat: penuh sampai 2,5 m,
makin pelan di atasnya, hilang di 30 m, dan sunyi bila beda tempat; arahnya ikut kiri/kanan terhadap kamera. Orang yang sedang bicara diberi ikon
mikrofon kecil di atas kepalanya. Tamu tetap bisa mendengar walau mikrofonnya mati. Butuh HTTPS dan izin mikrofon. Server TURN opsional lewat
`multi: { ice: [ ... ] }` di `config.js` (lihat komentar di atas `voice.js`).

## Catatan

- Buku tamu tersimpan di perangkat tamu (localStorage) dan bisa dikirim ke panitia lewat WhatsApp.
- Semua karakter dan hewan sengaja digambar tanpa mata, hidung, dan mulut.
