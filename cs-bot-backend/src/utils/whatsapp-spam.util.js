// Gembok (Lock) In-Memory untuk mencegah Race Condition (Double Ticket)
const processingLocks = new Set();

// P-2: Anti-Spam per nomor WhatsApp
const spamTracker = new Map();
const SPAM_LIMIT = 5;
const SPAM_WINDOW = 10000; // 10 detik

// 🛡️ Anti Memory Leak: Bersihkan spamTracker setiap 5 menit
// Hapus entri yang sudah melewati SPAM_WINDOW agar Map tidak membengkak
setInterval(() => {
  const now = Date.now();
  let cleaned = 0;
  for (const [key, value] of spamTracker.entries()) {
    if (now - value.firstMsgTime > SPAM_WINDOW * 6) { // 60 detik grace period
      spamTracker.delete(key);
      cleaned++;
    }
  }
  if (cleaned > 0) console.log(`🧹 [AntiSpam] Cleanup: ${cleaned} entri dihapus. Sisa: ${spamTracker.size}`);
}, 5 * 60 * 1000); // Setiap 5 menit

/**
 * Cek apakah nomor melakukan spam.
 * @param {string} waNumber Nomor WhatsApp
 * @returns {boolean} true jika terdeteksi spam
 */
function isSpam(waNumber) {
  const now = Date.now();
  const tracker = spamTracker.get(waNumber);
  
  if (tracker && (now - tracker.firstMsgTime < SPAM_WINDOW)) {
    tracker.count++;
    if (tracker.count > SPAM_LIMIT) {
      return true;
    }
  } else {
    spamTracker.set(waNumber, { count: 1, firstMsgTime: now });
  }
  return false;
}

/**
 * Tunggu jika lock aktif (mencegah double ticket)
 * @param {string} waNumber 
 */
async function waitIfLocked(waNumber) {
  if (processingLocks.has(waNumber)) {
    await new Promise(res => setTimeout(res, 1500));
  }
}

/**
 * Kunci pemrosesan nomor
 * @param {string} waNumber 
 */
function lockProcessing(waNumber) {
  processingLocks.add(waNumber);
}

/**
 * Buka kunci pemrosesan nomor
 * @param {string} waNumber 
 */
function unlockProcessing(waNumber) {
  processingLocks.delete(waNumber);
}

module.exports = {
  isSpam,
  waitIfLocked,
  lockProcessing,
  unlockProcessing
};
