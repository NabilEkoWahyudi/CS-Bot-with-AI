<template>
  <div class="space-y-8 animate-fade-in">
    <section class="bg-white p-8 rounded-3xl shadow-sm border border-slate-100 flex flex-col md:flex-row justify-between items-center gap-6">
      <div>
        <h1 class="text-2xl font-bold text-slate-800 tracking-tight">Halo, {{ userProfile.name }}!</h1>
        <p class="text-slate-400 text-sm mt-1">Selamat bertugas di bagian <span class="text-[#008996] font-bold">{{ userProfile.bagian }}</span>.</p>
      </div>
      <div class="px-6 py-2 bg-[#008996]/10 text-[#008996] rounded-full text-[10px] font-bold uppercase tracking-wide border border-[#008996]/20">
        Status: Sistem Online
      </div>
    </section>

    <div class="grid grid-cols-1 md:grid-cols-4 gap-6">
      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-[#008996] hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Nomor Pegawai</p>
        <p class="text-xl font-bold text-slate-700 mt-2">{{ userProfile.nomorPegawai }}</p>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-blue-400 hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Otoritas Akses</p>
        <p class="text-lg font-bold text-slate-700 mt-2 uppercase tracking-tighter">
          {{ userProfile.role === 'SUPERADMIN' ? 'Super Admin' : 'Staff Monitoring' }}
        </p>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-amber-400 hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Perlu Admin</p>
        <p class="text-xl font-bold text-slate-700 mt-2">{{ stats.perluAdmin }} <span class="text-[10px] text-slate-400 font-normal">Chat</span></p>
      </div>

      <div class="bg-white p-6 rounded-2xl shadow-sm border-l-4 border-purple-400 hover:shadow-md transition-all">
        <p class="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Antrian</p>
        <p class="text-xl font-bold text-slate-700 mt-2">{{ stats.totalAntrian }}</p>
      </div>
    </div>

    <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div class="p-6 border-b border-slate-50 flex flex-col md:flex-row justify-between items-center bg-slate-50/50 gap-4">
        <div>
          <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Trafik Laporan Pelanggan</h3>
          <p class="text-[9px] text-slate-400 font-bold uppercase">Analitik Berdasarkan: {{ selectedFilter }}</p>
        </div>
        
        <div class="flex items-center gap-3">
          <input 
            type="date" 
            v-model="startDate" 
            @change="handleDateChange"
            class="bg-white border border-slate-200 text-slate-500 rounded-xl px-3 py-2 text-[10px] font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#008996]/50 shadow-sm transition-all cursor-pointer"
          />
          <span class="text-[10px] font-bold text-slate-400">s/d</span>
          <input 
            type="date" 
            v-model="endDate" 
            @change="handleDateChange"
            class="bg-white border border-slate-200 text-slate-500 rounded-xl px-3 py-2 text-[10px] font-bold uppercase focus:outline-none focus:ring-2 focus:ring-[#008996]/50 shadow-sm transition-all cursor-pointer"
          />
          <select 
            v-model="selectedFilter" 
            @change="handleFilterChange"
            class="bg-white border border-slate-200 text-slate-600 text-[10px] font-bold uppercase rounded-xl px-3 py-2 outline-none focus:ring-2 focus:ring-[#008996] transition-all cursor-pointer"
          >
            <option value="jam">1 Jam Terakhir</option>
            <option value="hari">Hari Ini</option>
            <option value="minggu">1 Minggu</option>
            <option value="bulan">1 Bulan</option>
            <option value="tahun">1 Tahun</option>
            <option value="custom" disabled hidden>Tanggal Spesifik</option>
          </select>
          <button @click="exportCSV" :disabled="isExporting" class="bg-emerald-100 hover:bg-emerald-200 text-emerald-700 border border-emerald-200 px-3 py-2 rounded-lg text-[9px] font-bold uppercase shadow-sm transition-all flex items-center gap-1 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
            <svg v-if="isExporting" class="animate-spin h-3 w-3 text-emerald-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            <svg v-else class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path></svg>
            {{ isExporting ? 'Menyiapkan...' : 'Unduh Excel' }}
          </button>
          <button @click="exportPDF" :disabled="isExportingPdf" class="bg-red-100 hover:bg-red-200 text-red-700 border border-red-200 px-3 py-2 rounded-lg text-[9px] font-bold uppercase shadow-sm transition-all flex items-center gap-1 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed">
            <svg v-if="isExportingPdf" class="animate-spin h-3 w-3 text-red-700" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            <svg v-else class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z"></path></svg>
            {{ isExportingPdf ? 'Menyiapkan...' : 'Unduh PDF' }}
          </button>
          <router-link to="/monitor" class="text-[10px] font-bold text-[#008996] hover:underline uppercase whitespace-nowrap">Lihat Detail</router-link>
        </div>
      </div>
      
      <div class="p-6 h-80" ref="trafikChartContainer">
        <apexchart 
          v-if="chartReady"
          :key="chartKey"
          type="area" 
          height="100%" 
          :options="chartOptions" 
          :series="series"
        ></apexchart>
      </div>
    </section>

    <section class="bg-white rounded-3xl shadow-sm border border-slate-100 overflow-hidden">
      <div class="p-6 border-b border-slate-50 bg-slate-50/50 flex justify-between items-center">
        <h3 class="font-bold text-xs uppercase tracking-wide text-slate-500">Antrian Chat Terbaru</h3>
        <span class="text-[9px] font-bold text-[#008996] uppercase bg-teal-50 px-3 py-1 rounded-full border border-teal-100">Live Update</span>
      </div>
      <div class="divide-y divide-slate-50 max-h-[400px] overflow-y-auto">
        <!-- Skeleton Loading -->
        <template v-if="isChatLoading">
          <div v-for="i in 5" :key="'skel'+i" class="p-4 flex justify-between items-center animate-pulse">
            <div class="flex flex-col gap-1 w-full">
              <div class="h-3 bg-slate-200 rounded w-1/3"></div>
              <div class="h-2 bg-slate-200 rounded w-2/3 mt-1"></div>
            </div>
            <div class="h-6 bg-slate-200 rounded-xl w-20 ml-4"></div>
          </div>
        </template>
        <template v-else>
          <div v-for="chat in stats.chatList.slice(0, 30)" :key="chat.id" 
               class="p-4 flex justify-between items-center hover:bg-slate-50/50 transition-all group">
            <div class="flex flex-col gap-1">
              <span class="text-[11px] font-bold text-slate-700 uppercase tracking-tight">{{ chat.customer }}</span>
    <div class="flex items-center gap-2">
      <span class="text-[9px] text-slate-400 font-bold uppercase">
        {{ new Date(chat.createdAt).toLocaleDateString('id-ID') }}
      </span>
      <span class="h-1 w-1 rounded-full bg-slate-200"></span>
      <span class="text-[9px] text-slate-400 font-bold uppercase">
        {{ new Date(chat.createdAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }) }} WIB
      </span>
    </div>
  </div>

  <div class="flex items-center gap-4">
    <div :class="[
      'px-3 py-1 rounded-full text-[8px] font-bold uppercase tracking-wide border',
      chat.status === 'VISIT' ? 'bg-teal-50 text-teal-600 border-teal-100' : 
      chat.status === 'KELUHAN' ? 'bg-amber-50 text-amber-600 border-amber-100' : 
      'bg-slate-50 text-slate-500 border-slate-100'
    ]">
      {{ chat.status }}
    </div>

    <button 
      @click="openChatDetail(chat)"
      class="transition-all bg-[#008996] hover:bg-[#00707a] text-white px-4 py-1.5 rounded-xl text-[9px] font-bold uppercase shadow-sm flex items-center gap-2"
    >
      Buka Chat
      <svg xmlns="http://www.w3.org/2000/svg" class="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
      </svg>
    </button>
  </div>
</div>
        </template>
        <div v-if="!isChatLoading && stats.chatList.length === 0" class="p-10 text-center text-slate-400 text-[10px] font-bold uppercase">
          Belum ada antrian chat
        </div>
      </div>
      <Teleport to="body">
        <div v-if="isModalOpen" class="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-fade-overlay" @click.self="closeModal">
          <div class="bg-white w-full max-w-2xl rounded-3xl shadow-2xl overflow-hidden flex flex-col h-[80vh] animate-scale-in">
            <div class="p-6 border-b flex justify-between items-center bg-slate-50">
              <div>
                <h3 class="font-bold text-slate-800 uppercase tracking-tight">{{ selectedChat?.customer }}</h3>
                <p class="text-[9px] text-slate-400 font-bold uppercase">{{ selectedChat?.status }} | LIVE MONITORING</p>
              </div>
              <button @click="closeModal" class="p-2 hover:bg-slate-200 rounded-full transition-colors text-slate-400">
                <svg xmlns="http://www.w3.org/2000/svg" class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div ref="chatContainer" class="flex-1 overflow-y-auto p-6 space-y-4 bg-slate-50/30">
              <template v-for="msg in chatMessages" :key="msg?.id || Math.random()">
                <div v-if="msg" :class="['flex flex-col max-w-[80%]', ['BOT','AI','ADMIN'].includes(msg.sender) ? 'ml-auto items-end' : 'mr-auto items-start']">
                  <span class="text-[8px] font-bold uppercase text-slate-400 mb-1 tracking-wider">{{ msg.sender }}</span>
                  <div :class="['px-4 py-3 rounded-2xl text-xs font-medium shadow-sm', 
                              ['BOT','AI','ADMIN'].includes(msg.sender) ? 'bg-[#008996] text-white' : 'bg-white text-slate-700 border border-slate-100']">
                    {{ msg.text }}
                  </div>
                  <span class="text-[8px] text-slate-400 mt-1 font-bold">{{ msg.createdAt ? new Date(msg.createdAt).toLocaleTimeString() : '' }}</span>
                </div>
              </template>
            </div>
            
            <div class="p-4 bg-white border-t text-center">
              <p class="text-[9px] font-bold text-slate-300 uppercase tracking-wide italic">Monitoring Aktif - Teks akan terupdate otomatis</p>
            </div>
          </div>
        </div>
      </Teleport>
    </section>
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, nextTick } from 'vue'
import api from '@/api/axios'
import VueApexCharts from 'vue3-apexcharts'
import { io } from 'socket.io-client'
import ExcelJS from 'exceljs'
import jsPDF from 'jspdf'
import autoTable from 'jspdf-autotable'
import html2canvas from 'html2canvas'
import { getUserAccount } from '@/utils/auth'
import Swal from 'sweetalert2'

const trafikChartContainer = ref(null)

const apexchart = VueApexCharts
let dashboardSocket = null
const userProfile = ref({ name: '', nomorPegawai: '', bagian: '', email: '', role: '' })
const stats = ref({ totalAntrian: 0, perluAdmin: 0, chatList: [] })

const chartKey = ref(0)
const chartReady = ref(false)
const selectedFilter = ref('minggu')
const startDate = ref('')
const endDate = ref('')
const isExporting = ref(false)

const series = ref([
  { name: 'Total Keseluruhan', data: [] },
  { name: 'Aktivitas Visit', data: [] },
  { name: 'Keluhan/Masukan', data: [] },
  { name: 'Lainnya', data: [] }
])

const isDarkMode = () => document.documentElement.classList.contains('dark')

const chartOptions = ref({
  chart: { 
    id: 'csbot-stats', 
    toolbar: { show: false }, 
    zoom: { enabled: false },
    fontFamily: 'inherit',
    background: 'transparent'
  },
  colors: ['#3b82f6', '#008996', '#f59e0b', '#94a3b8'], 
  stroke: { curve: 'smooth', width: [3, 2, 2, 2], dashArray: [0, 0, 0, 4] },
  fill: {
    type: 'gradient',
    gradient: {
      shadeIntensity: 1,
      opacityFrom: 0.45,
      opacityTo: 0.05,
      stops: [0, 90, 100]
    }
  },
  markers: {
    size: 0,
    strokeColors: '#fff',
    strokeWidth: 2,
    hover: { size: 6 }
  },
  tooltip: {
    theme: isDarkMode() ? 'dark' : 'light',
    shared: true,
    intersect: false,
    x: { show: true },
    style: { fontSize: '10px' }
  },
  xaxis: { 
    categories: [],
    labels: { 
      hideOverlappingLabels: true,
      rotate: -45,
      rotateAlways: false,
      style: { fontSize: '9px', fontWeight: 600, colors: isDarkMode() ? '#5f7590' : '#94a3b8' } 
    },
    tooltip: { enabled: false }
  },
  yaxis: { labels: { style: { fontSize: '9px', fontWeight: 600, colors: isDarkMode() ? '#5f7590' : '#94a3b8' } } },
  legend: { position: 'top', fontSize: '10px', fontWeight: 700, labels: { colors: isDarkMode() ? '#8b9cb8' : '#64748b' } },
  grid: { borderColor: isDarkMode() ? '#1a2940' : '#f8fafc', strokeDashArray: 4 }
})

const handleFilterChange = () => {
  if (selectedFilter.value !== 'custom') {
    startDate.value = '';
    endDate.value = '';
  }
  fetchAdvancedStats();
}

const handleDateChange = () => {
  // Jika pengguna baru mengisi tanggal awal, samakan tanggal akhirnya agar praktis
  if (startDate.value && !endDate.value) {
    endDate.value = startDate.value;
  }
  
  if (startDate.value && endDate.value) {
    if (new Date(startDate.value) > new Date(endDate.value)) {
      Swal.fire({
        toast: true,
        position: 'top-end',
        icon: 'error',
        title: 'Tanggal Tidak Valid',
        text: 'Tanggal awal harus lebih kecil atau sama dengan tanggal akhir.',
        showConfirmButton: false,
        timer: 4000,
        timerProgressBar: true
      });
      return;
    }
    selectedFilter.value = 'custom'; 
    fetchAdvancedStats();
  }
}

const fetchAdvancedStats = async () => {
  try {
    let url = `/api/stats/advanced-traffic?filter=${selectedFilter.value}`;
    if (selectedFilter.value === 'custom' && startDate.value && endDate.value) {
      url += `&startDate=${startDate.value}&endDate=${endDate.value}`;
    }
    const res = await api.get(url)
    const data = res.data
    let labels = Object.keys(data)

    // FALLBACK: Jika dari server kosong sama sekali (tidak ada data pada tanggal tsb)
    if (labels.length === 0) {
      labels = ['Tidak Ada Data'];
      data['Tidak Ada Data'] = { visit: 0, keluhan: 0, lainnya: 0, total: 0 };
    }

    series.value = [
      { name: 'Total Keseluruhan', data: labels.map(l => data[l].total) },
      { name: 'Aktivitas Visit', data: labels.map(l => data[l].visit) },
      { name: 'Keluhan/Masukan', data: labels.map(l => data[l].keluhan) },
      { name: 'Lainnya', data: labels.map(l => data[l].lainnya) }
    ]

    chartOptions.value = { ...chartOptions.value, xaxis: { ...chartOptions.value.xaxis, categories: labels } }
    chartKey.value++ 
    chartReady.value = true
  } catch (err) {
    console.error("Gagal update chart:", err)
  }
}

const exportCSV = async () => {
  try {
    isExporting.value = true;
    const [resMinggu, resBulan, resTahun] = await Promise.all([
      api.get('/api/stats/advanced-traffic?filter=minggu'),
      api.get('/api/stats/advanced-traffic?filter=bulan'),
      api.get('/api/stats/advanced-traffic?filter=tahun')
    ]);

    const dateStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const wb = new ExcelJS.Workbook();
    wb.creator = 'SIM CS-Bot';

    // Helper: buat sheet data dengan header perusahaan
    const createSheet = (title, dataObj) => {
      const ws = wb.addWorksheet(title);
      ws.columns = [
        { header: '', key: 'time', width: 22 },
        { header: '', key: 'total', width: 20 },
        { header: '', key: 'visit', width: 18 },
        { header: '', key: 'keluhan', width: 22 },
        { header: '', key: 'lainnya', width: 14 }
      ];

      // Title rows
      ws.mergeCells('A1:E1');
      ws.getCell('A1').value = 'CS-Bot';
      ws.getCell('A1').font = { size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF008996' } };
      ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.mergeCells('A2:E2');
      ws.getCell('A2').value = 'Laporan Trafik Layanan Pelanggan CS-Bot';
      ws.getCell('A2').font = { size: 12, bold: true };
      ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.mergeCells('A3:E3');
      ws.getCell('A3').value = `Dicetak: ${dateStr}`;
      ws.getCell('A3').font = { italic: true };
      ws.getCell('A3').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.addRow([]);

      // Headers dengan warna border
      const headerRow = ws.addRow(['Waktu / Tanggal', 'Total Keseluruhan', 'Aktivitas Visit', 'Keluhan / Masukan', 'Lainnya']);
      headerRow.eachCell((cell) => {
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2F0F1' } };
        cell.font = { bold: true, color: { argb: 'FF006670' } };
        cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
      });

      let totalAll = 0, totalVisit = 0, totalKeluhan = 0, totalLain = 0;
      Object.keys(dataObj).forEach(label => {
        const d = dataObj[label];
        const t = d.total || 0, v = d.visit || 0, k = d.keluhan || 0, l = d.lainnya || 0;
        totalAll += t; totalVisit += v; totalKeluhan += k; totalLain += l;
        const row = ws.addRow([label, t, v, k, l]);
        row.eachCell((cell) => {
          cell.border = { top: { style: 'thin' }, bottom: { style: 'thin' }, left: { style: 'thin' }, right: { style: 'thin' } };
        });
      });

      const totalRow = ws.addRow(['TOTAL', totalAll, totalVisit, totalKeluhan, totalLain]);
      totalRow.eachCell((cell) => {
        cell.font = { bold: true };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF5F5F5' } };
        cell.border = { top: { style: 'medium' }, bottom: { style: 'medium' }, left: { style: 'thin' }, right: { style: 'thin' } };
      });
    };

    // Buat sheet ringkasan
    const createSummarySheet = () => {
      const ws = wb.addWorksheet('Ringkasan');
      ws.columns = [ { width: 25 }, { width: 25 } ];

      ws.mergeCells('A1:B1');
      ws.getCell('A1').value = 'CS-Bot';
      ws.getCell('A1').font = { size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
      ws.getCell('A1').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF008996' } };
      ws.getCell('A1').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.mergeCells('A2:B2');
      ws.getCell('A2').value = 'RINGKASAN LAPORAN TRAFIK CS-BOT';
      ws.getCell('A2').font = { size: 12, bold: true };
      ws.getCell('A2').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.mergeCells('A3:B3');
      ws.getCell('A3').value = `Dicetak: ${dateStr}`;
      ws.getCell('A3').font = { italic: true };
      ws.getCell('A3').alignment = { vertical: 'middle', horizontal: 'center' };

      ws.addRow([]);

      const headerRow = ws.addRow(['Periode', 'Total Tiket']);
      headerRow.eachCell(c => { c.font = { bold: true }; c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE2F0F1' } }; });

      const calcTotal = (d) => Object.values(d).reduce((sum, v) => sum + (v.total || 0), 0);
      ws.addRow(['1 Minggu Terakhir', calcTotal(resMinggu.data)]);
      ws.addRow(['1 Bulan Terakhir', calcTotal(resBulan.data)]);
      ws.addRow(['1 Tahun Terakhir', calcTotal(resTahun.data)]);

      ws.addRow([]);
      ws.addRow(['Dicetak oleh:', userProfile.value.name || '-']);
      ws.addRow(['Bagian:', userProfile.value.bagian || '-']);
      ws.addRow(['NIP:', userProfile.value.nomorPegawai || '-']);
    };

    createSummarySheet();
    createSheet("Mingguan", resMinggu.data);
    createSheet("Bulanan", resBulan.data);
    createSheet("Tahunan", resTahun.data);

    // Save
    const buffer = await wb.xlsx.writeBuffer();
    const blob = new Blob([buffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Laporan_Trafik_CSBot_${dateStr.replace(/\s/g, '_')}.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
  } catch (error) {
    console.error("Gagal mengekspor Excel:", error);
    Swal.fire({
      icon: 'error',
      title: 'Ekspor Gagal',
      text: 'Terjadi kesalahan saat mengunduh laporan Excel.',
      confirmButtonColor: '#d33'
    });
  } finally {
    isExporting.value = false;
  }
}

const isExportingPdf = ref(false)
const isChatLoading = ref(true)

const exportPDF = async () => {
  try {
    isExportingPdf.value = true;
    
    const [resMinggu, resBulan, resTahun] = await Promise.all([
      api.get('/api/stats/advanced-traffic?filter=minggu'),
      api.get('/api/stats/advanced-traffic?filter=bulan'),
      api.get('/api/stats/advanced-traffic?filter=tahun')
    ]);

    const doc = new jsPDF();
    const dateStr = new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' });
    const timeStr = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let pageNum = 0;

    // Helper: Kop Surat
    const addHeader = () => {
      doc.setFillColor(0, 137, 150);
      doc.rect(0, 0, pageWidth, 30, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(15);
      doc.setFont('helvetica', 'bold');
      doc.text("CS-Bot", 14, 13);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text("Laporan Trafik Layanan Pelanggan CS-Bot", 14, 20);
      doc.text(`Dicetak: ${dateStr} pukul ${timeStr} WIB`, 14, 26);
      doc.setTextColor(0, 0, 0);
    };

    // Helper: Footer
    const addFooter = () => {
      pageNum++;
      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text(`Halaman ${pageNum}`, pageWidth - 14, pageHeight - 8, { align: 'right' });
      doc.text("Dokumen digenerate otomatis oleh SIM CS-Bot", 14, pageHeight - 8);
      doc.setTextColor(0, 0, 0);
    };

    // Helper: Hitung total
    const calcTotal = (d) => Object.values(d).reduce((s, v) => s + (v.total || 0), 0);
    const calcCat = (d, c) => Object.values(d).reduce((s, v) => s + (v[c] || 0), 0);

    // ═══ HALAMAN 1: RINGKASAN ═══
    addHeader();

    let currentY = 40;

    // Menambahkan Grafik ke PDF jika tersedia
    if (trafikChartContainer.value) {
      const canvas = await html2canvas(trafikChartContainer.value, { scale: 2 });
      const imgData = canvas.toDataURL('image/png');
      const imgProps = doc.getImageProperties(imgData);
      const pdfWidth = pageWidth - 28;
      const pdfHeight = (imgProps.height * pdfWidth) / imgProps.width;
      
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text("Grafik Trafik Saat Ini", 14, currentY);
      currentY += 5;
      
      doc.addImage(imgData, 'PNG', 14, currentY, pdfWidth, pdfHeight);
      currentY += pdfHeight + 15;
    }

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text("Ringkasan Statistik", 14, currentY);

    autoTable(doc, {
      startY: currentY + 6,
      head: [["Periode", "Total Tiket", "Visit", "Keluhan", "Lainnya"]],
      body: [
        ["1 Minggu Terakhir", calcTotal(resMinggu.data), calcCat(resMinggu.data, 'visit'), calcCat(resMinggu.data, 'keluhan'), calcCat(resMinggu.data, 'lainnya')],
        ["1 Bulan Terakhir", calcTotal(resBulan.data), calcCat(resBulan.data, 'visit'), calcCat(resBulan.data, 'keluhan'), calcCat(resBulan.data, 'lainnya')],
        ["1 Tahun Terakhir", calcTotal(resTahun.data), calcCat(resTahun.data, 'visit'), calcCat(resTahun.data, 'keluhan'), calcCat(resTahun.data, 'lainnya')]
      ],
      theme: 'grid',
      headStyles: { fillColor: false, textColor: 0, fontSize: 9, fontStyle: 'bold', lineWidth: 0.1, lineColor: 200 },
      bodyStyles: { fontSize: 9 },
      styles: { cellPadding: 4, lineColor: 200, lineWidth: 0.1 },
      margin: { left: 14, right: 14 }
    });

    const afterTable = doc.lastAutoTable.finalY + 14;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.text(`Dicetak oleh: ${userProfile.value.name || '-'} (NIP: ${userProfile.value.nomorPegawai || '-'})`, 14, afterTable);
    doc.text(`Bagian: ${userProfile.value.bagian || '-'}`, 14, afterTable + 6);

    addFooter();

    // ═══ Helper: Tabel Data Detail per halaman ═══
    const addDetailPage = (title, dataObj) => {
      doc.addPage();
      addHeader();

      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text(title, 14, 42);
      
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`Berdasarkan data per tanggal: ${dateStr}`, 14, 48);

      const labels = Object.keys(dataObj);
      const rows = labels.map(l => [
        l,
        dataObj[l].total || 0,
        dataObj[l].visit || 0,
        dataObj[l].keluhan || 0,
        dataObj[l].lainnya || 0
      ]);

      // Hitung total
      const totals = [0, 0, 0, 0];
      rows.forEach(r => { totals[0] += r[1]; totals[1] += r[2]; totals[2] += r[3]; totals[3] += r[4]; });
      rows.push(["TOTAL", ...totals]);

      autoTable(doc, {
        startY: 54,
        head: [["Waktu", "Total", "Visit", "Keluhan", "Lainnya"]],
        body: rows,
        theme: 'grid',
        headStyles: { fillColor: false, textColor: 0, fontSize: 9, fontStyle: 'bold', lineWidth: 0.1, lineColor: 200 },
        bodyStyles: { fontSize: 8 },
        styles: { cellPadding: 3, lineColor: 200, lineWidth: 0.1 },
        margin: { left: 14, right: 14 },
        didParseCell: (data) => {
          if (data.section === 'body' && data.row.index === rows.length - 1) {
            data.cell.styles.fontStyle = 'bold';
            data.cell.styles.fillColor = [245, 245, 245];
          }
        }
      });

      addFooter();
    };

    // ═══ HALAMAN 2-4 ═══
    addDetailPage("Data Detail \u2014 1 Minggu Terakhir", resMinggu.data);
    addDetailPage("Data Detail \u2014 1 Bulan Terakhir", resBulan.data);
    addDetailPage("Data Detail \u2014 1 Tahun Terakhir", resTahun.data);

    const fileDate = new Date().toLocaleDateString('id-ID').replace(/\//g, '-');
    doc.save(`Laporan_Trafik_CSBot_${fileDate}.pdf`);

  } catch (error) {
    console.error("Gagal mengekspor PDF:", error);
    Swal.fire({
      icon: 'error',
      title: 'Ekspor Gagal',
      text: 'Terjadi kesalahan saat mengunduh laporan PDF. Detail: ' + error.message,
      confirmButtonColor: '#d33'
    });
  } finally {
    isExportingPdf.value = false;
  }
}

const initDashboard = async () => {
  const data = getUserAccount()
  if (data && Object.keys(data).length > 0) userProfile.value = data

  await fetchChats();

  // Inisialisasi koneksi Socket Real-time
  dashboardSocket = io(import.meta.env.VITE_API_URL || 'http://localhost:3000', { withCredentials: true });
  
  dashboardSocket.on('new_message', (data) => {
    if (isModalOpen.value && selectedChat.value && selectedChat.value.id === data.ticketId) {
      chatMessages.value.push(data.message);
      scrollToBottom();
    }
    fetchChats();
  });

  // Sinkronisasi status tiket (misal: diambil alih admin lain)
  dashboardSocket.on('chat_updated', () => {
    fetchChats();
  });
}

const fetchChats = async () => {
  isChatLoading.value = true;
  try {
    const resChat = await api.get('/api/chats')
    stats.value.chatList = resChat.data 
    stats.value.totalAntrian = resChat.data.length
    stats.value.perluAdmin = resChat.data.filter(c => c.status === 'PERLU ADMIN').length
    await fetchAdvancedStats()
  } catch (err) {
    console.error("Dashboard Sync Error:", err)
  } finally {
    isChatLoading.value = false;
  }
}

// Membuka Log Percakapan
const isModalOpen = ref(false)
const selectedChat = ref(null)
const chatMessages = ref([])
const chatContainer = ref(null)

// Fungsi untuk scroll ke bawah
const scrollToBottom = () => {
  nextTick(() => {
    if (chatContainer.value) {
      chatContainer.value.scrollTop = chatContainer.value.scrollHeight
    }
  })
}

// Fungsi untuk membuka detail chat
const openChatDetail = async (chat) => {
  selectedChat.value = chat
  isModalOpen.value = true
  await fetchMessages()
}

const fetchMessages = async () => {
  if (!selectedChat.value) return
  try {
    const res = await api.get(`/api/chats/${selectedChat.value.id}/messages`)
    const previousLength = chatMessages.value.length
    // Mengambil .messages karena response API berbentuk { messages, hasMore, nextCursor }
    chatMessages.value = res.data.messages || []
    
    // Auto-scroll bila ada pesan baru
    if (chatMessages.value.length > previousLength) {
      scrollToBottom()
    }
  } catch (err) {
    console.error("Gagal ambil pesan:", err)
  }
}

const closeModal = () => {
  isModalOpen.value = false
  selectedChat.value = null
}

onMounted(initDashboard)
onUnmounted(() => { if (dashboardSocket) dashboardSocket.disconnect() })
</script>