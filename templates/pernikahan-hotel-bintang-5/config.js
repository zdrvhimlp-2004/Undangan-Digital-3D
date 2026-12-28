/* =====================================================================
   DATA UNDANGAN  —  EDIT FILE INI SAJA untuk mengganti isi undangan
   ---------------------------------------------------------------------
   Semua nama, tanggal, tempat, dan teks cerita di dunia undangan diambil
   dari sini. Contoh data di bawah hanya placeholder.
   Tulis tanggal dengan format YYYY-MM-DD dan jam dengan format HH:MM (24 jam).

   Nama tamu bisa dipersonalisasi lewat link:
     https://.../index.html?to=Budi+Santoso
   ===================================================================== */
window.UNDANGAN = {

  /* ---------- room tamu (opsional) ----------
     Aktif otomatis bila undangan dibuka lewat server.js dan admin mengaktifkan room.
     Hapus tanda komentar untuk mematikan atau mengarahkan ke server lain:
  multi: { enabled: false },
  multi: { slug: 'nama-undangan', server: 'https://undangan.domainmu.com' },
  */

  /* ---------- mempelai ---------- */
  pria: {
    nama: 'Salman',
    panggilan: 'Salman',
    ayah: 'Fulan',      // nama ayah (tampil sebagai NPC "Bapak Fulan" di pelaminan); kosong = diambil dari teks ortu
    ibu: 'Fulan',
    ortu: 'Putra dari Bapak Fulan & Ibu Fulan'
  },
  wanita: {
    nama: 'Salma',
    panggilan: 'Salma',
    ayah: 'Fulan',
    ibu: 'Fulan',
    ortu: 'Putri dari Bapak Fulan & Ibu Fulan'
  },

  /* ---------- acara ----------
     Boleh lebih dari satu (misal Akad dan Walimah). Satu acara harus
     bertanda utama:true — itulah yang dituju oleh simulasi perjalanan
     dan hitung mundur. */
  acara: [
    {
      nama: 'Akad Nikah',
      tanggal: '2026-12-19', mulai: '08:00', selesai: '09:30',
      tempat: 'Masjid Al-Ikhlas',
      alamat: 'Jl. Melati No. 12, Kelurahan Sukamaju'
    },
    {
      nama: "Walimatul 'Urs",
      utama: true,
      tanggal: '2026-12-19', mulai: '19:00', selesai: '22:00',
      tempat: 'The Royal Aurelia Hotel · Grand Ballroom',
      alamat: 'Jl. Jenderal Sudirman Kav. 18, Kota Contoh'
    }
  ],
  zona: { offset: '+07:00', label: 'WIB' },       // WIB +07:00, WITA +08:00, WIT +09:00

  /* tautan peta (Google Maps) lokasi walimah, boleh dikosongkan */
  mapsUrl: 'https://maps.google.com/?q=The+Royal+Aurelia+Hotel',

  /* nomor WhatsApp panitia untuk konfirmasi kehadiran (awali 62, tanpa + dan spasi) */
  whatsapp: '6281234567890',

  dresscode: 'Busana muslim dengan nuansa champagne, emas, hijau zamrud, atau putih.',

  /* ---------- tema ----------
     amplop: warna amplop pembuka di layar awal. Bawaan 'putih'.
     Pilihan: 'putih', 'biru' (biru muda), 'pink', 'hijau', 'krem', 'lavender',
     atau kode warna sendiri, misalnya '#cfe8ff'.
     font: satu keluarga font untuk SEMUA tulisan (kartu, tombol, judul, papan di dunia 3D). Bawaan 'Poppins'. Pilihan: Poppins, Inter, Montserrat,
     Nunito, DM Sans, Raleway, Quicksand, Playfair Display, Lora, Cormorant Garamond (lebih mudah lewat admin: Undangan > Data > Font). */
  /* ---------- teks dibacakan ----------
     aktif: true = percakapan warga dan kartu undangan dibacakan. Huruf Arab selalu dengan suara Arab.
     bahasa: bahasa untuk huruf Latin ('id-ID' Indonesia, 'en-US' Inggris, dll). kecepatan: 0.5 (pelan) - 2 (cepat).
     Bisa diubah di admin: Undangan > Data > Teks dibacakan. */
  baca: { aktif: false, bahasa: 'id-ID', kecepatan: 1 },

  tema: { amplop: 'putih', font: 'Poppins' },

  /* ---------- palang iklan (opsional) ----------
     Palang biru besar melintang di jalan awal. Bawaan: tampil HANYA di halaman demo (alamat /templates/...),
     tidak di undangan pelanggan. Hapus komentar di bawah untuk memaksa tampil (true) atau sembunyi (false),
     atau mengganti tulisannya. */
  // iklan: { tampil: true, judul: 'Darul Istifadah Wal Ifadah', ikuti: 'Follow us' },

  /* ---------- popup iklan (opsional) ----------
     20 detik setelah tamu menekan "Jelajahi Dunia" muncul popup berisi logo, karakter lucu, ajakan membuat undangan digital multiplayer,
     dan tombol ke root domain (halaman utama). Bawaan: HANYA di halaman demo (/templates/...), tidak di undangan pelanggan.
     Hapus komentar untuk memaksa tampil (true) atau sembunyi (false), atau mengganti tulisan/jeda/tujuan tombol. */
  // iklan: { popup: true, detik: 20, headline: 'Mau buat undangan digital multiplayer kayak gini?', tombol: 'Klik di sini', link: '/' },

  /* ---------- obrolan suara: jarak dengar (satuan dunia) ----------
     penuh sampai 'dekat', makin jauh makin pelan, hening di 'jauh'. Ballroom ini lebar 64 dan panjang 76, jadi jangkauannya dibuat lebih jauh. */
  multi: { suara: { dekat: 6, jauh: 70 } },

  /* ---------- sinematik ----------
     lewati: false = sinematik pembuka dan penutup TIDAK bisa dilewati tamu (bawaan). true = tamu boleh melewati
     (tombol Lewati, Esc, atau ketuk layar). Bisa diubah di admin: Undangan > Data > Sinematik. */
  sinematik: { lewati: false },

  /* ---------- speaker (musik latar) ----------
     Speaker terpasang di panggung dan dinding ballroom. url kosong = speaker diam (bawaan).
     Isi lewat admin (Undangan > Data > Speaker: unggah MP3/M4A/OGG/WAV), atau tulis alamat berkas:
     'assets/audio/musik.mp3'. volume 0-100; ulang: true = diputar berulang. */
  speaker: { url: '', volume: 80, ulang: true },

  /* ---------- hotel (opsional) ----------
     nama: nama hotel di papan resepsi dan kaca depan; ruang: nama ballroom. Kosong = memakai nama tempat acara utama. */
  hotel: { nama: 'The Royal Aurelia Hotel', ruang: 'Grand Ballroom' },

  /* nama kelompok di editor percakapan & karakter admin (urutan: bab 0 lainnya, 1..4) */
  babNama: ['Lainnya', 'Lobi Hotel & Pintu Ruang', 'Ruang Tamu Pria', 'Ruang Tamu Wanita', 'Pelaminan (kedua sisi)'],

  /* ---------- percakapan NPC ----------
     Tiap NPC punya daftar kalimat (baris). Ubah "teks" untuk mengganti ucapannya; "id" dan "konteks" jangan diubah.
     Lebih mudah lewat halaman admin: Undangan > Data > Percakapan NPC. Kalimat yang dihapus/dikosongkan memakai teks bawaan.
     Variabel di dalam teks: {tamu} {pria} {wanita} {pria_lengkap} {wanita_lengkap} {tanggal} {jam} {tempat} {alamat}
     (kalimat tertentu punya variabel khusus, mis. {hotel}, {ruang}, {hidangan}, {rundown}, {dresscode}, {mulai}, {sisi}, {mempelai}). */
  dialog: {
    "sinta": {
      "nama": "Mbak Sinta",
      "peran": "Penerima Tamu",
      "bab": 1,
      "catatan": "Daftar acara (tanggal, jam, tempat) dibuat otomatis dari data acara. {hotel} dan {ruang} dari data hotel.",
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Pertama bertemu (1)",
          "vars": [
            "hotel"
          ],
          "teks": "Assalamu'alaikum, {tamu}! Selamat datang di {hotel}. Saya Sinta, penerima tamu walimatul 'urs {pria} & {wanita}."
        },
        {
          "id": "sapa2",
          "konteks": "Pertama bertemu (2)",
          "vars": [
            "ruang"
          ],
          "teks": "Acara digelar di {ruang}. Demi kenyamanan bersama, tamu pria dan tamu wanita duduk di ruang yang terpisah, dengan sekat berukir di tengahnya."
        },
        {
          "id": "tanyaRuang",
          "konteks": "Menanyakan ruang tamu",
          "teks": "Boleh Sinta tahu, {tamu} akan masuk ke ruang yang mana?"
        },
        {
          "id": "pilPria",
          "konteks": "Pilihan: tamu pria",
          "teks": "Saya tamu pria"
        },
        {
          "id": "pilWanita",
          "konteks": "Pilihan: tamu wanita",
          "teks": "Saya tamu wanita"
        },
        {
          "id": "jawabPria",
          "konteks": "Setelah memilih ruang pria",
          "teks": "Baik. Silakan lewat pintu di sebelah kiri. Pak Hendra akan mengantar {tamu} ke Ruang Tamu Pria."
        },
        {
          "id": "jawabWanita",
          "konteks": "Setelah memilih ruang wanita",
          "teks": "Baik. Silakan lewat pintu di sebelah kanan. Mbak Nadia akan mengantar {tamu} ke Ruang Tamu Wanita."
        },
        {
          "id": "ulang",
          "konteks": "Bicara lagi",
          "teks": "Ada lagi yang bisa Sinta bantu, {tamu}?"
        },
        {
          "id": "pil1",
          "konteks": "Pilihan menu 1",
          "teks": "Kapan dan di mana acaranya?"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan menu 2",
          "teks": "Tulis di buku tamu"
        },
        {
          "id": "pil3",
          "konteks": "Pilihan menu 3",
          "teks": "Konfirmasi kehadiran"
        },
        {
          "id": "pilRuang",
          "konteks": "Pilihan menu 4",
          "teks": "Pilih atau ganti ruang"
        },
        {
          "id": "busana",
          "konteks": "Jawaban pilihan 1: tema busana",
          "vars": [
            "dresscode"
          ],
          "teks": "Tema busana: {dresscode}"
        },
        {
          "id": "buku",
          "konteks": "Jawaban pilihan 2",
          "teks": "Silakan, buku tamunya di meja ini. Tulis doa dan ucapanmu, ya."
        },
        {
          "id": "rsvp",
          "konteks": "Jawaban pilihan 3",
          "teks": "Baik, silakan isi konfirmasinya. Panitia akan menerimanya lewat WhatsApp."
        }
      ]
    },
    "bram": {
      "nama": "Pak Bram",
      "peran": "Penjaga Pintu Hotel",
      "bab": 1,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Selamat datang, {tamu}. Silakan masuk. Meja penerima tamu ada di depan, setelah air mancur."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "vars": [
            "hotel"
          ],
          "teks": "Malam ini seluruh lobi {hotel} dipenuhi bunga untuk {pria} dan {wanita}. Kami semua ikut berbahagia."
        },
        {
          "id": "ulang",
          "konteks": "Bicara lagi (setelah mendaftar)",
          "teks": "Semoga acaranya berkesan, {tamu}. Kalau tersesat, ikuti saja karpet merahnya."
        }
      ]
    },
    "rudi": {
      "nama": "Mas Rudi",
      "peran": "Bellboy",
      "bab": 1,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Koper, Kak? Oh, tamu undangan rupanya! Santai saja, Mas Rudi cuma lagi memarkir troli."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "teks": "Katanya ballroom ini disewa penuh untuk walimah. Ruang pria dan wanita dibuat terpisah, jadi nanti pilih pintu yang sesuai, ya."
        },
        {
          "id": "sapa3",
          "konteks": "Sapaan (3)",
          "teks": "Kalau haus, di dalam ada sudut kopi dan teh. Rahasia: kuenya paling cepat habis di sisi wanita!"
        }
      ]
    },
    "umar": {
      "nama": "Pak Haji Umar",
      "peran": "Tamu Kehormatan",
      "bab": 1,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Assalamu'alaikum, Nak. Duduklah sebentar. Lobi hotel ini nyaman sekali, ya."
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Bapak kenal mempelai?"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Apa pesan Bapak untuk mereka?"
        },
        {
          "id": "pil3",
          "konteks": "Pilihan jawaban 3",
          "teks": "Kenapa ruangnya dipisah?"
        },
        {
          "id": "jawab1a",
          "konteks": "Jawaban pilihan 1 (1)",
          "teks": "Tentu. {pria} itu sudah seperti anak sendiri. Sejak kecil ia rajin mengaji di masjid dekat rumah kami."
        },
        {
          "id": "jawab1b",
          "konteks": "Jawaban pilihan 1 (2)",
          "teks": "Dan {wanita}? Keluarganya dikenal santun dan dermawan. Cocok sekali mereka berdua."
        },
        {
          "id": "jawab2",
          "konteks": "Jawaban pilihan 2",
          "teks": "Pesan Bapak sederhana: sabar, saling jujur, dan jangan lupa tahajud berdua."
        },
        {
          "id": "jawab3",
          "konteks": "Jawaban pilihan 3",
          "teks": "Supaya semua tamu nyaman dan adabnya terjaga, Nak. Makan, bercakap, dan berdoa jadi lebih khusyuk. Tetap meriah, kok."
        }
      ]
    },
    "lia": {
      "nama": "Bu Lia",
      "peran": "Tamu",
      "bab": 1,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Subhanallah, lobinya megah sekali. Tadi aku sempat berfoto di depan air mancur. Cobalah, bunganya wangi."
        }
      ]
    },
    "hendra": {
      "nama": "Pak Hendra",
      "peran": "Penjaga Pintu · Ruang Pria",
      "bab": 1,
      "baris": [
        {
          "id": "belum",
          "konteks": "Belum mendaftar",
          "teks": "Assalamu'alaikum. Mohon maaf, silakan lapor dulu ke meja penerima tamu supaya kami antar ke ruang yang tepat."
        },
        {
          "id": "benar",
          "konteks": "Tamu pria (pintunya benar)",
          "teks": "Silakan masuk, {tamu}. Ruang Tamu Pria ada di dalam. Mempelai pria menunggu di pelaminan sisi kiri."
        },
        {
          "id": "salah",
          "konteks": "Tamu wanita (pintunya salah)",
          "teks": "Mohon maaf, pintu ini khusus untuk tamu pria. Tamu wanita bisa melalui pintu di sebelah kanan, ya."
        }
      ]
    },
    "nadia": {
      "nama": "Mbak Nadia",
      "peran": "Penjaga Pintu · Ruang Wanita",
      "bab": 1,
      "baris": [
        {
          "id": "belum",
          "konteks": "Belum mendaftar",
          "teks": "Assalamu'alaikum. Mohon maaf, silakan lapor dulu ke meja penerima tamu supaya kami antar ke ruang yang tepat."
        },
        {
          "id": "benar",
          "konteks": "Tamu wanita (pintunya benar)",
          "teks": "Silakan masuk, {tamu}. Ruang Tamu Wanita ada di dalam. Mempelai wanita menunggu di pelaminan sisi kanan."
        },
        {
          "id": "salah",
          "konteks": "Tamu pria (pintunya salah)",
          "teks": "Mohon maaf, pintu ini khusus untuk tamu wanita. Tamu pria bisa melalui pintu di sebelah kiri, ya."
        }
      ]
    },
    "groom": {
      "nama": "Mempelai Pria",
      "peran": "Mempelai Pria",
      "bab": 2,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Assalamu'alaikum warahmatullahi wabarakatuh, {tamu}. Terima kasih sudah hadir di Ruang Tamu Pria."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "teks": "Semoga hadirmu membawa keberkahan bagi kami berdua. Mempelai wanita ada di seberang sekat, bersama para ibu."
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Barakallahu lakuma wa baraka alaikuma"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Selamat ya, semoga bahagia"
        },
        {
          "id": "jawab1",
          "konteks": "Jawaban pilihan 1",
          "teks": "Wa jazakumullahu khairan. Aamiin ya Rabbal 'alamin."
        },
        {
          "id": "jawab2",
          "konteks": "Jawaban pilihan 2",
          "teks": "Aamiin, terima kasih banyak atas doanya."
        }
      ]
    },
    "dodi": {
      "nama": "Pak Dodi",
      "peran": "Tamu",
      "bab": 2,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Lihat kandelir kristalnya, berkilau sampai ke ujung ruangan. Pelaminan di sisi pria dihias hijau dan putih, rapi dan teduh."
        }
      ]
    },
    "joko": {
      "nama": "Pak Joko",
      "peran": "Seksi Konsumsi",
      "bab": 2,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Assalamu'alaikum! Pak Joko dari seksi konsumsi. Prasmanan sisi pria ada di sepanjang dinding ini."
        },
        {
          "id": "menu",
          "konteks": "Menyebut hidangan (daftar dari data hidangan)",
          "vars": [
            "hidangan"
          ],
          "teks": "Menunya: {hidangan}. Ambil saja piring emasnya, jangan sungkan."
        }
      ]
    },
    "fikri": {
      "nama": "Fikri",
      "peran": "Anak Tamu",
      "bab": 2,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Kak, tadi aku lihat air mancur di lobi! Airnya muncrat tinggi sekali. Tapi kata Ayah, tidak boleh nyebur."
        }
      ]
    },
    "bride": {
      "nama": "Mempelai Wanita",
      "peran": "Mempelai Wanita",
      "bab": 3,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Assalamu'alaikum warahmatullahi wabarakatuh. Jazakumullahu khairan, {tamu}, sudah berkenan hadir di Ruang Tamu Wanita."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "teks": "Mohon maaf bila sambutan kami sederhana. Mempelai pria menunggu di seberang sekat. Semoga Allah membalas kebaikanmu."
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Barakallahu lakuma wa baraka alaikuma"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Selamat ya, cantik sekali hari ini"
        },
        {
          "id": "jawab1",
          "konteks": "Jawaban pilihan 1",
          "teks": "Wa iyyaki. Aamiin ya Rabbal 'alamin."
        },
        {
          "id": "jawab2",
          "konteks": "Jawaban pilihan 2",
          "teks": "Terima kasih ya, doakan kami selalu."
        }
      ]
    },
    "wati": {
      "nama": "Bu Wati",
      "peran": "Tamu",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Dekorasi sisi wanita dominan mawar blush, lembut sekali ya. Lampu kristalnya juga cantik, tidak berlebihan."
        }
      ]
    },
    "siti": {
      "nama": "Bu Siti",
      "peran": "Seksi Konsumsi",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Assalamu'alaikum! Aku Bu Siti dari seksi konsumsi. Hidangan hari ini disiapkan dengan penuh cinta oleh chef hotel dan keluarga."
        },
        {
          "id": "menu",
          "konteks": "Menyebut hidangan (daftar dari data hidangan)",
          "vars": [
            "hidangan"
          ],
          "teks": "Menunya: {hidangan}. Silakan dinikmati setelah acara dibuka, ya."
        }
      ]
    },
    "salsa": {
      "nama": "Salsa",
      "peran": "Anak Tamu",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Kak, kuenya bertingkat tiga! Aku mau yang warna pink. Tapi kata Mama tunggu acara dibuka dulu."
        }
      ]
    },
    "ortu": {
      "nama": "Orang Tua Mempelai",
      "peran": "Ayah dan ibu kedua mempelai",
      "bab": 4,
      "catatan": "Dipakai oleh keempat orang tua (para ayah di sisi pria, para ibu di sisi wanita). Baris terakhir (nama orang tua) dibaca dari data mempelai.",
      "baris": [
        {
          "id": "ayah1",
          "konteks": "Ayah (1)",
          "teks": "Alhamdulillah, terima kasih telah hadir, {tamu}. Kehadiran dan doamu sangat berarti bagi keluarga kami."
        },
        {
          "id": "ayah2",
          "konteks": "Ayah (2)",
          "teks": "Hari ini kami melepas putra-putri kami menuju kehidupan baru. Mohon doanya."
        },
        {
          "id": "ibu1",
          "konteks": "Ibu (1)",
          "teks": "MasyaAllah, terima kasih sudah datang, {tamu}. Silakan dinikmati hidangannya, ya."
        },
        {
          "id": "ibu2",
          "konteks": "Ibu (2)",
          "teks": "Semoga keluarga kecil mereka kelak sakinah, mawaddah, wa rahmah."
        }
      ]
    },
    "mc": {
      "nama": "Pembawa Acara",
      "peran": "Pembawa acara (Pak Anton di sisi pria, Mbak Laila di sisi wanita)",
      "bab": 4,
      "catatan": "Dipakai kedua pembawa acara. Susunan acara diambil dari data rundown (bagian JSON).",
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan",
          "vars": [
            "sisi"
          ],
          "teks": "Assalamu'alaikum, hadirin yang dimuliakan Allah. Saya pembawa acara walimah di Ruang Tamu {sisi} malam ini."
        },
        {
          "id": "jadwal",
          "konteks": "Menyebut susunan acara",
          "vars": [
            "rundown"
          ],
          "teks": "Susunan acara:\n{rundown}"
        },
        {
          "id": "sapa3",
          "konteks": "Penutup sapaan",
          "vars": [
            "mempelai"
          ],
          "teks": "Silakan sapa {mempelai} dan keluarganya di pelaminan. Kami tunggu, {tamu}."
        },
        {
          "id": "finale1",
          "konteks": "Pembukaan acara (setelah menyapa mempelai dan pembawa acara)",
          "vars": [
            "mulai"
          ],
          "teks": "Hadirin yang dimuliakan Allah, waktu telah menunjukkan pukul {mulai}. Dengan mengucap bismillah, walimatul 'urs {pria} dan {wanita} kami nyatakan dimulai!"
        },
        {
          "id": "finale2",
          "konteks": "Penutup simulasi perjalanan",
          "teks": "Perjalananmu di ballroom ini telah sampai di sini, {tamu}. Hari yang sesungguhnya jatuh pada {tanggal}, di {tempat}. Kami menunggu kehadiranmu!"
        }
      ]
    },
    "foto": {
      "nama": "Fotografer",
      "peran": "Mas Rama (sisi pria) dan Mbak Dian (sisi wanita)",
      "bab": 4,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Halo! Saya fotografer di sisi ini. Mau difoto dengan latar kandelir kristal?"
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Boleh, cekrek!"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Lain kali saja"
        },
        {
          "id": "jawab1",
          "konteks": "Jawaban pilihan 1",
          "teks": "Siap! Senyum, ya, satu... dua..."
        },
        {
          "id": "jawab2",
          "konteks": "Jawaban pilihan 2",
          "teks": "Baik, kalau berubah pikiran, panggil saja."
        }
      ]
    }
  },

  /* ---------- karakter (NPC): nama, peran, tampilan, warna pakaian, sprite unggahan ----------
     Lebih mudah lewat halaman admin: Undangan > Data > Karakter (NPC). */
  karakter: {
    "sinta": {
      "bab": 1,
      "bawaan": {
        "nama": "Mbak Sinta",
        "peran": "Penerima Tamu",
        "look": "sinta"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "bram": {
      "bab": 1,
      "bawaan": {
        "nama": "Pak Bram",
        "peran": "Penjaga Pintu Hotel",
        "look": "doorman"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "rudi": {
      "bab": 1,
      "bawaan": {
        "nama": "Mas Rudi",
        "peran": "Bellboy",
        "look": "bellboy"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "umar": {
      "bab": 1,
      "bawaan": {
        "nama": "Pak Haji Umar",
        "peran": "Tamu Kehormatan",
        "look": "umar"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "lia": {
      "bab": 1,
      "bawaan": {
        "nama": "Bu Lia",
        "peran": "Tamu",
        "look": "tamu3"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "hendra": {
      "bab": 1,
      "bawaan": {
        "nama": "Pak Hendra",
        "peran": "Penjaga Pintu · Ruang Pria",
        "look": "ushP"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "nadia": {
      "bab": 1,
      "bawaan": {
        "nama": "Mbak Nadia",
        "peran": "Penjaga Pintu · Ruang Wanita",
        "look": "ushW"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "groom": {
      "bab": 2,
      "bawaan": {
        "nama": "{pria}",
        "peran": "Mempelai Pria",
        "look": "groom"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "bapakP": {
      "bab": 2,
      "bawaan": {
        "nama": "Bapak {pria_depan}",
        "peran": "Ayah Mempelai Pria",
        "look": "bapakP"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "bapakW": {
      "bab": 2,
      "bawaan": {
        "nama": "Bapak {wanita_depan}",
        "peran": "Ayah Mempelai Wanita",
        "look": "bapakW"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "mcP": {
      "bab": 2,
      "bawaan": {
        "nama": "Pak Anton",
        "peran": "Pembawa Acara",
        "look": "anton"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "fotoP": {
      "bab": 2,
      "bawaan": {
        "nama": "Mas Rama",
        "peran": "Fotografer",
        "look": "foto"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "dodi": {
      "bab": 2,
      "bawaan": {
        "nama": "Pak Dodi",
        "peran": "Tamu",
        "look": "tamu1"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "joko": {
      "bab": 2,
      "bawaan": {
        "nama": "Pak Joko",
        "peran": "Seksi Konsumsi",
        "look": "joko"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "fikri": {
      "bab": 2,
      "bawaan": {
        "nama": "Fikri",
        "peran": "Anak Tamu",
        "look": "anak1"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "bride": {
      "bab": 3,
      "bawaan": {
        "nama": "{wanita}",
        "peran": "Mempelai Wanita",
        "look": "bride"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "ibuP": {
      "bab": 3,
      "bawaan": {
        "nama": "Ibu {pria_depan}",
        "peran": "Ibu Mempelai Pria",
        "look": "ibuP"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "ibuW": {
      "bab": 3,
      "bawaan": {
        "nama": "Ibu {wanita_depan}",
        "peran": "Ibu Mempelai Wanita",
        "look": "ibuW"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "mcW": {
      "bab": 3,
      "bawaan": {
        "nama": "Mbak Laila",
        "peran": "Pembawa Acara",
        "look": "laila"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "fotoW": {
      "bab": 3,
      "bawaan": {
        "nama": "Mbak Dian",
        "peran": "Fotografer",
        "look": "dian"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "wati": {
      "bab": 3,
      "bawaan": {
        "nama": "Bu Wati",
        "peran": "Tamu",
        "look": "tamu2"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "siti": {
      "bab": 3,
      "bawaan": {
        "nama": "Bu Siti",
        "peran": "Seksi Konsumsi",
        "look": "siti"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "salsa": {
      "bab": 3,
      "bawaan": {
        "nama": "Salsa",
        "peran": "Anak Tamu",
        "look": "anak2"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    }
  },

  /* ---------- hidangan (diceritakan Pak Joko dan Bu Siti di prasmanan) ---------- */
  hidangan: ['Nasi kebuli dan ayam bakar', 'Soto betawi', 'Aneka kue basah', 'Es buah segar', 'Teh hangat dan kopi'],

  /* ---------- susunan acara (diumumkan pembawa acara di pelaminan) ---------- */
  rundown: [
    ['19.00', 'Pembukaan dan pembacaan ayat suci Al-Qur\'an'],
    ['19.15', 'Sambutan keluarga dan tausiyah pernikahan'],
    ['19.45', 'Doa untuk kedua mempelai'],
    ['20.00', 'Ramah tamah dan santap hidangan'],
    ['22.00', 'Penutup']
  ]
};
