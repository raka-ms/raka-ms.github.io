import { createHash } from 'node:crypto';
import { imageMetadata } from 'astro/assets/utils';
import { alamatGambar, cariGambar, gambarLuar } from './gambar';
import { bacaVideo, type Video } from './video';

/**
 * Membaca isian "Tautan gambar atau video" pada Karya.
 * Isinya boleh beberapa tautan atau kode embed, dan jenisnya dikenali sendiri. Dijalankan saat web dibangun.
 */
const POLA = new RegExp([
  String.raw`\[url=[^\]]*\]`,
  String.raw`<blockquote[\s\S]*?(?:</blockquote>|$)`,
  String.raw`<iframe[^>]*>`,
  String.raw`(?:<a\b[^>]*>\s*)?<img\b[^>]*>`,
  String.raw`(?:https?://|www\.|youtu\.be/)[^\s<>"'\[\]]+`,
].join('|'), 'gi');

export function pisahTautan(isi: string): string[] {
  const teks = isi.replace(/<script[\s\S]*?(?:<\/script>|$)/gi, '');
  const hasil = [...teks.matchAll(POLA)].map(([m]) => {
    // Kode BBCode memuat alamat halaman dan alamat gambarnya. Yang dipakai gambarnya.
    if (/^\[url=/i.test(m)) return '';
    const ambil = (pola: RegExp) => pola.exec(m)?.[1];
    const url = m.startsWith('<')
      ? /^<blockquote/i.test(m) ? ambil(/data-instgrm-permalink=["']([^"']+)/i) ?? ambil(/cite=["']([^"']+)/i) : ambil(/<(?:iframe|img)\b[^>]*?\ssrc=["']([^"']+)/i)
      : m.replace(/[),.]+$/, '');
    return url?.replaceAll('&amp;', '&').replace(/^\/\//, 'https://').replace(/^(?=www\.|youtu\.be\/)/i, 'https://') ?? '';
  });
  return [...new Set(hasil.filter((u) => URL.canParse(u)))];
}

const sekali = <T>(kerja: (kunci: string) => Promise<T>) => {
  const simpanan = new Map<string, Promise<T>>();
  return (kunci: string) => simpanan.get(kunci) ?? simpanan.set(kunci, kerja(kunci)).get(kunci)!;
};

/** Mengambil isi atribut dari tag <meta> atau <link> yang cocok. */
const bacaTag = (html: string, tag: RegExp, atribut: string) => {
  const cocok = [...html.matchAll(/<(?:meta|link)\b[^>]*>/gi)].find(([m]) => tag.test(m))?.[0];
  return new RegExp(String.raw`\s${atribut}=["'](https?:[^"']+)`, 'i').exec(cocok ?? '')?.[1]?.replaceAll('&amp;', '&');
};

/** Membuka tautan untuk mengetahui isinya. Kalau internet mati atau situsnya menolak, hasilnya undefined. */
const intip = sekali(async (tautan: string) => {
  try {
    const ambil = (alamat: string) => fetch(alamat, { signal: AbortSignal.timeout(8000), headers: { accept: 'text/html,image/*;q=0.9,*/*;q=0.8' } });
    let jawaban = await ambil(tautan);
    // Instagram kadang mengalihkan ke halaman login. Alamat aslinya tetap ditulis di situ, jadi dicoba sekali lagi.
    const tujuan = new URL(jawaban.url || tautan).searchParams.get('next');
    if (tujuan && situs(jawaban.url) === 'instagram.com') jawaban = await ambil(new URL(tujuan, jawaban.url).href);
    const gambar = jawaban.ok && !!jawaban.headers.get('content-type')?.startsWith('image/');
    const html = jawaban.ok && !gambar ? await jawaban.text() : '';
    if (gambar) await jawaban.body?.cancel();
    const sampul = bacaTag(html, /(?:property|name)=["']og:image["']/i, 'content');
    // Alamat lengkap dari tautan pendek ada di alamat akhirnya, atau ditulis di dalam halamannya.
    const alamat = [
      jawaban.url,
      new URL(tujuan ?? tautan, tautan).href,
      bacaTag(html, /(?:property|name)=["']og:url["']/i, 'content'),
      bacaTag(html, /rel=["']canonical["']/i, 'href'),
    ].filter((a) => !!a);
    return { alamat, gambar, sampul };
  } catch { return undefined; }
});

const situs = (tautan: string) => new URL(tautan).hostname.replace(/^(www|m)\./, '');
const berkasGambar = (tautan: string) => /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(new URL(tautan).pathname);
const situsGambar = /^(i\.ibb\.co|i\.postimg\.cc|i\.imgur\.com|lh\d\.googleusercontent\.com|images\.unsplash\.com)$/;
const halamanGambar = /^(ibb\.co|imgbb\.com|postimg\.cc|imgur\.com)$/;
/** Tombol Bagikan di aplikasi Instagram dan TikTok memberi tautan pendek, yang belum memuat kode videonya. */
const tautanPendek = (tautan: string) => /^(vt|vm)\.tiktok\.com$/.test(situs(tautan)) || (situs(tautan) === 'instagram.com' && new URL(tautan).pathname.startsWith('/share/'));

/** Sampul dari Instagram dan TikTok kedaluwarsa dalam hitungan hari, jadi salinannya ikut diterbitkan (src/pages/sampul). */
export const sampulSalinan = new Map<string, { isi: Uint8Array<ArrayBuffer>; jenis: string; rasio: number }>();
const salinSampul = sekali(async (tautan: string) => {
  try {
    const jawaban = await fetch(tautan, { signal: AbortSignal.timeout(8000) });
    const jenis = jawaban.headers.get('content-type') ?? '';
    if (!jawaban.ok || !jenis.startsWith('image/')) return tautan;
    const isi = new Uint8Array(await jawaban.arrayBuffer());
    const { width, height, format } = await imageMetadata(isi);
    const nama = `${createHash('sha1').update(isi).digest('hex').slice(0, 12)}.${format}`;
    sampulSalinan.set(nama, { isi, jenis, rasio: width / height });
    return `/sampul/${nama}`;
  } catch { return tautan; }
});

const sudahDikabari = new Set<string>();

/** Mengenali video, termasuk dari tautan pendek, lalu melengkapi sampulnya. */
export async function kenaliVideo(tautan?: string): Promise<Video | undefined> {
  const video = bacaVideo(tautan);
  if (!video || !URL.canParse(video.asli)) return video;
  // Tautan Drive tidak menyebut bentuk videonya, jadi dibaca dari sampulnya.
  if (video.layanan === 'Google Drive') return { ...video, tegak: ((await rasioGambar(video.sampul)) ?? 1) < 0.9 };
  const pendek = !video.sumber && tautanPendek(video.asli);
  if (!pendek && !['Instagram', 'TikTok'].includes(video.layanan)) return video;
  const isi = await intip(video.asli);
  const lengkap = pendek ? isi?.alamat.map((a) => bacaVideo(a)).find((v) => v?.sumber) : video;
  if (pendek && !lengkap && !sudahDikabari.has(video.asli)) {
    sudahDikabari.add(video.asli);
    console.warn(`Video dari ${video.asli} tidak bisa ditampilkan. Pakai tautan lengkapnya, yang memuat /reel/ atau /video/.`);
  }
  return { ...(lengkap ?? { ...video, unggahan: true }), asli: video.asli, sampul: isi?.sampul && await salinSampul(isi.sampul) };
}

export interface Media { gambar: string[]; video: Video[]; postingan: Video[] }

export async function bacaMedia(isi: string, kategori: string): Promise<Media> {
  const media: Media = { gambar: [], video: [], postingan: [] };
  for (const tautan of pisahTautan(isi)) {
    const asal = situs(tautan);
    if (berkasGambar(tautan) || situsGambar.test(asal)) { media.gambar.push(tautan); continue; }
    // Tautan Google Drive tidak menyebut jenisnya, jadi kategorinya yang menentukan.
    if (asal === 'drive.google.com' && !/video|film|reel/i.test(kategori)) { media.gambar.push(tautan); continue; }

    const video = await kenaliVideo(tautan);
    if (video && !video.sumber && !tautanPendek(tautan)) {
      const isiSitus = await intip(tautan);
      if (isiSitus?.gambar) { media.gambar.push(tautan); continue; }
      if (halamanGambar.test(asal) && isiSitus?.sampul) { media.gambar.push(isiSitus.sampul); continue; }
      Object.assign(video, { unggahan: true, sampul: isiSitus?.sampul });
    }
    if (video?.layanan === 'YouTube' && !video.tegak) {
      // Sampul besar tidak selalu ada, terutama untuk video lama.
      const besar = video.sampul!.replace('hqdefault', 'maxresdefault');
      if ((await intip(besar))?.gambar) video.sampul = besar;
    }
    if (video?.layanan === 'YouTube' && video.tegak) {
      // Sampul Shorts yang biasa mendatar dengan pinggiran. Yang ini mengikuti bentuk asli videonya.
      const tegak = video.sampul!.replace('hqdefault', 'oardefault');
      if ((await intip(tegak))?.gambar) video.sampul = tegak;
    }
    if (video) media.video.push(video);
  }
  // Kalau videonya sudah bisa diputar dari layanan lain, tautan Instagram menjadi tautan ke postingan aslinya.
  const instagram = (v: Video) => v.layanan === 'Instagram' || situs(v.asli) === 'instagram.com';
  if (media.video.some((v) => v.sumber && !instagram(v))) {
    media.postingan = media.video.filter(instagram);
    media.video = media.video.filter((v) => !instagram(v));
  }
  return media;
}

/** Mengubah tautan apa pun (gambar, video, atau halaman situs) menjadi alamat gambar sampul. */
export const kenaliSampul = sekali(async (isi: string) => {
  const media = await bacaMedia(isi, '');
  if (media.gambar[0]) return media.gambar[0];
  const video = media.video[0];
  // Sampul dari halaman situs bisa kedaluwarsa, jadi salinannya ikut diterbitkan.
  if (video?.unggahan && gambarLuar(video.sampul)) return salinSampul(video.sampul!);
  if (!video?.sampul && isi.trim()) console.warn(`Sampul dari ${isi.trim()} tidak ditemukan. Pakai tautan gambarnya langsung, atau pastikan bisa dibuka tanpa login.`);
  return video?.sampul ?? '';
});

const ukuranLuar = sekali(async (tautan: string) => {
  // Google Drive dan Dropbox mengalihkan ke alamat lain, jadi gambarnya dibaca langsung.
  for (const alamat of alamatGambar(tautan)) {
    try {
      const jawaban = await fetch(alamat, { signal: AbortSignal.timeout(8000) });
      if (jawaban.ok && jawaban.headers.get('content-type')?.startsWith('image/')) return await imageMetadata(new Uint8Array(await jawaban.arrayBuffer()));
    } catch { /* coba alamat berikutnya */ }
  }
  return undefined;
});

/** Bingkai kartu di halaman Karya: 3:4 untuk karya tegak, dan dua kali lebih lebar untuk karya mendatar. */
const BINGKAI = { tegak: 3 / 4, mendatar: 1.55 };
/**
 * Menentukan cara karya mengisi bingkainya. Selisih kecil (4:5, A3) dipotong tipis di tepi,
 * sedangkan selisih besar (1:1, banner) ditampilkan utuh di atas latar dari gambarnya sendiri.
 */
export function aturBingkai(rasio: number | undefined, video?: Video) {
  if (video?.sumber && !video.tegak && (rasio ?? 1.78) > 1.2) return { mendatar: true, isi: 'layar' };
  // Sampul Shorts yang mendatar: bagian tegak di tengahnya diperbesar supaya pinggirannya tidak terlihat.
  if (video?.tegak && (rasio ?? 1) > 1.2) return { mendatar: false, isi: 'pendek' };
  const mendatar = (rasio ?? 1) > 1.2;
  const bingkai = mendatar ? BINGKAI.mendatar : BINGKAI.tegak;
  const terpotong = rasio ? 1 - Math.min(rasio / bingkai, bingkai / rasio) : 1;
  return { mendatar, isi: video?.tegak ? 'video-tegak' : terpotong < 0.1 ? 'penuhi' : 'utuh' };
}

/** Lebar dibagi tinggi, untuk menentukan ukuran kartu. Hasilnya undefined kalau ukurannya tidak bisa dibaca. */
export async function rasioGambar(path?: string): Promise<number | undefined> {
  const salinan = sampulSalinan.get(path?.replace('/sampul/', '') ?? '');
  if (salinan) return salinan.rasio;
  const luar = gambarLuar(path);
  if (luar?.endsWith('/hqdefault.jpg')) return 4 / 3; // ukuran sampul YouTube ini selalu sama
  const g = luar ? await ukuranLuar(luar) : cariGambar(path);
  return g && g.width / g.height;
}
