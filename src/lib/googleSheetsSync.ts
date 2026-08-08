import { Report } from '../types';

export const TARGET_SPREADSHEET_URL = 'https://docs.google.com/spreadsheets/d/1KA2MnmO9QMq9Go9kIYCT6AKaklHmlukgd6Z7XhZAMaE/edit?usp=sharing';
export const STORAGE_KEY_WEB_APP_URL = 'stiba_google_sheets_webapp_url';

export function getStoredWebAppUrl(): string {
  try {
    return localStorage.getItem(STORAGE_KEY_WEB_APP_URL) || '';
  } catch (e) {
    return '';
  }
}

export function setStoredWebAppUrl(url: string): void {
  try {
    localStorage.setItem(STORAGE_KEY_WEB_APP_URL, url.trim());
  } catch (e) {
    console.warn("Gagal menyimpan Web App URL ke localStorage:", e);
  }
}

/**
 * Sync a single report to Google Spreadsheet via Apps Script Web App URL
 */
export async function syncReportToGoogleSheet(report: Report, customUrl?: string): Promise<{ success: boolean; message: string }> {
  const webAppUrl = (customUrl || getStoredWebAppUrl()).trim();
  if (!webAppUrl) {
    return { success: false, message: 'URL Web App Apps Script belum dikonfigurasi.' };
  }

  const payload = {
    action: 'UPSERT_REPORT',
    id: report.id,
    tanggalLapor: report.tanggalLapor,
    namaPelapor: report.namaPelapor,
    noWaPelapor: report.noWaPelapor,
    asrama: report.asrama,
    kamar: report.kamar,
    kategori: report.kategori,
    jenisKerusakan: report.jenisKerusakan,
    deskripsi: report.deskripsi,
    status: report.status,
    namaTeknisi: report.namaTeknisi || '-',
    tanggalSelesai: report.tanggalSelesai || '-',
    fotoUrl: report.fotoUrl || '-'
  };

  try {
    // Mode 'no-cors' memastikan POST ke Google Apps Script Web App berjalan tanpa terhalang kebijakan CORS redirect Google
    await fetch(webAppUrl, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8'
      },
      body: JSON.stringify(payload)
    });
    return { success: true, message: 'Data berhasil dikirim ke Google Spreadsheet.' };
  } catch (error) {
    console.warn("Catatan sinkronisasi Google Sheets:", error);
    return { 
      success: false, 
      message: error instanceof Error ? error.message : 'Gagal mengirim data ke Google Apps Script Web App.' 
    };
  }
}

/**
 * Sync all reports in batch to Google Spreadsheet
 */
export async function syncBatchReportsToGoogleSheet(
  reports: Report[],
  customUrl?: string,
  onProgress?: (sent: number, total: number) => void
): Promise<{ success: boolean; totalSynced: number; message: string }> {
  const webAppUrl = (customUrl || getStoredWebAppUrl()).trim();
  if (!webAppUrl) {
    return { success: false, totalSynced: 0, message: 'URL Web App Apps Script belum dikonfigurasi.' };
  }

  const BATCH_SIZE = 50;
  let totalSynced = 0;

  for (let i = 0; i < reports.length; i += BATCH_SIZE) {
    const chunk = reports.slice(i, i + BATCH_SIZE);
    const payload = {
      action: 'BATCH_UPSERT',
      reports: chunk.map(report => ({
        id: report.id,
        tanggalLapor: report.tanggalLapor,
        namaPelapor: report.namaPelapor,
        noWaPelapor: report.noWaPelapor,
        asrama: report.asrama,
        kamar: report.kamar,
        kategori: report.kategori,
        jenisKerusakan: report.jenisKerusakan,
        deskripsi: report.deskripsi,
        status: report.status,
        namaTeknisi: report.namaTeknisi || '-',
        tanggalSelesai: report.tanggalSelesai || '-',
        fotoUrl: report.fotoUrl || '-'
      }))
    };

    try {
      await fetch(webAppUrl, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8'
        },
        body: JSON.stringify(payload)
      });
      totalSynced += chunk.length;
    } catch (e) {
      console.warn("Catatan batch sinkronisasi Google Sheets:", e);
    }

    if (onProgress) {
      onProgress(Math.min(i + BATCH_SIZE, reports.length), reports.length);
    }
  }

  return {
    success: totalSynced > 0,
    totalSynced,
    message: totalSynced > 0
      ? `Berhasil menyinkronkan ${totalSynced} laporan ke Google Spreadsheet!`
      : `Gagal menyinkronkan data. Pastikan URL Web App Google Apps Script benar.`
  };
}

export function copyAllReportsToClipboard(reports: Report[]): boolean {
  try {
    const headers = [
      "ID Laporan",
      "Tanggal Lapor",
      "Nama Pelapor",
      "No WA Pelapor",
      "Gedung / Asrama",
      "Lantai / Ruang / Kamar",
      "Kategori",
      "Jenis Kerusakan",
      "Deskripsi",
      "Status",
      "Teknisi / Petugas",
      "Tanggal Selesai",
      "URL Foto"
    ];

    const rows = reports.map(r => [
      r.id || "",
      r.tanggalLapor || "",
      r.namaPelapor || "",
      r.noWaPelapor || "",
      r.asrama || "",
      r.kamar || "",
      r.kategori || "",
      r.jenisKerusakan || "",
      (r.deskripsi || "").replace(/\n/g, " "),
      r.status || "",
      r.namaTeknisi || "-",
      r.tanggalSelesai || "-",
      r.fotoUrl || "-"
    ]);

    const tsvContent = [headers.join("\t"), ...rows.map(row => row.join("\t"))].join("\n");
    navigator.clipboard.writeText(tsvContent);
    return true;
  } catch (e) {
    console.error("Gagal menyalin data ke clipboard:", e);
    return false;
  }
}

export const APPS_SCRIPT_CODE_GS = `/**
 * GOOGLE APPS SCRIPT UNTUK STIBA LAPORAN SARPRAS
 * Spreadsheet URL Target: https://docs.google.com/spreadsheets/d/1KA2MnmO9QMq9Go9kIYCT6AKaklHmlukgd6Z7XhZAMaE/edit
 *
 * ⚠️ PENTING AGAR DATA MASUK:
 * Setiap kali mengubah kode ini di Apps Script, Anda WAJIB membuat Versi Baru saat Deploy!
 *
 * CARA MEMASANG / PERBAIKI DEPLOYMENT:
 * 1. Buka Google Spreadsheet Target: https://docs.google.com/spreadsheets/d/1KA2MnmO9QMq9Go9kIYCT6AKaklHmlukgd6Z7XhZAMaE/edit
 * 2. Klik menu 'Ekstensi' (Extensions) -> 'Apps Script'.
 * 3. Hapus semua kode lama di Code.gs, lalu Tempel (Paste) SELURUH KODE ini.
 * 4. Klik ikon Simpan (💾).
 * 5. Klik 'Terapkan' (Deploy) -> 'Kelola Penerapan' (Manage deployments).
 * 6. Klik ikon PENSIL (Edit) di kanan atas.
 * 7. Pada bagian 'Versi' (Version), pilih "VERSI BARU" (New version).
 * 8. Pastikan 'Yang memiliki akses' (Who has access) diatur ke: "SIAPA SAJA" (Anyone).
 * 9. Klik 'Terapkan' (Deploy).
 * 10. Salin URL Web App (/exec) lalu tempelkan ke Pengaturan Aplikasi.
 */

var HEADERS = [
  "ID Laporan",
  "Tanggal Lapor",
  "Nama Pelapor",
  "No WA Pelapor",
  "Gedung / Asrama",
  "Lantai / Ruang / Kamar",
  "Kategori",
  "Jenis Kerusakan",
  "Deskripsi",
  "Status",
  "Teknisi / Petugas",
  "Tanggal Selesai",
  "URL Foto"
];

function getTargetSheet() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName("Laporan");
  if (!sheet) {
    sheet = ss.getSheets()[0]; // Gunakan sheet pertama jika tab "Laporan" belum ada
  }
  return sheet;
}

function onOpen() {
  try {
    var ui = SpreadsheetApp.getUi();
    ui.createMenu('📊 STIBA Sarpras')
      .addItem('1. Format Header & Tabel Baru', 'setupSheetHeaders')
      .addItem('2. Tes Koneksi Webhook', 'testConnection')
      .addToUi();
  } catch (e) {
    Logger.log('UI not available: ' + e.toString());
  }
}

function setupSheetHeaders() {
  var sheet = getTargetSheet();
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    var headerRange = sheet.getRange(1, 1, 1, HEADERS.length);
    headerRange.setBackground("#1e3a8a")
               .setFontColor("#ffffff")
               .setFontWeight("bold")
               .setHorizontalAlignment("center");
    sheet.setFrozenRows(1);
  }
}

function doPost(e) {
  try {
    var sheet = getTargetSheet();
    
    // Buat header jika sheet masih kosong
    if (sheet.getLastRow() === 0) {
      setupSheetHeaders();
    }

    var rawContents = "{}";
    if (e && e.postData && e.postData.contents) {
      rawContents = e.postData.contents;
    } else if (e && e.parameter && e.parameter.payload) {
      rawContents = e.parameter.payload;
    }

    var payload = {};
    try {
      payload = JSON.parse(rawContents);
    } catch(err) {
      payload = {};
    }

    var reports = [];
    if (payload.action === 'BATCH_UPSERT' && Array.isArray(payload.reports)) {
      reports = payload.reports;
    } else if (Array.isArray(payload)) {
      reports = payload;
    } else if (payload.id || payload.ID) {
      reports = [payload];
    }

    if (reports.length === 0) {
      return ContentService.createTextOutput(JSON.stringify({
        status: "warning",
        message: "Tidak ada data laporan yang valid untuk disimpan."
      })).setMimeType(ContentService.MimeType.JSON);
    }

    var lastRow = sheet.getLastRow();
    var existingIdsMap = {};
    if (lastRow > 1) {
      var idValues = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
      for (var r = 0; r < idValues.length; r++) {
        var existingId = String(idValues[r][0]).trim();
        if (existingId) {
          existingIdsMap[existingId] = r + 2;
        }
      }
    }

    var updatedCount = 0;
    var insertedCount = 0;

    for (var i = 0; i < reports.length; i++) {
      var item = reports[i];
      var reportId = String(item.id || item.ID || "").trim();
      if (!reportId) continue;

      var rowData = [
        reportId,
        item.tanggalLapor || new Date().toISOString(),
        item.namaPelapor || item.pelapor || "-",
        item.noWaPelapor || "-",
        item.asrama || item.lokasi || "-",
        item.kamar || "-",
        item.kategori || "-",
        item.jenisKerusakan || "-",
        item.deskripsi || "-",
        item.status || "MENUNGGU",
        item.namaTeknisi || item.teknisi || "-",
        item.tanggalSelesai || "-",
        item.fotoUrl || "-"
      ];

      if (existingIdsMap[reportId]) {
        var rowIndex = existingIdsMap[reportId];
        sheet.getRange(rowIndex, 1, 1, rowData.length).setValues([rowData]);
        updatedCount++;
      } else {
        sheet.appendRow(rowData);
        var newRowIndex = sheet.getLastRow();
        existingIdsMap[reportId] = newRowIndex;
        insertedCount++;
      }
    }

    return ContentService.createTextOutput(JSON.stringify({
      status: "success",
      message: "Data berhasil disimpan ke Google Sheet",
      inserted: insertedCount,
      updated: updatedCount,
      total: reports.length
    })).setMimeType(ContentService.MimeType.JSON);

  } catch (error) {
    return ContentService.createTextOutput(JSON.stringify({
      status: "error",
      message: error.toString()
    })).setMimeType(ContentService.MimeType.JSON);
  }
}

function doGet(e) {
  return ContentService.createTextOutput(JSON.stringify({
    status: "ok",
    service: "STIBA Sarpras Google Sheets Webhook Sync",
    targetSpreadsheet: "https://docs.google.com/spreadsheets/d/1KA2MnmO9QMq9Go9kIYCT6AKaklHmlukgd6Z7XhZAMaE/edit",
    time: new Date().toISOString()
  })).setMimeType(ContentService.MimeType.JSON);
}

function testConnection() {
  var sheet = getTargetSheet();
  Logger.log("Testing connection on sheet: " + sheet.getName());
}
`;

export const APPS_SCRIPT_HTML_INDEX = `<!DOCTYPE html>
<html>
  <head>
    <base target="_top">
    <style>
      body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; margin: 20px; color: #1e293b; }
      .card { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 20px; }
      h2 { color: #1e3a8a; margin-top: 0; }
      .badge { background: #dbeafe; color: #1e40af; padding: 4px 10px; border-radius: 20px; font-weight: bold; font-size: 12px; }
      .btn { background: #1e3a8a; color: white; padding: 10px 18px; border: none; border-radius: 8px; cursor: pointer; font-weight: 600; }
      .btn:hover { background: #1e40af; }
    </style>
  </head>
  <body>
    <div class="card">
      <h2>STIBA Sarpras Google Sheets Web App</h2>
      <p>Layanan otomatisasi pembaruan data laporan sarana & prasarana STIBA Makassar.</p>
      <p><span class="badge">STATUS: AKTIF</span></p>
      <button class="btn" onclick="google.script.run.setupSheetHeaders()">Buat Header Tabel</button>
    </div>
  </body>
</html>
`;
