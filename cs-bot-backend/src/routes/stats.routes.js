const router = require('express').Router();
const { authMiddleware } = require('../middleware/auth.middleware');

/**
 * GET /api/stats/advanced-traffic?filter=jam|hari|minggu|bulan|tahun|custom
 * Response: { "Label": { visit, keluhan, lainnya, total }, ... }
 */
router.get('/advanced-traffic', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  const { filter, startDate, endDate } = req.query;

  try {
    let from, to, groupFormat;
    const now = new Date();

    switch (filter) {
      case 'jam':
        from = new Date(now.getTime() - 60 * 60 * 1000);
        to   = now;
        groupFormat = 'minute';
        break;
      case 'hari':
        from = new Date(now);
        from.setHours(0, 0, 0, 0);
        to   = new Date();
        groupFormat = 'hour';
        break;
      case 'bulan':
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        to   = new Date();
        groupFormat = 'day';
        break;
      case 'tahun':
        from = new Date(now.getFullYear(), 0, 1);
        to   = new Date();
        groupFormat = 'month';
        break;
      case 'custom':
        from = startDate ? new Date(startDate) : new Date(now.getFullYear(), now.getMonth(), 1);
        to   = endDate   ? new Date(new Date(endDate).setHours(23, 59, 59)) : new Date();
        groupFormat = 'day';
        break;
      default: // minggu
        from = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        to   = new Date();
        groupFormat = 'day';
    }

    const tickets = await prisma.ticket.findMany({
      where: { createdAt: { gte: from, lte: to } },
      select: { createdAt: true, category: true }
    });

    // Grouping berdasarkan label waktu
    const grouped = {};

    tickets.forEach(t => {
      const d = new Date(t.createdAt);
      let label;

      if (groupFormat === 'minute') {
        label = d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
      } else if (groupFormat === 'hour') {
        label = `${String(d.getHours()).padStart(2, '0')}:00`;
      } else if (groupFormat === 'day') {
        label = d.toLocaleDateString('id-ID', { day: '2-digit', month: 'short' });
      } else {
        label = d.toLocaleDateString('id-ID', { month: 'long' });
      }

      if (!grouped[label]) grouped[label] = { visit: 0, keluhan: 0, lainnya: 0, total: 0 };

      const cat = (t.category || '').toUpperCase();
      if (cat === 'VISIT')         grouped[label].visit++;
      else if (cat === 'KELUHAN')  grouped[label].keluhan++;
      else                         grouped[label].lainnya++;
      grouped[label].total++;
    });

    return res.json(grouped);
  } catch (err) {
    console.error('[Stats] Traffic error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

/**
 * GET /api/stats/agent-performance
 * Response: [{ adminId, nomorPegawai, name, role, totalHandled }]
 */
router.get('/agent-performance', authMiddleware, async (req, res) => {
  const prisma = req.prisma;
  try {
    const admins = await prisma.admin.findMany({
      where: { isRegistered: true },
      include: {
        tickets: { select: { id: true } }
      }
    });

    const result = admins
      .map(a => ({
        adminId:      a.nomorPegawai,
        nomorPegawai: a.nomorPegawai,
        name:         a.name,
        role:         a.role,
        totalHandled: a.tickets.length
      }))
      .sort((a, b) => b.totalHandled - a.totalHandled);

    return res.json(result);
  } catch (err) {
    console.error('[Stats] Performance error:', err);
    return res.status(500).json({ error: 'Server error.' });
  }
});

module.exports = router;
