<template>
  <div class="space-y-6 animate-fade-in">

    <!-- Header -->
    <section class="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-bold text-slate-800 tracking-tight">Pusat Pengumuman & Broadcast</h1>
          <p class="text-slate-400 text-sm mt-1">Buat pengumuman sekali — otomatis dikirim ke semua user <span class="font-bold text-[#008996]">DAN</span> dijadikan pengetahuan AI.</p>
        </div>
        <!-- Status broadcast berjalan -->
        <div v-if="isBroadcasting" class="flex items-center gap-3 bg-amber-50 border border-amber-200 px-5 py-3 rounded-2xl">
          <span class="h-3 w-3 rounded-full bg-amber-400 animate-pulse"></span>
          <div>
            <p class="text-xs font-bold text-amber-700 uppercase">Broadcast Berjalan</p>
            <p class="text-[10px] text-amber-600">{{ broadcastProgress.current }}/{{ broadcastProgress.totalTarget }} terkirim</p>
          </div>
        </div>
      </div>
    </section>

    <!-- 2 kolom utama -->
    <div class="grid grid-cols-1 lg:grid-cols-5 gap-6">

      <!-- KOLOM KIRI: Form Buat Pengumuman (3/5 lebar) -->
      <div class="lg:col-span-3 space-y-6">

        <!-- Form Input -->
        <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div class="p-6 border-b border-slate-100 bg-slate-50/50">
            <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Buat Pengumuman / Promo Baru</h3>
          </div>
          <div class="p-6">
            <form @submit.prevent="addKnowledge" class="space-y-5">
              <!-- Kata Kunci -->
              <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">
                  Kata Kunci Topik <span class="text-slate-300">(dipakai AI untuk mencocokkan pertanyaan pelanggan)</span>
                </label>
                <input
                  v-model="form.question"
                  type="text"
                  placeholder="Hari Libur Nasional"
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#008996]/50 text-slate-600"
                  required
                />
              </div>

              <!-- Isi Pengumuman -->
              <div>
                <label class="block text-[10px] font-bold text-slate-400 uppercase tracking-wide mb-2">
                  Isi Pengumuman / Jawaban AI
                </label>
                <textarea
                  v-model="form.answer"
                  rows="5"
                  placeholder="Hubungi kami langsung atau kunjungi kantor kami untuk informasi lebih lanjut."
                  class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-[#008996]/50 text-slate-600 resize-none"
                  required
                ></textarea>
                <p class="text-[10px] text-slate-400 mt-1.5">{{ form.answer.length }}/1000 karakter</p>
              </div>

              <!-- Preview Penerima -->
              <div v-if="recipientCount > 0" class="flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-xl px-4 py-3">
                <svg class="w-4 h-4 text-blue-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"></path></svg>
                <p class="text-xs text-blue-700">Akan dikirim ke <span class="font-bold">{{ recipientCount }} user</span> yang sudah pernah chat</p>
              </div>

              <!-- Tombol Aksi -->
              <div class="flex gap-3 justify-end pt-2">
                <button
                  type="button"
                  @click="addKnowledgeOnly"
                  class="bg-slate-100 hover:bg-slate-200 text-slate-700 px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide transition-all"
                >
                  Simpan ke AI Saja
                </button>
                <button
                  type="submit"
                  :disabled="isBroadcasting"
                  class="bg-[#008996] hover:bg-[#00707a] disabled:opacity-50 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wide transition-all shadow-sm flex items-center gap-2"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
                  Simpan & Broadcast
                </button>
              </div>
            </form>
          </div>
        </section>

        <!-- Progress Bar Broadcast -->
        <section v-if="isBroadcasting" class="bg-amber-50 border border-amber-200 rounded-3xl p-6">
          <div class="flex justify-between items-center mb-3">
            <p class="text-xs font-bold text-amber-700 uppercase tracking-wide">⏳ Mengirim Broadcast...</p>
            <p class="text-xs font-bold text-amber-600">{{ broadcastProgress.current }}/{{ broadcastProgress.totalTarget }}</p>
          </div>
          <div class="w-full bg-amber-200 rounded-full h-2.5">
            <div
              class="bg-amber-500 h-2.5 rounded-full transition-all duration-500"
              :style="{ width: broadcastProgress.totalTarget > 0 ? (broadcastProgress.current / broadcastProgress.totalTarget * 100) + '%' : '0%' }"
            ></div>
          </div>
          <div class="flex gap-4 mt-3 text-[10px] text-amber-700">
            <span>Terkirim: {{ broadcastProgress.totalSent }}</span>
            <span>Gagal: {{ broadcastProgress.totalFailed }}</span>
            <span>Terakhir: {{ broadcastProgress.lastNumber }}</span>
          </div>
        </section>

        <!-- Riwayat Broadcast -->
        <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div class="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
            <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Riwayat Broadcast</h3>
            <button @click="fetchHistory" class="text-[10px] text-[#008996] font-bold uppercase hover:underline">Refresh</button>
          </div>
          <div class="divide-y divide-slate-50">
            <div v-if="broadcastHistory.length === 0" class="p-8 text-center text-slate-400 text-xs font-bold uppercase">
              Belum ada riwayat broadcast
            </div>
            <div v-for="b in broadcastHistory" :key="b.id" class="p-4 px-6 flex items-center justify-between gap-4">
              <div class="flex-1 min-w-0">
                <p class="text-xs font-bold text-slate-700 truncate">{{ b.knowledge?.question || '—' }}</p>
                <p class="text-[10px] text-slate-400 mt-0.5">{{ formatDate(b.createdAt) }}</p>
              </div>
              <div class="flex items-center gap-3 shrink-0">
                <span class="text-[10px] text-slate-500">{{ b.totalSent }}/{{ b.totalTarget }} terkirim</span>
                <span :class="[
                  'px-2.5 py-1 rounded-full text-[9px] font-bold uppercase',
                  b.status === 'DONE' ? 'bg-green-100 text-green-700' :
                  b.status === 'SENDING' ? 'bg-amber-100 text-amber-700' :
                  b.status === 'FAILED' ? 'bg-red-100 text-red-700' : 'bg-slate-100 text-slate-500'
                ]">{{ b.status }}</span>
              </div>
            </div>
          </div>
        </section>
      </div>

      <!-- KOLOM KANAN: Daftar Knowledge (2/5 lebar) -->
      <div class="lg:col-span-2">
        <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
          <div class="p-5 border-b border-slate-100 bg-slate-50/50">
            <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Pengetahuan AI Tersimpan</h3>
            <p class="text-[10px] text-slate-400 mt-0.5">Total: {{ knowledges.length }} entri</p>
          </div>
          <div class="divide-y divide-slate-50 max-h-[70vh] overflow-y-auto">
            <div v-if="knowledges.length === 0" class="p-8 text-center text-slate-400 text-xs font-bold uppercase">
              Belum ada pengetahuan
            </div>
            <div v-for="k in knowledges" :key="k.id" class="p-4 px-5 hover:bg-slate-50/50 transition-colors">
              <div class="flex items-start justify-between gap-2">
                <div class="flex-1 min-w-0">
                  <div class="flex items-center gap-2 mb-1">
                    <span class="text-[9px] font-bold text-slate-400">#{{ k.id }}</span>
                    <span v-if="k.isBroadcast" class="px-2 py-0.5 bg-[#008996]/10 text-[#008996] rounded-full text-[8px] font-bold uppercase">Dibroadcast</span>
                  </div>
                  <p class="text-xs font-bold text-slate-700 truncate">{{ k.question }}</p>
                  <p class="text-[10px] text-slate-400 mt-1 line-clamp-2">{{ k.answer }}</p>
                  <p v-if="k.broadcastSentAt" class="text-[9px] text-slate-300 mt-1">Dikirim: {{ formatDate(k.broadcastSentAt) }}</p>
                </div>
                <button
                  @click="deleteKnowledge(k.id)"
                  class="text-red-400 hover:text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors shrink-0"
                  title="Hapus"
                >
                  <svg class="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"></path></svg>
                </button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted } from 'vue'
import api from '@/api/axios'
import Swal from 'sweetalert2'
import { io } from 'socket.io-client'

const knowledges      = ref([])
const broadcastHistory = ref([])
const recipientCount  = ref(0)
const isBroadcasting  = ref(false)
const broadcastProgress = ref({ current: 0, totalTarget: 0, totalSent: 0, totalFailed: 0, lastNumber: '' })

const form = ref({ question: '', answer: '' })

// ─── Socket.IO untuk progress broadcast real-time ───────────────────────────
let socket = null

function connectSocket() {
  socket = io(import.meta.env.VITE_API_URL, { withCredentials: true })

  socket.on('broadcast_started', (data) => {
    isBroadcasting.value = true
    broadcastProgress.value = { current: 0, totalTarget: data.totalTarget, totalSent: 0, totalFailed: 0, lastNumber: '' }
  })

  socket.on('broadcast_progress', (data) => {
    broadcastProgress.value = {
      current:     data.current,
      totalTarget: data.totalTarget,
      totalSent:   data.totalSent,
      totalFailed: data.totalFailed,
      lastNumber:  data.lastNumber
    }
  })

  socket.on('broadcast_finished', (data) => {
    isBroadcasting.value = false
    fetchHistory()
    fetchKnowledge()
    Swal.fire({
      icon:  'success',
      title: 'Broadcast Selesai!',
      html:  `<b>${data.totalSent}</b> pesan terkirim dari <b>${data.totalTarget}</b> penerima.<br><small>${data.totalFailed} gagal</small>`,
      timer: 4000,
      showConfirmButton: false
    })
  })
}

// ─── Fetch Data ──────────────────────────────────────────────────────────────
const fetchKnowledge = async () => {
  try {
    const res = await api.get('/api/ai/knowledge')
    knowledges.value = res.data
  } catch (err) { console.error(err) }
}

const fetchRecipients = async () => {
  try {
    const res = await api.get('/api/ai/broadcast/customers')
    recipientCount.value = res.data.total
  } catch (err) { console.error(err) }
}

const fetchHistory = async () => {
  try {
    const res = await api.get('/api/ai/broadcast')
    broadcastHistory.value = res.data
  } catch (err) { console.error(err) }
}

// ─── Aksi Form ───────────────────────────────────────────────────────────────

/** Simpan ke AI saja, TIDAK broadcast */
const addKnowledgeOnly = async () => {
  if (!form.value.question || !form.value.answer) return
  try {
    await api.post('/api/ai/knowledge', form.value)
    form.value = { question: '', answer: '' }
    fetchKnowledge()
    Swal.fire({ icon: 'success', title: 'Disimpan!', text: 'AI telah mempelajari instruksi baru.', timer: 2000, showConfirmButton: false })
  } catch {
    Swal.fire('Gagal', 'Terjadi kesalahan saat menyimpan.', 'error')
  }
}

/** Simpan ke AI DAN broadcast ke semua customer */
const addKnowledge = async () => {
  const confirm = await Swal.fire({
    title: 'Kirim Broadcast?',
    html: `Pengumuman ini akan dikirim ke <b>${recipientCount.value} pelanggan</b> sekarang.<br><small class="text-slate-400">Proses berjalan di background dengan jeda 10-15 detik antar pesan.</small>`,
    icon: 'question',
    showCancelButton: true,
    confirmButtonColor: '#008996',
    cancelButtonColor:  '#94a3b8',
    confirmButtonText:  'Ya, Simpan & Broadcast',
    cancelButtonText:   'Batal'
  })
  if (!confirm.isConfirmed) return

  try {
    // 1. Simpan ke AiKnowledge dulu
    const res = await api.post('/api/ai/knowledge', form.value)
    const knowledgeId = res.data.id

    // 2. Trigger broadcast
    await api.post('/api/ai/broadcast', { knowledgeId })

    form.value = { question: '', answer: '' }
    isBroadcasting.value = true

    Swal.fire({
      icon: 'info',
      title: 'Broadcast Dimulai!',
      text:  'Pesan sedang dikirim ke semua pelanggan. Pantau progressnya di bawah.',
      timer: 3000,
      showConfirmButton: false
    })
  } catch (err) {
    const msg = err.response?.data?.error || 'Terjadi kesalahan.'
    Swal.fire('Gagal', msg, 'error')
  }
}

const deleteKnowledge = async (id) => {
  const result = await Swal.fire({
    title: 'Hapus Instruksi?',
    text:  'AI akan melupakan pedoman ini.',
    icon:  'warning',
    showCancelButton: true,
    confirmButtonColor: '#ef4444',
    cancelButtonColor:  '#94a3b8',
    confirmButtonText:  'Ya, Hapus'
  })
  if (!result.isConfirmed) return
  try {
    await api.delete(`/api/ai/knowledge/${id}`)
    fetchKnowledge()
    Swal.fire({ icon: 'success', title: 'Dihapus!', timer: 1500, showConfirmButton: false })
  } catch {
    Swal.fire('Gagal', 'Tidak dapat menghapus data.', 'error')
  }
}

// ─── Utils ───────────────────────────────────────────────────────────────────
const formatDate = (dateStr) => {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleString('id-ID', {
    day: '2-digit', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  })
}

onMounted(() => {
  fetchKnowledge()
  fetchRecipients()
  fetchHistory()
  connectSocket()
})

onUnmounted(() => {
  socket?.disconnect()
})
</script>
