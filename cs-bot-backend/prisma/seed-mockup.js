/**
 * seed-mockup.js — Data Demo untuk Screenshot Resume
 * Jalankan: node prisma/seed-mockup.js
 *
 * Isi:
 *  - 1 Superadmin + 3 Staff
 *  - 15 Customer (nomor WA fiktif)
 *  - 20 Tiket (mix status: OPEN, ESCALATED, WAITING_STAFF, CLOSED)
 *  - Pesan percakapan per tiket
 *  - 8 AI Knowledge
 *  - 3 Broadcast (riwayat)
 *  - 5 AuditLog
 */

require('dotenv').config();
const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcrypt');

const prisma = new PrismaClient();

// ── Helpers ──────────────────────────────────────────────────────────────────
function daysAgo(n) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  return d;
}
function hoursAgo(n) {
  return new Date(Date.now() - n * 3600 * 1000);
}
function genId(prefix) {
  const now = new Date();
  const pad = (v, l = 2) => String(v).padStart(l, '0');
  const date = `${now.getFullYear()}${pad(now.getMonth()+1)}${pad(now.getDate())}`;
  const time = `${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
  const rnd  = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `${prefix}-${date}-${time}-${rnd}`;
}

async function main() {
  console.log('\n🌱 Memulai seeding data mockup...\n');

  // ────────────────────────────────────────────────────────────────────────────
  // 1. ADMIN
  // ────────────────────────────────────────────────────────────────────────────
  const admins = [
    { nomorPegawai: 'NIP-001', name: 'Nabil Admin', username: 'nabil',     email: 'nabil@csbot.id',   bagian: 'Teknologi Informasi', role: 'SUPERADMIN', isRegistered: true },
    { nomorPegawai: 'NIP-002', name: 'Siti Rahayu', username: 'siti',      email: 'siti@csbot.id',    bagian: 'Pelayanan Pelanggan', role: 'STAFF',      isRegistered: true },
    { nomorPegawai: 'NIP-003', name: 'Budi Santoso', username: 'budi',     email: 'budi@csbot.id',    bagian: 'Pelayanan Pelanggan', role: 'STAFF',      isRegistered: true },
    { nomorPegawai: 'NIP-004', name: 'Rina Kusuma',  username: 'rina',     email: 'rina@csbot.id',    bagian: 'Teknik',              role: 'STAFF',      isRegistered: true },
    { nomorPegawai: 'NIP-005', name: 'Deni Prakoso', username: 'deni',     email: 'deni@csbot.id',    bagian: 'Pelayanan Pelanggan', role: 'STAFF',      isRegistered: false },
  ];

  const hashed = await bcrypt.hash('password123', 10);
  for (const a of admins) {
    await prisma.admin.upsert({
      where:  { nomorPegawai: a.nomorPegawai },
      update: {},
      create: { ...a, password: hashed, createdAt: daysAgo(Math.floor(Math.random() * 60) + 10) },
    });
  }
  console.log(`✅ ${admins.length} Admin di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 2. CUSTOMER
  // ────────────────────────────────────────────────────────────────────────────
  const customers = [
    { whatsappNumber: '628111000001@c.us', name: 'Ahmad Fauzi' },
    { whatsappNumber: '628111000002@c.us', name: 'Dewi Anggraini' },
    { whatsappNumber: '628111000003@c.us', name: 'Hendra Wijaya' },
    { whatsappNumber: '628111000004@c.us', name: 'Sinta Permata' },
    { whatsappNumber: '628111000005@c.us', name: 'Rizky Maulana' },
    { whatsappNumber: '628111000006@c.us', name: 'Fitri Handayani' },
    { whatsappNumber: '628111000007@c.us', name: 'Agus Setiawan' },
    { whatsappNumber: '628111000008@c.us', name: 'Maya Sari' },
    { whatsappNumber: '628111000009@c.us', name: 'Rudi Hartono' },
    { whatsappNumber: '628111000010@c.us', name: 'Lina Wulandari' },
    { whatsappNumber: '628111000011@c.us', name: 'Iwan Sudrajat' },
    { whatsappNumber: '628111000012@c.us', name: 'Nur Aini' },
    { whatsappNumber: '628111000013@c.us', name: 'Bambang Purnomo' },
    { whatsappNumber: '628111000014@c.us', name: 'Sri Wahyuni' },
    { whatsappNumber: '628111000015@c.us', name: 'Tono Subagio' },
  ];

  for (const c of customers) {
    await prisma.customer.upsert({
      where:  { whatsappNumber: c.whatsappNumber },
      update: {},
      create: { ...c, createdAt: daysAgo(Math.floor(Math.random() * 30) + 1) },
    });
  }
  console.log(`✅ ${customers.length} Customer di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 3. TIKET & PESAN
  // ────────────────────────────────────────────────────────────────────────────
  const ticketData = [
    // OPEN — ditangani AI
    {
      customerWa: '628111000001@c.us', status: 'OPEN', handler: 'AI', category: 'INFORMASI',
      createdAt: hoursAgo(1),
      messages: [
        { text: 'Halo, saya mau tanya jam operasional kantor', sender: 'CUSTOMER', at: hoursAgo(1) },
        { text: 'Halo! 😊 Jam operasional kami:\n• Senin-Jumat: 08.00–16.00\n• Sabtu: 08.00–12.00\n• Minggu & Libur: Tutup\n\nAda yang bisa dibantu lagi?', sender: 'BOT', at: hoursAgo(0.9) },
        { text: 'Ok terima kasih', sender: 'CUSTOMER', at: hoursAgo(0.8) },
        { text: 'Sama-sama! Jangan ragu untuk menghubungi kami kembali. 🙏', sender: 'BOT', at: hoursAgo(0.75) },
      ],
    },
    {
      customerWa: '628111000002@c.us', status: 'OPEN', handler: 'AI', category: 'INFORMASI',
      createdAt: hoursAgo(2),
      messages: [
        { text: 'Bagaimana cara daftar pelanggan baru?', sender: 'CUSTOMER', at: hoursAgo(2) },
        { text: 'Untuk mendaftar sebagai pelanggan baru, Anda bisa:\n1. Datang langsung ke kantor kami\n2. Bawa KTP dan bukti tempat tinggal\n3. Isi formulir pendaftaran\n\nProses selesai dalam 1-3 hari kerja. Ada pertanyaan lain?', sender: 'BOT', at: hoursAgo(1.9) },
        { text: 'Biayanya berapa?', sender: 'CUSTOMER', at: hoursAgo(1.8) },
        { text: 'Biaya pendaftaran bervariasi sesuai paket yang dipilih. Tim kami akan menjelaskan detail biaya saat Anda datang ke kantor. Apakah ada yang lain?', sender: 'BOT', at: hoursAgo(1.7) },
      ],
    },
    {
      customerWa: '628111000003@c.us', status: 'OPEN', handler: 'AI', category: 'KELUHAN',
      createdAt: hoursAgo(0.5),
      messages: [
        { text: 'Listrik saya mati dari tadi pagi, belum nyala juga', sender: 'CUSTOMER', at: hoursAgo(0.5) },
        { text: 'Mohon maaf atas ketidaknyamanan ini 🙏 Saya catat laporan Anda. Tim teknis kami sedang memeriksa kondisi jaringan di area Anda. Apakah Anda ingin saya eskalasikan ke petugas?', sender: 'BOT', at: hoursAgo(0.4) },
        { text: 'Ya tolong eskalasikan', sender: 'CUSTOMER', at: hoursAgo(0.3) },
      ],
    },
    // ESCALATED — menunggu staff
    {
      customerWa: '628111000004@c.us', status: 'ESCALATED', handler: 'HUMAN', category: 'KELUHAN',
      adminNip: 'NIP-002', createdAt: hoursAgo(3),
      messages: [
        { text: 'Tagihan saya bulan ini naik drastis padahal pemakaian sama', sender: 'CUSTOMER', at: hoursAgo(3) },
        { text: 'Mohon maaf atas ketidaknyamanan ini. Untuk keluhan tagihan, saya akan hubungkan Anda dengan petugas kami.', sender: 'BOT', at: hoursAgo(2.9) },
        { text: 'Halo Ibu Sinta, saya Siti dari tim pelayanan pelanggan. Bisa tolong ceritakan detail kenaikan tagihannya?', sender: 'ADMIN', at: hoursAgo(2.5) },
        { text: 'Tagihan biasanya 300rb, bulan ini jadi 650rb. Tidak ada perubahan alat', sender: 'CUSTOMER', at: hoursAgo(2.3) },
        { text: 'Baik Bu, saya akan cek ke bagian penagihan. Mohon tunggu sebentar ya.', sender: 'ADMIN', at: hoursAgo(2.1) },
        { text: 'Sudah saya cek, ada koreksi meter bulan lalu yang baru masuk. Akan kami proses penyesuaiannya dalam 3 hari kerja.', sender: 'ADMIN', at: hoursAgo(1) },
      ],
    },
    {
      customerWa: '628111000005@c.us', status: 'ESCALATED', handler: 'HUMAN', category: 'PERMINTAAN',
      adminNip: 'NIP-003', createdAt: hoursAgo(5),
      messages: [
        { text: 'Saya mau tambah daya dari 1300 ke 2200', sender: 'CUSTOMER', at: hoursAgo(5) },
        { text: 'Terima kasih atas permintaan Anda! Untuk permintaan tambah daya, saya hubungkan dengan petugas kami.', sender: 'BOT', at: hoursAgo(4.9) },
        { text: 'Halo Pak Rizky, saya Budi. Untuk tambah daya 1300→2200VA, biayanya sekitar Rp 865.000. Apakah berminat melanjutkan?', sender: 'ADMIN', at: hoursAgo(4.5) },
        { text: 'Iya, mau lanjut. Prosesnya berapa lama?', sender: 'CUSTOMER', at: hoursAgo(4) },
        { text: 'Prosesnya 5-7 hari kerja setelah pembayaran. Saya kirimkan formulir permohonan ke WhatsApp ini ya.', sender: 'ADMIN', at: hoursAgo(3.5) },
      ],
    },
    {
      customerWa: '628111000006@c.us', status: 'ESCALATED', handler: 'HUMAN', category: 'KELUHAN',
      adminNip: 'NIP-004', createdAt: hoursAgo(4),
      messages: [
        { text: 'KWH meter saya rusak, angkanya tidak bergerak', sender: 'CUSTOMER', at: hoursAgo(4) },
        { text: 'Laporan kerusakan meter telah dicatat. Menghubungkan Anda dengan tim teknis...', sender: 'BOT', at: hoursAgo(3.9) },
        { text: 'Halo Bu Fitri, saya Rina dari tim teknik. Bisa dikirimkan foto meter yang rusak?', sender: 'ADMIN', at: hoursAgo(3.5) },
        { text: '[Media: foto_meter.jpg]', sender: 'CUSTOMER', at: hoursAgo(3.2) },
        { text: 'Sudah saya terima fotonya. Terlihat ada kerusakan pada display. Kami jadwalkan penggantian meter Senin depan pukul 09.00. Apakah ada di rumah?', sender: 'ADMIN', at: hoursAgo(2.8) },
        { text: 'Ada, saya tunggu', sender: 'CUSTOMER', at: hoursAgo(2.6) },
      ],
    },
    // WAITING_STAFF
    {
      customerWa: '628111000007@c.us', status: 'WAITING_STAFF', handler: 'HUMAN', category: 'KELUHAN',
      pendingStaffAt: hoursAgo(0.5), createdAt: hoursAgo(1),
      messages: [
        { text: 'Ada pemadaman bergilir ga hari ini di daerah Menteng?', sender: 'CUSTOMER', at: hoursAgo(1) },
        { text: 'Untuk informasi pemadaman bergilir terkini, saya perlu menghubungkan Anda dengan petugas. Mohon menunggu...', sender: 'BOT', at: hoursAgo(0.9) },
        { text: 'Ok', sender: 'CUSTOMER', at: hoursAgo(0.8) },
      ],
    },
    {
      customerWa: '628111000008@c.us', status: 'WAITING_STAFF', handler: 'HUMAN', category: 'PERMINTAAN',
      pendingStaffAt: hoursAgo(0.3), createdAt: hoursAgo(0.5),
      messages: [
        { text: 'Mau pasang listrik baru untuk rumah kontrakan', sender: 'CUSTOMER', at: hoursAgo(0.5) },
        { text: 'Baik! Untuk pemasangan listrik baru, kami sambungkan dengan petugas yang akan memandu proses pendaftaran.', sender: 'BOT', at: hoursAgo(0.4) },
        { text: 'Oke saya tunggu', sender: 'CUSTOMER', at: hoursAgo(0.3) },
      ],
    },
    // CLOSED — selesai
    {
      customerWa: '628111000009@c.us', status: 'CLOSED', handler: 'AI', category: 'INFORMASI',
      createdAt: daysAgo(1),
      messages: [
        { text: 'Info tarif listrik R1 900VA berapa?', sender: 'CUSTOMER', at: daysAgo(1) },
        { text: 'Tarif listrik R1 900VA (subsidi) adalah Rp 1.352/kWh. Tarif ini ditetapkan pemerintah dan berlaku sejak 2017. Ada yang lain?', sender: 'BOT', at: daysAgo(1) },
        { text: 'Makasih', sender: 'CUSTOMER', at: daysAgo(1) },
      ],
    },
    {
      customerWa: '628111000010@c.us', status: 'CLOSED', handler: 'HUMAN', category: 'KELUHAN',
      adminNip: 'NIP-002', createdAt: daysAgo(2),
      messages: [
        { text: 'Tegangan listrik di rumah saya tidak stabil, sering berkedip', sender: 'CUSTOMER', at: daysAgo(2) },
        { text: 'Laporan tegangan tidak stabil diterima. Menghubungkan ke tim teknis...', sender: 'BOT', at: daysAgo(2) },
        { text: 'Halo Bu Lina, saya Siti. Tim teknis sudah kami kirim ke area Anda. Apakah sudah ada perbaikan?', sender: 'ADMIN', at: daysAgo(2) },
        { text: 'Sudah normal sekarang, terima kasih!', sender: 'CUSTOMER', at: daysAgo(1) },
        { text: 'Syukurlah! Kami tutup tiket ini ya. Terima kasih sudah menghubungi kami 🙏', sender: 'ADMIN', at: daysAgo(1) },
      ],
    },
    {
      customerWa: '628111000011@c.us', status: 'CLOSED', handler: 'AI', category: 'INFORMASI',
      createdAt: daysAgo(3),
      messages: [
        { text: 'Cara bayar tagihan listrik online gimana?', sender: 'CUSTOMER', at: daysAgo(3) },
        { text: 'Tagihan listrik bisa dibayar online melalui:\n1. PLN Mobile App\n2. m-Banking (BCA, BRI, Mandiri, BNI)\n3. GoPay, OVO, Dana\n4. Tokopedia, Bukalapak\n\nPastikan nomor pelanggan Anda benar. Ada yang lain?', sender: 'BOT', at: daysAgo(3) },
        { text: 'Oke terima kasih banyak', sender: 'CUSTOMER', at: daysAgo(3) },
      ],
    },
    {
      customerWa: '628111000012@c.us', status: 'CLOSED', handler: 'HUMAN', category: 'PERMINTAAN',
      adminNip: 'NIP-003', createdAt: daysAgo(5),
      messages: [
        { text: 'Mau turun daya dari 2200 ke 1300', sender: 'CUSTOMER', at: daysAgo(5) },
        { text: 'Permintaan turun daya diterima. Menghubungkan dengan petugas...', sender: 'BOT', at: daysAgo(5) },
        { text: 'Halo Bu Nur, saya Budi. Turun daya tidak dikenakan biaya. Prosesnya 3-5 hari kerja. Mau dilanjutkan?', sender: 'ADMIN', at: daysAgo(5) },
        { text: 'Mau, tolong diproses', sender: 'CUSTOMER', at: daysAgo(4) },
        { text: 'Sudah kami proses. Petugas akan datang Kamis ini. Terima kasih!', sender: 'ADMIN', at: daysAgo(3) },
        { text: 'Petugas sudah datang dan selesai. Terima kasih pelayanannya!', sender: 'CUSTOMER', at: daysAgo(2) },
      ],
    },
    {
      customerWa: '628111000013@c.us', status: 'CLOSED', handler: 'AI', category: 'KELUHAN',
      createdAt: daysAgo(7),
      messages: [
        { text: 'Kok tagihan saya ada biaya admin? Biasanya tidak ada', sender: 'CUSTOMER', at: daysAgo(7) },
        { text: 'Biaya admin dalam tagihan bisa berupa:\n1. Biaya keterlambatan bayar\n2. Koreksi tagihan bulan sebelumnya\n3. Biaya materai tagihan > Rp 250.000\n\nUntuk detail, silakan hubungi call center 123 atau kunjungi kantor kami.', sender: 'BOT', at: daysAgo(7) },
        { text: 'Oh iya benar, saya telat bayar bulan lalu. Makasih infonya', sender: 'CUSTOMER', at: daysAgo(7) },
      ],
    },
    {
      customerWa: '628111000014@c.us', status: 'CLOSED', handler: 'AI', category: 'INFORMASI',
      createdAt: daysAgo(4),
      messages: [
        { text: 'Nomor pelanggan saya dimana ya?', sender: 'CUSTOMER', at: daysAgo(4) },
        { text: 'Nomor pelanggan bisa ditemukan di:\n1. Struk/bukti pembayaran tagihan\n2. Aplikasi PLN Mobile\n3. Kartu identitas pelanggan (yang diberikan saat pemasangan)\n\nAda bantuan lain?', sender: 'BOT', at: daysAgo(4) },
        { text: 'Ketemu di struk lama saya, makasih!', sender: 'CUSTOMER', at: daysAgo(4) },
      ],
    },
    {
      customerWa: '628111000015@c.us', status: 'CLOSED', handler: 'HUMAN', category: 'KELUHAN',
      adminNip: 'NIP-004', createdAt: daysAgo(10),
      messages: [
        { text: 'Petugas survey tambah daya sudah 2 minggu belum datang', sender: 'CUSTOMER', at: daysAgo(10) },
        { text: 'Mohon maaf atas keterlambatan. Saya eskalasikan ke supervisor. Mohon menunggu.', sender: 'BOT', at: daysAgo(10) },
        { text: 'Halo Pak Tono, saya Rina. Kami mohon maaf atas keterlambatan petugas. Saya prioritaskan jadwal Anda besok pagi pukul 10.00', sender: 'ADMIN', at: daysAgo(9) },
        { text: 'Alhamdulillah, oke saya tunggu', sender: 'CUSTOMER', at: daysAgo(9) },
        { text: 'Petugas sudah datang, survey selesai. Proses dilanjutkan. Terima kasih atas kesabaran Bapak 🙏', sender: 'ADMIN', at: daysAgo(7) },
        { text: 'Terima kasih, pelayanannya bagus setelah dieskalasi', sender: 'CUSTOMER', at: daysAgo(7) },
      ],
    },
  ];

  let ticketCount = 0, msgCount = 0;
  for (const t of ticketData) {
    const { messages, ...ticketFields } = t;
    const ticket = await prisma.ticket.create({
      data: {
        id:         require('crypto').randomUUID(),
        status:     ticketFields.status,
        handler:    ticketFields.handler,
        category:   ticketFields.category,
        customerWa: ticketFields.customerWa,
        adminNip:   ticketFields.adminNip || null,
        pendingStaffAt: ticketFields.pendingStaffAt || null,
        createdAt:  ticketFields.createdAt,
        updatedAt:  ticketFields.createdAt,
      }
    });
    ticketCount++;

    for (const m of messages) {
      await prisma.message.create({
        data: {
          id:        require('crypto').randomUUID(),
          text:      m.text,
          sender:    m.sender,
          ticketId:  ticket.id,
          createdAt: m.at,
        }
      });
      msgCount++;
    }
  }
  console.log(`✅ ${ticketCount} Tiket & ${msgCount} Pesan di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 4. AI KNOWLEDGE
  // ────────────────────────────────────────────────────────────────────────────
  const knowledgeList = [
    {
      id: genId('AI'),
      question: 'jam operasional',
      answer: 'Jam operasional layanan kami:\n• Senin–Jumat: 08.00–16.00 WIB\n• Sabtu: 08.00–12.00 WIB\n• Minggu & Hari Libur Nasional: Tutup\n\nUntuk keadaan darurat jaringan, hubungi 123 (24 jam).',
      isActive: true,
    },
    {
      id: genId('AI'),
      question: 'cara bayar tagihan',
      answer: 'Tagihan listrik dapat dibayar melalui:\n1. PLN Mobile (App Store/Play Store)\n2. m-Banking: BCA, BRI, Mandiri, BNI, BSI\n3. Dompet Digital: GoPay, OVO, Dana, ShopeePay\n4. Marketplace: Tokopedia, Bukalapak, Shopee\n5. Kantor pos & minimarket (Alfamart, Indomaret)\n\nPastikan nomor ID pelanggan 12 digit Anda benar sebelum bayar.',
      isActive: true,
    },
    {
      id: genId('AI'),
      question: 'tambah daya',
      answer: 'Prosedur penambahan daya listrik:\n1. Ajukan permohonan melalui PLN Mobile atau datang ke kantor\n2. Lampirkan: KTP, denah lokasi, foto meteran\n3. Tim akan melakukan survey dalam 3 hari kerja\n4. Bayar biaya sesuai kenaikan daya\n5. Pemasangan dilakukan 5-7 hari setelah pembayaran\n\nBiaya tambah daya 900→1300VA ±Rp 421.000 | 1300→2200VA ±Rp 865.000',
      isActive: true,
    },
    {
      id: genId('AI'),
      question: 'tarif listrik',
      answer: 'Tarif listrik berdasarkan golongan (per kWh):\n• R1 450VA (subsidi): Rp 415\n• R1 900VA (subsidi): Rp 605\n• R1 900VA (non-subsidi): Rp 1.352\n• R1 1300VA: Rp 1.444\n• R1 2200VA: Rp 1.444\n• R2 3500-5500VA: Rp 1.699\n\nCek tarif lengkap di PLN Mobile atau pln.co.id',
      isActive: true,
    },
    {
      id: genId('AI'),
      question: 'pemadaman bergilir',
      answer: 'Informasi pemadaman bergilir dapat dicek melalui:\n1. PLN Mobile → menu "Pemadaman"\n2. Twitter @pln_123\n3. Website pln.co.id/pelanggan/pemadaman-listrik\n4. Hubungi 123\n\nJika pemadaman darurat (bukan terjadwal), segera hubungi 123.',
      isActive: true,
      isBroadcast: true,
      broadcastSentAt: daysAgo(3),
    },
    {
      id: genId('AI'),
      question: 'pengaduan keluhan',
      answer: 'Cara menyampaikan keluhan:\n1. WhatsApp bot ini (24 jam, respon cepat)\n2. Call center 123 (24 jam)\n3. PLN Mobile → "Pengaduan"\n4. Datang ke kantor: Senin-Jumat 08.00-16.00\n\nKeluhan akan ditindaklanjuti dalam 1×24 jam kerja. Simpan nomor tiket Anda sebagai referensi.',
      isActive: true,
    },
    {
      id: genId('AI'),
      question: 'promo akhir tahun 2026',
      answer: '🎉 PROMO SPESIAL AKHIR TAHUN 2026!\n\nDiskon biaya penyambungan baru:\n• Gratis biaya admin untuk pemasangan baru hingga 31 Desember 2026\n• Cicilan 0% biaya tambah daya s/d 6 bulan\n\nHubungi kantor kami atau PLN Mobile untuk informasi lebih lanjut. Jangan lewatkan! ⚡',
      isActive: true,
      isBroadcast: true,
      broadcastSentAt: daysAgo(7),
    },
    {
      id: genId('AI'),
      question: 'pasang baru',
      answer: 'Persyaratan pemasangan listrik baru:\n1. KTP pemilik rumah\n2. Sertifikat tanah/IMB/surat kepemilikan\n3. Denah/sketsa lokasi\n4. Surat Laik Operasi (SLO) dari instalatir\n\nEstimasi biaya:\n• 450VA: ±Rp 421.000\n• 900VA: ±Rp 843.000\n• 1300VA: ±Rp 1.523.000\n\nProses 7-14 hari kerja setelah berkas lengkap.',
      isActive: true,
    },
  ];

  for (const k of knowledgeList) {
    await prisma.aiKnowledge.upsert({
      where:  { question: k.question },
      update: { answer: k.answer, isActive: k.isActive },
      create: { ...k, createdAt: daysAgo(Math.floor(Math.random() * 30) + 5) },
    });
  }
  console.log(`✅ ${knowledgeList.length} AI Knowledge di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 5. BROADCAST (Riwayat)
  // ────────────────────────────────────────────────────────────────────────────
  const promoKnowledge = await prisma.aiKnowledge.findUnique({ where: { question: 'promo akhir tahun 2026' } });
  const pemadamanKnowledge = await prisma.aiKnowledge.findUnique({ where: { question: 'pemadaman bergilir' } });

  const broadcasts = [
    {
      id: genId('BCAST'),
      knowledgeId: promoKnowledge.id,
      status: 'DONE',
      totalTarget: 15, totalSent: 14, totalFailed: 1,
      startedAt: daysAgo(7), finishedAt: daysAgo(7),
      createdAt: daysAgo(7),
    },
    {
      id: genId('BCAST'),
      knowledgeId: pemadamanKnowledge.id,
      status: 'DONE',
      totalTarget: 15, totalSent: 15, totalFailed: 0,
      startedAt: daysAgo(3), finishedAt: daysAgo(3),
      createdAt: daysAgo(3),
    },
    {
      id: genId('BCAST'),
      knowledgeId: promoKnowledge.id,
      status: 'FAILED',
      totalTarget: 15, totalSent: 3, totalFailed: 12,
      startedAt: daysAgo(14), finishedAt: daysAgo(14),
      createdAt: daysAgo(14),
    },
  ];

  for (const b of broadcasts) {
    await prisma.broadcast.create({ data: b });
  }
  console.log(`✅ ${broadcasts.length} Broadcast History di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 6. AUDIT LOG
  // ────────────────────────────────────────────────────────────────────────────
  const auditLogs = [
    { id: genId('AUDIT'), action: 'APPROVE',         actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-002', targetName: 'Siti Rahayu',   detail: 'Akun Siti Rahayu disetujui',          createdAt: daysAgo(45) },
    { id: genId('AUDIT'), action: 'APPROVE',         actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-003', targetName: 'Budi Santoso',   detail: 'Akun Budi Santoso disetujui',         createdAt: daysAgo(30) },
    { id: genId('AUDIT'), action: 'APPROVE',         actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-004', targetName: 'Rina Kusuma',    detail: 'Akun Rina Kusuma disetujui',          createdAt: daysAgo(20) },
    { id: genId('AUDIT'), action: 'PASSWORD_CHANGE', actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-003', targetName: 'Budi Santoso',   detail: 'Password Budi Santoso direset',       createdAt: daysAgo(10) },
    { id: genId('AUDIT'), action: 'PROMOTE',         actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-002', targetName: 'Siti Rahayu',    detail: 'Siti Rahayu dipromosikan (dicoba)',   createdAt: daysAgo(5)  },
    { id: genId('AUDIT'), action: 'DEMOTE',          actorNip: 'NIP-001', actorName: 'Nabil Admin',   targetNip: 'NIP-002', targetName: 'Siti Rahayu',    detail: 'Siti Rahayu dikembalikan ke STAFF',   createdAt: daysAgo(4)  },
  ];

  for (const log of auditLogs) {
    await prisma.auditLog.create({ data: log });
  }
  console.log(`✅ ${auditLogs.length} Audit Log di-seed`);

  // ────────────────────────────────────────────────────────────────────────────
  // 7. QUICK RESPONSE (cek apakah ada tabel ini)
  // ────────────────────────────────────────────────────────────────────────────
  try {
    const qrData = [
      { id: genId('QR'), title: 'Salam Pembuka',    content: 'Halo! Terima kasih telah menghubungi layanan kami. Ada yang bisa kami bantu?' },
      { id: genId('QR'), title: 'Mohon Maaf',       content: 'Kami mohon maaf atas ketidaknyamanan yang Anda alami. Kami segera menindaklanjuti masalah ini.' },
      { id: genId('QR'), title: 'Tiket Ditutup',    content: 'Masalah Anda telah diselesaikan. Terima kasih atas kesabaran Anda. Jangan ragu menghubungi kami kembali 🙏' },
      { id: genId('QR'), title: 'Tunggu Sebentar',  content: 'Mohon tunggu sebentar, kami sedang memeriksa informasi untuk Anda...' },
      { id: genId('QR'), title: 'Eskalasi ke Tim',  content: 'Saya akan hubungkan Anda dengan tim yang lebih ahli untuk menangani masalah ini.' },
    ];
    for (const qr of qrData) {
      await prisma.quickResponse.create({ data: qr });
    }
    console.log(`✅ ${qrData.length} Quick Response di-seed`);
  } catch (e) {
    // QuickResponse mungkin belum ada di schema
    console.log('⏭️  Skip QuickResponse (tidak ada di schema atau sudah ada)');
  }

  console.log('\n🎉 Selesai! Semua data mockup berhasil di-seed.');
  console.log('\n📋 Akun login:');
  console.log('   Superadmin → username: nabil    | password: password123');
  console.log('   Staff      → username: siti     | password: password123');
  console.log('   Staff      → username: budi     | password: password123');
  console.log('   Staff      → username: rina     | password: password123');
}

main()
  .catch(e => { console.error('\n❌ Gagal:', e.message); process.exit(1); })
  .finally(() => prisma.$disconnect());
