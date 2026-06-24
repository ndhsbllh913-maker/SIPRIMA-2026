#!/bin/bash
# Script untuk membuild versi Google Apps Script
echo "Memulai proses build untuk Google Apps Script..."

# Install plugin yang diperlukan
npm install vite-plugin-singlefile -D

# Backup store firebase dan gunakan store GAS
cp src/store.tsx src/store.tsx.bak
cp gas-export/store.gas.tsx src/store.tsx

# Build dengan konfigurasi single file
npx vite build -c gas-export/vite.config.gas.ts

# Pindahkan hasilnya ke folder proyek utama dengan nama GAS_INDEX.html
mv dist/index.html ./GAS_INDEX.html

# Kembalikan file store aslinya (firebase)
mv src/store.tsx.bak src/store.tsx

echo "================================================="
echo "BUILD SELESAI!"
echo "Silakan buka file GAS_INDEX.html,"
echo "lalu copy semua isinya ke dalam file Index.html di Apps Script Anda."
echo "================================================="
