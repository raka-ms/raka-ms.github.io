export interface Video { sumber: string; asli: string; layanan: string; tegak: boolean; unggahan?: boolean; sampul?: string }

/**
 * Mengubah tautan video dari CMS menjadi alamat yang bisa diputar di dalam web.
 * Yang disalin boleh tautan biasa atau kode sematan (<iframe ...>). Videonya tetap di layanan asalnya.
 */
export function bacaVideo(isi?: string): Video | undefined {
  const teks = (isi ?? '').trim();
  const kutipan = /cite="([^"]+)"/.exec(teks)?.[1] ?? /data-instgrm-permalink="([^"]+)"/.exec(teks)?.[1];
  const mentah = kutipan ?? /<iframe[^>]+src="([^"]+)"/.exec(teks)?.[1] ?? teks;
  let u: URL;
  try { u = new URL(mentah.replaceAll('&amp;', '&'), 'https://x.invalid'); } catch { return; }
  if (!/^https?:$/.test(u.protocol) || u.hostname === 'x.invalid') return;
  const situs = u.hostname.replace(/^(www|m)\./, '');
  const asli = u.href;

  if (situs === 'youtu.be' || /(^|\.)youtube(-nocookie)?\.com$/.test(situs)) {
    const id = situs === 'youtu.be' ? u.pathname.slice(1) : u.searchParams.get('v') ?? /\/(?:embed|shorts|live)\/([\w-]+)/.exec(u.pathname)?.[1];
    if (id && /^[\w-]{6,}$/.test(id)) {
      return { asli, layanan: 'YouTube', tegak: u.pathname.startsWith('/shorts/'), sumber: `https://www.youtube-nocookie.com/embed/${id}`, sampul: `https://i.ytimg.com/vi/${id}/hqdefault.jpg` };
    }
  }
  if (situs === 'instagram.com') {
    const m = /\/(p|reel|reels|tv)\/([\w-]+)/.exec(u.pathname);
    if (m) return { asli, layanan: 'Instagram', tegak: true, unggahan: m[1] === 'p', sumber: `https://www.instagram.com/${m[1] === 'reels' ? 'reel' : m[1]}/${m[2]}/embed/` };
  }
  if (situs === 'tiktok.com') {
    const id = /\/(?:video|v1|v2)\/(\d+)/.exec(u.pathname)?.[1];
    if (id) return { asli, layanan: 'TikTok', tegak: true, sumber: `https://www.tiktok.com/player/v1/${id}` };
  }
  if (situs === 'drive.google.com') {
    const id = /\/file\/d\/([\w-]+)/.exec(u.pathname)?.[1] ?? u.searchParams.get('id');
    if (id) return { asli, layanan: 'Google Drive', tegak: false, sumber: `https://drive.google.com/file/d/${id}/preview`, sampul: u.href };
  }
  if (situs === 'vimeo.com' || situs === 'player.vimeo.com') {
    const m = /\/(?:video\/)?(\d+)(?:\/(\w+))?/.exec(u.pathname);
    const kunci = m?.[2] ?? u.searchParams.get('h');
    if (m) return { asli, layanan: 'Vimeo', tegak: false, sumber: `https://player.vimeo.com/video/${m[1]}${kunci ? `?h=${kunci}` : ''}` };
  }
  // Layanan lain, termasuk tautan pendek TikTok, hanya ditampilkan sebagai tautan.
  return { asli, layanan: situs, tegak: false, sumber: '' };
}
