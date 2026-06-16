const router = require('express').Router();
const { authMiddleware, messageLimiter } = require('../middleware/auth.middleware');
const { sendMessageToCustomer, cancelStaffTimer } = require('../services/whatsapp.service');

/** Mapping status DB → status display untuk frontend */
function mapDisplayStatus(ticket) {
  if (ticket.status === 'WAITING_STAFF') return 'MENUNGGU STAFF';
  if (ticket.status === 'ESCALATED')     return 'PERLU ADMIN';
  if (ticket.handler === 'HUMAN')        return 'DIAMBIL ALIH';
  return ticket.category || 'DIBALAS AI';
}

// GET /api/chats — daftar semua tiket aktif
router.get('/', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const tickets = await prisma.ticket.findMany({
      where: { status: { in: ['OPEN', 'ESCALATED', 'WAITING_STAFF'] } },
      include: {
        customer: true,
        admin: { select: { nomorPegawai: true, name: true } },
        messages: {
          orderBy: { createdAt: 'desc' },
          take: 1,
          // Lazy Loading: JANGAN ambil mediaData di daftar chat (hemat bandwidth)
          select: { id: true, text: true, sender: true, mediaType: true, createdAt: true }
        }
      },
      orderBy: { updatedAt: 'desc' }
    });

    const result = tickets.map(t => ({
      id:        t.id,
      customer:  t.customer.name || t.customer.whatsappNumber,
      pesan:     t.messages[0]?.text || '',
      status:    mapDisplayStatus(t),
      category:  t.category,
      handler:   t.handler,
      adminNip:  t.adminNip,
      adminName: t.admin?.name || null,
      createdAt: t.createdAt,
      updatedAt: t.updatedAt
    }));

    return res.json(result);
  } catch (err) {
    console.error('[Chats] GET / error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/chats/:id/messages — detail pesan (dengan paginasi 50 pesan terakhir)
router.get('/:id/messages', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  const cursor = req.query.cursor; // Opsional: ID pesan tertua yang sudah diload
  const limit = 50;

  try {
    const query = {
      where: { ticketId: req.params.id },
      orderBy: { createdAt: 'desc' }, // Ambil yang paling baru dulu
      take: limit,
    };

    if (cursor) {
      query.cursor = { id: cursor };
      query.skip = 1; // Lewati cursor itu sendiri
    }

    const messages = await prisma.message.findMany(query);
    
    // Balik urutannya agar di frontend yang paling atas adalah yang terlama dari batch ini
    messages.reverse();

    // Cek apakah masih ada pesan sebelumnya
    let hasMore = false;
    let nextCursor = null;

    if (messages.length === limit) {
      // Kita perlu cek apakah ada pesan lebih lama dari message paling pertama di list
      const oldestLoaded = messages[0];
      const countOlder = await prisma.message.count({
        where: {
          ticketId: req.params.id,
          createdAt: { lt: oldestLoaded.createdAt }
        }
      });
      hasMore = countOlder > 0;
      if (hasMore) {
        nextCursor = oldestLoaded.id;
      }
    }

    return res.json({
      messages,
      hasMore,
      nextCursor
    });
  } catch (err) {
    console.error('[Chats] Messages fetch error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

// PUT /api/chats/:id/takeover — admin ambil alih tiket
router.put('/:id/takeover', authMiddleware, async (req, res) => {
  const prisma  = req.prisma;
  const io      = req.io;
  const adminId = req.user.nomorPegawai;

  try {
    const existingTicket = await prisma.ticket.findUnique({ where: { id: req.params.id } });
    if (!existingTicket) return res.status(404).json({ error: 'Tiket tidak ditemukan.' });

    // Cek IDOR: Jangan izinkan ambil alih jika tiket sudah dipegang orang lain
    if (existingTicket.adminNip && existingTicket.adminNip !== adminId && req.user.role !== 'SUPERADMIN') {
      return res.status(403).json({ error: 'Tiket ini sedang ditangani oleh admin lain.' });
    }

    const ticket = await prisma.ticket.update({
      where: { id: req.params.id },
      data:  { handler: 'HUMAN', status: 'OPEN', adminNip: adminId },
      include: { admin: { select: { name: true } } }
    });

    // Batalkan timer WAITING_STAFF jika ada (staff sudah merespons)
    cancelStaffTimer(ticket.id);

    io.emit('chat_updated', {
      ticketId:  ticket.id,
      status:    'DIAMBIL ALIH',
      adminNip:  adminId,
      adminName: ticket.admin?.name || null
    });
    return res.json({ success: true, ticket });
  } catch (err) {
    console.error('[Chats] Takeover error:', err);
    return res.status(500).json({ error: 'Gagal mengambil alih chat.' });
  }
});

// POST /api/chats/:id/send — admin kirim pesan ke customer
router.post('/:id/send', authMiddleware, messageLimiter, async (req, res) => {
  const prisma = req.prisma;
  const io     = req.io;
  const { text } = req.body;

  if (!text) return res.status(400).json({ error: 'Pesan tidak boleh kosong.' });

  try {
    const ticket = await prisma.ticket.findUnique({
      where:   { id: req.params.id },
      include: { customer: true }
    });

    if (!ticket) return res.status(404).json({ error: 'Tiket tidak ditemukan.' });

    // Cek IDOR: Jangan izinkan admin A membalas tiket yang dipegang admin B
    if (ticket.adminNip && ticket.adminNip !== req.user.nomorPegawai && req.user.role !== 'SUPERADMIN') {
      return res.status(403).json({ error: 'Akses ditolak: Tiket ini sedang ditangani oleh admin lain.' });
    }


    // 1. Simpan ke database DULU (agar pesan tidak hilang)
    const message = await prisma.message.create({
      data: { ticketId: ticket.id, text, sender: 'ADMIN' }
    });

    // 2. Emit pesan ke room spesifik tiket (menghemat bandwidth)
    io.to(`ticket-${ticket.id}`).emit('new_message', { ticketId: ticket.id, message });
    
    // 3. Emit trigger ringan secara global agar Monitor Dashboard me-refresh daftar tiket
    io.emit('chat_list_updated', { ticketId: ticket.id, sender: 'ADMIN' });

    // 3. Kirim ke WhatsApp customer (jika client terkoneksi)
    let waStatus = 'sent';
    let waError = null;
    try {
      await sendMessageToCustomer(ticket.customer.whatsappNumber, text);
      console.log(`[Chat] ✅ Pesan terkirim ke WA ${ticket.customer.whatsappNumber}`);
    } catch (waErr) {
      waStatus = 'offline';
      waError = waErr.message;
      console.warn(`[Chat] ⚠️ WhatsApp gagal kirim: ${waErr.message}`);
      console.warn(`[Chat] 📋 Stack:`, waErr.stack);
    }

    return res.json({ success: true, message, waStatus, waError });
  } catch (err) {
    console.error('[Chats] Send error:', err);
    return res.status(500).json({ error: 'Gagal mengirim pesan.' });
  }
});

// PUT /api/chats/:id/close — staff tutup tiket secara manual
router.put('/:id/close', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  const io     = req.io;

  try {
    const ticket = await prisma.ticket.findUnique({
      where:   { id: req.params.id },
      include: { customer: true }
    });

    if (!ticket) return res.status(404).json({ error: 'Tiket tidak ditemukan.' });
    if (ticket.status === 'CLOSED') return res.status(400).json({ error: 'Tiket sudah ditutup.' });

    // Cek IDOR: Jangan izinkan admin A menutup tiket yang dipegang admin B
    if (ticket.adminNip && ticket.adminNip !== req.user.nomorPegawai && req.user.role !== 'SUPERADMIN') {
      return res.status(403).json({ error: 'Akses ditolak: Tiket ini sedang ditangani oleh admin lain.' });
    }

    const FAREWELL = `Terima kasih telah menghubungi Layanan Pelanggan kami! 🙏\n\nSenang bisa membantu Anda. Semoga masalah Anda segera terselesaikan.\n\nJika ada pertanyaan lain, ketik *Halo* kapan saja untuk memulai percakapan baru. 😊\n\nSalam hangat,\n*Tim CS-Bot*`;

    // Batalkan timer jika ada
    cancelStaffTimer(ticket.id);

    // Simpan pesan pamit ke DB
    const closingMsg = await prisma.message.create({
      data: { ticketId: ticket.id, text: FAREWELL, sender: 'BOT' }
    });

    // Tutup tiket
    await prisma.ticket.update({
      where: { id: ticket.id },
      data:  { status: 'CLOSED' }
    });

    // Kirim pesan pamit ke WhatsApp customer
    try {
      await sendMessageToCustomer(ticket.customer.whatsappNumber, FAREWELL);
    } catch (waErr) {
      console.warn('[Close] WA gagal kirim pesan pamit:', waErr.message);
    }

    // Notify dashboard
    io.to(`ticket-${ticket.id}`).emit('new_message', { ticketId: ticket.id, message: closingMsg });
    io.emit('ticket_auto_closed', {
      ticketId:  ticket.id,
      waNumber:  ticket.customer.whatsappNumber,
      reason:    'STAFF_CLOSED',
      timestamp: new Date().toISOString()
    });

    console.log(`[Close] ✅ Tiket ${ticket.id} ditutup oleh staff ${req.user.nomorPegawai}`);
    return res.json({ success: true });
  } catch (err) {
    console.error('[Chats] Close error:', err);
    return res.status(500).json({ error: 'Gagal menutup tiket.' });
  }
});

module.exports = router;
