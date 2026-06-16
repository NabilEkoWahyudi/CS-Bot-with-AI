// ─── CLOSING DETECTOR ───
// Kata-kata yang menandakan customer sudah puas dan percakapan bisa ditutup
const CLOSING_KEYWORDS = [
  // Terima kasih
  'terima kasih', 'terimakasih', 'makasih', 'makasi', 'thanks', 'thank you', 'thx',
  'matur nuwun', 'matur suwun', 'nuhun', 'hatur nuhun',
  // Selesai / sudah
  'sudah selesai', 'udah selesai', 'sudah jelas', 'udah jelas',
  'sudah paham', 'udah paham', 'sudah mengerti', 'udah ngerti',
  'sudah cukup', 'udah cukup', 'cukup', 'selesai',
  'sudah terjawab', 'sudah teratasi', 'sudah beres',
  'masalah teratasi', 'masalah sudah', 'kendala sudah',
  // Konfirmasi positif
  'oke makasih', 'ok makasih', 'oke terima kasih', 'ok terima kasih',
  'baik makasih', 'baik terima kasih', 'baik, terima kasih',
  'siap makasih', 'siap terima kasih', 'siap, terima kasih',
  'noted makasih', 'noted, terima kasih',
  // Singkat
  'oke deh', 'ok deh', 'oke bang', 'oke min', 'ok min',
  'mantap', 'mantap min', 'mantap bang', 'keren', 'top',
  'gitu ya', 'gitu deh', 'iya deh', 'yaudah', 'ya udah',
  // Pamit
  'dadah', 'bye', 'goodbye', 'sampai jumpa', 'sampai nanti',
  'tidak ada lagi', 'ga ada lagi', 'gak ada lagi',
  'tidak perlu', 'ga perlu', 'gak perlu'
];

// ─── RAGE DETECTOR — Keyword dari analisis dataset keluhan pelanggan ─────────
// Zero DB query, zero AI token. Pengecekan murni string lokal (in-memory).
const RAGE_KEYWORDS = [
  // Frustrasi durasi/menunggu (top dari dataset)
  'sampai kapan', 'sampe kapan', 'sampe sekarang', 'sampai sekarang',
  'sudah berapa', 'udah berapa', 'dari tadi', 'dari kemarin', 'dari tadi malam',
  'masih mati', 'masih padam', 'masih belum', 'belum nyala', 'kapan nyala',
  'berapa lama lagi', 'kapan selesai', 'tidak kunjung',
  // Kekecewaan & emosi langsung
  'parah', 'payah', 'bobrok', 'kesel', 'kesal', 'marah', 'kecewa',
  'mengecewakan', 'tidak becus', 'tidak profesional', 'tidak beres',
  'gak beres', 'nggak beres', 'tidak kompeten', 'lemot', 'lambat banget',
  // Ancaman & eskalasi
  'laporkan', 'lapor ke', 'saya laporkan', 'akan laporkan',
  'media sosial', 'viral', 'twitter', 'somasi', 'tuntut', 'tuntutan',
  'ganti rugi', 'minta ganti', 'pertanggungjawaban', 'tanggung jawab',
  // Keluhan berulang (dari dataset bigram)
  'mati terus', 'mati lagi', 'padam terus', 'padam lagi',
  'sudah capek', 'sudah lelah', 'tidak pernah beres', 'selalu mati',
  // Kata kasar (terdeteksi di dataset)
  'bangsat', 'sialan', 'brengsek', 'bajingan', 'goblok', 'tolol',
  'bodo amat', 'asal-asalan', 'asal asalan', 'seenak', 'sembarangan, anjing, anjg, pantek, jancok, kontol, kntl'
];

// ─── TECHNICAL INQUIRY DETECTOR — Pertanyaan teknis spesifik ────────────────
// Ketika terdeteksi → flag notifikasi ke admin (tidak eskalasi otomatis)
const TECHNICAL_KEYWORDS = [
  // Konsumsi & tagihan
  'kwh', 'kilowatt', 'konsumsi listrik', 'pemakaian listrik',
  'tagihan naik', 'tagihan tinggi', 'tagihan membengkak', 'tagihan membesar',
  'boros listrik', 'kenapa tagihan', 'kenapa bayar lebih',
  // Daya & tegangan
  'daya', 'watt', 'volt', 'tegangan', 'ampere', 'kva', 'mva',
  'tambah daya', 'naik daya', 'migrasi daya', 'upgrade daya', 'turun daya',
  'tegangan tidak stabil', 'tegangan drop', 'voltase rendah',
  // Token & meteran
  'token listrik', 'pulsa listrik', 'beli token', 'isi token', 'kode token',
  'meteran', 'kwh meter', 'meter rusak', 'meter error', 'angka meter',
  'baca meter', 'kwh tidak jalan', 'kwh mandek',
  // Tarif & golongan
  'tarif listrik', 'golongan listrik', 'r1 ', 'r2 ', 'r3 ', 'b1 ', 'b2 ',
  'prabayar', 'pascabayar', 'subsidi listrik', 'non subsidi',
  'tarif berubah', 'tarif naik', 'biaya daya',
  // Instalasi & pemasangan
  'pasang baru', 'sambungan baru', 'instalasi listrik',
  'sertifikat laik', 'slo', 'instalatir', 'biaya pasang'
];

/**
 * Analisis teks pesan untuk mendeteksi emosi dan topik teknis.
 * @returns {{ isRage: boolean, isTechnical: boolean, rageWords: string[], techWords: string[] }}
 */
function analyzeMessage(text) {
  const lowerText = text.toLowerCase();
  const rageWords = RAGE_KEYWORDS.filter(kw => lowerText.includes(kw));
  const techWords = TECHNICAL_KEYWORDS.filter(kw => lowerText.includes(kw));
  return {
    isRage: rageWords.length > 0,
    isTechnical: techWords.length > 0,
    rageWords,
    techWords
  };
}

module.exports = {
  CLOSING_KEYWORDS,
  RAGE_KEYWORDS,
  TECHNICAL_KEYWORDS,
  analyzeMessage
};
