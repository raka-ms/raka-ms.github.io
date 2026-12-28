import type { APIRoute } from 'astro';
import { ambilDaftar } from '../../lib/konten';
import { sampulSalinan } from '../../lib/media';

/** Salinan sampul video Instagram dan TikTok, dikumpulkan saat Karya dan Proyek dibaca. */
export async function getStaticPaths() {
  await Promise.all([ambilDaftar('karya', 'id'), ambilDaftar('proyek', 'id')]);
  return [...sampulSalinan.keys()].map((nama) => ({ params: { nama } }));
}

export const GET: APIRoute = ({ params }) => {
  const { isi, jenis } = sampulSalinan.get(params.nama!)!;
  return new Response(isi, { headers: { 'content-type': jenis } });
};
