import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'
import tailwindcss from '@tailwindcss/vite'

import path from 'path'

// Plugin viteSingleFile() akan memaksa semua aset (HTML, CSS, JS) digabung jadi 1 file index.html
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: [
      { find: '@', replacement: path.resolve(__dirname, '../src') },
      { find: /^.*\/src\/store(\.tsx)?$/, replacement: path.resolve(__dirname, 'store.gas.tsx') }
    ]
  }
})
