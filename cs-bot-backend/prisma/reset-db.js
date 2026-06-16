const { PrismaClient } = require('@prisma/client');
const prisma = new PrismaClient();

/**
 * ══════════════════════════════════════════════════════════
 * BERSIHKAN DATABASE UTAMA — Hapus semua data percakapan
 * ══════════════════════════════════════════════════════════
 * Jalankan: node prisma/reset-db.js
 *
 * DIHAPUS:
 *   ✗ Semua Message
 *   ✗ Semua Ticket
 *   ✗ Semua Customer
 *   ✗ Semua Broadcast (riwayat pengiriman massal)
 *   ✗ Semua AuditLog
 *
 * DIPERTAHANKAN:
 *   ✓ Akun Admin (username, password tetap ada)
 *   ✓ AiKnowledge (pengetahuan & pengumuman AI)
 *   ✓ QuickResponse (template balasan cepat)
 */

async function main() {
  console.log('');
  console.log('════════════════════════════════════════');
  console.log('   🧹 RESET DATABASE UTAMA CS-BOT');
  console.log('════════════════════════════════════════');
  console.log('');

  // Urutan hapus penting! Ikuti relasi FK agar tidak error
  // Message → Ticket → Customer → Broadcast → AuditLog

  const msg = await prisma.message.deleteMany({});
  console.log(`  🗑️  Message    : ${msg.count} baris dihapus`);

  const ticket = await prisma.ticket.deleteMany({});
  console.log(`  🗑️  Ticket     : ${ticket.count} baris dihapus`);

  const customer = await prisma.customer.deleteMany({});
  console.log(`  🗑️  Customer   : ${customer.count} baris dihapus`);

  const broadcast = await prisma.broadcast.deleteMany({});
  console.log(`  🗑️  Broadcast  : ${broadcast.count} baris dihapus`);

  const audit = await prisma.auditLog.deleteMany({});
  console.log(`  🗑️  AuditLog   : ${audit.count} baris dihapus`);

  // Reset isBroadcast & broadcastSentAt di AiKnowledge (data tetap, flag direset)
  await prisma.aiKnowledge.updateMany({
    data: { isBroadcast: false, broadcastSentAt: null }
  });
  console.log(`  🔄  AiKnowledge: flag broadcast direset`);

  console.log('');
  console.log('════════════════════════════════════════');
  console.log('✅ Database berhasil dibersihkan!');
  console.log('');
  console.log('Yang masih ada:');
  const adminCount = await prisma.admin.count();
  const knowledgeCount = await prisma.aiKnowledge.count();
  const qrCount = await prisma.quickResponse.count();
  console.log(`   👤 Admin       : ${adminCount} akun`);
  console.log(`   🧠 AiKnowledge : ${knowledgeCount} entri`);
  console.log(`   💬 QuickResponse: ${qrCount} template`);
  console.log('════════════════════════════════════════');
  console.log('');
}

main()
  .catch(e => { console.error('❌ Gagal:', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
