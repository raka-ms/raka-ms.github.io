const $ = <T extends Element>(s: string, akar: ParentNode = document) => akar.querySelector<T>(s);
const $$ = <T extends Element>(s: string, akar: ParentNode = document) => [...akar.querySelectorAll<T>(s)];
const tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const jeda = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Menjalankan perubahan dengan transisi halus kalau browser mendukungnya. */
const halus = (ubah: () => void) => {
  if (tenang || !document.startViewTransition) { ubah(); return Promise.resolve(); }
  const akar = document.documentElement;
  akar.classList.add('transisi-dalam');
  const transisi = document.startViewTransition(ubah);
  transisi.ready.catch(() => {});
  return transisi.finished.catch(() => {}).finally(() => akar.classList.remove('transisi-dalam'));
};

// Menu di layar kecil
const tombolMenu = $<HTMLButtonElement>('.tombol-menu')!;
const kepala = $<HTMLElement>('.kepala')!;
const aturMenu = (buka: boolean) => {
  kepala.classList.toggle('terbuka', buka);
  tombolMenu.setAttribute('aria-expanded', String(buka));
};
tombolMenu.addEventListener('click', () => aturMenu(!kepala.classList.contains('terbuka')));
$('#menu')!.addEventListener('click', () => aturMenu(false));
addEventListener('keydown', (e) => e.key === 'Escape' && aturMenu(false));

// Menandai menu sesuai bagian beranda yang sedang dibaca
if ($('#beranda')) {
  const menu = $$<HTMLAnchorElement>('#menu [data-bagian]');
  const pengamat = new IntersectionObserver(
    (daftar) => daftar.forEach((d) => {
      if (!d.isIntersecting) return;
      menu.forEach((a) => a.dataset.bagian === d.target.id ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    }),
    { rootMargin: '-40% 0px -55% 0px' },
  );
  $$('main > section[id]').forEach((s) => pengamat.observe(s));
}

// Isi muncul saat digulir, bentuk gerakannya diatur di global.css. Tanpa JavaScript, semuanya langsung terlihat.
const bergerak = [
  'main > section:not(.hero) h2', '.selengkapnya', '.pengantar', '.tentang figure', '.paragraf', '.alat h3', '.alat li',
  '.kartu', '.petak', '.ringkas li', '.keahlian li', '.sikap', '.kelompok > ul > li', '.kontak .lebar p', '.kontak li',
  '.detail .cerita section', '.galeri figure',
].join(', ');
const muncul = new IntersectionObserver((daftar) => daftar.forEach((d) => {
  if (!d.isIntersecting) return;
  muncul.unobserve(d.target);
  d.target.classList.add('tampak');
}), { rootMargin: '0px 0px -10% 0px' });
$$<HTMLElement>(bergerak).forEach((el) => {
  // Setelah selesai, gerakannya dimatikan supaya tidak mengganggu animasi lain.
  el.addEventListener('animationend', (e) => {
    if (e.target !== el) return;
    el.classList.remove('siap', 'tampak');
    el.classList.add('diam');
  });
  el.style.setProperty('--urutan', String([...el.parentElement!.children].indexOf(el) % 3));
  const { top, bottom } = el.getBoundingClientRect();
  const diDetail = el.closest('dialog');
  if (!diDetail && bottom < 0) { el.classList.add('diam'); return; }
  // Isi teratas halaman dalam sudah digerakkan langsung oleh CSS.
  if (!diDetail && top < innerHeight && el.closest('.penuh')) return;
  el.classList.add('siap');
  muncul.observe(el);
});

// Gambar dari tautan yang sudah mati diganti supaya susunan halaman tetap rapi.
const gantiGambar = (img: HTMLImageElement) => {
  if (img.matches('.latar')) { img.remove(); return; }
  if (img.dataset.cadangan) { img.src = img.dataset.cadangan; delete img.dataset.cadangan; return; }
  const wadah = img.closest('.sampul, .cuplikan a, .alat li');
  if (!wadah) { (img.closest('figure, .bingkai') ?? img).remove(); return; }
  const isi = document.createElement('span');
  const alat = wadah.matches('.alat li');
  isi.className = alat ? 'inisial' : 'kosong';
  isi.textContent = alat ? $('strong', wadah)!.textContent!.charAt(0) : document.body.dataset.gambarGagal!;
  img.replaceWith(isi);
};
document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) gantiGambar(e.target); }, true);
$$<HTMLImageElement>('img').forEach((img) => { if (img.complete && img.currentSrc && !img.naturalWidth) gantiGambar(img); });

// Cadangan kalau bentuk video belum terbaca saat web dibangun: sampul yang tegak berarti videonya tegak.
const cekTegak = (img: HTMLImageElement) => {
  const kartu = img.closest<HTMLElement>('.petak.layar');
  if (!kartu || img.naturalHeight <= img.naturalWidth) return;
  kartu.classList.replace('layar', 'video-tegak');
  kartu.classList.remove('lebar2');
  document.getElementById($('a', kartu)!.getAttribute('href')!.slice(1))?.querySelector('.video')?.classList.add('tegak');
};
document.addEventListener('load', (e) => { if (e.target instanceof HTMLImageElement) cekTegak(e.target); }, true);
$$<HTMLImageElement>('.petak.layar img').forEach((img) => { if (img.complete) cekTegak(img); });

// Detail proyek dan sertifikat. Tiap detail punya alamat sendiri, contoh: #proyek-isfira-jeans
const gambarKartu = (id: string) => {
  const img = $$<HTMLImageElement>(`:is(.kartu, .petak) a[href="#${id}"] img`)[0];
  if (!img?.offsetParent) return;
  const k = img.getBoundingClientRect();
  return k.bottom > 0 && k.top < innerHeight ? img : undefined;
};

const buka = async (d: HTMLDialogElement) => {
  if (d.open || d.dataset.sibuk) return;
  d.dataset.sibuk = 'ya';
  const dari = gambarKartu(d.id);
  const ke = $<HTMLImageElement>('.detail-isi > img', d);
  if (ke) { ke.loading = 'eager'; await Promise.race([ke.decode().catch(() => {}), jeda(400)]); }
  $$<HTMLIFrameElement>('iframe[data-src]', d).forEach((v) => { v.src = v.dataset.src!; });
  if (dari && ke) dari.style.viewTransitionName = 'gambar';
  await halus(() => {
    if (dari) dari.style.viewTransitionName = '';
    if (dari && ke) ke.style.viewTransitionName = 'gambar';
    d.showModal();
    d.scrollTop = 0;
  });
  if (ke) ke.style.viewTransitionName = '';
  delete d.dataset.sibuk;
  // Alamat bisa berubah selagi animasi berjalan, misalnya tombol kembali ditekan cepat.
  if (location.hash !== `#${d.id}`) tutup(d);
};

// Pemutar Instagram mengabarkan tingginya sendiri, jadi tidak perlu gulir kedua di dalam jendela detail.
addEventListener('message', (e) => {
  if (e.origin !== 'https://www.instagram.com' || typeof e.data !== 'string') return;
  const wadah = $$<HTMLIFrameElement>('.video.instagram iframe').find((v) => v.contentWindow === e.source)?.parentElement;
  let pesan;
  try { pesan = JSON.parse(e.data); } catch { return; }
  const tinggi = Number(pesan?.details?.height);
  if (wadah && pesan.type === 'MEASURE' && tinggi > 200 && tinggi < 2000) wadah.style.height = `${tinggi}px`;
});

const tutup = async (d: HTMLDialogElement) => {
  if (!d.open || d.dataset.sibuk) return;
  d.dataset.sibuk = 'ya';
  if (location.hash === `#${d.id}`) history.replaceState(null, '', location.pathname + location.search);
  const ke = gambarKartu(d.id);
  const dari = d.scrollTop < 300 ? $<HTMLImageElement>('.detail-isi > img', d) : null;
  if (ke && dari) dari.style.viewTransitionName = 'gambar';
  await halus(() => {
    if (dari) dari.style.viewTransitionName = '';
    if (ke && dari) ke.style.viewTransitionName = 'gambar';
    d.close();
  });
  // Video dilepas supaya suaranya berhenti.
  $$('iframe[data-src]', d).forEach((v) => v.removeAttribute('src'));
  if (ke) ke.style.viewTransitionName = '';
  delete d.dataset.sibuk;
  ikutiAlamat();
};

const ikutiAlamat = () => {
  const id = location.hash.slice(1);
  $$<HTMLDialogElement>('dialog.detail[open]').forEach((d) => { if (d.id !== id) tutup(d); });
  const d = id && document.getElementById(id);
  if (d instanceof HTMLDialogElement) buka(d);
};
addEventListener('hashchange', ikutiAlamat);
ikutiAlamat();

$$<HTMLDialogElement>('dialog').forEach((d) => {
  d.addEventListener('cancel', (e) => { e.preventDefault(); tutup(d); });
  d.addEventListener('click', (e) => {
    if (e.target === d || (e.target as Element).closest('[data-tutup]')) tutup(d);
  });
});

// Penyaring di halaman Proyek dan Prestasi
const pilihan = $$<HTMLButtonElement>('[data-pilih]');
const kartuSaring = $$<HTMLElement>('[data-saring]');
let giliran = 0;
pilihan.forEach((b) => b.addEventListener('click', async () => {
  const ini = ++giliran;
  // Tiap kartu diberi nama supaya bergeser ke tempat barunya.
  kartuSaring.forEach((k, i) => {
    k.classList.remove('siap', 'tampak');
    k.classList.add('diam');
    k.style.viewTransitionName = `kartu-${i}`;
  });
  await halus(() => {
    pilihan.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    kartuSaring.forEach((k) => { k.hidden = !!b.dataset.pilih && k.dataset.saring !== b.dataset.pilih; });
  });
  if (ini === giliran) kartuSaring.forEach((k) => { k.style.viewTransitionName = ''; });
}));

// Tombol salin
const salin = async (tombol: HTMLElement, teks: string) => {
  const label = $<HTMLElement>('span', tombol) ?? tombol;
  const awal = (label.dataset.awal ??= label.textContent!);
  try { await navigator.clipboard.writeText(teks); label.textContent = document.body.dataset.tersalin!; tombol.classList.add('selesai'); }
  catch { label.textContent = document.body.dataset.gagal!; }
  setTimeout(() => { label.textContent = awal; tombol.classList.remove('selesai'); }, 2000);
};
$$<HTMLElement>('[data-salin-tautan]').forEach((t) => t.addEventListener('click', () => salin(t, location.href)));
