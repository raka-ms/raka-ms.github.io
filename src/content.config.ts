import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Isian yang dikosongkan di CMS bisa tersimpan sebagai "", null, atau hilang.
// Semuanya dibaca sebagai teks kosong supaya situs tetap terbit.
const teks = z.preprocess((v) => (v == null ? '' : String(v)), z.string());
const daftarTeks = z.preprocess((v) => (Array.isArray(v) ? v.filter(Boolean) : []), z.array(z.string()));
const daftar = <T extends z.ZodTypeAny>(isi: T) => z.preprocess((v) => v ?? [], z.array(isi));
const order = z.preprocess((v) => v ?? 999, z.number());
const json = (nama: string) => glob({ pattern: '{id,en}/*.json', base: `./src/content/${nama}` });

const proyek = defineCollection({
  loader: json('proyek'),
  schema: z.object({
    judul: teks, kategori: teks, tahun: teks, tautanSampul: teks, sampul: teks, altSampul: teks,
    peran: teks, tugas: teks, masalah: teks, peranDetail: teks,
    proses: daftarTeks, hasil: teks, alat: daftarTeks,
    galeri: daftar(z.object({ gambar: teks, keterangan: teks })),
    bukti: daftar(z.object({ label: teks, url: teks })),
    // Versi sebelumnya menyimpan video sebagai daftar tautan tanpa judul.
    video: daftar(z.preprocess((v) => (typeof v === 'string' ? { tautan: v } : v), z.object({ judul: teks, tautan: teks }))),
    order,
  }),
});

const pengalaman = defineCollection({
  loader: json('pengalaman'),
  schema: z.object({ organisasi: teks, peran: teks, jenis: teks, periode: teks, poin: daftarTeks, order }),
});

const prestasi = defineCollection({
  loader: json('prestasi'),
  schema: z.object({
    judul: teks, hasil: teks, jenis: teks, tahun: teks, penyelenggara: teks, detail: teks, gambar: teks,
    order,
  }),
});

const karya = defineCollection({
  loader: json('karya'),
  schema: z.object({
    judul: teks, kategori: teks, klien: teks, tahun: teks, keterangan: teks,
    gambar: z.preprocess((v) => (typeof v === 'string' ? [v] : v), daftarTeks),
    // Isinya tautan gambar, tautan video, atau kode embed. Jenisnya dikenali oleh lib/media.ts.
    video: teks,
    order,
  }),
});

export const collections = { proyek, karya, pengalaman, prestasi };
