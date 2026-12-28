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
      tanggal: '2026-12-19', mulai: '10:00', selesai: '13:00',
      tempat: 'Gedung Serbaguna Al-Ikhlas',
      alamat: 'Jl. Melati No. 14, Kelurahan Sukamaju, Kota Contoh'
    }
  ],
  zona: { offset: '+07:00', label: 'WIB' },       // WIB +07:00, WITA +08:00, WIT +09:00

  /* tautan peta (Google Maps) lokasi walimah, boleh dikosongkan */
  mapsUrl: 'https://maps.google.com/?q=Gedung+Serbaguna+Al-Ikhlas',

  /* nomor WhatsApp panitia untuk konfirmasi kehadiran (awali 62, tanpa + dan spasi) */
  whatsapp: '6281234567890',

  dresscode: 'Busana muslim dengan nuansa hijau sage, krem, atau putih.',

  /* ---------- tema ----------
     amplop: warna amplop pembuka di layar awal. Bawaan 'putih'.
     Pilihan: 'putih', 'biru' (biru muda), 'pink', 'hijau', 'krem', 'lavender',
     atau kode warna sendiri, misalnya '#cfe8ff'. */
  /* ---------- teks dibacakan ----------
     aktif: true = percakapan warga dan kartu undangan dibacakan. Huruf Arab selalu dengan suara Arab.
     bahasa: bahasa untuk huruf Latin ('id-ID' Indonesia, 'en-US' Inggris, dll). kecepatan: 0.5 (pelan) - 2 (cepat).
     Bisa diubah di admin: Undangan > Data > Teks dibacakan. */
  baca: { aktif: false, bahasa: 'id-ID', kecepatan: 1 },

  tema: { amplop: 'putih' },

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

  /* ---------- percakapan NPC ----------
     Tiap NPC punya daftar kalimat (baris). Ubah "teks" untuk mengganti ucapannya; "id" dan "konteks" jangan diubah.
     Lebih mudah lewat halaman admin: Undangan > Data > Percakapan NPC. Kalimat yang dihapus/dikosongkan memakai teks bawaan.
     Variabel di dalam teks: {tamu} {pria} {wanita} {pria_lengkap} {wanita_lengkap} {tanggal} {jam} {tempat} {alamat}
     (kalimat tertentu punya variabel khusus, mis. {n}, {hidangan}, {rundown}, {dresscode}, {mulai}). */
  dialog: {
    "salim": {
      "nama": "Pak Salim",
      "peran": "Penjaga Gerbang",
      "bab": 1,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Pertama bertemu (1)",
          "teks": "Assalamu'alaikum warahmatullahi wabarakatuh. Selamat datang, {tamu}!"
        },
        {
          "id": "sapa2",
          "konteks": "Pertama bertemu (2)",
          "teks": "Saya Pak Salim, penjaga gerbang. Hari ini seluruh desa bersuka cita: {pria} dan {wanita} akan melangsungkan walimatul 'urs."
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Kapan dan di mana acaranya?"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Bagaimana caranya masuk?"
        },
        {
          "id": "jawabAcara",
          "konteks": "Jawaban untuk pilihan 1",
          "teks": "{tanggal}, pukul {jam}, bertempat di {tempat}. {alamat}."
        },
        {
          "id": "kunci1",
          "konteks": "Penjelasan soal kunci (1)",
          "teks": "Gerbang ini hanya bisa dibuka dengan kuncinya, dan kunci itu dibawa anak saya, Dito, yang sedang bermain dengan kelinci di padang rumput."
        },
        {
          "id": "kunci2",
          "konteks": "Penjelasan soal kunci (2)",
          "teks": "Tolong temui Dito, ya. Setelah kuncinya ada di tanganmu, bukalah gerbang ini sendiri."
        },
        {
          "id": "ulang",
          "konteks": "Bicara lagi sebelum dapat kunci",
          "teks": "Kuncinya dibawa Dito, anak saya. Biasanya ia bermain bersama kelinci di padang rumput, di sebelah barat daya sana."
        },
        {
          "id": "punyaKunci",
          "konteks": "Setelah kamu memegang kunci",
          "teks": "Kuncinya sudah di tanganmu, bagus! Dekati pintu gerbang, lalu tekan Aksi untuk membukanya."
        },
        {
          "id": "gerbangTerbuka",
          "konteks": "Setelah gerbang dibuka",
          "teks": "Silakan masuk, {tamu}. Semoga hari ini penuh berkah untukmu."
        }
      ]
    },
    "dito": {
      "nama": "Dito",
      "peran": "Anak Pak Salim",
      "bab": 1,
      "baris": [
        {
          "id": "belumSalim",
          "konteks": "Sebelum bertemu Pak Salim",
          "teks": "Eh, kakak siapa? Kalau mau lewat gerbang, bicara dulu dengan Ayahku di sana, ya!"
        },
        {
          "id": "pertama1",
          "konteks": "Pertama bertemu (1)",
          "teks": "Hehe, kakak cari kunci gerbang, ya? Ada di kantongku!"
        },
        {
          "id": "pertama2",
          "konteks": "Pertama bertemu (2)",
          "teks": "Tapi kelinci-kelinciku lagi malu-malu. Kalau kakak bisa mengelus dua kelinci, kuncinya boleh kakak bawa!"
        },
        {
          "id": "pertama3",
          "konteks": "Pertama bertemu (3)",
          "teks": "Dekati pelan-pelan, jangan berlari, lalu tekan tombol Aksi."
        },
        {
          "id": "kelinciKurang",
          "konteks": "Kelinci yang dielus belum dua",
          "vars": [
            "n"
          ],
          "teks": "Baru {n} kelinci yang kakak elus. Dua, ya, Kak! Mereka suka kalau didekati pelan-pelan."
        },
        {
          "id": "kunciDiberi1",
          "konteks": "Menyerahkan kunci (1)",
          "teks": "Yeay, kelincinya senang sekali! Ini kuncinya, Kak."
        },
        {
          "id": "kunciDiberi2",
          "konteks": "Menyerahkan kunci (2)",
          "teks": "Gerbangnya ada di dekat Ayah. Sampai ketemu di walimah, ya!"
        },
        {
          "id": "punyaKunci",
          "konteks": "Setelah kamu memegang kunci",
          "teks": "Kakak sudah bawa kuncinya? Jangan sampai hilang, ya!"
        }
      ]
    },
    "wati": {
      "nama": "Bu Wati",
      "peran": "Tamu di dekat gerbang",
      "bab": 1,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Gerbang belum dibuka",
          "teks": "Assalamu'alaikum, {tamu}. Aku juga tamu undangan. Katanya kunci gerbang dibawa seorang anak kecil yang suka bermain dengan kelinci. Hihi, lucu ya."
        },
        {
          "id": "gerbangTerbuka",
          "konteks": "Setelah gerbang dibuka",
          "teks": "Gerbangnya sudah terbuka! Ayo masuk, {tamu}."
        }
      ]
    },
    "bayu": {
      "nama": "Mas Bayu",
      "peran": "Tukang Kebun",
      "bab": 2,
      "baris": [
        {
          "id": "belumRina1",
          "konteks": "Sebelum bertemu Bu Rina (1)",
          "teks": "Assalamu'alaikum! Hati-hati, kelinci-kelinci itu suka makan tulip saya. Tapi ya, memang lucu sih."
        },
        {
          "id": "belumRina2",
          "konteks": "Sebelum bertemu Bu Rina (2)",
          "teks": "Kalau mau lanjut ke halaman walimah, temui dulu Bu Rina di kios bunga. Beliau ramah sekali."
        },
        {
          "id": "sudahRina",
          "konteks": "Setelah bertemu Bu Rina",
          "teks": "Taman ini selalu ramai kalau ada walimah. Ayo, jangan lupa lewat terowongan mawar di utara, indah sekali."
        }
      ]
    },
    "rina": {
      "nama": "Bu Rina",
      "peran": "Penjual Bunga",
      "bab": 2,
      "baris": [
        {
          "id": "pertama1",
          "konteks": "Pertama bertemu (1)",
          "teks": "Alhamdulillah, ada yang datang! Aku Bu Rina, penjaga kios bunga. Semua bunga di taman ini dirangkai untuk hari bahagia {pria} dan {wanita}."
        },
        {
          "id": "pertama2",
          "konteks": "Pertama bertemu (2)",
          "teks": "Silakan menikmati taman, ya. Jalan ke halaman walimah ada di utara, melewati terowongan mawar. Hati-hati, kelincinya suka usil!"
        },
        {
          "id": "ulang",
          "konteks": "Bicara lagi",
          "teks": "Jalan ke halaman walimah ada di utara, melewati terowongan mawar. Selamat menikmati taman, {tamu}!"
        }
      ]
    },
    "hasan": {
      "nama": "Kakek Hasan",
      "peran": "Pencerita",
      "bab": 2,
      "catatan": "Isi 'Kisah kedua mempelai' diatur di data kisah (bagian JSON), bukan di sini.",
      "baris": [
        {
          "id": "awal1",
          "konteks": "Pertama kali menyapa",
          "teks": "Wa'alaikumussalam, Nak. Duduklah sebentar di saung tua ini. Mau dengar cerita?"
        },
        {
          "id": "awalUlang",
          "konteks": "Menyapa lagi",
          "teks": "Mau dengar cerita yang mana, Nak?"
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Ceritakan kisah kedua mempelai"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Apa makna walimah?"
        },
        {
          "id": "pil3",
          "konteks": "Pilihan jawaban 3",
          "teks": "Doa untuk pengantin"
        },
        {
          "id": "pil4",
          "konteks": "Pilihan jawaban 4",
          "teks": "Terima kasih, Kek"
        },
        {
          "id": "makna1",
          "konteks": "Jawaban pilihan 2 (1)",
          "teks": "Walimah itu jamuan syukur atas pernikahan, Nak. Berbagi makanan dan doa bersama keluarga, tetangga, dan sahabat."
        },
        {
          "id": "makna2",
          "konteks": "Jawaban pilihan 2 (2)",
          "teks": "Rasulullah ﷺ bersabda kepada Abdurrahman bin Auf: \"Adakanlah walimah, walaupun hanya dengan seekor kambing.\" (HR. Bukhari dan Muslim)"
        },
        {
          "id": "doa1",
          "konteks": "Jawaban pilihan 3 (1)",
          "teks": "Doa yang diajarkan untuk mempelai:\nبَارَكَ اللَّهُ لَكَ وَبَارَكَ عَلَيْكَ وَجَمَعَ بَيْنَكُمَا فِي خَيْرٍ"
        },
        {
          "id": "doa2",
          "konteks": "Jawaban pilihan 3 (2)",
          "teks": "\"Semoga Allah memberkahimu, melimpahkan keberkahan atasmu, dan mempersatukan kalian berdua dalam kebaikan.\" Ucapkan itu nanti pada {pria} dan {wanita}."
        },
        {
          "id": "pamit",
          "konteks": "Jawaban pilihan 4 (pamit)",
          "teks": "Sama-sama, Nak. Hati-hati di jalan, ya."
        }
      ]
    },
    "rani": {
      "nama": "Mbak Rani",
      "peran": "Penerima Tamu",
      "bab": 3,
      "catatan": "Daftar acara (tanggal, jam, tempat) dibuat otomatis dari data acara.",
      "baris": [
        {
          "id": "pertama1",
          "konteks": "Pertama bertemu (1)",
          "teks": "Assalamu'alaikum, {tamu}! Selamat datang di halaman walimah. Aku Rani, penerima tamu."
        },
        {
          "id": "pertama2",
          "konteks": "Pertama bertemu (2)",
          "teks": "Terima kasih sudah menempuh perjalanan sejauh ini. {pria} dan {wanita} pasti senang sekali."
        },
        {
          "id": "ulang",
          "konteks": "Bicara lagi",
          "teks": "Ada yang bisa Rani bantu, {tamu}?"
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Kapan dan di mana acaranya?"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Tulis di buku tamu"
        },
        {
          "id": "pil3",
          "konteks": "Pilihan jawaban 3",
          "teks": "Konfirmasi kehadiran"
        },
        {
          "id": "pil4",
          "konteks": "Pilihan jawaban 4",
          "teks": "Aku mau masuk ke tenda"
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
        },
        {
          "id": "masuk",
          "konteks": "Jawaban pilihan 4",
          "teks": "Silakan, tenda ada di utara. Pengantin sudah menunggu di pelaminan. Semoga berkah!"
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
          "teks": "Assalamu'alaikum! Aku Bu Siti dari seksi konsumsi. Hidangan hari ini sudah disiapkan dengan penuh cinta."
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
    "umar": {
      "nama": "Pak Haji Umar",
      "peran": "Tamu Kehormatan",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Barakallah, anak muda! Saya Haji Umar. Sudah lama saya kenal keluarga mempelai."
        },
        {
          "id": "pil1",
          "konteks": "Pilihan jawaban 1",
          "teks": "Kenapa ada kambing di halaman?"
        },
        {
          "id": "pil2",
          "konteks": "Pilihan jawaban 2",
          "teks": "Apa pesan Bapak untuk mempelai?"
        },
        {
          "id": "pil3",
          "konteks": "Pilihan jawaban 3",
          "teks": "Permisi, Pak Haji"
        },
        {
          "id": "jawab1a",
          "konteks": "Jawaban pilihan 1 (1)",
          "teks": "Hahaha, tenang, itu hanya penghuni halaman! Tapi sabda Nabi ﷺ memang begitu: \"Adakanlah walimah, walaupun hanya dengan seekor kambing.\""
        },
        {
          "id": "jawab1b",
          "konteks": "Jawaban pilihan 1 (2)",
          "teks": "Intinya bukan kemewahan, melainkan syukur dan berbagi."
        },
        {
          "id": "jawab2",
          "konteks": "Jawaban pilihan 2",
          "teks": "Pernikahan itu ibadah panjang. Saling menutupi kekurangan, saling mendoakan, dan jangan lupa tertawa bersama."
        },
        {
          "id": "jawab3",
          "konteks": "Jawaban pilihan 3",
          "teks": "Silakan, silakan. Semoga acara ini berkah."
        }
      ]
    },
    "dodi": {
      "nama": "Pak Dodi",
      "peran": "Tamu",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Saya sempat nyasar tadi, hehe. Untung ada gapura bunga yang cantik itu. Kalau capek, duduk saja di kursi dekat sini."
        }
      ]
    },
    "dimas": {
      "nama": "Mas Dimas",
      "peran": "Panitia",
      "bab": 3,
      "baris": [
        {
          "id": "belumRani",
          "konteks": "Sebelum bertemu Mbak Rani",
          "teks": "Assalamu'alaikum. Mohon temui Mbak Rani dulu di meja buku tamu, ya, baru masuk ke tenda."
        },
        {
          "id": "sudahRani",
          "konteks": "Setelah bertemu Mbak Rani",
          "teks": "Silakan masuk ke tenda, {tamu}. Pengantin dan keluarga sudah menunggu di pelaminan."
        }
      ]
    },
    "lia": {
      "nama": "Bu Lia",
      "peran": "Tamu",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Kamu sudah coba berfoto di latar bunga itu? Tekan Aksi di dekatnya. Fotonya bisa diunduh, lho!"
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
          "teks": "Aku suka kelinci! Tapi di sini ada kambing juga. Kambingnya bilang mbee!"
        }
      ]
    },
    "fikri": {
      "nama": "Fikri",
      "peran": "Anak Tamu",
      "bab": 3,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Aku sudah makan es buah tiga kali. Jangan bilang Ibu, ya!"
        }
      ]
    },
    "groom": {
      "nama": "Mempelai Pria",
      "peran": "Mempelai Pria",
      "bab": 4,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Assalamu'alaikum warahmatullahi wabarakatuh, {tamu}. Terima kasih sudah menempuh perjalanan sejauh ini."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "teks": "Semoga hadirmu membawa keberkahan bagi kami berdua."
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
    "bride": {
      "nama": "Mempelai Wanita",
      "peran": "Mempelai Wanita",
      "bab": 4,
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan (1)",
          "teks": "Assalamu'alaikum warahmatullahi wabarakatuh. Jazakumullahu khairan, {tamu}, sudah berkenan hadir."
        },
        {
          "id": "sapa2",
          "konteks": "Sapaan (2)",
          "teks": "Mohon maaf bila sambutan kami sederhana. Semoga Allah membalas kebaikanmu."
        }
      ]
    },
    "ortu": {
      "nama": "Orang Tua Mempelai",
      "peran": "Ayah dan ibu kedua mempelai",
      "bab": 4,
      "catatan": "Dipakai oleh keempat orang tua. Baris terakhir (nama orang tua) dibaca dari data mempelai.",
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
      "nama": "Pak Anton",
      "peran": "Pembawa Acara",
      "bab": 4,
      "catatan": "Susunan acara diambil dari data rundown (bagian JSON).",
      "baris": [
        {
          "id": "sapa1",
          "konteks": "Sapaan",
          "teks": "Assalamu'alaikum, hadirin yang dimuliakan Allah. Saya Anton, pembawa acara walimah hari ini."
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
          "teks": "Silakan sapa kedua mempelai dan keluarga. Kami tunggu, {tamu}."
        },
        {
          "id": "finale1",
          "konteks": "Pembukaan acara (setelah menyapa ketiganya)",
          "vars": [
            "mulai"
          ],
          "teks": "Hadirin yang dimuliakan Allah, waktu telah menunjukkan pukul {mulai}. Dengan mengucap bismillah, walimatul 'urs {pria} dan {wanita} kami nyatakan dimulai!"
        },
        {
          "id": "finale2",
          "konteks": "Penutup simulasi perjalanan",
          "teks": "Simulasi perjalananmu telah sampai di sini, {tamu}. Hari yang sesungguhnya jatuh pada {tanggal}. Kami menunggu kehadiranmu!"
        }
      ]
    },
    "foto": {
      "nama": "Mas Rama",
      "peran": "Fotografer",
      "bab": 4,
      "baris": [
        {
          "id": "sapa",
          "konteks": "Sapaan",
          "teks": "Halo! Saya Rama, fotografer. Mau difoto di depan pelaminan?"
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
    },
    "tamuAula": {
      "nama": "Tamu di Pelaminan",
      "peran": "Tiga tamu di dalam tenda",
      "bab": 4,
      "baris": [
        {
          "id": "t1",
          "konteks": "Tamu pertama (Pak Dodi)",
          "teks": "Pelaminannya indah sekali, ya. Bunganya wangi sampai ke sini."
        },
        {
          "id": "t2",
          "konteks": "Tamu kedua (Bu Wati)",
          "teks": "Aku suka sekali dekorasi lampunya. Cantik, lembut, dan tidak berlebihan."
        },
        {
          "id": "t3",
          "konteks": "Tamu ketiga (Bu Lia)",
          "teks": "Kamu juga lewat taman kelinci tadi? Aku tidak tega lewat tanpa mengelusnya."
        }
      ]
    }
  },

  /* ---------- karakter (NPC) ----------
     Kosong = memakai tampilan bawaan (kolom "bawaan" hanya keterangan). Lebih mudah lewat halaman admin:
     Undangan > Data > Karakter (NPC), lengkap dengan studio pratinjau dan unggah sprite.
       nama, peran : mengganti nama dan keterangan di atas kepala NPC (boleh memakai {pria} {wanita}).
       look        : id tampilan dasar (mis. 'salim', 'rina', 'p3'); kosong = tampilan bawaan karakter itu.
       warna       : {kulit, rambut, baju, bawahan, sepatu, penutup, jenggot} kode warna #rrggbb,
                     {kepala: hair|peci|topi|sorban|hijab|niqab, panjang: 0|1|2, tongkat: true|false}.
       sprite      : gambar unggahan (assets/karakter/<id>.png); menggantikan tampilan di atas. */
  karakter: {
    "salim": {
      "bab": 1,
      "bawaan": {
        "nama": "Pak Salim",
        "peran": "Penjaga Gerbang",
        "look": "salim"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "dito": {
      "bab": 1,
      "bawaan": {
        "nama": "Dito",
        "peran": "Anak Pak Salim",
        "look": "dito"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "wati": {
      "bab": 1,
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
    "hasan": {
      "bab": 2,
      "bawaan": {
        "nama": "Kakek Hasan",
        "peran": "Pencerita",
        "look": "hasan"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "rina": {
      "bab": 2,
      "bawaan": {
        "nama": "Bu Rina",
        "peran": "Penjual Bunga",
        "look": "rina"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "bayu": {
      "bab": 2,
      "bawaan": {
        "nama": "Mas Bayu",
        "peran": "Tukang Kebun",
        "look": "bayu"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "rani": {
      "bab": 3,
      "bawaan": {
        "nama": "Mbak Rani",
        "peran": "Penerima Tamu",
        "look": "rani"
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
    "umar": {
      "bab": 3,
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
    "dodi": {
      "bab": 3,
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
    "dimas": {
      "bab": 3,
      "bawaan": {
        "nama": "Mas Dimas",
        "peran": "Panitia",
        "look": "foto"
      },
      "nama": "",
      "peran": "",
      "look": "",
      "warna": {},
      "sprite": ""
    },
    "lia": {
      "bab": 3,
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
    },
    "fikri": {
      "bab": 3,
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
    "groom": {
      "bab": 4,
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
    "bride": {
      "bab": 4,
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
    "bapakP": {
      "bab": 4,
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
    "ibuP": {
      "bab": 4,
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
    "bapakW": {
      "bab": 4,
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
    "ibuW": {
      "bab": 4,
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
    "mc": {
      "bab": 4,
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
    "foto": {
      "bab": 4,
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
    "g1": {
      "bab": 4,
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
    "g2": {
      "bab": 4,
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
    "g3": {
      "bab": 4,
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
    }
  },

  /* ---------- kisah (diceritakan Kakek Hasan di taman) ---------- */
  kisah: [
    'Mereka berdua pertama kali bertemu di sebuah majelis ilmu, bukan di tempat yang ramai, melainkan di antara barisan orang yang sama-sama ingin belajar.',
    'Tidak ada yang berlebihan. Hanya dua keluarga yang saling mengenal, doa yang dipanjatkan diam-diam, dan istikharah yang dijawab dengan ketenangan.',
    'Setelah ta\'aruf yang sederhana dan penuh adab, dua hati itu mantap melangkah ke jenjang pernikahan, dengan harapan menjadi keluarga sakinah, mawaddah, wa rahmah.'
  ],

  /* ---------- hidangan (diceritakan Bu Siti di halaman walimah) ---------- */
  hidangan: ['Nasi kebuli dan ayam bakar', 'Soto betawi', 'Aneka kue basah', 'Es buah segar', 'Teh hangat dan kopi'],

  /* ---------- susunan acara (diumumkan MC di pelaminan) ---------- */
  rundown: [
    ['10.00', 'Pembukaan dan pembacaan ayat suci Al-Qur\'an'],
    ['10.15', 'Sambutan keluarga dan tausiyah pernikahan'],
    ['10.45', 'Doa untuk kedua mempelai'],
    ['11.00', 'Ramah tamah dan santap hidangan'],
    ['13.00', 'Penutup']
  ]
};
