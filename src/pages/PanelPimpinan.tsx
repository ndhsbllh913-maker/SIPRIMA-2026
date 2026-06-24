import React from 'react';
import { useAppContext } from '../store';
import { format } from 'date-fns';
import { 
  BarChart3, 
  Activity, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCcw,
  Search,
  Filter
} from 'lucide-react';
import { cn } from '../utils';
import KehadiranStaf from '../components/KehadiranStaf';

export default function PanelPimpinan() {
  const { reports, loading } = useAppContext();
  const [searchTerm, setSearchTerm] = React.useState('');
  const [statusFilter, setStatusFilter] = React.useState('ALL');

  const stats = {
    total: reports.length,
    waiting: reports.filter(r => r.status === 'MENUNGGU').length,
    processing: reports.filter(r => r.status === 'DIPROSES').length,
    completed: reports.filter(r => r.status === 'SELESAI').length,
    pending: reports.filter(r => ['PENDING', 'BUTUH_SPAREPART'].includes(r.status)).length,
  };

  const filteredReports = reports.filter(report => {
    const matchesSearch = 
      report.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.namaPelapor.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.jenisKerusakan.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === 'ALL' || report.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Monitoring Pimpinan</h1>
          <p className="text-neutral-500 mt-1">Status laporan sarana & prasarana secara real-time (Read-only)</p>
        </div>
        <div className="flex items-center gap-2 px-3 py-1.5 bg-indigo-50 text-indigo-700 rounded-full text-xs font-bold ring-1 ring-indigo-200">
          <Activity className="w-3.5 h-3.5 animate-pulse" />
          LIVE MONITORING
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600">
              <BarChart3 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-900">{stats.total}</p>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Total Laporan</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 flex items-center justify-center text-neutral-600">
              <Clock className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-900">{stats.waiting}</p>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider">Menunggu</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm border-l-4 border-l-amber-500">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600">
              <RefreshCcw className="w-4 h-4 animate-spin-slow" />
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-900">{stats.processing}</p>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider text-amber-600">Diproses</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm border-l-4 border-l-red-500">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-red-100 flex items-center justify-center text-red-600">
              <AlertTriangle className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-900">{stats.pending}</p>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider text-red-600">Pending</p>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm border-l-4 border-l-emerald-500">
          <div className="flex items-center justify-between mb-2">
            <div className="w-8 h-8 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
          <p className="text-2xl font-bold text-neutral-900">{stats.completed}</p>
          <p className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider text-emerald-600">Selesai</p>
        </div>
      </div>

      {/* Real-time Feed */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col min-h-[600px]">
        <div className="p-4 border-b border-neutral-100 bg-neutral-50 flex flex-col md:flex-row items-center gap-4">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input 
              type="text"
              placeholder="Cari ID, pelapor, atau jenis kerusakan..."
              className="w-full pl-10 pr-4 py-2 bg-white border border-neutral-200 rounded-xl text-sm focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Filter className="w-4 h-4 text-neutral-400" />
            <select
              className="bg-white border border-neutral-200 rounded-xl px-3 py-2 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="ALL">Semua Status</option>
              <option value="MENUNGGU">Menunggu</option>
              <option value="DIPROSES">Diproses</option>
              <option value="PENDING">Pending</option>
              <option value="BUTUH_SPAREPART">Butuh Sparepart</option>
              <option value="SELESAI">Selesai</option>
            </select>
            <button 
              onClick={() => window.location.reload()}
              className="p-2 hover:bg-neutral-200 rounded-xl transition-colors text-neutral-600"
              title="Segarkan data"
            >
              <RefreshCcw className={cn("w-4 h-4", loading && "animate-spin")} />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-neutral-50/50">
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">ID & Waktu</th>
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">Pelapor</th>
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">Kerusakan / Layanan</th>
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">Lokasi</th>
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100">Petugas</th>
                <th className="px-6 py-4 text-[10px] font-bold text-neutral-500 uppercase tracking-widest border-b border-neutral-100 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredReports.length > 0 ? (
                filteredReports.map((report) => (
                  <tr key={report.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-neutral-900 group-hover:text-indigo-600 transition-colors">{report.id}</span>
                        <span className="text-[10px] text-neutral-500">{format(new Date(report.tanggalLapor), 'dd/MM/yyyy HH:mm')}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-neutral-900">{report.namaPelapor}</span>
                        <span className="text-[10px] text-neutral-500 uppercase tracking-tighter">{report.rolePelapor}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-col">
                        <span className="text-xs font-medium text-neutral-900">{report.jenisKerusakan}</span>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          <span className={cn(
                            "px-1.5 py-0.5 text-[9px] font-bold rounded uppercase tracking-tighter",
                            report.kategori === 'BERAT' ? "bg-red-50 text-red-600 border border-red-100" :
                            report.kategori === 'RINGAN' ? "bg-blue-50 text-blue-600 border border-blue-100" :
                            "bg-neutral-100 text-neutral-600"
                          )}>
                            {report.kategori === 'RINGAN' ? 'KERUSAKAN RINGAN' : report.kategori}
                          </span>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-xs text-neutral-700">{report.asrama} - {report.kamar}</span>
                    </td>
                    <td className="px-6 py-4">
                      {report.namaTeknisi ? (
                        <div className="flex items-center gap-2">
                          <div className="w-6 h-6 rounded-full bg-neutral-200 flex items-center justify-center text-[10px] font-bold text-neutral-600 overflow-hidden">
                            {report.namaTeknisi.charAt(0)}
                          </div>
                          <span className="text-xs text-neutral-700">{report.namaTeknisi}</span>
                        </div>
                      ) : (
                        <span className="text-[10px] italic text-neutral-400">Belum ditugaskan</span>
                      )}
                    </td>
                    <td className="px-6 py-4 text-center">
                      {report.isOfflineQueued ? (
                        <div className="inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border bg-amber-50 text-amber-700 border-amber-100 animate-pulse">
                          Antrean Offline
                        </div>
                      ) : (
                        <div className={cn(
                          "inline-flex items-center px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest border",
                          report.status === 'SELESAI' ? "bg-emerald-50 text-emerald-700 border-emerald-100" :
                          report.status === 'DIPROSES' ? "bg-amber-50 text-amber-700 border-amber-100" :
                          report.status === 'MENUNGGU' ? "bg-neutral-100 text-neutral-700 border-neutral-200" :
                          "bg-red-50 text-red-700 border-red-100 shadow-sm"
                        )}>
                          {report.status.replace('_', ' ')}
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center">
                    <p className="text-neutral-500 text-sm italic">Tidak ada laporan yang sesuai kriteria.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        
        {/* Footer info for read-only */}
        <div className="p-4 bg-neutral-100/50 border-t border-neutral-100 flex items-center justify-center gap-2">
          <AlertTriangle className="w-3.5 h-3.5 text-neutral-400" />
          <p className="text-[10px] font-medium text-neutral-500 uppercase tracking-widest">Panel Monitoring Bersifat Terbatas - Hak Akses Pimpinan Saja</p>
        </div>
      </div>
    </div>
  );
}
