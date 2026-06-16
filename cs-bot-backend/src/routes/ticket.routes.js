const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth.middleware');
const { getArchivedMedia } = require('../services/archive.service');

// GET /api/tickets/archive?search=&date=&status=&page=&limit=
router.get('/archive', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  const search = req.query.search || '';
  const date = req.query.date || '';
  const status = req.query.status || '';
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const skip = (page - 1) * limit;

  try {
    const whereClause = {
      status: 'CLOSED', // Secara default arsip hanya menampilkan tiket tertutup
    };

    if (search) {
      whereClause.OR = [
        { customer: { whatsappNumber: { contains: search } } },
        { customer: { name: { contains: search, mode: 'insensitive' } } }
      ];
    }
    
    if (date) {
      // Date filter (YYYY-MM-DD)
      const startDate = new Date(date);
      startDate.setHours(0, 0, 0, 0);
      const endDate = new Date(date);
      endDate.setHours(23, 59, 59, 999);
      whereClause.updatedAt = { gte: startDate, lte: endDate };
    }

    if (status) {
      whereClause.status = status;
    }

    const total = await prisma.ticket.count({ where: whereClause });
    const tickets = await prisma.ticket.findMany({
      where: whereClause,
      include: {
        customer: { select: { name: true, whatsappNumber: true } },
        admin:    { select: { name: true } }
      },
      orderBy: { updatedAt: 'desc' },
      skip,
      take: limit
    });
    
    return res.json({
      tickets,
      total,
      page,
      totalPages: Math.ceil(total / limit)
    });
  } catch (err) {
    console.error('[Tickets] Archive error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

// GET /api/tickets/archive/:id/messages
router.get('/archive/:id/messages', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const messages = await prisma.message.findMany({
      where: { ticketId: req.params.id },
      orderBy: { createdAt: 'asc' }
    });

    // Periksa apakah ada media yang diarsipkan
    for (let msg of messages) {
      if (!msg.mediaData && msg.mediaType === 'image' && msg.mediaAnalysis?.includes('[DIARSIPKAN]')) {
        const archived = await getArchivedMedia(msg.id);
        if (archived) {
          msg.mediaData = archived.media_data; // Pulihkan media data sementara untuk UI
        }
      }
    }

    return res.json(messages);
  } catch (err) {
    console.error('[Tickets] Archive messages error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
