import React from 'react';
import { useAppContext } from '../store';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const COLORS = ['#3b82f6', '#f97316', '#10b981', '#ef4444', '#f59e0b'];

export default function Statistik() {
  const { reports } = useAppContext();

  // Data for Category Pie Chart
  const categoryData = [
    { name: 'Bangunan', value: reports.filter(r => r.kategori === 'BANGUNAN').length },
    { name: 'Listrik', value: reports.filter(r => r.kategori === 'LISTRIK').length },
    { name: 'Plumbing', value: reports.filter(r => r.kategori === 'PLUMBING').length },
    { name: 'Kerusakan Ringan', value: reports.filter(r => r.kategori === 'RINGAN').length },
    { name: 'Kerusakan Berat', value: reports.filter(r => r.kategori === 'BERAT').length },
    { name: 'Keamanan', value: reports.filter(r => r.kategori === 'KEAMANAN').length },
    { name: 'Kebersihan (Basic cleaning)', value: reports.filter(r => r.kategori === 'KEBERSIHAN').length },
    { name: 'Layanan (Tamu, Pegawai, Dosen, dll)', value: reports.filter(r => r.kategori === 'LAYANAN').length },
    { name: 'Petugas Asrama', value: reports.filter(r => r.kategori === 'PETUGAS_ASRAMA').length },
  ];

  // Data for Status Bar Chart
  const statusData = [
    { name: 'Menunggu', count: reports.filter(r => r.status === 'MENUNGGU').length },
    { name: 'Diproses', count: reports.filter(r => r.status === 'DIPROSES').length },
    { name: 'Selesai', count: reports.filter(r => r.status === 'SELESAI').length },
    { name: 'Pending', count: reports.filter(r => r.status === 'PENDING').length },
    { name: 'Sparepart', count: reports.filter(r => r.status === 'BUTUH_SPAREPART').length },
  ];

  // Data for Asrama Bar Chart
  const asramaMap = reports.reduce((acc, report) => {
    acc[report.asrama] = (acc[report.asrama] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);
  
  const asramaData = Object.entries(asramaMap).map(([name, count]) => ({ name, count }));

  // Data for Civitas Bar Chart
  const civitasMap = reports.reduce((acc, report) => {
    acc[report.rolePelapor] = (acc[report.rolePelapor] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const civitasData = [
    { name: 'Mahasiswa', count: civitasMap['MAHASISWA'] || 0 },
    { name: 'Dosen', count: civitasMap['DOSEN'] || 0 },
    { name: 'Pengelola', count: civitasMap['PENGELOLA'] || 0 },
    { name: 'Umum', count: civitasMap['UMUM'] || 0 },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Statistik Laporan</h1>
        <p className="text-neutral-500 mt-1">Visualisasi data kerusakan sarana & prasarana asrama.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Kategori Chart */}
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Kategori Kerusakan</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryData}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                  label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                >
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Civitas Chart */}
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Sivitas Pelapor</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={civitasData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <Tooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="count" fill="#818cf8" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Status Chart */}
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Status Laporan</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={statusData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <Tooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="count" fill="#6366f1" radius={[4, 4, 0, 0]} barSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Asrama Chart */}
        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm lg:col-span-2">
          <h2 className="text-lg font-semibold text-neutral-900 mb-6">Laporan per Asrama</h2>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={asramaData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e5e5" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <YAxis axisLine={false} tickLine={false} tick={{ fill: '#737373', fontSize: 12 }} />
                <Tooltip cursor={{ fill: '#f5f5f5' }} contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                <Bar dataKey="count" fill="#10b981" radius={[4, 4, 0, 0]} barSize={60} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
