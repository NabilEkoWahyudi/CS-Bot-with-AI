<template>
  <div class="space-y-8 animate-fade-in">
    <section class="bg-white p-8 rounded-3xl shadow-sm border border-slate-100">
      <div>
        <h1 class="text-2xl font-bold text-slate-800 tracking-tight">Kinerja & Performa Staf</h1>
        <p class="text-slate-400 text-sm mt-1">
          Pantau statistik penanganan komplain.
          <span v-if="userProfile.role !== 'SUPERADMIN'">Menampilkan statistik pribadi Anda.</span>
        </p>
      </div>
    </section>

    <!-- Statistik Pribadi (Selalu Tampil) -->
    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-blue-400 hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Tiket Ditangani Anda</p>
        <p class="text-3xl font-bold text-slate-700 mt-2">{{ myPerformance }} <span class="text-xs text-slate-400 font-normal">Chat</span></p>
      </div>
      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-[#008996] hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Status Otoritas Anda</p>
        <p class="text-xl font-bold text-slate-700 mt-2 uppercase">{{ userProfile.role }}</p>
      </div>
    </div>

    <!-- Papan Peringkat / Leaderboard (KHUSUS SUPERADMIN) -->
    <section v-if="userProfile.role === 'SUPERADMIN'" class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div class="p-6 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
        <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Papan Peringkat Staf (Leaderboard)</h3>
      </div>
      
      <div class="overflow-x-auto">
        <table class="w-full text-left">
          <thead>
            <tr class="bg-slate-50/30 text-[9px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
              <th class="p-4 pl-6 w-16">Peringkat</th>
              <th class="p-4">Nama Staf</th>
              <th class="p-4">Otoritas</th>
              <th class="p-4 text-right pr-6">Jumlah Penanganan (Takeover)</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50 text-sm text-slate-600">
            <tr v-for="(agent, index) in allPerformances" :key="agent.adminId" class="hover:bg-slate-50/50 transition-colors">
              <td class="p-4 pl-6">
                <div :class="[
                  'w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs',
                  index === 0 ? 'bg-amber-100 text-amber-600' :
                  index === 1 ? 'bg-slate-200 text-slate-600' :
                  index === 2 ? 'bg-orange-100 text-orange-700' : 'bg-slate-50 text-slate-400'
                ]">
                  {{ index + 1 }}
                </div>
              </td>
              <td class="p-4">
                <div class="font-bold text-slate-700">{{ agent.name }}</div>
                <div class="text-[10px] text-slate-400 mt-0.5">NIP: {{ agent.nomorPegawai }}</div>
              </td>
              <td class="p-4">
                <span :class="[
                  'px-2 py-0.5 rounded-full text-[8px] font-bold uppercase tracking-wide border',
                  agent.role === 'SUPERADMIN' ? 'bg-purple-50 text-purple-600 border-purple-100' : 'bg-blue-50 text-blue-600 border-blue-100'
                ]">
                  {{ agent.role }}
                </span>
              </td>
              <td class="p-4 pr-6 text-right font-bold text-slate-700">
                {{ agent.totalHandled }} <span class="text-[10px] font-normal text-slate-400">Tiket</span>
              </td>
            </tr>
            <tr v-if="allPerformances.length === 0">
              <td colspan="4" class="p-10 text-center text-slate-400 text-[10px] font-bold uppercase">
                Belum ada staf yang menangani tiket
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/api/axios'
import { getUserAccount } from '@/utils/auth'

const userProfile = ref({ id: null, role: 'STAFF', name: '' })
const allPerformances = ref([])
const myPerformance = ref(0)

const fetchPerformance = async () => {
  try {
    const res = await api.get('/api/stats/agent-performance')
    allPerformances.value = res.data

    // Cari performa diri sendiri
    const me = allPerformances.value.find(p => p.adminId === userProfile.value.id)
    if (me) {
      myPerformance.value = me.totalHandled
    }
  } catch (error) {
    console.error("Gagal memuat performa", error)
  }
}

onMounted(() => {
  const data = getUserAccount()
  if (data && Object.keys(data).length > 0) {
    userProfile.value = data
    userProfile.value.role = data.role ? data.role.replace(/\s/g, '').toUpperCase() : 'STAFF'
  }
  fetchPerformance()
})
</script>
