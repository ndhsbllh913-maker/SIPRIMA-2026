import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppContext } from '../store';
import { Role } from '../types';
import { FileText, CheckCircle, Clock, AlertCircle, Wrench, PhoneCall, HardHat, ChevronDown, ChevronUp, ChevronRight, Users } from 'lucide-react';
import { cn } from '../utils';
import { format } from 'date-fns';
import { MOCK_TECHNICIANS } from '../mockData';
import KehadiranStaf from '../components/KehadiranStaf';

export default function Dashboard() {
  const { reports, currentUser, settings, users } = useAppContext();
  const [activeGroup, setActiveGroup] = useState<string | null>(null);
  const [activeSop, setActiveSop] = useState<string | null>(null);
  const [dashboardScope, setDashboardScope] = useState<'ALL' | 'MINE'>('ALL');

  const userRole = (currentUser?.role || '').trim().toUpperCase();
  const isPelapor = ['MAHASISWA', 'DOSEN', 'UMUM', 'PENGELOLA'].includes(userRole);
  const isAdmin = userRole === 'ADMIN';
  const isPjTeknisi = userRole === 'PJ_TEKNISI';
  const isTeknisi = userRole.startsWith('TEKNISI');
  const isKeamanan = userRole === 'KEAMANAN';
  const isKebersihan = userRole === 'KEBERSIHAN';
  const isLayanan = userRole === 'LAYANAN';
  const isPetugasAsrama = userRole === 'PETUGAS_ASRAMA';
  const isPimpinan = userRole === 'PIMPINAN';
  const isManagement = isAdmin || isPjTeknisi || isPimpinan;

  const toggleGroup = (group: string) => {
    setActiveGroup(activeGroup === group ? null : group);
  };

  const staffUsers = React.useMemo(() => {
    const roles: Role[] = ['TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA'];
    return users.filter(user => roles.includes(user.role)).map(user => {
      const activeTasks = reports.filter(r => 
        r.teknisiId === user.id && r.status !== 'SELESAI'
      ).length;
      const totalCompleted = reports.filter(r => 
        r.teknisiId === user.id && r.status === 'SELESAI'
      ).length;
      return { ...user, activeTasks, totalCompleted };
    });
  }, [users, reports]);

  const technicians = staffUsers.filter(u => u.role.startsWith('TEKNISI'));
  const securityStaff = staffUsers.filter(u => u.role === 'KEAMANAN');
  const cleaningStaff = staffUsers.filter(u => u.role === 'KEBERSIHAN');
  const serviceStaff = staffUsers.filter(u => u.role === 'LAYANAN');
  const dormStaff = staffUsers.filter(u => u.role === 'PETUGAS_ASRAMA');

  const myReportsCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return reports.filter(r => r.pelaporId === currentUser.id || r.teknisiId === currentUser.id).length;
  }, [reports, currentUser]);

  const filteredReports = React.useMemo(() => {
    let result = reports;
    if (dashboardScope === 'MINE' && currentUser) {
      if (isPelapor) {
        result = reports.filter(r => r.pelaporId === currentUser?.id);
      } else if (isTeknisi || isKeamanan || isKebersihan || isLayanan || isPetugasAsrama) {
        result = reports.filter(r => r.teknisiId === currentUser?.id || r.pelaporId === currentUser?.id);
      }
    }
    
    return [...result].sort((a, b) => {
      const dateA = new Date(a.tanggalLapor || 0).getTime();
      const dateB = new Date(b.tanggalLapor || 0).getTime();
      return dateB - dateA;
    });
  }, [reports, currentUser, isPelapor, isTeknisi, isKeamanan, isKebersihan, isLayanan, isPetugasAsrama, isManagement, dashboardScope]);

  const civitasStats = React.useMemo(() => {
    if (!isManagement) return null;
    return [
      { label: 'Mahasiswa', count: reports.filter(r => r.rolePelapor === 'MAHASISWA').length, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
      { label: 'Dosen', count: reports.filter(r => r.rolePelapor === 'DOSEN').length, color: 'bg-indigo-50 text-indigo-700 border-indigo-100' },
      { label: 'Pengelola', count: reports.filter(r => r.rolePelapor === 'PENGELOLA').length, color: 'bg-orange-50 text-orange-700 border-orange-100' },
      { label: 'Umum/Luar', count: reports.filter(r => r.rolePelapor === 'UMUM').length, color: 'bg-purple-50 text-purple-700 border-purple-100' },
      { label: 'Pimpinan', count: reports.filter(r => r.rolePelapor === 'PIMPINAN').length, color: 'bg-rose-50 text-rose-700 border-rose-100' },
    ];
  }, [reports, isManagement]);

  const myTasks = React.useMemo(() => {
    if (!currentUser) return [];
    return reports.filter(r => r.teknisiId === currentUser.id && r.status !== 'SELESAI');
  }, [reports, currentUser]);

  const stats = [
    { label: 'Total Laporan', value: filteredReports.length, icon: FileText, color: 'text-blue-600', bg: 'bg-blue-100' },
    { label: 'Selesai', value: filteredReports.filter(r => r.status === 'SELESAI').length, icon: CheckCircle, color: 'text-emerald-600', bg: 'bg-emerald-100' },
    { label: 'Diproses', value: filteredReports.filter(r => r.status === 'DIPROSES').length, icon: Wrench, color: 'text-amber-600', bg: 'bg-amber-100' },
    { label: 'Menunggu', value: filteredReports.filter(r => r.status === 'MENUNGGU').length, icon: Clock, color: 'text-neutral-600', bg: 'bg-neutral-100' },
    { label: 'Pending/Sparepart', value: filteredReports.filter(r => ['PENDING', 'BUTUH_SPAREPART'].includes(r.status)).length, icon: AlertCircle, color: 'text-red-600', bg: 'bg-red-100' },
  ];

  const recentReports = filteredReports.slice(0, 5);

  return (
    <div className="space-y-6">
      {(isPelapor || isManagement) && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-4 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 text-red-600" />
            </div>
            <div>
              <h3 className="text-red-900 font-semibold text-lg">Keadaan Darurat?</h3>
              <p className="text-red-700 text-sm mt-1">Jika terjadi keadaan darurat yang membutuhkan penanganan segera (kebakaran, korsleting besar, dll), silakan hubungi kontak darurat.</p>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0 flex-wrap">
            <a 
              href={`https://wa.me/${settings.noDarurat?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('DARURAT! Mohon bantuan segera di area kampus/asrama.')}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              Keamanan Badar
            </a>
            <a 
              href={`https://wa.me/${settings.noDarurat2?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('DARURAT! Mohon bantuan segera di area kampus/asrama.')}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <PhoneCall className="w-4 h-4" />
              Keamanan Masjid
            </a>
            {settings.noDaruratAkhwat && (
              <a 
                href={`https://wa.me/${settings.noDaruratAkhwat.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('DARURAT! Mohon bantuan segera di area asrama/kampus Akhwat.')}`} 
                target="_blank" 
                rel="noopener noreferrer"
                className="bg-red-600 hover:bg-red-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
              >
                <PhoneCall className="w-4 h-4" />
                Keamanan Akhwat
              </a>
            )}
            <a 
              href={`https://wa.me/${settings.noDarurat3?.replace(/[^0-9]/g, '')}?text=${encodeURIComponent('SIAGA! Mohon bantuan sarpras mendesak.')}`} 
              target="_blank" 
              rel="noopener noreferrer"
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl font-medium text-sm transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              <Wrench className="w-4 h-4" />
              Sarpras Mendesak
            </a>
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Dashboard</h1>
        <p className="text-neutral-500 mt-1">Selamat datang, {currentUser?.name}. Berikut ringkasan laporan sarana & prasarana.</p>
      </div>

      {/* SOP Section - Targeted at Field Staff only */}
      {(isTeknisi || isKeamanan || isKebersihan || isLayanan) && (
        <div className="bg-gradient-to-br from-indigo-600 to-blue-700 rounded-2xl p-5 text-white shadow-lg overflow-hidden relative group">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 blur-2xl" />
          <div className="relative z-10">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center backdrop-blur-md">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <h2 className="text-sm font-bold tracking-tight">Acuan Kerja (SOP {isTeknisi ? 'Teknis' : isKeamanan ? 'Keamanan' : isKebersihan ? 'Kebersihan' : isPetugasAsrama ? 'Asrama' : 'Layanan'})</h2>
            </div>
            <ul className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {(isTeknisi ? ['Gunakan APD Lengkap (Helm/Sarung Tangan)', 'Lakukan Pengecekan Area Kerja', 'Uji Coba Hasil & Bersihkan Sisa Material'] : 
                isKeamanan ? ['Lakukan Patroli Berkala Tiap 2 Jam', 'Verifikasi Tamu & Kendaraan Masuk', 'Respon Cepat Laporan Insiden'] :
                isKebersihan ? ['Ikuti Jadwal Area Rutin Harian', 'Pastikan Tempat Sampah Kosong', 'Prioritaskan Sanitasi Fasilitas Umum'] :
                isPetugasAsrama ? ['Cek Kelengkapan Kamar & Fasilitas', 'Bimbing Mahasiswa Menjaga Kamar', 'Laporkan Kerusakan Segera ke Sistem'] :
                ['Gunakan Etika Ramah (Salam/Sapa)', 'Target Respon Awal Max 15 Menit', 'Konfirmasi Kepuasan Setelah Selesai']
              ).map((step, i) => (
                <li key={i} className="flex items-start gap-2 bg-white/10 backdrop-blur-sm border border-white/10 p-2.5 rounded-xl text-[10px] sm:text-[11px] leading-tight">
                  <span className="w-4 h-4 rounded-full bg-indigo-500/50 flex items-center justify-center shrink-0 font-bold border border-white/20">{i + 1}</span>
                  {step}
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}

      {/* Grouped Staff (Separate Categories) */}
      {(isAdmin || isPjTeknisi) && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Teknisi Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <button 
              onClick={() => toggleGroup('teknisi')}
              className={cn(
                "w-full px-5 py-4 flex items-center justify-between transition-all",
                activeGroup === 'teknisi' ? "bg-orange-50" : "hover:bg-neutral-50"
              )}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-orange-100 flex items-center justify-center text-orange-600 shrink-0">
                  <HardHat className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-tight">Teknisi Unit</h3>
                  <p className="text-[10px] text-neutral-500">{technicians.length} Personil</p>
                </div>
              </div>
              {activeGroup === 'teknisi' ? <ChevronUp className="w-4 h-4 text-orange-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
            </button>
            {activeGroup === 'teknisi' && (
              <div className="p-4 bg-white border-t border-neutral-100 grid grid-cols-1 gap-2">
                {technicians.map(tech => (
                  <div key={tech.id} className="p-2.5 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-orange-100 text-orange-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {(tech.name || '').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[10px] font-bold text-neutral-900 truncate">{tech.name}</h4>
                      <div className="flex items-center gap-1">
                        <div className={cn("w-1 h-1 rounded-full", tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500")} />
                        <span className="text-[9px] text-neutral-500 uppercase">{tech.activeTasks} Aktif • {tech.totalCompleted} Selesai</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Keamanan Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <button 
              onClick={() => toggleGroup('keamanan')}
              className={cn(
                "w-full px-5 py-4 flex items-center justify-between transition-all",
                activeGroup === 'keamanan' ? "bg-blue-50" : "hover:bg-neutral-50"
              )}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-blue-100 flex items-center justify-center text-blue-600 shrink-0">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-tight">Koord. Keamanan</h3>
                  <p className="text-[10px] text-neutral-500">{securityStaff.length} Personil</p>
                </div>
              </div>
              {activeGroup === 'keamanan' ? <ChevronUp className="w-4 h-4 text-blue-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
            </button>
            {activeGroup === 'keamanan' && (
              <div className="p-4 bg-white border-t border-neutral-100 grid grid-cols-1 gap-2">
                {securityStaff.map(tech => (
                  <div key={tech.id} className="p-2.5 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {(tech.name || '').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[10px] font-bold text-neutral-900 truncate">{tech.name}</h4>
                      <div className="flex items-center gap-1">
                        <div className={cn("w-1 h-1 rounded-full", tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500")} />
                        <span className="text-[9px] text-neutral-500 uppercase">{tech.activeTasks} Aktif • {tech.totalCompleted} Selesai</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Kebersihan Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <button 
              onClick={() => toggleGroup('kebersihan')}
              className={cn(
                "w-full px-5 py-4 flex items-center justify-between transition-all",
                activeGroup === 'kebersihan' ? "bg-emerald-50" : "hover:bg-neutral-50"
              )}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                  <CheckCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-tight">Mng. Kebersihan</h3>
                  <p className="text-[10px] text-neutral-500">{cleaningStaff.length} Personil</p>
                </div>
              </div>
              {activeGroup === 'kebersihan' ? <ChevronUp className="w-4 h-4 text-emerald-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
            </button>
            {activeGroup === 'kebersihan' && (
              <div className="p-4 bg-white border-t border-neutral-100 grid grid-cols-1 gap-2">
                {cleaningStaff.map(tech => (
                  <div key={tech.id} className="p-2.5 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {(tech.name || '').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[10px] font-bold text-neutral-900 truncate">{tech.name}</h4>
                      <div className="flex items-center gap-1">
                        <div className={cn("w-1 h-1 rounded-full", tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500")} />
                        <span className="text-[9px] text-neutral-500 uppercase">{tech.activeTasks} Aktif • {tech.totalCompleted} Selesai</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Layanan Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <button 
              onClick={() => toggleGroup('layanan')}
              className={cn(
                "w-full px-5 py-4 flex items-center justify-between transition-all",
                activeGroup === 'layanan' ? "bg-pink-50" : "hover:bg-neutral-50"
              )}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-pink-100 flex items-center justify-center text-pink-600 shrink-0">
                  <PhoneCall className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-tight">Koor. Layanan</h3>
                  <p className="text-[10px] text-neutral-500">{serviceStaff.length} Personil</p>
                </div>
              </div>
              {activeGroup === 'layanan' ? <ChevronUp className="w-4 h-4 text-pink-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
            </button>
            {activeGroup === 'layanan' && (
              <div className="p-4 bg-white border-t border-neutral-100 grid grid-cols-1 gap-2">
                {serviceStaff.map(tech => (
                  <div key={tech.id} className="p-2.5 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-pink-100 text-pink-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {(tech.name || '').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[10px] font-bold text-neutral-900 truncate">{tech.name}</h4>
                      <div className="flex items-center gap-1">
                        <div className={cn("w-1 h-1 rounded-full", tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500")} />
                        <span className="text-[9px] text-neutral-500 uppercase">{tech.activeTasks} Aktif • {tech.totalCompleted} Selesai</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Petugas Asrama Category */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <button 
              onClick={() => toggleGroup('petugas_asrama')}
              className={cn(
                "w-full px-5 py-4 flex items-center justify-between transition-all",
                activeGroup === 'petugas_asrama' ? "bg-indigo-50" : "hover:bg-neutral-50"
              )}
            >
              <div className="flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-neutral-900 uppercase tracking-tight">Tim Petugas Asrama</h3>
                  <p className="text-[10px] text-neutral-500">{dormStaff.length} Personil</p>
                </div>
              </div>
              {activeGroup === 'petugas_asrama' ? <ChevronUp className="w-4 h-4 text-indigo-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
            </button>
            {activeGroup === 'petugas_asrama' && (
              <div className="p-4 bg-white border-t border-neutral-100 grid grid-cols-1 gap-2">
                {dormStaff.map(tech => (
                  <div key={tech.id} className="p-2.5 rounded-xl border border-neutral-100 bg-neutral-50 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                      {(tech.name || '').charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-[10px] font-bold text-neutral-900 truncate">{tech.name}</h4>
                      <div className="flex items-center gap-1">
                        <div className={cn("w-1 h-1 rounded-full", tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500")} />
                        <span className="text-[9px] text-neutral-500 uppercase">{tech.activeTasks} Aktif • {tech.totalCompleted} Selesai</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm flex flex-col items-center text-center">
            <div className={cn("w-12 h-12 rounded-full flex items-center justify-center mb-4", stat.bg, stat.color)}>
              <stat.icon className="w-6 h-6" />
            </div>
            <p className="text-3xl font-light text-neutral-900 mb-1">{stat.value}</p>
            <p className="text-xs font-medium text-neutral-500 uppercase tracking-wider">{stat.label}</p>
          </div>
        ))}
      </div>

      {/* Civitas Breakdown (For Admin/Management) */}
      {civitasStats && (
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden mb-6">
          <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50/50">
            <h3 className="text-xs font-bold text-neutral-500 uppercase tracking-widest">Laporan Per Sivitas Pelapor</h3>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 divide-x divide-neutral-100">
            {civitasStats.map((stat, idx) => (
              <div key={idx} className="p-6 text-center">
                <p className="text-3xl font-bold text-neutral-900 mb-1">{stat.count}</p>
                <div className={cn("inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-tighter border", stat.color)}>
                  {stat.label}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* My Active Tasks (For Staff) */}
      {(isTeknisi || isKeamanan || isKebersihan || isLayanan || isPetugasAsrama) && myTasks.length > 0 && (
        <div className="bg-amber-50 rounded-2xl border border-amber-200 shadow-sm overflow-hidden border-l-4 border-l-amber-500">
          <div className="px-6 py-4 border-b border-amber-200 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-amber-600" />
              <h2 className="text-lg font-bold text-amber-900 tracking-tight">Tugas Aktif Saya</h2>
            </div>
            <span className="bg-amber-100 text-amber-800 text-xs font-bold px-2 py-1 rounded-full">{myTasks.length} Laporan</span>
          </div>
          <div className="divide-y divide-amber-100">
            {myTasks.map(report => (
              <div key={report.id} className="p-4 flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <p className="text-sm font-bold text-amber-900 truncate">{report.jenisKerusakan}</p>
                  <p className="text-xs text-amber-700">{report.asrama} - {report.kamar}</p>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-200 text-amber-800 uppercase tracking-tighter">{report.status}</span>
                  <a href="/laporan" className="p-2 bg-white rounded-lg text-amber-600 hover:text-amber-800 shadow-sm transition-colors">
                    <ChevronRight className="w-4 h-4" />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="p-4 sm:p-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap">
            <h2 className="text-lg font-semibold text-neutral-900">Laporan Terbaru</h2>
            <div className="flex items-center bg-neutral-100 p-1 rounded-xl">
              <button
                onClick={() => setDashboardScope('ALL')}
                className={cn(
                  "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                  dashboardScope === 'ALL'
                    ? "bg-white text-indigo-600 shadow-sm"
                    : "text-neutral-500 hover:text-neutral-900"
                )}
              >
                Semua ({reports.length})
              </button>
              {currentUser && (
                <button
                  onClick={() => setDashboardScope('MINE')}
                  className={cn(
                    "px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer",
                    dashboardScope === 'MINE'
                      ? "bg-white text-indigo-600 shadow-sm"
                      : "text-neutral-500 hover:text-neutral-900"
                  )}
                >
                  Laporan Saya ({myReportsCount})
                </button>
              )}
            </div>
          </div>
          <Link
            to="/laporan"
            className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-600 hover:text-indigo-800 transition-colors"
          >
            <span>Buka Semua Data Laporan ({reports.length})</span>
            <ChevronRight className="w-4 h-4" />
          </Link>
        </div>
        <div className="divide-y divide-neutral-200">
          {recentReports.length > 0 ? (
            recentReports.map((report) => (
              <div key={report.id} className="p-6 hover:bg-neutral-50 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="text-sm font-medium text-neutral-900">{report.id}</span>
                    <span className="text-xs text-neutral-500">•</span>
                    <span className="text-xs text-neutral-500">{format(new Date(report.tanggalLapor), 'dd MMM yyyy, HH:mm')}</span>
                  </div>
                  <p className="text-base font-medium text-neutral-900">{report.jenisKerusakan}</p>
                  <p className="text-sm text-neutral-500 mt-1">{report.asrama} - Kamar {report.kamar}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className={cn(
                    "px-2.5 py-1 text-xs font-medium rounded-full",
                    report.kategori === 'RINGAN' ? "bg-blue-100 text-blue-700" : 
                    report.kategori === 'BANGUNAN' ? "bg-stone-100 text-stone-700" : 
                    report.kategori === 'LISTRIK' ? "bg-yellow-100 text-yellow-700" : 
                    report.kategori === 'PLUMBING' ? "bg-indigo-100 text-indigo-700" : 
                    report.kategori === 'BERAT' ? "bg-orange-100 text-orange-700" : 
                    report.kategori === 'KEAMANAN' ? "bg-purple-100 text-purple-700" : 
                    report.kategori === 'KEBERSIHAN' ? "bg-emerald-100 text-emerald-700" :
                    "bg-pink-100 text-pink-700"
                  )}>
                    {report.kategori === 'BERAT' ? 'Kerusakan Berat' : 
                     report.kategori === 'RINGAN' ? 'Kerusakan Ringan' : 
                     report.kategori === 'KEBERSIHAN' ? 'Kebersihan (Basic cleaning)' : 
                     report.kategori === 'LAYANAN' ? 'Layanan (Tamu, Pegawai, Dosen, dll)' : 
                     report.kategori.replace('_', ' ')}
                  </span>
                  {report.isOfflineQueued ? (
                    <span className="px-2.5 py-1 text-xs font-medium rounded-full border bg-amber-50 border-amber-200 text-amber-700 animate-pulse">
                      Antrean Offline
                    </span>
                  ) : (
                    <span className={cn(
                      "px-2.5 py-1 text-xs font-medium rounded-full border",
                      report.status === 'SELESAI' ? "bg-emerald-50 border-emerald-200 text-emerald-700" :
                      report.status === 'DIPROSES' ? "bg-amber-50 border-amber-200 text-amber-700" :
                      report.status === 'MENUNGGU' ? "bg-neutral-50 border-neutral-200 text-neutral-700" :
                      "bg-red-50 border-red-200 text-red-700"
                    )}>
                      {report.status.replace('_', ' ')}
                    </span>
                  )}
                </div>
              </div>
            ))
          ) : (
            <div className="p-8 text-center text-neutral-500">
              Belum ada laporan.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
