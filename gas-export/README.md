# Panduan Migrasi ke Google Apps Script (GAS)

Aplikasi ini dibangun menggunakan framework React modern dengan Vite dan Tailwind CSS. Ini berarti aplikasi ini bukan sekadar file HTML statis biasa, melainkan aplikasi web kompleks yang di-compile (_build_).

Untuk memindahkan aplikasi ini ke Google Apps Script dan menjadikannya 1 file `Code.gs` dan 1 file `Index.html`, Anda perlu mengikuti tahapan berikut:

## 1. Persiapan Backend (Code.gs)
Gunakan kode yang telah saya buatkan di file `Code.gs` di folder ini.
1. Buka Google Apps Script (script.google.com).
2. Buat project baru.
3. Replace isi dari `Code.gs` dengan kode dari file `Code.gs` yang ada di folder ini.
4. Buat file baru berjenis HTML dengan nama `Index.html`.
5. Buat Google Sheet baru, dan buat 3 tab (sheet) dengan nama: `Reports`, `Users`, dan `Settings`. Masukkan Header pada baris pertama sesuai dengan properti data kita.

## 2. Mengubah Sistem Database (Frontend React)
Saat ini, aplikasi menggunakan Firebase (di setting pada `src/store.tsx` dan `src/lib/firebase.ts`).
Untuk menghubungkan aplikasi ke Google Apps Script, semua fungsi data (seperti mengambil atau menambah laporan) wajib diubah dari perintah Firebase menjadi perintah GAS, yaitu menggunakan:
`google.script.run.withSuccessHandler(callback).namaFungsiDiBackend()`

**Contoh Perubahan di `store.tsx` (yang harus dilakukan sebelum di Build):**
```javascript
// Mengambil data laporan
google.script.run.withSuccessHandler((dataDariGS) => {
  setReports(dataDariGS);
}).getReports();

// Menambah data laporan
google.script.run.withSuccessHandler((response) => {
  console.log("Berhasil ditambah", response);
}).addReport(dataLaporanBaru);
```

## 3. Proses Build (Menggabungkan React menjadi 1 file HTML)
Karena Apps Script hanya bisa membaca file `Index.html` yang gaya (CSS) dan interaksinya (JavaScript) jadi 1 letak (single-file), kita perlu mengkompilasi *(build)* aplikasi ini.

1. Install plugin single file di terminal (jika di-download ke laptop Anda):
   `npm install vite-plugin-singlefile -D`
2. Modifikasi file `vite.config.ts` Anda:
```javascript
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [react(), viteSingleFile()],
})
```
3. Jalankan perintah `npm run build`.
4. Hasil render akan berada di folder `dist/index.html`.
5. Buka file `dist/index.html` tersebut dengan notepad, lalu **copy semua isinya**, dan **paste ke dalam file `Index.html`** di Google Apps Script Anda.

---
**Catatan Penting:** 
Karena lingkungan *AI Studio Build* ini dirancang khusus untuk mem-preview aplikasi secara live dan Firebase terintegrasi langsung di dalamnya, saya mengisolasi kode GAS ini agar aplikasi utama Anda yang sedang berjalan tidak error (*rusak*). 

Jika Anda ingin serius mulai beralih, Anda dapat mengunduh seluruh proyek ini ("Export to ZIP" di pojok atas) lalu mengedit koneksi databasenya di laptop/komputer Anda (Visual Studio Code) mengikuti panduan di atas.
