<template>
  <div class="p-4 md:p-8 space-y-6 animate-fade-in">
    <div>
      <h2 class="text-xl font-bold text-slate-800 uppercase tracking-wider">Audit Trail</h2>
      <p class="text-[10px] text-slate-400 font-bold uppercase mt-1">Riwayat Aktivitas Sistem</p>
    </div>

    <div class="bg-white rounded-3xl shadow-xl border border-slate-100 overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left">
          <thead class="bg-slate-50/50 border-b border-slate-100">
            <tr>
              <th class="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Waktu</th>
              <th class="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Aksi</th>
              <th class="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Aktor (Admin)</th>
              <th class="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Target</th>
              <th class="px-6 py-4 text-[10px] font-bold text-slate-500 uppercase tracking-wide">Detail</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-50">
            <template v-if="isLoading">
              <tr v-for="i in 5" :key="'skel'+i" class="animate-pulse">
                <td class="px-6 py-4"><div class="h-4 bg-slate-200 rounded w-24"></div></td>
                <td class="px-6 py-4"><div class="h-6 bg-slate-200 rounded-full w-20"></div></td>
                <td class="px-6 py-4"><div class="h-4 bg-slate-200 rounded w-32"></div></td>
                <td class="px-6 py-4"><div class="h-4 bg-slate-200 rounded w-32"></div></td>
                <td class="px-6 py-4"><div class="h-4 bg-slate-200 rounded w-48"></div></td>
              </tr>
            </template>
            <tr v-else-if="logs.length === 0">
              <td colspan="5" class="px-6 py-10 text-center text-slate-500 text-xs italic font-bold">Belum ada riwayat aktivitas.</td>
            </tr>
            <template v-else>
              <tr v-for="log in logs" :key="log.id" class="hover:bg-slate-50/50 transition-all">
                <td class="px-6 py-4 text-[10px] font-bold text-slate-500">{{ new Date(log.createdAt).toLocaleString('id-ID') }}</td>
                <td class="px-6 py-4">
                  <span class="text-[9px] font-bold uppercase tracking-widest px-2 py-1 rounded-full border"
                        :class="{
                          'bg-red-50 text-red-600 border-red-100': ['DELETE_USER','DEMOTE','REJECT'].includes(log.action),
                          'bg-emerald-50 text-emerald-600 border-emerald-100': ['APPROVE','PROMOTE'].includes(log.action),
                          'bg-blue-50 text-blue-600 border-blue-100': log.action === 'PASSWORD_CHANGE'
                        }">
                    {{ log.action }}
                  </span>
                </td>
                <td class="px-6 py-4 text-xs text-slate-700 font-bold">{{ log.actorName }} <span class="text-[9px] text-slate-400 font-normal">({{ log.actorNip }})</span></td>
                <td class="px-6 py-4 text-xs text-slate-700 font-bold">{{ log.targetName }} <span class="text-[9px] text-slate-400 font-normal">({{ log.targetNip }})</span></td>
                <td class="px-6 py-4 text-xs text-slate-500 max-w-sm truncate">{{ log.detail }}</td>
              </tr>
            </template>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import api from '@/api/axios'

const logs = ref([])
const isLoading = ref(true)

const fetchLogs = async () => {
  isLoading.value = true
  try {
    const res = await api.get('/api/admin/audit-log')
    logs.value = res.data
  } catch (error) {
    console.error("Gagal load audit log", error)
  } finally {
    isLoading.value = false
  }
}

onMounted(() => fetchLogs())
</script>
