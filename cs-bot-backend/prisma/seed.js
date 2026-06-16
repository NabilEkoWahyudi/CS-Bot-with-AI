const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();


async function main() {
  console.log('🌱 Mulai seeding data produksi \n');

  // ─── 1. AI KNOWLEDGE (FAQ Contoh) ───────────────────────────────────────────
  // Ganti entri-entri ini dengan FAQ yang sesuai layanan Anda
  const knowledgeData = [
    {
      question: 'jam operasional',
      answer: 'Jam operasional layanan kami:\n- Senin s/d Jumat: 08.00 - 16.00\n- Sabtu: 08.00 - 12.00\n- Minggu & Hari Libur: Tutup\n\nUntuk keadaan darurat, hubungi nomor darurat yang tersedia 24 jam.'
    },
    {
      question: 'cara menghubungi',
      answer: 'Anda dapat menghubungi kami melalui:\n1. WhatsApp (bot ini)\n2. Email resmi kami\n3. Telepon di jam operasional\n\nKami akan merespons secepat mungkin.'
    },
    {
      question: 'keluhan pengaduan',
      answer: 'Untuk menyampaikan keluhan atau pengaduan:\n1. Ceritakan masalah Anda secara detail\n2. Sertakan informasi kontak Anda\n3. Tim kami akan menindaklanjuti dalam 1x24 jam kerja\n\nTerima kasih atas masukan Anda untuk perbaikan layanan.'
    },
  ];

  // ─── Helper ID Generator (WIB) untuk seeder ─────────────────────────────────
  function genKnowledgeId() {
    const now = new Date();
    const wib = new Date(now.getTime() + 7 * 60 * 60 * 1000);
    const Y = wib.getUTCFullYear(), M = String(wib.getUTCMonth()+1).padStart(2,'0'), D = String(wib.getUTCDate()).padStart(2,'0');
    const h = String(wib.getUTCHours()).padStart(2,'0'), m = String(wib.getUTCMinutes()).padStart(2,'0'), s = String(wib.getUTCSeconds()).padStart(2,'0');
    const rnd = Math.random().toString(36).slice(2,6).toUpperCase();
    return `AI-${Y}${M}${D}-${h}${m}${s}-${rnd}`;
  }

  for (const k of knowledgeData) {
    await prisma.aiKnowledge.upsert({
      where:  { question: k.question }, // @unique → identifikasi by pertanyaan
      update: { answer: k.answer, isActive: true },
      create: { id: genKnowledgeId(), ...k }
    });
  }
  console.log(`✅ ${knowledgeData.length} AI Knowledge (FAQ) di-seed`);

  console.log('\n🎉 Seeding produksi selesai!');
  console.log('   → AI Knowledge (FAQ contoh)');
  console.log('   → Tidak ada mock data (customer/tiket/pesan)');
  console.log('   → Sesuaikan konten FAQ di prisma/seed.js sebelum deploy!');
}

main()
  .catch(e => { console.error('❌ Seed gagal:', e); process.exit(1); })
  .finally(() => prisma.$disconnect());
