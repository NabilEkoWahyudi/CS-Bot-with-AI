const staffPendingTimers = new Map();
const STAFF_TIMEOUT_MS = 10 * 60 * 1000; // 10 menit

/**
 * Mulai countdown timeout (10 menit) untuk tiket WAITING_STAFF.
 * Jika staff tidak merespons, fungsi callback onTimeout akan dipanggil.
 * @param {string} ticketId ID Tiket
 * @param {number} timeLeft Sisa waktu (default 10 menit)
 * @param {Function} onTimeout Callback yang dipanggil saat timeout terjadi
 */
function startStaffTimer(ticketId, timeLeft = STAFF_TIMEOUT_MS, onTimeout) {
  // Hindari duplicate timer
  if (staffPendingTimers.has(ticketId)) return;

  const timer = setTimeout(async () => {
    staffPendingTimers.delete(ticketId);
    if (onTimeout) {
      await onTimeout(ticketId);
    }
  }, timeLeft);

  staffPendingTimers.set(ticketId, timer);
}

/**
 * Batalkan timer WAITING_STAFF jika staff merespons sebelum waktu habis.
 * @param {string} ticketId ID Tiket
 */
function cancelStaffTimer(ticketId) {
  const timer = staffPendingTimers.get(ticketId);
  if (timer) {
    clearTimeout(timer);
    staffPendingTimers.delete(ticketId);
    console.log(`[WaitingStaff] ✅ Timer untuk tiket ${ticketId} dibatalkan — staff merespons.`);
  }
}

/**
 * Dapatkan daftar semua timer yang sedang aktif
 * @returns {Array<string>} Array ticketId
 */
function getActiveTimers() {
  return Array.from(staffPendingTimers.keys());
}

module.exports = {
  STAFF_TIMEOUT_MS,
  startStaffTimer,
  cancelStaffTimer,
  getActiveTimers
};
