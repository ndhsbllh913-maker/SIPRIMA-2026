export const CODE_GS_TEMPLATE = `/**
 * GOOGLE APPS SCRIPT (Code.gs)
 * Sistem Laporan Sarpras & Bagian Umum STIBA Makassar
 * 
 * Terliput Laporan:
 * 1. Laporan Harian Kerusakan & Perbaikan
 * 2. Pengadaan Sparepart & Refund / Pengembalian Anggaran
 * 3. Inventaris Aset & Peminjaman
 * 4. Jadwal Pemeliharaan Berkala (Maintenance)
 * 
 * Petunjuk Penggunaan:
 * 1. Buka Google Sheets Anda -> Ekstensi -> Apps Script
 * 2. Paste kode ini di Code.gs
 * 3. Buat file HTML baru bernama 'Index.html' lalu paste kode HTML template
 * 4. Klik Deploy -> New deployment -> Pilih Web app -> Akses 'Anyone'
 */

function doGet(e) {
  var template = HtmlService.createTemplateFromFile('Index');
  return template.evaluate()
    .setTitle('Cetak Laporan Sarpras STIBA Makassar')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/**
 * 1. Mengambil data Laporan Harian Kerusakan dari Google Sheets
 */
function getDataLaporanHarian() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Laporan_Harian");
  if (!sheet) return getMockLaporanHarian();
  
  var data = sheet.getDataRange().getValues();
  var result = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    result.push({
      id: row[0] || ('LAP-' + i),
      tanggal: row[1] ? Utilities.formatDate(new Date(row[1]), "GMT+8", "yyyy-MM-dd") : "-",
      kategori: row[2] || "-",
      lokasi: row[3] || "-",
      deskripsi: row[4] || "-",
      pelapor: row[5] || "-",
      petugas: row[6] || "-",
      status: row[7] || "PROSES",
      unit: row[8] || "-"
    });
  }
  return result;
}

/**
 * 2. Mengambil data Pengajuan Sparepart & Refund Anggaran
 */
function getDataPengadaanSparepart() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Pengadaan_Sparepart");
  if (!sheet) return getMockPengadaanSparepart();
  
  var data = sheet.getDataRange().getValues();
  var result = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    result.push({
      id: row[0] || ('SP-' + i),
      namaBarang: row[1] || "-",
      kebutuhan: row[2] || "-",
      jumlah: row[3] || 1,
      perkiraanHarga: row[4] || "Rp 0",
      status: row[5] || "MENUNGGU ACC",
      unit: row[6] || "-",
      diajukanOleh: row[7] || "-",
      anggaranKegiatan: row[8] || "-",
      realisasiBiaya: row[9] || "Rp 0",
      jumlahPengembalian: row[10] || "Rp 0",
      statusPengembalian: row[11] || "NIHIL",
      keteranganPengembalian: row[12] || "-"
    });
  }
  return result;
}

/**
 * 3. Mengambil data Inventaris Aset & Peminjaman
 */
function getDataInventarisAset() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Data_Aset");
  if (!sheet) return getMockDataAset();
  
  var data = sheet.getDataRange().getValues();
  var result = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    result.push({
      kodeAset: row[0] || "-",
      namaAset: row[1] || "-",
      kategori: row[2] || "-",
      lokasi: row[3] || "-",
      kondisi: row[4] || "BAIK",
      jumlah: row[5] || 1,
      penanggungJawab: row[6] || "-"
    });
  }
  return result;
}

/**
 * 4. Mengambil data Jadwal Maintenance Pemeliharaan
 */
function getDataJadwalMaintenance() {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("Jadwal_Maintenance");
  if (!sheet) return getMockJadwalMaintenance();
  
  var data = sheet.getDataRange().getValues();
  var result = [];
  
  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    if (!row[0]) continue;
    result.push({
      id: row[0] || ("MNT-" + i),
      namaAreaPerangkat: row[1] || "-",
      jenisPerawatan: row[2] || "-",
      frekuensi: row[3] || "Mingguan",
      tanggalRencana: row[4] ? Utilities.formatDate(new Date(row[4]), "GMT+8", "yyyy-MM-dd") : "-",
      petugas: row[5] || "-",
      status: row[6] || "TERJADWAL"
    });
  }
  return result;
}

// MOCK DATA CADANGAN
function getMockLaporanHarian() {
  return [
    { id: 'LAP-101', tanggal: '2026-06-10', kategori: 'PLUMBING', lokasi: 'Asrama Putra Lt.2', deskripsi: 'Kran air wudhu bocor halus', pelapor: 'Ahmad (Mahasiswa)', petugas: 'Abdurrahman (Teknisi)', status: 'SELESAI', unit: 'TEKNISI' },
    { id: 'LAP-102', tanggal: '2026-06-11', kategori: 'LISTRIK', lokasi: 'Gedung Kuliah B-03', deskripsi: 'Lampu utama redup & berkedip', pelapor: 'Ustadz Abdullah', petugas: 'Safar (Teknisi)', status: 'PROSES', unit: 'TEKNISI' }
  ];
}

function getMockPengadaanSparepart() {
  return [
    { id: 'SP-001', namaBarang: 'Kabel Listrik NYM 2x1.5 (Roll)', kebutuhan: 'Perbaikan Lampu Koridor', jumlah: 2, perkiraanHarga: 'Rp 600.000', status: 'MENUNGGU ACC', unit: 'TEKNISI', diajukanOleh: 'Safar', anggaranKegiatan: 'Perbaikan Jaringan Listrik', realisasiBiaya: 'Rp 0', jumlahPengembalian: 'Rp 0', statusPengembalian: 'NIHIL' },
    { id: 'SP-002', namaBarang: 'Lampu LED Philips 12W', kebutuhan: 'Stok Cadangan Gedung Utama', jumlah: 15, perkiraanHarga: 'Rp 675.000', status: 'DISETUJUI', unit: 'TEKNISI', diajukanOleh: 'Tajuddin', anggaranKegiatan: 'Perbaikan Bangunan', realisasiBiaya: 'Rp 525.000', jumlahPengembalian: 'Rp 150.000', statusPengembalian: 'DIKEMBALIKAN', keteranganPengembalian: 'Diskon grosir toko listrik, sisa Rp 150.000 dikembalikan ke Kas.' }
  ];
}

function getMockDataAset() {
  return [
    { kodeAset: 'AST-001', namaAset: 'Proyektor Epson EB-X400', kategori: 'Elektronik', lokasi: 'Ruang Rapat Utama', kondisi: 'BAIK', jumlah: 1, penanggungJawab: 'PJ Layanan' },
    { kodeAset: 'AST-002', namaAset: 'Sound System Portable Wireless', kategori: 'Sound', lokasi: 'Gudang Sarpras', kondisi: 'PERLU_PERBAIKAN', jumlah: 2, penanggungJawab: 'PJ Peralatan' }
  ];
}

function getMockJadwalMaintenance() {
  return [
    { id: 'MNT-001', namaAreaPerangkat: 'AC Split R. Pimpinan & Dosen', jenisPerawatan: 'Cuci AC & Cek Freon', frekuensi: 'Bulanan', tanggalRencana: '2026-06-15', petugas: 'Teknisi AC (Safar)', status: 'TERJADWAL' },
    { id: 'MNT-002', namaAreaPerangkat: 'Pompa Air Utama & Toren Masjid', jenisPerawatan: 'Pembersihan Filter & Cek Otomatis', frekuensi: 'Mingguan', tanggalRencana: '2026-06-12', petugas: 'Abdurrahman', status: 'SELESAI' }
  ];
}`;

export const INDEX_HTML_TEMPLATE = `<!DOCTYPE html>
<html>
<head>
  <base target="_top">
  <title>Cetak Laporan Sarpras STIBA Makassar</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @media print {
      .no-print { display: none !important; }
      body { background: #ffffff !important; color: #000000 !important; font-size: 11pt; }
      .page-break { page-break-after: always; }
      table { width: 100% !important; border-collapse: collapse !important; }
      th, td { border: 1px solid #000000 !important; padding: 5px !important; }
    }
  </style>
</head>
<body class="bg-neutral-100 text-neutral-800 font-sans p-4 sm:p-8">
  <div class="max-w-6xl mx-auto bg-white p-6 sm:p-10 rounded-2xl shadow-lg border border-neutral-200">
    
    <!-- KOP SURAT RESMI -->
    <div class="flex items-center justify-between border-b-4 border-emerald-800 pb-4 mb-6">
      <div class="flex items-center gap-4">
        <div class="w-16 h-16 bg-emerald-800 rounded-full flex items-center justify-center text-white font-black text-xl shadow-md">
          STIBA
        </div>
        <div>
          <h2 class="text-xl font-bold text-neutral-900 tracking-tight">SEKOLAH TINGGI ILMU ISLAM DAN BAHASA ARAB (STIBA) MAKASSAR</h2>
          <p class="text-xs text-neutral-600 font-semibold">BAGIAN UMUM & SARANA PRASARANA (SARPRAS)</p>
          <p class="text-[11px] text-neutral-500">Jl. Manggala 03 No. 1, Manggala, Kec. Manggala, Kota Makassar, Sulawesi Selatan</p>
        </div>
      </div>
      <div class="text-right no-print">
        <button onclick="window.print()" class="px-5 py-2.5 bg-emerald-700 text-white rounded-xl font-bold text-xs shadow-md hover:bg-emerald-800 transition flex items-center gap-2 cursor-pointer">
          🖨️ Cetak / Simpan PDF
        </button>
      </div>
    </div>

    <!-- FILTER MODES (NO-PRINT) -->
    <div class="no-print bg-neutral-50 p-4 rounded-xl border border-neutral-200 mb-6 flex flex-wrap gap-2 items-center justify-between">
      <div class="flex flex-wrap gap-2">
        <button onclick="showSection('laporan')" id="btn-laporan" class="px-4 py-2 text-xs font-bold rounded-lg bg-emerald-800 text-white shadow-xs">1. Laporan Harian</button>
        <button onclick="showSection('sparepart')" id="btn-sparepart" class="px-4 py-2 text-xs font-bold rounded-lg bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100">2. Pengadaan & Refund</button>
        <button onclick="showSection('aset')" id="btn-aset" class="px-4 py-2 text-xs font-bold rounded-lg bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100">3. Inventaris Aset</button>
        <button onclick="showSection('maintenance')" id="btn-maintenance" class="px-4 py-2 text-xs font-bold rounded-lg bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100">4. Pemeliharaan Berkala</button>
      </div>
      <div class="text-xs font-semibold text-neutral-500">
        Status: <span id="sync-status" class="text-emerald-700 font-bold">Terhubung ke GS</span>
      </div>
    </div>

    <!-- 1. SECTION LAPORAN HARIAN KERUSAKAN -->
    <div id="section-laporan" class="report-section">
      <div class="text-center mb-6">
        <h3 class="text-lg font-bold uppercase text-neutral-900 border-b border-neutral-300 pb-1 inline-block">REKAPITULASI LAPORAN KERUSAKAN & KEGIATAN HARIAN</h3>
        <p class="text-xs text-neutral-500 mt-1">Periode Operasional Bagian Umum & Sarpras STIBA Makassar</p>
      </div>

      <table class="w-full text-xs border border-neutral-300 rounded-lg overflow-hidden">
        <thead class="bg-emerald-900 text-white text-left font-bold uppercase tracking-wider">
          <tr>
            <th class="p-2 border border-neutral-300 text-center">No</th>
            <th class="p-2 border border-neutral-300">ID Laporan</th>
            <th class="p-2 border border-neutral-300">Tanggal</th>
            <th class="p-2 border border-neutral-300">Kategori / Unit</th>
            <th class="p-2 border border-neutral-300">Lokasi & Deskripsi</th>
            <th class="p-2 border border-neutral-300">Pelapor</th>
            <th class="p-2 border border-neutral-300">Petugas PJ</th>
            <th class="p-2 border border-neutral-300 text-center">Status</th>
          </tr>
        </thead>
        <tbody id="tbody-laporan" class="divide-y divide-neutral-200">
          <tr><td colspan="8" class="p-4 text-center text-neutral-400">Memuat data...</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 2. SECTION PENGADAAN SPAREPART & REFUND -->
    <div id="section-sparepart" class="report-section hidden">
      <div class="text-center mb-6">
        <h3 class="text-lg font-bold uppercase text-neutral-900 border-b border-neutral-300 pb-1 inline-block">REKAPITULASI PENGAJUAN SPAREPART & PENGEMBALIAN ANGGARAN (REFUND)</h3>
        <p class="text-xs text-neutral-500 mt-1">Rencana Anggaran Biaya (RAB) vs Realisasi Belanja & Kas Masuk Pengembalian</p>
      </div>

      <table class="w-full text-xs border border-neutral-300 rounded-lg overflow-hidden">
        <thead class="bg-amber-800 text-white text-left font-bold uppercase tracking-wider">
          <tr>
            <th class="p-2 border border-neutral-300 text-center">No</th>
            <th class="p-2 border border-neutral-300">Nama Barang & Kebutuhan</th>
            <th class="p-2 border border-neutral-300">Program Anggaran</th>
            <th class="p-2 border border-neutral-300 text-right">RAB Disetujui</th>
            <th class="p-2 border border-neutral-300 text-right">Realisasi Belanja</th>
            <th class="p-2 border border-neutral-300 text-right">Sisa Pengembalian</th>
            <th class="p-2 border border-neutral-300 text-center">Status Refund</th>
            <th class="p-2 border border-neutral-300">Keterangan</th>
          </tr>
        </thead>
        <tbody id="tbody-sparepart" class="divide-y divide-neutral-200">
          <tr><td colspan="8" class="p-4 text-center text-neutral-400">Memuat data...</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 3. SECTION INVENTARIS ASET -->
    <div id="section-aset" class="report-section hidden">
      <div class="text-center mb-6">
        <h3 class="text-lg font-bold uppercase text-neutral-900 border-b border-neutral-300 pb-1 inline-block">LAPORAN INVENTARIS ASET & SARANA PRASARANA</h3>
        <p class="text-xs text-neutral-500 mt-1">Daftar Aset Aktif, Kondisi, dan Penanggung Jawab Kampus</p>
      </div>

      <table class="w-full text-xs border border-neutral-300 rounded-lg overflow-hidden">
        <thead class="bg-indigo-900 text-white text-left font-bold uppercase tracking-wider">
          <tr>
            <th class="p-2 border border-neutral-300 text-center">No</th>
            <th class="p-2 border border-neutral-300">Kode Aset</th>
            <th class="p-2 border border-neutral-300">Nama Barang Inventaris</th>
            <th class="p-2 border border-neutral-300">Kategori</th>
            <th class="p-2 border border-neutral-300">Lokasi Penempatan</th>
            <th class="p-2 border border-neutral-300 text-center">Jumlah</th>
            <th class="p-2 border border-neutral-300 text-center">Kondisi</th>
            <th class="p-2 border border-neutral-300">Penanggung Jawab</th>
          </tr>
        </thead>
        <tbody id="tbody-aset" class="divide-y divide-neutral-200">
          <tr><td colspan="8" class="p-4 text-center text-neutral-400">Memuat data...</td></tr>
        </tbody>
      </table>
    </div>

    <!-- 4. SECTION JADWAL MAINTENANCE -->
    <div id="section-maintenance" class="report-section hidden">
      <div class="text-center mb-6">
        <h3 class="text-lg font-bold uppercase text-neutral-900 border-b border-neutral-300 pb-1 inline-block">JADWAL PEMELIHARAAN BERKALA (MAINTENANCE)</h3>
        <p class="text-xs text-neutral-500 mt-1">Program Perawatan Rutin Perangkat, Fasilitas & Gedung STIBA Makassar</p>
      </div>

      <table class="w-full text-xs border border-neutral-300 rounded-lg overflow-hidden">
        <thead class="bg-blue-900 text-white text-left font-bold uppercase tracking-wider">
          <tr>
            <th class="p-2 border border-neutral-300 text-center">No</th>
            <th class="p-2 border border-neutral-300">Area / Perangkat Target</th>
            <th class="p-2 border border-neutral-300">Jenis Perawatan</th>
            <th class="p-2 border border-neutral-300">Frekuensi</th>
            <th class="p-2 border border-neutral-300">Rencana Tanggal</th>
            <th class="p-2 border border-neutral-300">Petugas Pelaksana</th>
            <th class="p-2 border border-neutral-300 text-center">Status</th>
          </tr>
        </thead>
        <tbody id="tbody-maintenance" class="divide-y divide-neutral-200">
          <tr><td colspan="7" class="p-4 text-center text-neutral-400">Memuat data...</td></tr>
        </tbody>
      </table>
    </div>

    <!-- TANDA TANGAN DOKUMEN RESMI -->
    <div class="mt-12 pt-6 border-t border-neutral-300 grid grid-cols-2 gap-8 text-center text-xs text-neutral-800">
      <div>
        <p class="mb-1 font-semibold">Mengetahui,</p>
        <p class="font-bold text-neutral-900 uppercase">Kepala Bagian Umum STIBA Makassar</p>
        <div class="h-16"></div>
        <p class="font-bold text-neutral-900 underline">( _______________________ )</p>
        <p class="text-[10px] text-neutral-500">NIP / NIDN: ................................</p>
      </div>
      <div>
        <p class="mb-1 font-semibold">Makassar, <span id="current-date-print"></span></p>
        <p class="font-bold text-neutral-900 uppercase">Koordinator Sarpras & Pemeliharaan</p>
        <div class="h-16"></div>
        <p class="font-bold text-neutral-900 underline">( _______________________ )</p>
        <p class="text-[10px] text-neutral-500">Petugas Sarpras STIBA Makassar</p>
      </div>
    </div>

  </div>

  <script>
    document.getElementById('current-date-print').innerText = new Date().toLocaleDateString('id-ID', {
      day: 'numeric', month: 'long', year: 'numeric'
    });

    function showSection(sectionId) {
      document.querySelectorAll('.report-section').forEach(el => el.classList.add('hidden'));
      document.getElementById('section-' + sectionId).classList.remove('hidden');

      const btnMap = {
        'laporan': 'btn-laporan',
        'sparepart': 'btn-sparepart',
        'aset': 'btn-aset',
        'maintenance': 'btn-maintenance'
      };

      Object.keys(btnMap).forEach(key => {
        const btn = document.getElementById(btnMap[key]);
        if (key === sectionId) {
          btn.className = "px-4 py-2 text-xs font-bold rounded-lg bg-emerald-800 text-white shadow-xs";
        } else {
          btn.className = "px-4 py-2 text-xs font-bold rounded-lg bg-white border border-neutral-300 text-neutral-700 hover:bg-neutral-100";
        }
      });
    }

    // Load Data via google.script.run
    window.onload = function() {
      if (typeof google !== 'undefined' && google.script && google.script.run) {
        google.script.run.withSuccessHandler(renderLaporan).getDataLaporanHarian();
        google.script.run.withSuccessHandler(renderSparepart).getDataPengadaanSparepart();
        google.script.run.withSuccessHandler(renderAset).getDataInventarisAset();
        google.script.run.withSuccessHandler(renderMaintenance).getDataJadwalMaintenance();
      } else {
        document.getElementById('sync-status').innerText = 'Mode Preview (Dev)';
      }
    };

    function renderLaporan(data) {
      const tbody = document.getElementById('tbody-laporan');
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-neutral-400">Tidak ada data laporan.</td></tr>';
        return;
      }
      tbody.innerHTML = data.map((item, index) => \`
        <tr class="hover:bg-neutral-50">
          <td class="p-2 border text-center">\${index + 1}</td>
          <td class="p-2 border font-bold text-neutral-900">\${item.id}</td>
          <td class="p-2 border">\${item.tanggal}</td>
          <td class="p-2 border font-semibold">\${item.kategori} / \${item.unit}</td>
          <td class="p-2 border"><strong>\${item.lokasi}</strong> - \${item.deskripsi}</td>
          <td class="p-2 border">\${item.pelapor}</td>
          <td class="p-2 border">\${item.petugas}</td>
          <td class="p-2 border text-center font-bold">\${item.status}</td>
        </tr>
      \`).join('');
    }

    function renderSparepart(data) {
      const tbody = document.getElementById('tbody-sparepart');
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-neutral-400">Tidak ada data sparepart.</td></tr>';
        return;
      }
      tbody.innerHTML = data.map((item, index) => \`
        <tr class="hover:bg-neutral-50">
          <td class="p-2 border text-center">\${index + 1}</td>
          <td class="p-2 border font-bold">\${item.namaBarang} (\${item.jumlah} Pcs) <br/><span class="text-[10px] font-normal text-neutral-500">\${item.kebutuhan}</span></td>
          <td class="p-2 border">\${item.anggaranKegiatan}</td>
          <td class="p-2 border text-right font-bold text-neutral-900">\${item.perkiraanHarga}</td>
          <td class="p-2 border text-right font-semibold text-emerald-800">\${item.realisasiBiaya || 'Rp 0'}</td>
          <td class="p-2 border text-right font-bold text-amber-700">\${item.jumlahPengembalian || 'Rp 0'}</td>
          <td class="p-2 border text-center font-bold">\${item.statusPengembalian || 'NIHIL'}</td>
          <td class="p-2 border text-[11px] text-neutral-600">\${item.keteranganPengembalian || '-'}</td>
        </tr>
      \`).join('');
    }

    function renderAset(data) {
      const tbody = document.getElementById('tbody-aset');
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="p-4 text-center text-neutral-400">Tidak ada data aset.</td></tr>';
        return;
      }
      tbody.innerHTML = data.map((item, index) => \`
        <tr class="hover:bg-neutral-50">
          <td class="p-2 border text-center">\${index + 1}</td>
          <td class="p-2 border font-mono font-bold">\${item.kodeAset}</td>
          <td class="p-2 border font-bold">\${item.namaAset}</td>
          <td class="p-2 border">\${item.kategori}</td>
          <td class="p-2 border">\${item.lokasi}</td>
          <td class="p-2 border text-center font-semibold">\${item.jumlah}</td>
          <td class="p-2 border text-center font-bold">\${item.kondisi}</td>
          <td class="p-2 border">\${item.penanggungJawab}</td>
        </tr>
      \`).join('');
    }

    function renderMaintenance(data) {
      const tbody = document.getElementById('tbody-maintenance');
      if (!data || data.length === 0) {
        tbody.innerHTML = '<tr><td colspan="7" class="p-4 text-center text-neutral-400">Tidak ada data pemeliharaan.</td></tr>';
        return;
      }
      tbody.innerHTML = data.map((item, index) => \`
        <tr class="hover:bg-neutral-50">
          <td class="p-2 border text-center">\${index + 1}</td>
          <td class="p-2 border font-bold">\${item.namaAreaPerangkat}</td>
          <td class="p-2 border">\${item.jenisPerawatan}</td>
          <td class="p-2 border">\${item.frekuensi}</td>
          <td class="p-2 border">\${item.tanggalRencana}</td>
          <td class="p-2 border">\${item.petugas}</td>
          <td class="p-2 border text-center font-bold">\${item.status}</td>
        </tr>
      \`).join('');
    }
  </script>
</body>
</html>`;
