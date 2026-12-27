import { inferRemoteSize } from 'astro/assets/utils';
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

const tunggu = <T>(janji: Promise<T>, ms: number) => Promise.race([janji, new Promise<undefined>((r) => setTimeout(r, ms))]);
const sekali = <T>(kerja: (kunci: string) => Promise<T>) => {
  const simpanan = new Map<string, Promise<T>>();
  return (kunci: string) => simpanan.get(kunci) ?? simpanan.set(kunci, kerja(kunci)).get(kunci)!;
};

/** Membuka tautan untuk mengetahui isinya. Kalau internet mati atau situsnya menolak, hasilnya undefined. */
const intip = sekali(async (tautan: string) => {
  try {
    const jawaban = await fetch(tautan, { signal: AbortSignal.timeout(8000), headers: { accept: 'text/html,image/*;q=0.9,*/*;q=0.8' } });
    const gambar = jawaban.ok && !!jawaban.headers.get('content-type')?.startsWith('image/');
    const html = jawaban.ok && !gambar ? await jawaban.text() : '';
    if (gambar) await jawaban.body?.cancel();
    const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].find(([m]) => /(?:property|name)=["']og:image["']/i.test(m))?.[0];
    const sampul = /content=["'](https?:[^"']+)/i.exec(meta ?? '')?.[1]?.replaceAll('&amp;', '&');
    return { alamat: jawaban.url || tautan, ok: jawaban.ok, gambar, sampul };
  } catch { return undefined; }
});

const situs = (tautan: string) => new URL(tautan).hostname.replace(/^(www|m)\./, '');
const berkasGambar = (tautan: string) => /\.(jpe?g|png|webp|gif|avif|svg)$/i.test(new URL(tautan).pathname);
const situsGambar = /^(i\.ibb\.co|i\.postimg\.cc|i\.imgur\.com|lh\d\.googleusercontent\.com|images\.unsplash\.com)$/;
const halamanGambar = /^(ibb\.co|imgbb\.com|postimg\.cc|imgur\.com)$/;
const tautanPendek = /^(vt|vm)\.tiktok\.com$/;

export interface Media { gambar: string[]; video: Video[] }

export async function bacaMedia(isi: string, kategori: string): Promise<Media> {
  const media: Media = { gambar: [], video: [] };
  for (const tautan of pisahTautan(isi)) {
    const asal = situs(tautan);
    if (berkasGambar(tautan) || situsGambar.test(asal)) { media.gambar.push(tautan); continue; }
    // Tautan Google Drive tidak menyebut jenisnya, jadi kategorinya yang menentukan.
    if (asal === 'drive.google.com' && !/video|film|reel/i.test(kategori)) { media.gambar.push(tautan); continue; }

    let video = bacaVideo(tautan);
    if (video && !video.sumber) {
      const isiSitus = await intip(tautan);
      if (isiSitus?.gambar) { media.gambar.push(tautan); continue; }
      if (halamanGambar.test(asal) && isiSitus?.sampul) { media.gambar.push(isiSitus.sampul); continue; }
      video = (tautanPendek.test(asal) && isiSitus && bacaVideo(isiSitus.alamat)) || { ...video, unggahan: true, sampul: isiSitus?.sampul };
    }
    if (video?.layanan === 'YouTube' && !video.tegak) {
      // Sampul besar tidak selalu ada, terutama untuk video lama.
      const besar = video.sampul!.replace('hqdefault', 'maxresdefault');
      if ((await intip(besar))?.gambar) video.sampul = besar;
    }
    if (video) media.video.push(video);
  }
  return media;
}

const ukuranLuar = sekali(async (tautan: string) => {
  try { return await tunggu(inferRemoteSize(alamatGambar(tautan)[0]), 8000); } catch { return undefined; }
});

/** Lebar dibagi tinggi, untuk menentukan ukuran kartu. Hasilnya undefined kalau ukurannya tidak bisa dibaca. */
export async function rasioGambar(path?: string): Promise<number | undefined> {
  const luar = gambarLuar(path);
  const g = luar ? await ukuranLuar(luar) : cariGambar(path);
  return g && g.width / g.height;
}
