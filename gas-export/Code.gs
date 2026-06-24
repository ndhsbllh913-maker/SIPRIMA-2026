function doGet(e) {
  // Tambahan untuk fitur sinkronisasi/backup data berupa JSON
  if (e && e.parameter && e.parameter.action === 'export_json') {
    const backupData = {
      reports: getReports(),
      users: getUsers(),
      settings: getSettings(),
      exportDate: new Date().toISOString()
    };
    return ContentService.createTextOutput(JSON.stringify(backupData))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('SI-PRIMA App')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

// Konfigurasi Database (ID Spreadsheet)
// Ganti dengan ID Spreadsheet Anda jika Anda deploy di luar Container-bound Script
const SPREADSHEET_ID = '1GFlYn5O2Xy7LTgCXT3mleRgspiuO-SEJ3OfYpKH0eww';

// Menampung status inisialisasi agar tidak mengulang pengecekan berkali-kali dalam satu request
var isInitialized = false;

function getDb() {
  let db = null;
  // Prioritas 1: Gunakan active spreadsheet jika script bound dengan sheet
  try {
    db = SpreadsheetApp.getActiveSpreadsheet();
  } catch (e) {
    // bukan container bound
  }

  // Prioritas 2: Gunakan ID jika diset
  if (!db) {
    try {
      if (SPREADSHEET_ID && SPREADSHEET_ID !== 'GANTI_DENGAN_ID_SPREADSHEET_ANDA') {
        db = SpreadsheetApp.openById(SPREADSHEET_ID);
      }
    } catch (e) {
      // gagal buka dengan ID
    }
  }

  if (!db) {
    throw new Error('Koneksi Spreadsheet Gagal: Pastikan ID Spreadsheet sudah diset atau jalankan script sebagai Container-Bound.');
  }

  // Auto-Inisialisasi tabel jika belum ada
  if (!isInitialized) {
    initDatabase(db);
    isInitialized = true;
  }

  return db;
}

// Inisialisasi Database Sheet kosong secara otomatis jika baru dipasang
function initDatabase(db) {
  // 1. Inisialisasi Sheet "Users"
  let usersSheet = db.getSheetByName('Users');
  if (!usersSheet) {
    usersSheet = db.insertSheet('Users');
    const headers = ['id', 'name', 'role', 'nim', 'asrama', 'kamar', 'noWa'];
    usersSheet.appendRow(headers);
    
    // Tambah data user tiruan agar bisa login langsung di GAS
    const mockUsers = [
      ['u0a', 'Pengelola', 'PENGELOLA', '', '', '', '081100001111'],
      ['u0b', 'Dosen', 'DOSEN', '', '', '', '081122223333'],
      ['u1', 'Mahasiswa', 'MAHASISWA', '12345678', 'Asrama Putra', '101', '081234567890'],
      ['u12', 'Sivitas Luar', 'UMUM', '', '', '', '085566667777'],
      ['u4', 'Tajuddin dg Tarru (Kordinator)', 'TEKNISI_KANTOR', '', '', '', '085255237905'],
      ['u13', 'Safar (Teknisi)', 'TEKNISI_KANTOR', '', '', '', '085397969727'],
      ['u14', 'Abdurrahman (Teknisi)', 'TEKNISI_KANTOR', '', '', '', '081238708227'],
      ['u15', 'Baso Hamka (Teknisi)', 'TEKNISI_KANTOR', '', '', '', '085298035500'],
      ['u16', 'Ibrahim (Teknisi)', 'TEKNISI_KANTOR', '', '', '', '082292218642'],
      ['u17', 'Amin (Teknisi)', 'TEKNISI_KANTOR', '', '', '', '085338351404'],
      ['u48', 'Saypul (Teknisi)', 'TEKNISI_KANTOR', '', '', '', ''],
      ['u8', 'Ary Rosary (Kordinator)', 'KEAMANAN', '', '', '', '081199998888'],
      ['u18', 'Petugas Keamanan 2', 'KEAMANAN', '', '', '', '081122334455'],
      ['u9', 'Hamka Haeruddin (Kordinator)', 'KEBERSIHAN', '', '', '', '081177776666'],
      ['u19', 'Petugas Kebersihan 2', 'KEBERSIHAN', '', '', '', '081144556677'],
      ['u10', 'Petugas Layanan 1', 'LAYANAN', '', '', '', '081155554444'],
      ['u61', 'Petugas Asrama 1', 'PETUGAS_ASRAMA', '', '', '', ''],
      ['u5', 'Bagian Umum', 'ADMIN', '', '', '', ''],
      ['u71', 'Pimpinan', 'PIMPINAN', '', '', '', '']
    ];
    
    mockUsers.forEach(row => {
      usersSheet.appendRow(row);
    });
  }
  
  // 2. Inisialisasi Sheet "Reports"
  let reportsSheet = db.getSheetByName('Reports');
  if (!reportsSheet) {
    reportsSheet = db.insertSheet('Reports');
    const headers = [
      'id', 'pelaporId', 'namaPelapor', 'noWaPelapor', 'rolePelapor', 
      'tipeLaporan', 'nim', 'asrama', 'kamar', 'kategori', 
      'jenisKerusakan', 'deskripsi', 'fotoUrl', 'shift', 
      'areaPenugasan', 'inventaris', 'kondisiLingkungan', 'logistikHabis', 
      'jenisLayanan', 'tanggalLapor', 'status', 'teknisiId', 
      'namaTeknisi', 'fotoPerbaikanUrl', 'tanggalSelesai', 'logs'
    ];
    reportsSheet.appendRow(headers);
    
    // Tambah data awal laporan agar sistem terlihat sudah berjalan
    const sampleReports = [
      [
        'REP-001', 'u1', 'Mahasiswa', '081234567890', 'MAHASISWA',
        'KERUSAKAN', '12345678', 'Asrama Putra', '101', 'RINGAN',
        'Lampu Putus', 'Lampu kamar mandi putus sejak kemarin malam.', '', '',
        '', '', '', '', '',
        new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), 'SELESAI', 'u4',
        'Tajuddin dg Tarru (Kordinator)', '', new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
        JSON.stringify([
          { status: 'MENUNGGU', timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), by: 'Mahasiswa' },
          { status: 'DIPROSES', timestamp: new Date(Date.now() - 1.5 * 24 * 60 * 60 * 1000).toISOString(), by: 'Tajuddin dg Tarru (Kordinator)' },
          { status: 'SELESAI', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), by: 'Tajuddin dg Tarru (Kordinator)' }
        ])
      ],
      [
        'REP-002', 'u1', 'Mahasiswa', '081234567890', 'MAHASISWA',
        'KERUSAKAN', '12345678', 'Asrama Putra', '101', 'BERAT',
        'Mesin Air Rusak', 'Air tidak mengalir sama sekali di lantai 2.', '', '',
        '', '', '', '', '',
        new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), 'DIPROSES', 'u4',
        'Tajuddin dg Tarru (Kordinator)', '', '',
        JSON.stringify([
          { status: 'MENUNGGU', timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), by: 'Mahasiswa' },
          { status: 'DIPROSES', timestamp: new Date(Date.now() - 0.5 * 24 * 60 * 60 * 1000).toISOString(), by: 'Tajuddin dg Tarru (Kordinator)' }
        ])
      ]
    ];
    
    sampleReports.forEach(row => {
      reportsSheet.appendRow(row);
    });
  }

  // 3. Inisialisasi Sheet "Settings"
  let settingsSheet = db.getSheetByName('Settings');
  if (!settingsSheet) {
    settingsSheet = db.insertSheet('Settings');
    settingsSheet.appendRow(['Key', 'Value']);
    
    const defaultSettings = [
      ['pjPengelola', ''],
      ['pjKeamanan', '081199998888'],
      ['pjTeknisi', '081238708227'],
      ['pjKebersihanLayanan', '081177776666'],
      ['pjIbnuAbbas', '628...'],
      ['pjIbnuUmar', '628...']
    ];
    
    defaultSettings.forEach(row => {
      settingsSheet.appendRow(row);
    });
  }
}

// --- FUNGSI UNTUK LAPORAN ---

function getReports() {
  const sheet = getDb().getSheetByName('Reports');
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  const headers = data.shift(); // Hapus header
  
  return data.map(row => {
    let report = {};
    headers.forEach((header, index) => {
      let val = row[index];
      const isString = typeof val === 'string';
      
      // Auto-parse JSON strings (seperti array logs)
      if (isString && (val.trim().indexOf('[') === 0 || val.trim().indexOf('{') === 0)) {
        try {
          val = JSON.parse(val);
        } catch (e) {
          // Gagal parse, biarkan sebagai teks biasa
        }
      } else if (val instanceof Date) {
        val = val.toISOString(); // Convert Date objects to strings
      }
      
      if (header === 'rolePelapor' && typeof val === 'string') {
        val = val.trim().toUpperCase();
      }
      if (header === 'status' && typeof val === 'string') {
        val = val.trim().toUpperCase();
      }
      
      report[header] = val;
    });
    return report;
  });
}

function addReport(reportData) {
  const sheet = getDb().getSheetByName('Reports');
  if (!sheet) return { success: false, error: 'Reports sheet not found' };
  
  // Ambil header saat ini
  let headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  
  // Bandingkan dengan header yang seharusnya lengkap
  const expectedHeaders = [
    'id', 'pelaporId', 'namaPelapor', 'noWaPelapor', 'rolePelapor', 
    'tipeLaporan', 'nim', 'asrama', 'kamar', 'kategori', 
    'jenisKerusakan', 'deskripsi', 'fotoUrl', 'shift', 
    'areaPenugasan', 'inventaris', 'kondisiLingkungan', 'logistikHabis', 
    'jenisLayanan', 'tanggalLapor', 'status', 'teknisiId', 
    'namaTeknisi', 'fotoPerbaikanUrl', 'tanggalSelesai', 'estimasiSelesai', 'logs'
  ];
  
  let hasChanges = false;
  expectedHeaders.forEach(eh => {
    if (headers.indexOf(eh) === -1) {
      headers.push(eh);
      hasChanges = true;
    }
  });
  
  if (hasChanges) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  
  const newRow = headers.map(header => {
    if (header === 'id') return reportData.id || ('REP-' + Math.floor(1000 + Math.random() * 9000));
    if (header === 'tanggalLapor') return reportData.tanggalLapor || new Date().toISOString();
    if (header === 'status') return (reportData.status || 'MENUNGGU').trim().toUpperCase();
    
    let val = reportData[header];
    if (val !== undefined && val !== null && (typeof val === 'object' || Array.isArray(val))) {
      return JSON.stringify(val);
    }
    return val !== undefined && val !== null ? val : '';
  });
  
  try {
    sheet.appendRow(newRow);
    return { success: true, message: 'Laporan berhasil ditambahkan' };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}

function updateReport(id, updates) {
  const sheet = getDb().getSheetByName('Reports');
  if (!sheet) return { success: false, error: 'Reports sheet not found' };
  
  let headers = sheet.getRange(1, 1, 1, Math.max(1, sheet.getLastColumn())).getValues()[0];
  const expectedHeaders = [
    'id', 'pelaporId', 'namaPelapor', 'noWaPelapor', 'rolePelapor', 
    'tipeLaporan', 'nim', 'asrama', 'kamar', 'kategori', 
    'jenisKerusakan', 'deskripsi', 'fotoUrl', 'shift', 
    'areaPenugasan', 'inventaris', 'kondisiLingkungan', 'logistikHabis', 
    'jenisLayanan', 'tanggalLapor', 'status', 'teknisiId', 
    'namaTeknisi', 'fotoPerbaikanUrl', 'tanggalSelesai', 'estimasiSelesai', 'logs'
  ];
  
  let hasChanges = false;
  expectedHeaders.forEach(eh => {
    if (headers.indexOf(eh) === -1) {
      headers.push(eh);
      hasChanges = true;
    }
  });
  
  if (hasChanges) {
    sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  }
  
  const data = sheet.getDataRange().getValues();
  const idIndex = headers.indexOf('id');
  
  if (idIndex === -1) return { success: false, error: 'ID column not found' };
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][idIndex] === id) {
      const rowIndex = i + 1;
      
      for (let key in updates) {
        const colIndex = headers.indexOf(key);
        if (colIndex !== -1) {
          let val = updates[key];
          if (val !== undefined && val !== null && (typeof val === 'object' || Array.isArray(val))) {
            val = JSON.stringify(val);
          }
          sheet.getRange(rowIndex, colIndex + 1).setValue(val !== undefined && val !== null ? val : '');
        }
      }
      return { success: true };
    }
  }
  return { success: false, error: 'Report not found' };
}

function updateReportStatus(id, newStatus) {
  return updateReport(id, { status: newStatus });
}

function deleteReport(id) {
  const sheet = getDb().getSheetByName('Reports');
  if (!sheet) return { success: false, error: 'Reports sheet not found' };
  
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const idIndex = headers.indexOf('id');
  
  if (idIndex === -1) return { success: false, error: 'ID column not found' };
  
  for (let i = 1; i < data.length; i++) {
    if (data[i][idIndex] === id) {
      sheet.deleteRow(i + 1);
      return { success: true };
    }
  }
  return { success: false, error: 'Report not found' };
}

// --- FUNGSI UNTUK PENGGUNA (USERS) ---

function getUsers() {
  const sheet = getDb().getSheetByName('Users');
  if (!sheet) return [];
  
  const data = sheet.getDataRange().getValues();
  if (data.length <= 1) return [];
  
  const headers = data.shift();
  
  return data.map(row => {
    let user = {};
    headers.forEach((header, index) => {
      let val = row[index];
      if (header === 'role' && typeof val === 'string') {
        val = val.trim().toUpperCase();
      }
      user[header] = val;
    });
    return user;
  });
}

// --- FUNGSI UNTUK PENGATURAN KORDINATOR ---

function getSettings() {
  const sheet = getDb().getSheetByName('Settings');
  if (!sheet) return {};
  
  const data = sheet.getDataRange().getValues();
  let settings = {};
  
  // Format sheet settings: Kolom A (Key), Kolom B (Value)
  data.forEach(row => {
    if(row[0] && row[0] !== 'Key') {
      settings[row[0]] = row[1];
    }
  });
  
  return settings;
}

function updateSettings(newSettings) {
  try {
    const sheet = getDb().getSheetByName('Settings');
    const existingData = sheet.getDataRange().getValues();
    
    let settingsMap = {};
    let hasHeader = existingData.length > 0 && existingData[0][0] === 'Key';
    let startIndex = hasHeader ? 1 : 0;
    
    for (let i = startIndex; i < existingData.length; i++) {
      if (existingData[i][0]) {
        settingsMap[existingData[i][0]] = existingData[i][1];
      }
    }
    
    for (let key in newSettings) {
      settingsMap[key] = newSettings[key];
    }
    
    const outputData = [['Key', 'Value']];
    for (let key in settingsMap) {
      outputData.push([key, settingsMap[key]]);
    }
    
    sheet.clear();
    sheet.getRange(1, 1, outputData.length, 2).setValues(outputData);
    
    return { success: true };
  } catch (error) {
    return { success: false, error: error.toString() };
  }
}
