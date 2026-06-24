import React, { useState, useMemo } from 'react';
import { useAppContext } from '../store';
import { Role, Report } from '../types';
import { format } from 'date-fns';
import { 
  Calendar, 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock, 
  Search, 
  Filter, 
  Eye, 
  X,
  FileText,
  UserCheck,
  Shield,
  Sparkles,
  BookOpen
} from 'lucide-react';
import { cn } from '../utils';
import ReportDetailRenderer from './ReportDetailRenderer';

export default function KehadiranStaf() {
  const { reports, users } = useAppContext();
  
  // Default to today (local date string in YYYY-MM-DD format)
  const todayStr = useMemo(() => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }, []);

  const [selectedDate, setSelectedDate] = useState<string>(todayStr);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL'); // ALL, HADIR, BELUM_ABSEN
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);

  // Filter users to get those with field staff roles
  const staffRoles = ['TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA'];
  
  const staffList = useMemo(() => {
    // Unique list of staff users based on their role
    return users.filter(u => staffRoles.includes(u.role));
  }, [users]);

  // Find harian reports on selected date
  const harianReportsOnDate = useMemo(() => {
    return reports.filter(r => {
      if (r.tipeLaporan !== 'HARIAN') return false;
      if (!r.tanggalLapor) return false;
      
      // ISO date compare
      const reportDate = r.tanggalLapor.substring(0, 10); // "YYYY-MM-DD"
      return reportDate === selectedDate;
    });
  }, [reports, selectedDate]);

  // Combine staff with their daily attendance status
  const attendanceData = useMemo(() => {
    return staffList.map(staff => {
      // Find standard harian report matching either ID or exact character match
      const matchingReport = harianReportsOnDate.find(r => 
        r.pelaporId === staff.id ||
        (staff.name && r.namaPelapor.toLowerCase().trim() === staff.name.toLowerCase().trim())
      );

      return {
        staff,
        hasReport: !!matchingReport,
        report: matchingReport || null
      };
    });
  }, [staffList, harianReportsOnDate]);

  // Filter attendance database table
  const filteredAttendance = useMemo(() => {
    return attendanceData.filter(item => {
      const nameMatch = item.staff.name.toLowerCase().includes(searchTerm.toLowerCase());
      
      const roleMatch = roleFilter === 'ALL' || item.staff.role === roleFilter;
      
      let statusMatch = true;
      if (statusFilter === 'HADIR') {
        statusMatch = item.hasReport;
      } else if (statusFilter === 'BELUM_ABSEN') {
        statusMatch = !item.hasReport;
      }

      return nameMatch && roleMatch && statusMatch;
    });
  }, [attendanceData, searchTerm, roleFilter, statusFilter]);

  // Compute stats on the fly
  const stats = useMemo(() => {
    const total = attendanceData.length;
    const present = attendanceData.filter(i => i.hasReport).length;
    const absent = total - present;
    const rate = total > 0 ? Math.round((present / total) * 100) : 0;
    
    return { total, present, absent, rate };
  }, [attendanceData]);

  // Helper labels & styles
  const getRoleBadge = (role: Role) => {
    switch (role) {
      case 'TEKNISI_KANTOR':
        return { label: 'Teknisi Kantor', color: 'bg-orange-50 text-orange-700 border-orange-200' };
      case 'KEAMANAN':
        return { label: 'Keamanan (Security)', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'KEBERSIHAN':
        return { label: 'Kebersihan (Cleaning)', color: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
      case 'LAYANAN':
        return { label: 'Layanan Staf', color: 'bg-pink-50 text-pink-700 border-pink-200' };
      case 'PETUGAS_ASRAMA':
        return { label: 'Petugas Asrama (PJ)', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      default:
        return { label: role, color: 'bg-neutral-50 text-neutral-700 border-neutral-200' };
    }
  };

  const getDayFormatted = (dateStr: string) => {
    try {
      return format(new Date(dateStr), 'eeee, dd MMMM yyyy');
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* Search & Controller Panel */}
      <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-indigo-50 rounded-xl text-indigo-600 shrink-0">
            <Calendar className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-neutral-900">Rekap Absensi Lapangan</h3>
            <p className="text-[11px] text-neutral-500 font-medium">Data kehadiran staff dideteksi otomatis berdasarkan penginputan Laporan Harian.</p>
          </div>
        </div>

        {/* Date Selector input */}
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-xs font-bold text-neutral-500 uppercase tracking-wider whitespace-nowrap">Pilih Tanggal:</span>
          <input 
            type="date"
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) {
                setSelectedDate(e.target.value);
              }
            }}
            className="px-3 py-1.5 border border-neutral-200 rounded-xl text-xs font-bold text-neutral-800 outline-none focus:ring-2 focus:ring-indigo-500 bg-white shadow-xs"
          />
        </div>
      </div>

      {/* Attendance Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-neutral-100 flex items-center justify-center text-neutral-600 shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-neutral-400 uppercase tracking-widest text-[9px]">Total Personil</p>
            <p className="text-xl font-bold text-neutral-900">{stats.total} Orang</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex items-center gap-3 border-l-4 border-l-emerald-500">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 flex items-center justify-center text-emerald-600 shrink-0">
            <CheckCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-emerald-500 uppercase tracking-widest text-[9px]">Hadir (Input Laporan)</p>
            <p className="text-xl font-bold text-neutral-900">{stats.present} Orang</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex items-center gap-3 border-l-4 border-l-red-500">
          <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center text-red-500 shrink-0">
            <XCircle className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-red-500 uppercase tracking-widest text-[9px]">Belum Absen</p>
            <p className="text-xl font-bold text-neutral-900">{stats.absent} Orang</p>
          </div>
        </div>

        <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-xs flex items-center gap-3 border-l-4 border-l-indigo-600">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600 shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-bold text-indigo-600 uppercase tracking-widest text-[9px]">Tingkat Kehadiran</p>
            <p className="text-xl font-bold text-neutral-900">{stats.rate}%</p>
          </div>
        </div>
      </div>

      {/* Interactive Filters and Table list */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-xs overflow-hidden">
        {/* Table Controls */}
        <div className="p-4 border-b border-neutral-100 bg-neutral-50/50 flex flex-col md:flex-row items-center gap-3 text-xs">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400" />
            <input 
              type="text"
              placeholder="Cari nama staff lapangan..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 border border-neutral-200 rounded-xl bg-white outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto shrink-0 justify-end">
            <div className="flex items-center gap-1.5">
              <Filter className="w-3.5 h-3.5 text-neutral-400" />
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="bg-white border border-neutral-200 rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
              >
                <option value="ALL">Semua Sektor / Unit</option>
                <option value="TEKNISI_KANTOR">Teknisi Unit</option>
                <option value="KEAMANAN">Keamanan (Security)</option>
                <option value="KEBERSIHAN">Kebersihan (Cleaning)</option>
                <option value="LAYANAN">Layanan Staf</option>
                <option value="PETUGAS_ASRAMA">Petugas Asrama (PJ)</option>
              </select>
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-neutral-200 rounded-lg px-2 py-1.5 text-xs outline-none focus:ring-2 focus:ring-indigo-500"
            >
              <option value="ALL">Semua Kehadiran</option>
              <option value="HADIR">Hadir Saja</option>
              <option value="BELUM_ABSEN">Belum Absen Saja</option>
            </select>
          </div>
        </div>

        {/* Attendance Database Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="bg-neutral-50 border-b border-neutral-100">
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Nama Staff</th>
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Sektor / Peran</th>
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Waktu Presensi</th>
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest">Detail Sektor / Shift</th>
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest text-center">Status</th>
                <th className="px-5 py-3 text-[10px] font-bold text-neutral-500 uppercase tracking-widest text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 text-xs text-neutral-700">
              {filteredAttendance.length > 0 ? (
                filteredAttendance.map(({ staff, hasReport, report }) => {
                  const roleBadge = getRoleBadge(staff.role);
                  return (
                    <tr key={staff.id} className="hover:bg-neutral-50/50 transition-colors">
                      {/* Name columns */}
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-indigo-50 text-indigo-700 font-bold flex items-center justify-center shrink-0 border border-indigo-100">
                            {staff.name.charAt(0)}
                          </div>
                          <div>
                            <p className="font-bold text-neutral-900 leading-tight">{staff.name}</p>
                            <p className="text-[10px] text-neutral-500">WA: {staff.noWa || '-'}</p>
                          </div>
                        </div>
                      </td>

                      {/* Role column */}
                      <td className="px-5 py-3">
                        <span className={cn("px-2 py-0.5 rounded text-[10px] font-semibold border", roleBadge.color)}>
                          {roleBadge.label}
                        </span>
                      </td>

                      {/* Active check-in time */}
                      <td className="px-5 py-3 font-medium">
                        {hasReport && report ? (
                          <span className="flex items-center gap-1.5 text-neutral-900">
                            <Clock className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                            {format(new Date(report.tanggalLapor), 'HH:mm')} WITA
                          </span>
                        ) : (
                          <span className="text-neutral-400 font-serif italic">-</span>
                        )}
                      </td>

                      {/* Detail metadata of daily work from report */}
                      <td className="px-5 py-3 font-medium text-neutral-600">
                        {hasReport && report ? (
                          <div className="space-y-0.5 max-w-[200px] truncate">
                            <p className="text-neutral-800 font-semibold text-[10px]">
                              {report.shift ? `Shift: ${report.shift}` : 'Instansi Harian'}
                            </p>
                            <p className="text-neutral-500 text-[9px] truncate">
                              {report.areaPenugasan ? `Area: ${report.areaPenugasan}` : `Deskripsi: ${report.jenisKerusakan}`}
                            </p>
                          </div>
                        ) : (
                          <span className="text-neutral-400 font-serif italic">-</span>
                        )}
                      </td>

                      {/* Attendance badge status */}
                      <td className="px-5 py-3 text-center">
                        {hasReport ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            <CheckCircle className="w-3 h-3 text-emerald-600" />
                            HADIR
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-red-50 text-red-600 border border-red-200">
                            <XCircle className="w-3 h-3 text-red-500" />
                            BELUM ABSEN
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="px-5 py-3 text-right">
                        {hasReport && report ? (
                          <button
                            type="button"
                            onClick={() => setSelectedReport(report)}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold bg-white border border-neutral-200 rounded-lg text-indigo-600 hover:bg-neutral-100 hover:text-indigo-800 hover:border-neutral-300 transition-colors shadow-xs cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Lihat Laporan
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold bg-neutral-100 border border-neutral-100 rounded-lg text-neutral-400 opacity-50 cursor-not-allowed"
                          >
                            Belum Ada
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-neutral-400 font-medium italic bg-white">
                    Tidak ada data staff yang cocok dengan filter pencarian.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Disclaimer status */}
        <div className="p-3 bg-neutral-50/50 text-center text-[10px] text-neutral-500 font-medium tracking-wide uppercase border-t border-neutral-100">
          ✓ Kehadiran dihitung harian dan valid di hadapan Bagian Umum & Pimpinan
        </div>
      </div>

      {/* Report Modal Detail Overlay for viewing report */}
      {selectedReport && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-200 overflow-y-auto">
          <div className="bg-white rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="px-6 py-4 bg-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5" />
                <h3 className="font-bold">Laporan Harian - {selectedReport.id}</h3>
              </div>
              <button 
                onClick={() => setSelectedReport(null)}
                className="p-1 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Scrollable Content */}
            <div className="p-6 overflow-y-auto space-y-5 text-sm text-neutral-700">
              <div className="grid grid-cols-2 gap-4 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                <div>
                  <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Nama Petugas</span>
                  <p className="font-bold text-neutral-800 mt-0.5">{selectedReport.namaPelapor}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Unit / Sektor</span>
                  <p className="font-bold text-indigo-700 mt-0.5">{getRoleBadge(selectedReport.rolePelapor).label}</p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Waktu Input</span>
                  <p className="font-medium text-neutral-800 mt-0.5">
                    {format(new Date(selectedReport.tanggalLapor), 'dd MMMM yyyy, HH:mm')} WITA
                  </p>
                </div>
                <div>
                  <span className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider">Status Laporan</span>
                  <span className="inline-block mt-0.5 px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-800 rounded">
                    TERCATAT & VALID
                  </span>
                </div>
              </div>

              {/* Work Details Fields */}
              <div className="space-y-3">
                <h4 className="font-bold text-neutral-950 border-b border-neutral-200 pb-1 flex items-center gap-1.5 text-xs uppercase text-neutral-500 tracking-wide">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  Rincian Aktivitas Harian
                </h4>
                <table className="w-full text-left text-xs border-collapse">
                  <tbody className="divide-y divide-neutral-100">
                    {selectedReport.shift && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500 w-32">Shift Kerja</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.shift}</td>
                      </tr>
                    )}
                    {selectedReport.areaPenugasan && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500">Area Penugasan</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.areaPenugasan || selectedReport.asrama}</td>
                      </tr>
                    )}
                    {selectedReport.inventaris && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500">Jumlah Inventaris</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.inventaris}</td>
                      </tr>
                    )}
                    {selectedReport.kondisiLingkungan && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500">Kondisi Area</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.kondisiLingkungan}</td>
                      </tr>
                    )}
                    {selectedReport.logistikHabis && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500">Logistik Habis</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.logistikHabis}</td>
                      </tr>
                    )}
                    {selectedReport.jenisLayanan && (
                      <tr>
                        <td className="py-2 pr-4 font-bold text-neutral-500">Jenis Layanan</td>
                        <td className="py-2 text-neutral-900 font-medium">{selectedReport.jenisLayanan}</td>
                      </tr>
                    )}
                    <tr>
                      <td className="py-2 pr-4 font-bold text-neutral-500">Kegiatan Utama</td>
                      <td className="py-2 text-neutral-900 font-bold">{selectedReport.jenisKerusakan}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Daily Checklist results */}
              {selectedReport.deskripsi && (
                <div className="space-y-2">
                  <h4 className="font-bold text-neutral-950 border-b border-neutral-200 pb-1 flex items-center gap-1.5 text-xs uppercase text-neutral-500 tracking-wide">
                    <BookOpen className="w-4 h-4 text-indigo-600" />
                    Ceklis & Uraian Kegiatan Pekerjaan
                  </h4>
                  <div className="bg-neutral-50/50 p-4 rounded-xl border border-neutral-200 max-h-[220px] overflow-y-auto">
                    <ReportDetailRenderer description={selectedReport.deskripsi} />
                  </div>
                </div>
              )}

              {/* Documentation photos if available */}
              {(selectedReport.fotoUrl || selectedReport.fotoPerbaikanUrl) && (
                <div className="space-y-2">
                  <h4 className="font-bold text-neutral-950 border-b border-neutral-200 pb-1 text-xs uppercase text-neutral-500 tracking-wide">
                    Foto Dokumentasi Laporan
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    {selectedReport.fotoUrl && (
                      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-100 flex flex-col">
                        <span className="bg-neutral-200 text-neutral-700 text-[10px] font-bold text-center py-1">FOTO DOKUMENTASI AWAL / KEGIATAN</span>
                        <img 
                          src={selectedReport.fotoUrl} 
                          alt="Dokumentasi awal" 
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-contain p-2"
                        />
                      </div>
                    )}
                    {selectedReport.fotoPerbaikanUrl && (
                      <div className="border border-neutral-200 rounded-xl overflow-hidden bg-neutral-100 flex flex-col">
                        <span className="bg-neutral-200 text-neutral-700 text-[10px] font-bold text-center py-1">FOTO DOKUMENTASI AKHIR / HASIL</span>
                        <img 
                          src={selectedReport.fotoPerbaikanUrl} 
                          alt="Dokumentasi hasil" 
                          referrerPolicy="no-referrer"
                          className="w-full h-36 object-contain p-2"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Footer */}
            <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex justify-end">
              <button 
                onClick={() => setSelectedReport(null)}
                className="px-5 py-2 bg-neutral-900 text-white hover:bg-neutral-800 text-xs font-bold rounded-xl transition-all cursor-pointer"
              >
                Tutup Jendela Detail
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
