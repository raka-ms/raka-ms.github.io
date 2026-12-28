# Portofolio Raka

Web portofolio dua bahasa (Indonesia dan Inggris) yang dibuat dengan Astro. Isinya diubah lewat web CMS terpisah, yaitu folder `cms-portofolio`.

## Menjalankan di komputer (Antigravity)

Yang dibutuhkan: [Node.js](https://nodejs.org) versi 24 atau lebih baru, [Git](https://git-scm.com), dan Chrome atau Edge.

1. Ekstrak ZIP, lalu buka foldernya di Antigravity.
2. Buka Terminal di Antigravity dan jalankan:

   ```
   git init -b main
   npm install
   npm run dev
   ```

3. Buka http://localhost:4321 untuk melihat web.

## Mengubah isi lewat CMS

1. Jalankan `npm run dev` di folder `cms-portofolio`, lalu buka http://localhost:4322 di Chrome atau Edge.
2. Klik **Work with Local Repository**, lalu pilih folder web portofolio ini.
3. Pilih Proyek, Karya, Pengalaman, Prestasi, atau Profil, teks, dan kategori.
   - Menambah: klik **New**, isi, lalu **Save**.
   - Mengubah: klik judulnya, ubah, lalu **Save**.
   - Menghapus: centang, lalu **Delete**.
   - Mengatur urutan: klik **Reorder**. Tiga proyek, satu baris karya (sampai empat, karya mendatar memakai dua tempat), dan tiga prestasi teratas, serta satu pengalaman teratas dari tiap jenis, tampil di beranda.
4. Muat ulang web untuk melihat hasilnya.

Judul bagian, nama menu, dan tulisan tombol ada di **Teks tampilan**. Daftar kategori ada di **Kategori**. Bagian yang tidak punya isi otomatis disembunyikan.

Tab **English** di tiap formulir berisi versi bahasa Inggris. Isian yang kosong memakai versi Indonesia. Kalau versi Indonesia diubah, ubah juga versi Inggrisnya.

### Gambar lewat tautan

Di isian gambar mana pun, klik **Browse > Enter URL**, tempel tautannya, lalu **Insert**. Gambarnya tidak disimpan di web.

- **ImgBB atau Postimages:** pilih **Direct link**, yang berakhiran `.jpg`, `.png`, atau `.webp`.
- **Dropbox dan GitHub:** tautan berbaginya boleh langsung ditempel.
- **Google Drive:** ubah akses ke **Anyone with the link**. Google bisa membatasi gambar dari Drive, jadi jangan jadikan pilihan utama.
- **Instagram:** tautan gambarnya kedaluwarsa. Tempel tautan unggahannya di isian **Tautan gambar atau video** pada Karya.

Gambar yang tautannya mati diganti kotak keterangan, dan susunan halaman tetap rapi.

### Video lewat tautan

Di Proyek, buka isian **Video**, lalu tempel tautannya di **Tautan atau kode embed**. Satu proyek boleh berisi beberapa video. Untuk sampul proyek, tempel tautan dari layanan mana saja di **Tautan sampul**: Google Drive, ImgBB, Postimages, YouTube, Instagram, atau halaman situs lain yang bisa dibuka tanpa login. Di Karya, tempel gambar maupun video di isian **Tautan gambar atau video**, satu per baris. Jenis dan ukurannya dikenali otomatis. Ukuran apa pun boleh, misalnya 3:4, 4:5, 16:9, 9:16, atau A3: kartunya dibuat setinggi yang lain, dan karyanya tampil utuh saat dibuka. Proyek tanpa gambar sampul dan tanpa tautan video belum muncul di web.

Tautannya boleh dari YouTube, Instagram, TikTok, Google Drive, atau Vimeo. Untuk Instagram dan TikTok, akunnya harus publik. Tautan pendek dari tombol Bagikan dibaca saat web dibangun. Kalau videonya tidak muncul, pakai tautan lengkapnya, yang memuat `/reel/` atau `/video/`. Instagram sering hanya menampilkan tombol **Watch on Instagram**, dan itu tidak bisa diubah dari web ini. Supaya video diputar langsung di web, unggah ke YouTube sebagai **Unlisted** dan pakai tautannya. Di Karya, tempel juga tautan Instagram di baris berikutnya. Videonya diputar dari YouTube, dan di atasnya muncul tautan **Lihat postingan aslinya di Instagram**. Cara yang sama berlaku untuk video Google Drive. Untuk Google Drive, ubah akses ke **Anyone with the link**.

## Menerbitkan dengan GitHub Pages

Langkah lengkap dari nol, untuk web ini dan CMS-nya, ada di README folder `cms-portofolio`. Pakai nama repositori `portofolio-raka` supaya CMS tersambung otomatis.

Web terbit ulang setiap kali ada perubahan di GitHub, termasuk setelah **Save** di CMS. Sebelum mengedit lagi di komputer, jalankan `git pull` dulu.

## Letak berkas

| Isi | Lokasi |
| --- | --- |
| Teks (id dan en) | `src/content/` |
| Gambar | `src/assets/uploads/` |
| CV | `public/files/` |
| Tampilan | `src/components/`, `src/styles/global.css` |
| Gambar pratinjau tautan | `public/og.jpg` |

## Kalau animasinya tidak bergerak

Web ini mengikuti setelan perangkat. Kalau efek animasi dimatikan, isi hanya memudar masuk tanpa bergeser. Di Windows 11, nyalakan lewat **Settings > Accessibility > Visual effects > Animation effects**, lalu muat ulang halaman.
