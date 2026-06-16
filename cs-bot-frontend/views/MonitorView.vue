<template>
  <div class="p-4 md:p-8 space-y-6 animate-fade-in">
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
      <div>
        <h2 class="text-xl font-bold text-slate-800 uppercase tracking-wider">Antrian Chatbot</h2>
        <p class="text-[10px] text-slate-400 font-bold uppercase mt-1">Monitoring Aktivitas Pelanggan</p>
      </div>
      <div class="flex items-center gap-3 w-full md:w-auto">
        <!-- Filter Pencarian -->
        <input 
          type="text" 
          v-model="searchQuery" 
          placeholder="Cari Customer, Waktu (10:00)..." 
          class="border border-slate-200 rounded-xl px-4 py-2 text-xs w-full md:w-64 focus:outline-none focus:ring-2 ring-[#008996]/50 shadow-sm"
        />
        <input 
          type="date" 
          v-model="filterDate" 
          class="border border-slate-200 text-slate-500 rounded-xl px-4 py-2 text-xs focus:outline-none focus:ring-2 ring-[#008996]/50 shadow-sm"
        />
        <button @click="fetchChats" class="flex items-center gap-2 bg-[#008996] text-white px-4 py-2 rounded-xl shadow-sm hover:bg-[#00707a] transition-all text-xs font-bold uppercase whitespace-nowrap">
          <svg class="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"></path></svg>
          Refresh
        </button>
      </div>
    </div>

    <div class="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th class="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Customer (WA)</th>
              <th class="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Pesan Terakhir</th>
              <th class="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Waktu & Tanggal</th>
              <th class="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Status</th>
              <th class="px-8 py-5 text-[10px] font-bold text-slate-500 uppercase tracking-wide text-right">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50">
            <!-- Skeleton Loading -->
            <template v-if="isLoading">
              <tr v-for="i in 5" :key="'skel'+i" class="animate-pulse">
                <td class="px-8 py-5"><div class="h-4 bg-slate-200 rounded w-24"></div></td>
                <td class="px-8 py-5"><div class="h-4 bg-slate-200 rounded w-48"></div></td>
                <td class="px-8 py-5">
                  <div class="h-4 bg-slate-200 rounded w-20 mb-1"></div>
                  <div class="h-3 bg-slate-200 rounded w-12"></div>
                </td>
                <td class="px-8 py-5"><div class="h-6 bg-slate-200 rounded-full w-20"></div></td>
                <td class="px-8 py-5 text-right"><div class="h-6 bg-slate-200 rounded ml-auto w-24"></div></td>
              </tr>
            </template>
            <!-- Data Kosong -->
            <tr v-else-if="filteredChatList.length === 0">
              <td colspan="5" class="px-8 py-20 text-center text-slate-500 text-xs italic font-bold">Tidak ada antrian chat yang sesuai pencarian...</td>
            </tr>
            <!-- Data Asli -->
            <template v-else>
            <tr v-for="chat in filteredChatList.slice(0, 50)" :key="chat.id" class="hover:bg-slate-50/50 transition-all group">
              <td class="px-8 py-5 font-bold text-slate-700 text-sm">{{ chat.customer }}</td>
              <td class="px-8 py-5 text-xs text-slate-500 italic max-w-[200px] truncate">"{{ chat.pesan }}"</td>
              <td class="px-8 py-5">
                <div class="flex flex-col gap-0.5">
                  <span class="text-xs font-bold text-slate-700">{{ chat._dateFormatted }}</span>
                  <span class="text-[10px] font-bold text-slate-400 uppercase">{{ chat._timeFormatted }} WIB</span>
                </div>
              </td>
              <td class="px-8 py-5">
                <span :class="[
                  'px-3 py-1 rounded-full text-[9px] font-bold border uppercase',
                  chat.status === 'DIAMBIL ALIH' ? 'bg-purple-50 text-purple-600 border-purple-100' :
                  chat.status === 'DIBALAS AI' ? 'bg-green-50 text-green-600 border-green-100' : 'bg-amber-50 text-amber-600 border-amber-100'
                ]">
                  {{ chat.status }}
                </span>
              </td>
              <td class="px-8 py-5 text-right flex justify-end items-center gap-3">
                <button @click="openModal(chat)" class="text-[10px] font-bold text-[#008996] hover:underline uppercase tracking-tighter">Monitor Detail</button>
                <button 
                  v-if="chat.status !== 'DIAMBIL ALIH'"
                  @click="takeoverChat(chat.id)" 
                  class="bg-amber-400 text-amber-900 border border-amber-500 shadow-sm px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase hover:bg-amber-500 transition-all"
                >
                  Ambil Alih
                </button>
              </td>
            </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Modal Monitoring Detail -->
    <Teleport to="body">
      <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-overlay" @click.self="closeModal">
        <div class="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[80vh] animate-scale-in">
          <div class="p-6 border-b flex justify-between items-center bg-slate-50">
            <div>
              <h3 class="font-bold text-slate-800 uppercase tracking-tight">{{ selectedChat?.customer }}</h3>
              <p class="text-[9px] text-slate-400 font-bold uppercase">{{ selectedChat?.status }} | LIVE MONITORING</p>
            </div>
            <div class="flex items-center gap-3">
              <!-- Tombol ambil alih di dalam modal -->
              <button 
                v-if="selectedChat?.status !== 'DIAMBIL ALIH' && canManageTicket"
                @click="takeoverChat(selectedChat.id)" 
                class="bg-amber-400 text-amber-900 px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase hover:bg-amber-500 transition-all shadow-sm"
              >
                Ambil Alih AI
              </button>
              <!-- Tombol Tutup Percakapan -->
              <button 
                v-if="canManageTicket"
                @click="closeTicket(selectedChat.id)"
                class="bg-red-500 text-white px-3 py-1.5 rounded-lg text-[9px] font-bold uppercase hover:bg-red-600 transition-all shadow-sm"
              >
                ✕ Tutup Percakapan
              </button>
              <button @click="closeModal" class="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>

          <div ref="chatContainer" class="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
            <div v-if="chatMessages.length === 0" class="text-center text-slate-400 text-xs mt-10">Memuat percakapan...</div>
            <div v-if="hasMore" class="flex justify-center mb-4">
              <button @click="loadMoreMessages" class="text-[10px] font-bold text-slate-500 bg-slate-200 px-3 py-1 rounded-full hover:bg-slate-300 transition-colors">
                Muat Pesan Sebelumnya
              </button>
            </div>
            <div v-for="msg in chatMessages" :key="msg.id" 
                 :class="['flex flex-col max-w-[80%]', msg.sender === 'AI' || msg.sender === 'BOT' || msg.sender === 'ADMIN' ? 'ml-auto items-end' : 'mr-auto items-start']">
              <span class="text-[8px] font-bold uppercase text-slate-400 mb-1 tracking-wider">{{ msg.sender }}</span>
              <div :class="['px-4 py-3 rounded-2xl text-xs font-medium shadow-sm', 
                          msg.sender === 'AI' || msg.sender === 'BOT' || msg.sender === 'ADMIN' ? 'bg-[#008996] text-white border border-[#00707a]' : 'bg-white text-slate-700 border border-slate-100']">
                
                <!-- Tampilkan gambar jika ada media -->
                <div v-if="msg.mediaType === 'image' && msg.mediaData" class="mb-2">
                  <img 
                    :src="'data:image/jpeg;base64,' + msg.mediaData" 
                    alt="Media dari pelanggan"
                    class="rounded-xl max-w-full max-h-64 object-contain cursor-pointer border border-slate-200 hover:opacity-90 transition-opacity"
                    @click="openImageFullscreen(msg.mediaData)"
                  />
                </div>

                <!-- Teks placeholder untuk media yang sudah diarsipkan -->
                <div v-else-if="msg.mediaType === 'image' && !msg.mediaData" class="mb-2 flex items-center gap-2 text-slate-400 italic">
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                  <span class="text-[10px]">[Gambar telah diarsipkan]</span>
                </div>

                <!-- Teks pesan biasa -->
                <span v-if="!msg.mediaType || msg.mediaType !== 'image'">{{ msg.text }}</span>

                <!-- Hasil analisa Gemini Vision (di bawah gambar) -->
                <p v-if="msg.mediaAnalysis && !msg.mediaAnalysis.startsWith('[DIARSIPKAN]')" 
                   :class="['text-[10px] mt-1.5 italic leading-relaxed', msg.sender === 'CUSTOMER' ? 'text-slate-400' : 'text-white/70']">
                  🔍 {{ msg.mediaAnalysis }}
                </p>
              </div>
              <span class="text-[8px] text-slate-400 mt-1 font-bold">{{ msg._timeFormatted }}</span>
            </div>
          </div>
          
          <!-- Peringatan jika tiket dipegang admin lain (termasuk dilihat oleh Superadmin) -->
          <div v-if="selectedChat?.status === 'DIAMBIL ALIH' && selectedChat?.adminNip !== currentUser?.id" class="p-3 bg-amber-100 border-t border-amber-200 flex items-center justify-center gap-2">
            <svg class="w-4 h-4 text-amber-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"></path></svg>
            <p class="text-[10px] font-bold text-amber-700 uppercase tracking-wide">
              Tiket ini sedang ditangani oleh Admin: {{ selectedChat?.adminName || selectedChat?.adminNip }}
              <span v-if="currentUser?.role?.toUpperCase() === 'SUPERADMIN'" class="ml-1 text-amber-800 bg-amber-200/50 px-2 py-0.5 rounded-full">(Superadmin Override)</span>
            </p>
          </div>

          <!-- Input Chat untuk Admin Jika Sudah Diambil Alih -->
          <div v-if="selectedChat?.status === 'DIAMBIL ALIH'" class="p-4 bg-white border-t flex flex-col gap-3">
            <p class="text-[9px] font-bold text-purple-500 uppercase tracking-wide italic">Respons AI Terhenti - Sesi ini ditangani manual</p>
            

            <div class="flex gap-2">
              <input 
                v-model="replyText" 
                @keyup.enter="canManageTicket ? sendReply() : null"
                :disabled="!canManageTicket"
                type="text" 
                :placeholder="canManageTicket ? 'Ketik balasan kepada customer...' : 'Hanya bisa dilihat, ditangani admin lain'" 
                class="flex-1 border border-slate-200 rounded-xl px-4 py-2 text-xs focus:outline-none focus:border-[#008996] disabled:bg-slate-100 disabled:text-slate-400 disabled:cursor-not-allowed"
              />
              <button @click="sendReply" :disabled="!canManageTicket" class="bg-[#008996] text-white px-6 py-2 rounded-xl text-[10px] font-bold uppercase disabled:opacity-50 disabled:cursor-not-allowed transition-all">Kirim</button>
              <button @click="closeTicket(selectedChat.id)" :disabled="!canManageTicket" class="bg-red-500 text-white px-4 py-2 rounded-xl text-[10px] font-bold uppercase hover:bg-red-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all">✕ Tutup</button>
            </div>
          </div>
          <div v-else class="p-4 bg-slate-50 border-t text-center">
            <p class="text-[9px] font-bold text-slate-400 uppercase tracking-wide inline-flex items-center gap-2">
              <span class="h-2 w-2 rounded-full bg-green-400 animate-pulse"></span>
              AI Sedang Menangani Sesi Ini
            </p>
          </div>
        </div>
      </div>
    </Teleport>
    <!-- Modal Fullscreen Image Viewer -->
    <Teleport to="body">
      <div v-if="fullscreenImage" class="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 backdrop-blur-md" @click.self="closeImageFullscreen">
        <button @click="closeImageFullscreen" class="absolute top-6 right-6 text-white/80 hover:text-white bg-white/10 p-2 rounded-full transition-colors">
          <svg xmlns="http://www.w3.org/2000/svg" class="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
        <img :src="'data:image/jpeg;base64,' + fullscreenImage" alt="Fullscreen" class="max-w-[90vw] max-h-[90vh] object-contain rounded-2xl shadow-2xl" />
      </div>
    </Teleport>

  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import api from '@/api/axios'
import Swal from 'sweetalert2'
import { io } from 'socket.io-client'
import { getUserAccount } from '@/utils/auth'

const currentUser = getUserAccount();

// ─── Fullscreen Image Viewer ──────────────────────────────────────────────────
const fullscreenImage = ref(null);
function openImageFullscreen(base64) {
  fullscreenImage.value = base64;
}
function closeImageFullscreen() {
  fullscreenImage.value = null;
}

const chatList = ref([])
const searchQuery = ref('')
const filterDate = ref('')
const isLoading = ref(true)

const isModalOpen = ref(false)
const selectedChat = ref(null)
const chatMessages = ref([])
const replyText = ref('')
const chatContainer = ref(null)
const hasMore = ref(false)
const nextCursor = ref(null)
let monitorSocket = null

const fetchChats = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/api/chats')
    // Format timestamp di javascript logic agar tidak membebani Vue loop (sumber LAG keyboard)
    chatList.value = res.data.map(chat => {
      const d = new Date(chat.createdAt);
      return {
        ...chat,
        _dateFormatted: d.toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }),
        _timeFormatted: d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
      }
    })
  } catch (err) {
    console.error("Gagal load data chat")
  } finally {
    isLoading.value = false
  }
}


// Computed property untuk filter dan Date
const filteredChatList = computed(() => {
  return chatList.value.filter(chat => {
    // Pencarian text (nama, pesan, jadwal)
    const query = searchQuery.value.toLowerCase()
    const msgTime = new Date(chat.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    const matchSearch = !query || 
      chat.customer.toLowerCase().includes(query) || 
      chat.status.toLowerCase().includes(query) ||
      msgTime.includes(query);

    // Pencarian spesifik tanggal
    let matchDate = true
    if (filterDate.value) {
      // YYYY-MM-DD format from input=date
      const chatD = new Date(chat.createdAt)
      const dateStr = `${chatD.getFullYear()}-${String(chatD.getMonth()+1).padStart(2,'0')}-${String(chatD.getDate()).padStart(2,'0')}`
      matchDate = dateStr === filterDate.value
    }

    return matchSearch && matchDate
  })
})

const canManageTicket = computed(() => {
  if (!selectedChat.value) return false;
  // Jika tiket belum diambil alih manusia, siapapun bisa
  if (selectedChat.value.handler !== 'HUMAN') return true;
  // Jika user adalah superadmin, dia bisa bypass segalanya
  if (currentUser.role === 'SUPERADMIN' || currentUser.role === 'Superadmin') return true;
  // Jika ini adalah tiket milik admin yang sedang login
  return selectedChat.value.adminNip === currentUser.id;
})

const takeoverChat = async (id) => {
  const confirm = await Swal.fire({
    title: 'Ambil Alih Percakapan?',
    text: 'Anda akan mengambil alih sesi ini dari BOT AI. Respons otomatis akan dihentikan.',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Ambil Alih',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#008996',
    cancelButtonColor: '#94a3b8'
  })

  if (!confirm.isConfirmed) return

  try {
    const userAccount = getUserAccount();
    const adminId = userAccount.id;

    const res = await api.put(`/api/chats/${id}/takeover`, { adminId })
    
    // Update local state
    const index = chatList.value.findIndex(c => c.id === id)
    if (index !== -1) {
      chatList.value[index].status = 'DIAMBIL ALIH'
    }
    
    if (selectedChat.value && selectedChat.value.id === id) {
      selectedChat.value.status = 'DIAMBIL ALIH'
    }

    Swal.fire({
      icon: 'success',
      title: 'Berhasil Diambil Alih!',
      text: 'Respons AI telah dihentikan. Anda sekarang menangani sesi ini secara manual.',
      confirmButtonColor: '#008996',
      timer: 3000,
      timerProgressBar: true
    });
  } catch (err) {
    console.error("Gagal mengambil alih chat", err)
    Swal.fire({
      icon: 'error',
      title: 'Gagal Mengambil Alih',
      text: 'Terjadi kesalahan saat mengambil alih sesi. Silakan coba lagi.',
      confirmButtonColor: '#d33'
    });
  }
}

const closeTicket = async (id) => {
  const confirm = await Swal.fire({
    title: 'Tutup Percakapan?',
    text: 'Sistem akan mengirim pesan pamit ke customer dan tiket akan ditutup.',
    icon: 'question',
    showCancelButton: true,
    confirmButtonText: 'Ya, Tutup',
    cancelButtonText: 'Batal',
    confirmButtonColor: '#ef4444',
    cancelButtonColor: '#94a3b8'
  })

  if (!confirm.isConfirmed) return

  try {
    await api.put(`/api/chats/${id}/close`)
    closeModal()
    await fetchChats()
    Swal.fire({
      icon: 'success',
      title: 'Percakapan Ditutup!',
      text: 'Pesan pamit telah dikirim ke customer.',
      confirmButtonColor: '#008996',
      timer: 3000,
      timerProgressBar: true
    })
  } catch (err) {
    Swal.fire({ icon: 'error', title: 'Gagal Menutup', text: err.response?.data?.error || 'Terjadi kesalahan.', confirmButtonColor: '#d33' })
  }
}

// Fitur Modal Chat (dari Dashboard)
const scrollToBottom = () => {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight
    }
  })
}

const openModal = async (chat) => {
  selectedChat.value = chat
  isModalOpen.value = true
  chatMessages.value = []
  hasMore.value = false
  nextCursor.value = null
  if (monitorSocket) monitorSocket.emit('join_ticket', chat.id)
  await fetchMessages()
}

const fetchMessages = async () => {
  if (!selectedChat.value) return
  try {
    const res = await api.get(`/api/chats/${selectedChat.value.id}/messages`)
    const previousLength = chatMessages.value.length
    
    // Update pagination state
    hasMore.value = res.data.hasMore
    nextCursor.value = res.data.nextCursor

    // Format waktu pesan
    chatMessages.value = res.data.messages.map(msg => ({
      ...msg,
      _timeFormatted: new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    }))
    
    if (res.data.messages.length > previousLength || previousLength === 0) {
      scrollToBottom()
    }
  } catch (err) {
    console.error("Gagal ambil pesan:", err)
  }
}

const loadMoreMessages = async () => {
  if (!selectedChat.value || !nextCursor.value) return
  try {
    // Simpan tinggi scroll saat ini
    const container = chatContainer.value
    const previousScrollHeight = container ? container.scrollHeight : 0

    const res = await api.get(`/api/chats/${selectedChat.value.id}/messages?cursor=${nextCursor.value}`)
    
    hasMore.value = res.data.hasMore
    nextCursor.value = res.data.nextCursor

    const olderMessages = res.data.messages.map(msg => ({
      ...msg,
      _timeFormatted: new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    }))
    
    // Taruh pesan lama di atas
    chatMessages.value = [...olderMessages, ...chatMessages.value]

    // Pertahankan posisi scroll agar tidak melompat ke atas
    nextTick(() => {
      if (container) {
        container.scrollTop = container.scrollHeight - previousScrollHeight
      }
    })
  } catch (err) {
    console.error("Gagal ambil pesan lama:", err)
  }
}

const sendReply = async () => {
  if (!replyText.value.trim() || !selectedChat.value) return
  
  const textMsg = replyText.value;
  replyText.value = '';

  try {
    const res = await api.post(`/api/chats/${selectedChat.value.id}/send`, {
      text: textMsg
    });

    // Tampilkan pesan dari respons server (dengan ID asli untuk de-duplikasi socket)
    if (res.data.message) {
      const exists = chatMessages.value.some(m => m.id === res.data.message.id);
      if (!exists) {
        chatMessages.value.push({
          ...res.data.message,
          _timeFormatted: new Date(res.data.message.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        });
        scrollToBottom();
      }
    }

    // Tampilkan warning jika WhatsApp belum terkoneksi
    if (res.data.waStatus === 'offline') {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'warning',
        title: `WA Error: ${res.data.waError || 'WhatsApp belum terkoneksi'}`,
        showConfirmButton: false,
        timer: 8000,
        timerProgressBar: true
      });
    }
  } catch (error) {
    console.error("Gagal mengirim pesan", error);
    replyText.value = textMsg; // Kembalikan teks ke input
    Swal.fire({
      icon: 'error',
      title: 'Gagal Mengirim',
      text: 'Koneksi ke server gagal. Pesan tidak terkirim.',
      confirmButtonColor: '#d33'
    });
  }
}

const closeModal = () => {
  if (selectedChat.value && monitorSocket) {
    monitorSocket.emit('leave_ticket', selectedChat.value.id)
  }
  isModalOpen.value = false
  selectedChat.value = null
  replyText.value = ''
}

onMounted(() => {
  fetchChats()

  // Request notification permission if not already granted/denied
  if ('Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission();
  }

  monitorSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', { withCredentials: true });
  
  // ═══ EVENT: Pesan baru di Room (Hanya diterima jika modal tiket terbuka) ═══
  monitorSocket.on('new_message', (data) => {
    // 3. Jika modal sedang terbuka untuk tiket ini → push pesan (cegah duplikasi)
    if (isModalOpen.value && selectedChat.value && selectedChat.value.id === data.ticketId) {
      // Cek apakah pesan ini sudah ada (dari optimistic update)
      const exists = chatMessages.value.some(m => m.id === data.message.id);
      if (!exists) {
        data.message._timeFormatted = new Date(data.message.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
        chatMessages.value.push(data.message);
        scrollToBottom();
      }
    }
  });

  // ═══ EVENT: Notifikasi global ada pesan masuk (hanya untuk trigger fetchChats) ═══
  monitorSocket.on('chat_list_updated', (data) => {
    // 1. Audio Alert (Hanya jika pengirim bukan admin)
    if (data?.sender !== 'ADMIN') {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3');
      audio.volume = 0.5;
      audio.play().catch(e => console.log("Audio autoplay diblokir browser"));
      
      // 2. Web Push Notification
      if ('Notification' in window && Notification.permission === 'granted' && data?.ticketId) {
        new Notification('Pesan Baru CS-Bot', {
          body: `Tiket [${data.ticketId.substring(0, 8)}] memerlukan perhatian.`,
        });
      }
    }
    fetchChats();
  });

  // ═══ EVENT: Status tiket berubah (misal admin lain ambil alih) ═══
  monitorSocket.on('chat_updated', (data) => {
    // Update status di tabel tanpa perlu full refresh
    const index = chatList.value.findIndex(c => c.id === data.ticketId);
    if (index !== -1) {
      chatList.value[index].status = data.status;
      if (data.adminNip)  chatList.value[index].adminNip  = data.adminNip;
      if (data.adminName) chatList.value[index].adminName = data.adminName;
    }

    // Jika modal sedang terbuka untuk tiket ini → update status & adminName
    if (isModalOpen.value && selectedChat.value && selectedChat.value.id === data.ticketId) {
      selectedChat.value.status = data.status;
      if (data.adminNip)  selectedChat.value.adminNip  = data.adminNip;
      if (data.adminName) selectedChat.value.adminName = data.adminName;
    }
  });

  // ═══ EVENT: Eskalasi (customer minta bantuan admin) ═══
  monitorSocket.on('new_escalation', (data) => {
    Swal.fire({
      toast: true,
      position: 'top-end',
      icon: 'warning',
      title: `ESKALASI! Pelanggan ${data.whatsappNumber} butuh bantuan Admin Segera!`,
      showConfirmButton: false,
      timer: 8000,
      timerProgressBar: true,
      background: '#fef2f2',
      color: '#991b1b',
      iconColor: '#dc2626'
    });
    fetchChats();
  });
})

onUnmounted(() => { if (monitorSocket) monitorSocket.disconnect() })
</script>