/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './store';
import Layout from './components/layout/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import InputLaporan from './pages/InputLaporan';
import DataLaporan from './pages/DataLaporan';
import Statistik from './pages/Statistik';
import Teknisi from './pages/Teknisi';
import Pengaturan from './pages/Pengaturan';
import DataAset from './pages/DataAset';
import JadwalMaintenance from './pages/JadwalMaintenance';
import PengadaanSparepart from './pages/PengadaanSparepart';
import CetakLaporan from './pages/CetakLaporan';
import GenerateQR from './pages/GenerateQR';
import PanelPimpinan from './pages/PanelPimpinan';
import PeminjamanAsetPage from './pages/PeminjamanAsetPage';
import LihatFotoLaporan from './pages/LihatFotoLaporan';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/foto-laporan" element={<LihatFotoLaporan />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Dashboard />} />
            <Route path="input" element={<InputLaporan />} />
            <Route path="laporan" element={<DataLaporan />} />
            <Route path="peminjaman" element={<PeminjamanAsetPage />} />
            <Route path="statistik" element={<Statistik />} />
            <Route path="teknisi" element={<Teknisi />} />
            <Route path="pengaturan" element={<Pengaturan />} />
            <Route path="aset" element={<DataAset />} />
            <Route path="maintenance" element={<JadwalMaintenance />} />
            <Route path="sparepart" element={<PengadaanSparepart />} />
            <Route path="cetak" element={<CetakLaporan />} />
            <Route path="qr-generator" element={<GenerateQR />} />
            <Route path="monitoring" element={<PanelPimpinan />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}
