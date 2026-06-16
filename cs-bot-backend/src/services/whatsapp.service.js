const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { findAiAnswer, findRelevantKnowledge } = require('./ai.service');
const { askAI } = require('./openrouter.service');

// New utilities (Refactored)
const { CLOSING_KEYWORDS, analyzeMessage } = require('../utils/whatsapp-analyzer.util');
const { isSpam, waitIfLocked, lockProcessing, unlockProcessing } = require('../utils/whatsapp-spam.util');
const { processIncomingMedia } = require('../utils/whatsapp-media.util');
const { STAFF_TIMEOUT_MS, startStaffTimer, cancelStaffTimer } = require('./whatsapp-timer.service');

const WELCOME_MSG = `Halo! 👋 Selamat datang di Layanan Pelanggan kami.

Silakan pilih topik yang ingin Anda tanyakan:
1️⃣ Kunjungan / Informasi
2️⃣ Keluhan / Gangguan
3️⃣ Hubungi Kami Langsung

_Balas dengan angka 1, 2, atau 3._`;

const CATEGORY_MAP = {
  '1': 'VISIT',
  '2': 'KELUHAN',
  '3': 'HUBUNGI_LANGSUNG'
};

const ESCALATION_MSG = `Maaf, kami tidak dapat memproses pertanyaan Anda secara otomatis. 🙏\n\nPertanyaan Anda telah diteruskan ke *Admin* kami. Mohon tunggu sebentar, admin kami akan segera membantu Anda.`;

const WAITING_STAFF_MSG = `Oke, biar kami sambungkan ke staff kami ya kak! Mohon *tunggu sebentar* 🙏

⏳ Jika dalam *10 menit* belum ada respons, Anda bisa langsung menghubungi kami melalui saluran lain yang tersedia.`;

const CONTACT_INFO_MSG = `Berikut saluran resmi kami untuk Anda:

📞 *Call Center: Hubungi nomor layanan kami*
   (Jam operasional: Senin - Jumat 08.00 - 16.00)

🌐 *Website Resmi*
   Kunjungi website kami untuk informasi lebih lanjut

Masih butuh bantuan dari staff kami?
Balas *YA* untuk terhubung langsung dengan petugas.`;

const FAREWELL_MSG = `Sama-sama ya kak! 😊 Senang bisa bantu. Kalau ada pertanyaan lain, ketik *Halo* kapan saja ya — kami selalu siap. 🙏`;

const TIMEOUT_CLOSE_MSG = `Mohon maaf atas ketidaknyamanannya. 🙏

Kami belum bisa merespons pertanyaan Anda saat ini karena keterbatasan ketersediaan staff.

Untuk mendapatkan bantuan lebih lanjut, silakan hubungi kami melalui saluran resmi yang tersedia di jam operasional.

Ketik *Halo* kapan saja untuk memulai percakapan baru.
Terima kasih telah menghubungi Layanan Pelanggan kami. 🙏`;

let waClient = null;
let reconnectAttempts = 0;
const MAX_RECONNECT = 5;

/** Simpan pesan ke database */
async function saveMessage(prisma, ticketId, text, sender, media = null) {
  const data = { ticketId, text, sender };
  if (media) {
    data.mediaData = media.base64;
    data.mediaType = media.mimeType;
    data.mediaAnalysis = media.analysis;
  }
  return prisma.message.create({ data });
}

/** Emit event new_message ke spesifik room */
function emitNewMessage(io, ticketId, message) {
  io.to(`ticket-${ticketId}`).emit('new_message', { ticketId, message });
  io.emit('chat_list_updated', { ticketId, sender: message.sender });
}

/** Kirim pesan balasan via WhatsApp dan simpan ke DB */
async function sendReply(msg, text, prisma, ticketId, io) {
  try {
    try {
      const chat = await msg.getChat();
      await chat.sendStateTyping();
      await new Promise(r => setTimeout(r, 800));
    } catch (_) { }

    await msg.reply(text);
    const botMsg = await prisma.message.create({
      data: { ticketId, text, sender: 'BOT' }
    });
    emitNewMessage(io, ticketId, botMsg);
  } catch (err) {
    console.error('[WhatsApp] Gagal mengirim pesan:', err.message);
  }
}

/** Kirim pesan WhatsApp dari admin ke customer */
async function sendMessageToCustomer(waNumber, text) {
  if (!waClient) throw new Error('WhatsApp client belum siap');
  
  let chatId = waNumber;
  if (!chatId.includes('@')) {
    chatId = `${chatId.replace(/[^0-9]/g, '')}@c.us`;
  }
  
  try {
    const chat = await waClient.getChatById(chatId);
    await chat.sendMessage(text);
  } catch (err) {
    await waClient.sendMessage(chatId, text);
  }
}

/** Eskalasi tiket ke ESCALATED dan notify admin */
async function escalateTicket(ticket, prisma, io) {
  if (ticket.status === 'ESCALATED') return;
  await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'ESCALATED' } });
  io.emit('new_escalation', { whatsappNumber: ticket.customerWa, ticketId: ticket.id });
}

/** Callback saat timeout menunggu staff habis */
async function handleStaffTimeout(ticketId, prisma, io) {
  try {
    const currentTicket = await prisma.ticket.findUnique({ where: { id: ticketId } });
    if (!currentTicket || currentTicket.status !== 'WAITING_STAFF') return;

    console.log(`[WaitingStaff] ⌛ Timeout! Tiket ${ticketId} — auto-close sekarang.`);
    await sendMessageToCustomer(currentTicket.customerWa, TIMEOUT_CLOSE_MSG);
    
    const closingMsg = await prisma.message.create({
      data: { ticketId, text: TIMEOUT_CLOSE_MSG, sender: 'BOT' }
    });
    
    await prisma.ticket.update({ where: { id: ticketId }, data: { status: 'CLOSED' } });
    
    io.to(`ticket-${ticketId}`).emit('new_message', { ticketId, message: closingMsg });
    io.emit('ticket_auto_closed', {
      ticketId, waNumber: currentTicket.customerWa, reason: 'STAFF_TIMEOUT', timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('[WaitingStaff] Error saat auto-close:', err.message);
  }
}

/** Alihkan tiket ke mode WAITING_STAFF */
async function waitForStaff(ticket, msg, prisma, io, customer) {
  if (ticket.status === 'WAITING_STAFF') return;

  await sendReply(msg, WAITING_STAFF_MSG, prisma, ticket.id, io);
  await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'WAITING_STAFF' } });

  io.emit('staff_needed', {
    ticketId: ticket.id,
    waNumber: ticket.customerWa,
    customerName: customer?.name || ticket.customerWa,
    preview: msg.body?.substring(0, 120) || '[media]',
    timestamp: new Date().toISOString(),
    timeoutAt: new Date(Date.now() + STAFF_TIMEOUT_MS).toISOString()
  });

  startStaffTimer(ticket.id, STAFF_TIMEOUT_MS, async (tid) => {
    await handleStaffTimeout(tid, prisma, io);
  });
}

/**
 * Handler utama pesan masuk dari WhatsApp
 */
async function handleIncomingMessage(msg, io, prisma) {
  if (msg.from.includes('@g.us') || msg.from === 'status@broadcast' || msg.fromMe) return;

  let waNumber;
  try {
    const contact = await msg.getContact();
    waNumber = contact.id?.user || msg.from.replace(/@.*$/, '');
  } catch (contactErr) {
    waNumber = msg.from.replace(/@.*$/, '');
  }

  let msgText = msg.body.trim();
  let mediaResult = null;

  if (msg.hasMedia) {
    const processed = await processIncomingMedia(msg);
    msgText = processed.msgText;
    mediaResult = processed.mediaResult;
  }

  if (!msgText) return;
  if (msgText.length > 1000) {
    msgText = msgText.substring(0, 1000);
  }

  if (isSpam(waNumber)) {
    console.log(`⚠️ [AntiSpam] ${waNumber} spam — diabaikan`);
    return;
  }

  await waitIfLocked(waNumber);
  lockProcessing(waNumber);

  try {
    let customer = await prisma.customer.findUnique({ where: { whatsappNumber: waNumber } });
    if (!customer) {
      customer = await prisma.customer.create({
        data: { whatsappNumber: waNumber, name: msg._data?.notifyName || null }
      });
    }

    let ticket = await prisma.ticket.findFirst({
      where: { customerWa: waNumber, status: { in: ['OPEN', 'ESCALATED', 'WAITING_STAFF'] } },
      orderBy: { createdAt: 'desc' }
    });

    if (!ticket) {
      ticket = await prisma.ticket.create({
        data: { customerWa: waNumber, status: 'OPEN', handler: 'AI', category: 'UNCATEGORIZED' }
      });
      await saveMessage(prisma, ticket.id, msgText, 'CUSTOMER', mediaResult);

      const GREETING_WORDS = ['halo', 'hai', 'hi', 'hello', 'pagi', 'siang', 'sore', 'malam', 'selamat', 'assalamu', 'permisi', 'punten', 'min', 'bang', 'kak', 'bos', 'mas', 'mbak'];
      const isGreeting = GREETING_WORDS.some(g => msgText.toLowerCase().includes(g));

      let welcomeReply = WELCOME_MSG;
      if (isGreeting) {
        const hour = new Date().getUTCHours() + 7;
        const greetWord = hour < 11 ? 'pagi' : hour < 15 ? 'siang' : hour < 18 ? 'sore' : 'malam';
        welcomeReply = `Selamat ${greetWord} juga! 😊 Selamat datang di Layanan Pelanggan kami.\n\nAda yang bisa kami bantu hari ini? Silakan pilih topik:\n1️⃣ Kunjungan / Informasi\n2️⃣ Keluhan / Gangguan\n3️⃣ Hubungi Kami Langsung\n\n_Balas dengan angka 1, 2, atau 3._`;
      }

      await sendReply(msg, welcomeReply, prisma, ticket.id, io);
      return;
    }

    const savedMsg = await saveMessage(prisma, ticket.id, msgText, 'CUSTOMER', mediaResult);
    emitNewMessage(io, ticket.id, savedMsg);

    if (!msg.hasMedia && msgText.length > 3) {
      const analysis = analyzeMessage(msgText);
      if (analysis.isRage) {
        io.emit('rage_alert', { ticketId: ticket.id, waNumber, customerName: customer.name || waNumber, triggerWords: analysis.rageWords, preview: msgText.substring(0, 100), timestamp: new Date().toISOString() });
      }
      if (analysis.isTechnical) {
        io.emit('technical_alert', { ticketId: ticket.id, waNumber, customerName: customer.name || waNumber, triggerWords: analysis.techWords, preview: msgText.substring(0, 100), timestamp: new Date().toISOString() });
      }
    }

    if (!msg.hasMedia && msgText.length > 1 && ticket.status === 'OPEN' && ticket.handler === 'AI') {
      const lowerMsg = msgText.toLowerCase();
      const isClosing = CLOSING_KEYWORDS.some(kw => lowerMsg.includes(kw));
      const hasQuestion = lowerMsg.includes('?') || lowerMsg.includes('tapi') || lowerMsg.includes('apakah');

      if (isClosing && !hasQuestion && ticket.category !== 'UNCATEGORIZED') {
        cancelStaffTimer(ticket.id);
        await sendReply(msg, FAREWELL_MSG, prisma, ticket.id, io);
        await prisma.ticket.update({ where: { id: ticket.id }, data: { status: 'CLOSED' } });
        io.emit('ticket_auto_closed', { ticketId: ticket.id, waNumber, reason: 'CUSTOMER_SATISFIED', timestamp: new Date().toISOString() });
        return;
      }
    }

    if (ticket.status === 'WAITING_STAFF') {
      await sendReply(msg, `⏳ Pertanyaan Anda sedang menunggu respons dari staff kami.\n\nMohon bersabar, kami akan segera menghubungi Anda.`, prisma, ticket.id, io);
      return;
    }
    if (ticket.handler === 'HUMAN') return;

    if (ticket.category === 'UNCATEGORIZED') {
      const category = CATEGORY_MAP[msgText];
      if (category) {
        await prisma.ticket.update({ where: { id: ticket.id }, data: { category } });
        if (category === 'HUBUNGI_LANGSUNG') {
          await sendReply(msg, CONTACT_INFO_MSG, prisma, ticket.id, io);
        } else {
          const categoryAck = { 'VISIT': 'Siap kak! 😊 Mau tanya apa? Langsung ceritakan saja, kami akan bantu.', 'KELUHAN': 'Oke, kami siap bantu ya kak! 🙏 Ceritakan keluhannya, kami akan usahakan selesaikan.' };
          await sendReply(msg, categoryAck[category] || 'Oke kak! Silakan sampaikan pertanyaan Anda. 🙏', prisma, ticket.id, io);
        }
      } else {
        await sendReply(msg, `Hmm, kami belum mengenali pilihan itu. 😊 Silakan balas dengan angka:\n1️⃣ Kunjungan / Informasi\n2️⃣ Keluhan / Gangguan\n3️⃣ Hubungi Kami Langsung`, prisma, ticket.id, io);
      }
      return;
    }

    if (ticket.category === 'HUBUNGI_LANGSUNG') {
      if (msgText.trim().toUpperCase() === 'YA') {
        await waitForStaff(ticket, msg, prisma, io, customer);
      } else {
        await sendReply(msg, `Balas *YA* jika ingin terhubung dengan staff kami, atau hubungi langsung melalui saluran resmi yang tersedia. 🙏`, prisma, ticket.id, io);
      }
      return;
    }

    if (msgText.toUpperCase() === 'ADMIN') {
      await escalateTicket(ticket, prisma, io);
      await sendReply(msg, ESCALATION_MSG, prisma, ticket.id, io);
      return;
    }

    try {
      const history = await prisma.message.findMany({ where: { ticketId: ticket.id }, orderBy: { createdAt: 'desc' }, take: 5 });
      history.reverse();
      const knowledgeContext = await findRelevantKnowledge(msgText, prisma);
      const aiReply = await askAI(msgText, history, knowledgeContext);

      if (aiReply) {
        if (aiReply.trim() === '[BUTUH_STAFF]') {
          await waitForStaff(ticket, msg, prisma, io, customer);
        } else {
          await sendReply(msg, aiReply, prisma, ticket.id, io);
        }
      } else {
        const answer = await findAiAnswer(msgText, prisma);
        if (answer) {
          await sendReply(msg, answer, prisma, ticket.id, io);
        } else {
          await waitForStaff(ticket, msg, prisma, io, customer);
        }
      }
    } catch (aiErr) {
      console.error('[WhatsApp] AI processing error:', aiErr);
      await waitForStaff(ticket, msg, prisma, io, customer);
    }
  } catch (error) {
    console.error('[WhatsApp] Handler error:', error);
  } finally {
    unlockProcessing(waNumber);
  }
}

/**
 * Inisialisasi WhatsApp Client
 */
async function initWhatsApp(io, prisma) {
  waClient = new Client({
    authStrategy: new LocalAuth({ dataPath: process.env.WA_SESSION_PATH || './.wwebjs_auth' }),
    puppeteer: {
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage', '--disable-gpu']
    }
  });

  waClient.on('qr', (qr) => {
    qrcode.generate(qr, { small: true });
    io.emit('wa_qr', { qr });
  });

  waClient.on('ready', async () => {
    console.log('✅ [WhatsApp] Client siap dan terhubung!');
    reconnectAttempts = 0;
    io.emit('wa_ready', { message: 'WhatsApp terhubung' });

    try {
      const waitingTickets = await prisma.ticket.findMany({ where: { status: 'WAITING_STAFF' } });
      const now = Date.now();
      for (const t of waitingTickets) {
        const timePassed = now - new Date(t.updatedAt).getTime();
        const timeLeft = Math.max(0, STAFF_TIMEOUT_MS - timePassed);
        startStaffTimer(t.id, timeLeft, async (tid) => {
          await handleStaffTimeout(tid, prisma, io);
        });
      }
    } catch (e) {
      console.error('❌ [WhatsApp] Gagal memulihkan timer auto-close:', e.message);
    }
  });

  waClient.on('disconnected', (reason) => {
    console.log('🔴 [WhatsApp] Terputus:', reason);
    io.emit('wa_disconnected', { reason });
    waClient = null;

    if (reconnectAttempts >= MAX_RECONNECT) return;
    reconnectAttempts++;
    const delay = 30000 * reconnectAttempts;
    setTimeout(async () => {
      try { await initWhatsApp(io, prisma); } catch (err) {}
    }, delay);
  });

  waClient.on('message', async (msg) => {
    await handleIncomingMessage(msg, io, prisma);
  });

  try {
    await waClient.initialize();
  } catch (err) {
    console.error('❌ [WhatsApp] Gagal menginisialisasi:', err.message);
    waClient = null;
  }
}

/** Cek status koneksi WhatsApp — untuk diagnostik */
async function getWhatsAppStatus() {
  if (!waClient) return { connected: false, state: 'NO_CLIENT', info: null };
  try {
    const state = await waClient.getState();
    const info = waClient.info || null;
    return { connected: state === 'CONNECTED', state, info };
  } catch (err) {
    return { connected: false, state: 'ERROR', error: err.message };
  }
}

module.exports = { initWhatsApp, sendMessageToCustomer, cancelStaffTimer, getWhatsAppStatus };
