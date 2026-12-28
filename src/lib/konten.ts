import { getCollection } from 'astro:content';
import { adaGambar, gambarLuar } from './gambar';
import { aturBingkai, bacaMedia, kenaliSampul, kenaliVideo, rasioGambar } from './media';

export type Bahasa = 'id' | 'en';

const halaman = import.meta.glob<{ default: Record<string, any> }>('/src/content/halaman/**/*.json', { eager: true });
const terisi = (v: unknown) => (Array.isArray(v) ? v.length > 0 : v !== '' && v != null);

/** Isian bahasa Inggris yang kosong otomatis memakai versi bahasa Indonesia. */
const gabung = <T extends object>(dasar: T, terjemahan?: object): T =>
  ({ ...dasar, ...Object.fromEntries(Object.entries(terjemahan ?? {}).filter(([, v]) => terisi(v))) });

export function ambilHalaman(nama: string, bahasa: Bahasa): Record<string, any> {
  const baca = (b: Bahasa) => halaman[`/src/content/halaman/${b}/${nama}.json`]?.default;
  return bahasa === 'id' ? baca('id')! : gabung(baca('id')!, baca('en'));
}

/** Membaca video proyek. Proyek tanpa gambar sampul memakai sampul video pertamanya. */
const siapkanProyek = async (data: any) => {
  const video = (await Promise.all(data.video.map(async (v: any) => ({ judul: v.judul, video: await kenaliVideo(v.tautan) })))).filter((v: any) => v.video);
  // Tautan sampul lebih diutamakan daripada unggahan. Kalau tidak terbaca, unggahannya tetap dipakai.
  const unggahan = adaGambar(data.sampul) ? data.sampul : '';
  const sampul = (await kenaliSampul(data.tautanSampul)) || (gambarLuar(unggahan) && (await kenaliSampul(unggahan))) || unggahan;
  const otomatis = !sampul;
  return { ...data, video, sampulOtomatis: otomatis, sampul: otomatis ? video.find((v: any) => v.video.sampul)?.video.sampul ?? '' : sampul, sampulTegak: !otomatis && ((await rasioGambar(sampul)) ?? 1.5) < 1.2 };
};

/** Menyatukan gambar unggahan dan tautan. Gambar pertama, atau sampul videonya, jadi gambar kartu. */
const siapkanKarya = async (data: any) => {
  const media = await bacaMedia(data.video, data.kategori);
  const gambar = [...data.gambar.filter(adaGambar), ...media.gambar];
  const utama = media.video[0];
  // Untuk video tegak, sampul dari Instagram lebih pas daripada sampul YouTube yang mendatar.
  const video = utama?.tegak ? [...media.postingan, ...media.video] : media.video;
  const sampul = gambar[0] ?? video.find((v) => v.sampul)?.sampul ?? '';
  // Sampul yang diunggah sendiri diperlakukan seperti gambar biasa, kecuali untuk video tegak.
  const bingkai = aturBingkai(await rasioGambar(sampul), gambar.length && !utama?.tegak ? undefined : utama);
  return { ...data, gambar, video: media.video, postingan: media.postingan, sampul, ...bingkai };
};

export async function ambilDaftar(nama: 'proyek' | 'karya' | 'pengalaman' | 'prestasi', bahasa: Bahasa) {
  const semua = await getCollection(nama);
  const daftar = semua
    .filter((e) => e.id.startsWith('id/'))
    .map((e) => {
      const id = e.id.slice(3);
      const en = bahasa === 'en' ? semua.find((x) => x.id === `en/${id}`) : undefined;
      // Hanya teks yang diterjemahkan. Urutan selalu dari versi Indonesia.
      const { order: _o, ...teks } = (en?.data ?? {}) as any;
      return { id, data: gabung(e.data, teks) as any };
    });
  const siapkan = { proyek: siapkanProyek, karya: siapkanKarya }[nama as string] ?? ((data: any) => data);
  return (await Promise.all(daftar.map(async (e) => ({ ...e, data: await siapkan(e.data) }))))
    // Proyek yang belum punya gambar sampul dan video belum ditampilkan di web.
    .filter((e) => nama !== 'proyek' || !e.data.sampulOtomatis || e.data.video.length > 0)
    // Begitu juga karya yang belum punya gambar dan video.
    .filter((e) => nama !== 'karya' || e.data.gambar.length > 0 || e.data.video.length > 0)
    .sort((a, b) => a.data.order - b.data.order);
}

const kamus = {
  id: {
    lewati: 'Langsung ke isi', menu: 'Menu', beranda: 'Beranda', tentang: 'Tentang saya', proyek: 'Proyek', karya: 'Karya', pengalaman: 'Pengalaman',
    prestasi: 'Prestasi', kontak: 'Kontak', cv: 'Download CV', surel: 'Hubungi lewat email',
    alat: 'Tools yang saya pakai', proyekJudul: 'Proyek pilihan', proyekTeks: 'Klik gambar untuk membaca masalah, proses, dan hasilnya.',
    detail: 'Lihat detail', peran: 'Peran', tugas: 'Tugas', selengkapnya: 'Selengkapnya', kembali: 'Beranda', semua: 'Semua', semuaProyek: 'Semua proyek',
    prestasiJudul: 'Prestasi dan sertifikat', lihatSertifikat: 'Lihat sertifikat', pendidikan: 'Pendidikan', keahlian: 'Keahlian', sikap: 'Cara kerja', penyelenggara: 'Penyelenggara', jenis: 'Jenis', tahun: 'Tahun', keterangan: 'Keterangan', ukuranPenuh: 'Buka gambar ukuran penuh', karyaJudul: 'Pilihan karya', karyaTeks: 'Desain dan video dari berbagai proyek. Klik untuk melihat lebih dekat.', semuaKarya: 'Semua karya', klien: 'Untuk', putar: 'Putar video', bukaVideo: 'Buka video di', lihatAsli: 'Lihat postingan aslinya di',
    atas: 'Kembali ke atas', salinTautan: 'Salin tautan', tutup: 'Tutup', masalah: 'Masalah', proses: 'Proses', hasil: 'Hasil', bukti: 'Bukti',
    tersalin: 'Tersalin', gagal: 'Gagal menyalin', gambarGagal: 'Gambar tidak bisa dimuat', foto: 'Foto',
  },
  en: {
    lewati: 'Skip to content', menu: 'Menu', beranda: 'Home', tentang: 'About me', proyek: 'Projects', karya: 'Works', pengalaman: 'Experience',
    prestasi: 'Achievements', kontak: 'Contact', cv: 'Download CV', surel: 'Contact by email',
    alat: 'Tools I use', proyekJudul: 'Selected projects', proyekTeks: 'Click an image to read the problem, process, and result.',
    detail: 'View details', peran: 'Role', tugas: 'Tasks', selengkapnya: 'See more', kembali: 'Home', semua: 'All', semuaProyek: 'All projects',
    prestasiJudul: 'Achievements and certificates', lihatSertifikat: 'View certificate', pendidikan: 'Education', keahlian: 'Skills', sikap: 'Work style', penyelenggara: 'Organizer', jenis: 'Type', tahun: 'Year', keterangan: 'Details', ukuranPenuh: 'Open full-size image', karyaJudul: 'Selected work', karyaTeks: 'Designs and videos from different projects. Click for a closer look.', semuaKarya: 'All works', klien: 'For', putar: 'Play video', bukaVideo: 'Open video on', lihatAsli: 'View the original post on',
    atas: 'Back to top', salinTautan: 'Copy link', tutup: 'Close', masalah: 'Problem', proses: 'Process', hasil: 'Result', bukti: 'Proof',
    tersalin: 'Copied', gagal: 'Could not copy', gambarGagal: 'Image could not be loaded', foto: 'Photo of',
  },
};

/** Tulisan tampilan. Isian di CMS (Teks tampilan) menggantikan bawaan di atas. */
export const kataKata = (bahasa: Bahasa): (typeof kamus)['id'] => gabung(kamus[bahasa], halaman[`/src/content/halaman/${bahasa}/teks.json`]?.default);

type Kelompok = 'proyek' | 'karya' | 'pengalaman' | 'prestasi';
const kategori = (halaman['/src/content/halaman/kategori.json']?.default ?? {}) as Record<Kelompok, { nama: string; inggris?: string }[] | undefined>;

export const terjemah = (teks: string, bahasa: Bahasa, kelompok: Kelompok) =>
  (bahasa === 'en' && kategori[kelompok]?.find((k) => k.nama === teks)?.inggris) || teks;

/** Kategori yang dipakai, urut sesuai CMS. Yang sudah dihapus dari daftar tetap tampil di akhir. */
export const urutKategori = (dipakai: string[], kelompok: Kelompok) => {
  const ada = [...new Set(dipakai.filter(Boolean))];
  const daftar = (kategori[kelompok] ?? []).map((k) => k.nama).filter((n) => ada.includes(n));
  return [...daftar, ...ada.filter((n) => !daftar.includes(n))];
};
export const pilihanSaring = (dipakai: string[], kelompok: Kelompok, bahasa: Bahasa) =>
  urutKategori(dipakai, kelompok).map((k) => [k, terjemah(k, bahasa, kelompok)] as [string, string]);

export type Halaman = 'beranda' | 'tentang' | 'proyek' | 'karya' | 'pengalaman' | 'prestasi';
const alamat: Record<Bahasa, Record<Halaman, string>> = {
  id: { beranda: '/', tentang: '/tentang/', proyek: '/proyek/', karya: '/karya/', pengalaman: '/pengalaman/', prestasi: '/prestasi/' },
  en: { beranda: '/en/', tentang: '/en/about/', proyek: '/en/projects/', karya: '/en/works/', pengalaman: '/en/experience/', prestasi: '/en/achievements/' },
};
export const alamatHalaman = (halaman: Halaman, bahasa: Bahasa) => tautan(alamat[bahasa][halaman]);

/** Menambahkan awalan alamat, karena GitHub Pages bisa menaruh situs di /nama-repo/. */
export const tautan = (path: string) =>
  /^(https?:)?\/\//.test(path) ? path : import.meta.env.BASE_URL.replace(/\/$/, '') + '/' + path.replace(/^\//, '');
