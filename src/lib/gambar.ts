import type { ImageMetadata } from 'astro';

const semua = import.meta.glob<{ default: ImageMetadata }>(
  '/src/assets/uploads/**/*.{jpg,jpeg,png,webp,avif,gif,JPG,JPEG,PNG,WEBP}',
  { eager: true },
);

/** Mencari gambar unggahan CMS. Hasilnya undefined kalau berkasnya kosong atau sudah dihapus. */
export function cariGambar(path?: string): ImageMetadata | undefined {
  if (!path) return undefined;
  let bersih = path;
  try { bersih = decodeURI(path); } catch { /* nama berkas memuat tanda % */ }
  return (semua[path] ?? semua[bersih])?.default;
}

/** Gambar boleh berupa tautan ke layanan lain, jadi berkasnya tidak disimpan di web ini. */
export const gambarLuar = (path?: string) => (/^https?:\/\//.test(path ?? '') ? path! : undefined);
export const adaGambar = (path?: string) => !!(gambarLuar(path) || cariGambar(path));

/** Alamat yang dicoba berurutan: kalau yang pertama gagal, situs.ts memakai berikutnya. */
export function alamatGambar(tautan: string): string[] {
  const drive = /drive\.google\.com\/(?:file\/d\/|(?:open|uc|thumbnail)\?(?:[^#]*&)?id=)([\w-]+)/.exec(tautan)?.[1];
  if (drive) return [`https://drive.google.com/thumbnail?id=${drive}&sz=w1600`, `https://lh3.googleusercontent.com/d/${drive}=w1600`];
  if (/^https?:\/\/(www\.)?dropbox\.com\//.test(tautan)) {
    const u = new URL(tautan);
    u.searchParams.delete('dl');
    u.searchParams.set('raw', '1');
    return [u.href];
  }
  const github = /^https:\/\/github\.com\/([^/]+\/[^/]+)\/blob\/(.+)$/.exec(tautan);
  if (github) return [`https://raw.githubusercontent.com/${github[1]}/${github[2]}`];
  return [tautan];
}
