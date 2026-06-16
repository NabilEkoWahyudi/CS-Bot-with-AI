<template>
  <div class="space-y-8 animate-fade-in relative">
    <section class="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800 tracking-tight">Arsip Tiket & Laporan</h1>
        <p class="text-slate-400 text-sm mt-1">Cari dan tinjau kembali riwayat percakapan pelanggan yang sudah selesai atau ditangani.</p>
      </div>
    </section>

    <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <!-- Filter Bar -->
      <div class="p-6 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center bg-slate-50/50 gap-4">
        <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500 hidden md:block">Filter Data</h3>
        
        <div class="flex flex-wrap gap-3 w-full md:w-auto items-center">
          <input 
            type="text" 
            v-model="searchQuery"
            @keyup.enter="fetchArchive(1)"
            placeholder="Cari Nomor WA / Nama..." 
            class="flex-1 md:w-48 bg-white border border-slate-200 text-slate-600 rounded-xl px-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#008996]/50 shadow-sm transition-all"
          />
          <input 
            type="date" 
            v-model="filterDate"
            @change="fetchArchive(1)"
            class="bg-white border border-slate-200 text-slate-600 rounded-xl px-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#008996]/50 shadow-sm transition-all"
          />
          <select 
            v-model="filterStatus"
            @change="fetchArchive(1)"
            class="bg-white border border-slate-200 text-slate-600 rounded-xl px-4 py-2 text-xs font-bold focus:outline-none focus:ring-2 focus:ring-[#008996]/50 shadow-sm transition-all"
          >
            <option value="">Semua Status</option>
            <option value="CLOSED">CLOSED</option>
            <option value="OPEN">OPEN</option>
          </select>
          <button @click="fetchArchive(1)" class="bg-[#008996] hover:bg-[#00707a] text-white px-4 py-2 rounded-xl text-[10px] font-bold uppercase tracking-wide transition-all shadow-sm">
            Terapkan
          </button>
        </div>
      </div>
      
      <!-- Table -->
      <div class="overflow-x-auto">
        <table class="w-full text-left">
          <thead>
            <tr class="bg-slate-50/30 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
              <th class="p-4 pl-6">ID Tiket</th>
              <th class="p-4">Pelanggan</th>
              <th class="p-4">Status & Kategori</th>
              <th class="p-4">Ditangani Oleh</th>
              <th class="p-4">Terakhir Aktif</th>
              <th class="p-4 text-center">Aksi</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 text-sm text-slate-600">
            <tr v-for="ticket in tickets" :key="ticket.id" class="hover:bg-slate-50/50 transition-colors">
              <td class="p-4 pl-6 text-[10px] font-mono text-slate-400">{{ ticket.id.substring(0,8) }}...</td>
              <td class="p-4">
                <div class="font-bold text-slate-700">{{ ticket.customer?.name || 'Pelanggan' }}</div>
                <div class="text-[10px] text-slate-400 mt-0.5">{{ ticket.customer?.whatsappNumber }}</div>
              </td>
              <td class="p-4">
                <div class="flex flex-col gap-1 items-start">
                  <span :class="[
                    'px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border',
                    ticket.status === 'CLOSED' ? 'bg-slate-100 text-slate-500 border-slate-200' : 'bg-teal-50 text-teal-600 border-teal-100'
                  ]">
                    {{ ticket.status }}
                  </span>
                  <span class="text-[9px] font-bold text-slate-400">{{ ticket.category }}</span>
                </div>
              </td>
              <td class="p-4">
                <div v-if="ticket.handler === 'AI'" class="text-xs font-bold text-blue-500">BOT AI</div>
                <div v-else class="text-xs font-bold text-slate-700">{{ ticket.admin?.name || 'HUMAN' }}</div>
              </td>
              <td class="p-4">
                <div class="text-xs">{{ new Date(ticket.updatedAt).toLocaleDateString('id-ID') }}</div>
                <div class="text-[9px] text-slate-400 font-bold uppercase mt-0.5">{{ new Date(ticket.updatedAt).toLocaleTimeString() }}</div>
              </td>
              <td class="p-4 text-center">
                <button @click="openMessagesModal(ticket)" class="px-3 py-1 bg-slate-100 hover:bg-slate-200 text-slate-600 rounded text-xs font-semibold transition-colors">
                  Lihat Chat
                </button>
              </td>
            </tr>
            <tr v-if="tickets.length === 0">
              <td colspan="6" class="p-10 text-center text-slate-400 text-[10px] font-bold uppercase">
                Data arsip tidak ditemukan
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination Controls -->
      <div class="p-4 border-t border-slate-100 flex justify-between items-center bg-slate-50/30">
        <span class="text-xs font-bold text-slate-500">Total: {{ totalItems }} data</span>
        <div class="flex gap-2">
          <button 
            :disabled="currentPage === 1" 
            @click="fetchArchive(currentPage - 1)" 
            class="px-3 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-slate-600 disabled:opacity-50 transition-colors hover:bg-slate-50">
            Prev
          </button>
          <span class="px-3 py-1 text-xs font-bold text-slate-600">Hal {{ currentPage }} dari {{ totalPages }}</span>
          <button 
            :disabled="currentPage === totalPages || totalPages === 0" 
            @click="fetchArchive(currentPage + 1)" 
            class="px-3 py-1 bg-white border border-slate-200 rounded text-xs font-bold text-slate-600 disabled:opacity-50 transition-colors hover:bg-slate-50">
            Next
          </button>
        </div>
      </div>
    </section>

    <!-- Modal Lihat Chat -->
    <Teleport to="body">
      <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-overlay" @click.self="closeModal">
        <div class="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[80vh] animate-scale-in">
          <!-- Header -->
          <div class="p-6 border-b flex justify-between items-center bg-slate-50">
            <div>
              <h3 class="font-bold text-slate-800 uppercase tracking-tight">{{ selectedTicket?.customer?.name || selectedTicket?.customer?.whatsappNumber || 'Pelanggan' }}</h3>
              <p class="text-[9px] text-slate-400 font-bold uppercase">{{ selectedTicket?.status }} | ARSIP TIKET</p>
            </div>
            <div class="flex items-center gap-3">
              <button @click="closeModal" class="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
          </div>
          
          <!-- Chat Area -->
          <div class="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
            <div v-if="isLoadingMessages" class="flex justify-center items-center h-full">
              <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-[#008996]"></div>
            </div>
            <template v-else>
              <div v-for="msg in selectedMessages" :key="msg.id" 
                   :class="['flex flex-col max-w-[80%]', msg.sender === 'AI' || msg.sender === 'BOT' || msg.sender === 'ADMIN' ? 'ml-auto items-end' : 'mr-auto items-start']">
                <span class="text-[8px] font-bold uppercase text-slate-400 mb-1 tracking-wider">{{ msg.sender }}</span>
                <div :class="['px-4 py-3 rounded-2xl text-xs font-medium shadow-sm', 
                            msg.sender === 'AI' || msg.sender === 'BOT' || msg.sender === 'ADMIN' ? 'bg-[#008996] text-white border border-[#00707a]' : 'bg-white text-slate-700 border border-slate-100']">
                  
                  <!-- Media Display -->
                  <div v-if="msg.mediaType" class="mb-2">
                    <img v-if="msg.mediaData && msg.mediaType === 'image'" :src="`data:image/jpeg;base64,${msg.mediaData}`" @click="openImageFullscreen(msg.mediaData)" class="rounded-xl max-w-full max-h-64 object-contain cursor-pointer border border-slate-200 hover:opacity-90 transition-opacity" />
                    <div v-else-if="!msg.mediaData" class="mb-2 flex items-center gap-2 text-slate-400 italic">
                      <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg>
                      <span class="text-[10px]">[Media tidak tersedia atau telah diarsipkan permanen]</span>
                    </div>
                  </div>

                  <span v-if="!msg.mediaType || msg.mediaType !== 'image'">{{ msg.text }}</span>

                  <p v-if="msg.mediaAnalysis && msg.mediaData" 
                     :class="['text-[10px] mt-1.5 italic leading-relaxed', msg.sender === 'CUSTOMER' ? 'text-slate-400' : 'text-white/70']">
                    🔍 Analisis: {{ msg.mediaAnalysis }}
                  </p>
                </div>
                <span class="text-[8px] text-slate-400 mt-1 font-bold">{{ new Date(msg.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }}</span>
              </div>
              <div v-if="selectedMessages.length === 0" class="text-center text-slate-400 text-xs mt-10">
                Belum ada percakapan.
              </div>
            </template>
          </div>
          
          <div class="p-4 bg-slate-50 border-t text-center">
            <p class="text-[9px] font-bold text-slate-400 uppercase tracking-wide inline-flex items-center gap-2">
              ARSIP DARI DATABASE TIKET
            </p>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Modal Fullscreen Image Viewer -->
    <Teleport to="body">
      <div v-if="fullscreenImage" class="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 backdrop-blur-md" @click.self="closeImageFullscreen">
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
import { ref, onMounted } from 'vue'
import api from '@/api/axios'

const tickets = ref([])
const searchQuery = ref('')
const filterDate = ref('')
const filterStatus = ref('')

const currentPage = ref(1)
const totalPages = ref(1)
const totalItems = ref(0)
const itemsPerPage = 20

const isModalOpen = ref(false)
const selectedTicket = ref(null)
const selectedMessages = ref([])
const isLoadingMessages = ref(false)

const fullscreenImage = ref(null)
const openImageFullscreen = (base64) => fullscreenImage.value = base64
const closeImageFullscreen = () => fullscreenImage.value = null

const fetchArchive = async (page = 1) => {
  try {
    let url = `/api/tickets/archive?page=${page}&limit=${itemsPerPage}`
    if (searchQuery.value) url += `&search=${encodeURIComponent(searchQuery.value)}`
    if (filterDate.value) url += `&date=${filterDate.value}`
    if (filterStatus.value) url += `&status=${filterStatus.value}`

    const res = await api.get(url)
    
    if (res.data && res.data.tickets) {
      tickets.value = res.data.tickets
      currentPage.value = res.data.page
      totalPages.value = res.data.totalPages
      totalItems.value = res.data.total
    } else {
      // Fallback for older API
      tickets.value = res.data
      totalPages.value = 1
      totalItems.value = res.data.length
    }
  } catch (error) {
    console.error("Gagal memuat arsip", error)
  }
}

const openMessagesModal = async (ticket) => {
  selectedTicket.value = ticket
  isModalOpen.value = true
  isLoadingMessages.value = true
  selectedMessages.value = []

  try {
    const res = await api.get(`/api/tickets/archive/${ticket.id}/messages`)
    selectedMessages.value = res.data
  } catch (err) {
    console.error("Gagal memuat pesan", err)
  } finally {
    isLoadingMessages.value = false
  }
}

const closeModal = () => {
  isModalOpen.value = false
  selectedTicket.value = null
}

onMounted(() => {
  fetchArchive(1)
})
</script>
