/* =====================================================================
   dialog.js — katalog BAWAAN percakapan NPC.
   Tiap NPC punya daftar kalimat (id, konteks, teks). Teks yang sebenarnya dipakai
   di permainan diambil dari config.js -> dialog[npc].baris (bisa diedit lewat
   halaman admin); bila tidak ada di sana, dipakai teks bawaan dari file ini.

   Variabel yang bisa dipakai di dalam teks:
     {tamu} nama tamu · {pria} {wanita} panggilan mempelai · {pria_lengkap} {wanita_lengkap}
     {tanggal} {jam} {tempat} {alamat} (acara utama)
   Variabel khusus per kalimat ditulis di kolom `vars`.
   Alur cerita (kapan kalimat itu muncul) tetap diatur oleh story.js.
   bab: 1 = Lobi & pintu, 2 = Ruang Tamu Pria, 3 = Ruang Tamu Wanita, 4 = Pelaminan (kedua sisi)
   ===================================================================== */
window.DIALOG_DEFAULT = [
  { id: 'sinta', bab: 1, nama: 'Mbak Sinta', peran: 'Penerima Tamu', catatan: 'Daftar acara (tanggal, jam, tempat) dibuat otomatis dari data acara. {hotel} dan {ruang} dari data hotel.', baris: [
    { id: 'sapa1', konteks: 'Pertama bertemu (1)', vars: ['hotel'], teks: "Assalamu'alaikum, {tamu}! Selamat datang di {hotel}. Saya Sinta, penerima tamu walimatul 'urs {pria} & {wanita}." },
    { id: 'sapa2', konteks: 'Pertama bertemu (2)', vars: ['ruang'], teks: 'Acara digelar di {ruang}. Demi kenyamanan bersama, tamu pria dan tamu wanita duduk di ruang yang terpisah, dengan sekat berukir di tengahnya.' },
    { id: 'tanyaRuang', konteks: 'Menanyakan ruang tamu', teks: 'Boleh Sinta tahu, {tamu} akan masuk ke ruang yang mana?' },
    { id: 'pilPria', konteks: 'Pilihan: tamu pria', teks: 'Saya tamu pria' },
    { id: 'pilWanita', konteks: 'Pilihan: tamu wanita', teks: 'Saya tamu wanita' },
    { id: 'jawabPria', konteks: 'Setelah memilih ruang pria', teks: 'Baik. Silakan lewat pintu di sebelah kiri. Pak Hendra akan mengantar {tamu} ke Ruang Tamu Pria.' },
    { id: 'jawabWanita', konteks: 'Setelah memilih ruang wanita', teks: 'Baik. Silakan lewat pintu di sebelah kanan. Mbak Nadia akan mengantar {tamu} ke Ruang Tamu Wanita.' },
    { id: 'ulang', konteks: 'Bicara lagi', teks: 'Ada lagi yang bisa Sinta bantu, {tamu}?' },
    { id: 'pil1', konteks: 'Pilihan menu 1', teks: 'Kapan dan di mana acaranya?' },
    { id: 'pil2', konteks: 'Pilihan menu 2', teks: 'Tulis di buku tamu' },
    { id: 'pil3', konteks: 'Pilihan menu 3', teks: 'Konfirmasi kehadiran' },
    { id: 'pilRuang', konteks: 'Pilihan menu 4', teks: 'Pilih atau ganti ruang' },
    { id: 'busana', konteks: 'Jawaban pilihan 1: tema busana', vars: ['dresscode'], teks: 'Tema busana: {dresscode}' },
    { id: 'buku', konteks: 'Jawaban pilihan 2', teks: 'Silakan, buku tamunya di meja ini. Tulis doa dan ucapanmu, ya.' },
    { id: 'rsvp', konteks: 'Jawaban pilihan 3', teks: 'Baik, silakan isi konfirmasinya. Panitia akan menerimanya lewat WhatsApp.' }
  ] },
  { id: 'bram', bab: 1, nama: 'Pak Bram', peran: 'Penjaga Pintu Hotel', baris: [
    { id: 'sapa1', konteks: 'Sapaan (1)', teks: 'Selamat datang, {tamu}. Silakan masuk. Meja penerima tamu ada di depan, setelah air mancur.' },
    { id: 'sapa2', konteks: 'Sapaan (2)', vars: ['hotel'], teks: 'Malam ini seluruh lobi {hotel} dipenuhi bunga untuk {pria} dan {wanita}. Kami semua ikut berbahagia.' },
    { id: 'ulang', konteks: 'Bicara lagi (setelah mendaftar)', teks: 'Semoga acaranya berkesan, {tamu}. Kalau tersesat, ikuti saja karpet merahnya.' }
  ] },
  { id: 'rudi', bab: 1, nama: 'Mas Rudi', peran: 'Bellboy', baris: [
    { id: 'sapa1', konteks: 'Sapaan (1)', teks: 'Koper, Kak? Oh, tamu undangan rupanya! Santai saja, Mas Rudi cuma lagi memarkir troli.' },
    { id: 'sapa2', konteks: 'Sapaan (2)', teks: 'Katanya ballroom ini disewa penuh untuk walimah. Ruang pria dan wanita dibuat terpisah, jadi nanti pilih pintu yang sesuai, ya.' },
    { id: 'sapa3', konteks: 'Sapaan (3)', teks: 'Kalau haus, di dalam ada sudut kopi dan teh. Rahasia: kuenya paling cepat habis di sisi wanita!' }
  ] },
  { id: 'umar', bab: 1, nama: 'Pak Haji Umar', peran: 'Tamu Kehormatan', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: "Assalamu'alaikum, Nak. Duduklah sebentar. Lobi hotel ini nyaman sekali, ya." },
    { id: 'pil1', konteks: 'Pilihan jawaban 1', teks: 'Bapak kenal mempelai?' },
    { id: 'pil2', konteks: 'Pilihan jawaban 2', teks: 'Apa pesan Bapak untuk mereka?' },
    { id: 'pil3', konteks: 'Pilihan jawaban 3', teks: 'Kenapa ruangnya dipisah?' },
    { id: 'jawab1a', konteks: 'Jawaban pilihan 1 (1)', teks: 'Tentu. {pria} itu sudah seperti anak sendiri. Sejak kecil ia rajin mengaji di masjid dekat rumah kami.' },
    { id: 'jawab1b', konteks: 'Jawaban pilihan 1 (2)', teks: 'Dan {wanita}? Keluarganya dikenal santun dan dermawan. Cocok sekali mereka berdua.' },
    { id: 'jawab2', konteks: 'Jawaban pilihan 2', teks: 'Pesan Bapak sederhana: sabar, saling jujur, dan jangan lupa tahajud berdua.' },
    { id: 'jawab3', konteks: 'Jawaban pilihan 3', teks: 'Supaya semua tamu nyaman dan adabnya terjaga, Nak. Makan, bercakap, dan berdoa jadi lebih khusyuk. Tetap meriah, kok.' }
  ] },
  { id: 'lia', bab: 1, nama: 'Bu Lia', peran: 'Tamu', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Subhanallah, lobinya megah sekali. Tadi aku sempat berfoto di depan air mancur. Cobalah, bunganya wangi.' }
  ] },
  { id: 'hendra', bab: 1, nama: 'Pak Hendra', peran: 'Penjaga Pintu · Ruang Pria', baris: [
    { id: 'belum', konteks: 'Belum mendaftar', teks: "Assalamu'alaikum. Mohon maaf, silakan lapor dulu ke meja penerima tamu supaya kami antar ke ruang yang tepat." },
    { id: 'benar', konteks: 'Tamu pria (pintunya benar)', teks: 'Silakan masuk, {tamu}. Ruang Tamu Pria ada di dalam. Mempelai pria menunggu di pelaminan sisi kiri.' },
    { id: 'salah', konteks: 'Tamu wanita (pintunya salah)', teks: 'Mohon maaf, pintu ini khusus untuk tamu pria. Tamu wanita bisa melalui pintu di sebelah kanan, ya.' }
  ] },
  { id: 'nadia', bab: 1, nama: 'Mbak Nadia', peran: 'Penjaga Pintu · Ruang Wanita', baris: [
    { id: 'belum', konteks: 'Belum mendaftar', teks: "Assalamu'alaikum. Mohon maaf, silakan lapor dulu ke meja penerima tamu supaya kami antar ke ruang yang tepat." },
    { id: 'benar', konteks: 'Tamu wanita (pintunya benar)', teks: 'Silakan masuk, {tamu}. Ruang Tamu Wanita ada di dalam. Mempelai wanita menunggu di pelaminan sisi kanan.' },
    { id: 'salah', konteks: 'Tamu pria (pintunya salah)', teks: 'Mohon maaf, pintu ini khusus untuk tamu wanita. Tamu pria bisa melalui pintu di sebelah kiri, ya.' }
  ] },
  { id: 'groom', bab: 2, nama: 'Mempelai Pria', peran: 'Mempelai Pria', baris: [
    { id: 'sapa1', konteks: 'Sapaan (1)', teks: "Assalamu'alaikum warahmatullahi wabarakatuh, {tamu}. Terima kasih sudah hadir di Ruang Tamu Pria." },
    { id: 'sapa2', konteks: 'Sapaan (2)', teks: 'Semoga hadirmu membawa keberkahan bagi kami berdua. Mempelai wanita ada di seberang sekat, bersama para ibu.' },
    { id: 'pil1', konteks: 'Pilihan jawaban 1', teks: 'Barakallahu lakuma wa baraka alaikuma' },
    { id: 'pil2', konteks: 'Pilihan jawaban 2', teks: 'Selamat ya, semoga bahagia' },
    { id: 'jawab1', konteks: 'Jawaban pilihan 1', teks: "Wa jazakumullahu khairan. Aamiin ya Rabbal 'alamin." },
    { id: 'jawab2', konteks: 'Jawaban pilihan 2', teks: 'Aamiin, terima kasih banyak atas doanya.' }
  ] },
  { id: 'dodi', bab: 2, nama: 'Pak Dodi', peran: 'Tamu', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Lihat kandelir kristalnya, berkilau sampai ke ujung ruangan. Pelaminan di sisi pria dihias hijau dan putih, rapi dan teduh.' }
  ] },
  { id: 'joko', bab: 2, nama: 'Pak Joko', peran: 'Seksi Konsumsi', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: "Assalamu'alaikum! Pak Joko dari seksi konsumsi. Prasmanan sisi pria ada di sepanjang dinding ini." },
    { id: 'menu', konteks: 'Menyebut hidangan (daftar dari data hidangan)', vars: ['hidangan'], teks: 'Menunya: {hidangan}. Ambil saja piring emasnya, jangan sungkan.' }
  ] },
  { id: 'fikri', bab: 2, nama: 'Fikri', peran: 'Anak Tamu', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Kak, tadi aku lihat air mancur di lobi! Airnya muncrat tinggi sekali. Tapi kata Ayah, tidak boleh nyebur.' }
  ] },
  { id: 'bride', bab: 3, nama: 'Mempelai Wanita', peran: 'Mempelai Wanita', baris: [
    { id: 'sapa1', konteks: 'Sapaan (1)', teks: "Assalamu'alaikum warahmatullahi wabarakatuh. Jazakumullahu khairan, {tamu}, sudah berkenan hadir di Ruang Tamu Wanita." },
    { id: 'sapa2', konteks: 'Sapaan (2)', teks: 'Mohon maaf bila sambutan kami sederhana. Mempelai pria menunggu di seberang sekat. Semoga Allah membalas kebaikanmu.' },
    { id: 'pil1', konteks: 'Pilihan jawaban 1', teks: 'Barakallahu lakuma wa baraka alaikuma' },
    { id: 'pil2', konteks: 'Pilihan jawaban 2', teks: 'Selamat ya, cantik sekali hari ini' },
    { id: 'jawab1', konteks: 'Jawaban pilihan 1', teks: "Wa iyyaki. Aamiin ya Rabbal 'alamin." },
    { id: 'jawab2', konteks: 'Jawaban pilihan 2', teks: 'Terima kasih ya, doakan kami selalu.' }
  ] },
  { id: 'wati', bab: 3, nama: 'Bu Wati', peran: 'Tamu', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Dekorasi sisi wanita dominan mawar blush, lembut sekali ya. Lampu kristalnya juga cantik, tidak berlebihan.' }
  ] },
  { id: 'siti', bab: 3, nama: 'Bu Siti', peran: 'Seksi Konsumsi', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: "Assalamu'alaikum! Aku Bu Siti dari seksi konsumsi. Hidangan hari ini disiapkan dengan penuh cinta oleh chef hotel dan keluarga." },
    { id: 'menu', konteks: 'Menyebut hidangan (daftar dari data hidangan)', vars: ['hidangan'], teks: 'Menunya: {hidangan}. Silakan dinikmati setelah acara dibuka, ya.' }
  ] },
  { id: 'salsa', bab: 3, nama: 'Salsa', peran: 'Anak Tamu', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Kak, kuenya bertingkat tiga! Aku mau yang warna pink. Tapi kata Mama tunggu acara dibuka dulu.' }
  ] },
  { id: 'ortu', bab: 4, nama: 'Orang Tua Mempelai', peran: 'Ayah dan ibu kedua mempelai', catatan: 'Dipakai oleh keempat orang tua (para ayah di sisi pria, para ibu di sisi wanita). Baris terakhir (nama orang tua) dibaca dari data mempelai.', baris: [
    { id: 'ayah1', konteks: 'Ayah (1)', teks: 'Alhamdulillah, terima kasih telah hadir, {tamu}. Kehadiran dan doamu sangat berarti bagi keluarga kami.' },
    { id: 'ayah2', konteks: 'Ayah (2)', teks: 'Hari ini kami melepas putra-putri kami menuju kehidupan baru. Mohon doanya.' },
    { id: 'ibu1', konteks: 'Ibu (1)', teks: 'MasyaAllah, terima kasih sudah datang, {tamu}. Silakan dinikmati hidangannya, ya.' },
    { id: 'ibu2', konteks: 'Ibu (2)', teks: 'Semoga keluarga kecil mereka kelak sakinah, mawaddah, wa rahmah.' }
  ] },
  { id: 'mc', bab: 4, nama: 'Pembawa Acara', peran: 'Pembawa acara (Pak Anton di sisi pria, Mbak Laila di sisi wanita)', catatan: 'Dipakai kedua pembawa acara. Susunan acara diambil dari data rundown (bagian JSON).', baris: [
    { id: 'sapa1', konteks: 'Sapaan', vars: ['sisi'], teks: "Assalamu'alaikum, hadirin yang dimuliakan Allah. Saya pembawa acara walimah di Ruang Tamu {sisi} malam ini." },
    { id: 'jadwal', konteks: 'Menyebut susunan acara', vars: ['rundown'], teks: 'Susunan acara:\n{rundown}' },
    { id: 'sapa3', konteks: 'Penutup sapaan', vars: ['mempelai'], teks: 'Silakan sapa {mempelai} dan keluarganya di pelaminan. Kami tunggu, {tamu}.' },
    { id: 'finale1', konteks: 'Pembukaan acara (setelah menyapa mempelai dan pembawa acara)', vars: ['mulai'], teks: 'Hadirin yang dimuliakan Allah, waktu telah menunjukkan pukul {mulai}. Dengan mengucap bismillah, walimatul \'urs {pria} dan {wanita} kami nyatakan dimulai!' },
    { id: 'finale2', konteks: 'Penutup simulasi perjalanan', teks: 'Perjalananmu di ballroom ini telah sampai di sini, {tamu}. Hari yang sesungguhnya jatuh pada {tanggal}, di {tempat}. Kami menunggu kehadiranmu!' }
  ] },
  { id: 'foto', bab: 4, nama: 'Fotografer', peran: 'Mas Rama (sisi pria) dan Mbak Dian (sisi wanita)', baris: [
    { id: 'sapa', konteks: 'Sapaan', teks: 'Halo! Saya fotografer di sisi ini. Mau difoto dengan latar kandelir kristal?' },
    { id: 'pil1', konteks: 'Pilihan jawaban 1', teks: 'Boleh, cekrek!' },
    { id: 'pil2', konteks: 'Pilihan jawaban 2', teks: 'Lain kali saja' },
    { id: 'jawab1', konteks: 'Jawaban pilihan 1', teks: 'Siap! Senyum, ya, satu... dua...' },
    { id: 'jawab2', konteks: 'Jawaban pilihan 2', teks: 'Baik, kalau berubah pikiran, panggil saja.' }
  ] }
];
