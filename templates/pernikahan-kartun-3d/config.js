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
    nama: 'Ahmad Fauzi',
    panggilan: 'Fauzi',
    ortu: 'Putra dari Bapak H. Abdullah & Ibu Hj. Fatimah'
  },
  wanita: {
    nama: 'Aisyah Nur Azizah',
    panggilan: 'Aisyah',
    ortu: 'Putri dari Bapak Muhammad Yusuf & Ibu Khadijah'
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
  tema: { amplop: 'putih' },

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
