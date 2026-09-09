import React from 'react';
import { Outlet, NavLink, useNavigate, Navigate } from 'react-router-dom';
import { LayoutDashboard, FilePlus, FileText, BarChart, Users, Settings, LogOut, Menu, X, Loader2, AlertCircle, Box, CalendarClock, ShoppingCart, Printer, QrCode, Activity, ClipboardList, ExternalLink } from 'lucide-react';
import { useAppContext } from '../../store';
import { cn } from '../../utils';

export default function Layout() {
  const { currentUser, logout, loading, error, isOnline, isSyncing, isQuotaExceeded, upgradeUrl } = useAppContext();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = React.useState(false);
  const [isErrorDismissed, setIsErrorDismissed] = React.useState(false);

  if (!currentUser) {
    return <Navigate to="/login" replace />;
  }

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navItems = [
    { path: '/', icon: LayoutDashboard, label: 'Dashboard', roles: ['ADMIN', 'PENGELOLA', 'DOSEN', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'MAHASISWA', 'PJ_TEKNISI', 'UMUM', 'PETUGAS_ASRAMA', 'PIMPINAN'] },
    { path: '/monitoring', icon: Activity, label: 'Monitoring Pimpinan', roles: ['ADMIN', 'PIMPINAN'] },
    { path: '/input', icon: FilePlus, label: 'Input Laporan', roles: ['ADMIN', 'PENGELOLA', 'DOSEN', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'MAHASISWA', 'PJ_TEKNISI', 'UMUM', 'PETUGAS_ASRAMA', 'PIMPINAN'] },
    { path: '/laporan', icon: FileText, label: 'Data Laporan', roles: ['ADMIN', 'PENGELOLA', 'DOSEN', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'MAHASISWA', 'PJ_TEKNISI', 'UMUM', 'PETUGAS_ASRAMA', 'PIMPINAN'] },
    { path: '/peminjaman', icon: ClipboardList, label: 'Peminjaman Aset', roles: ['ADMIN', 'PENGELOLA', 'DOSEN', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'MAHASISWA', 'PJ_TEKNISI', 'UMUM', 'PETUGAS_ASRAMA', 'PIMPINAN'] },
    { path: '/statistik', icon: BarChart, label: 'Statistik', roles: ['ADMIN', 'PJ_TEKNISI', 'PIMPINAN'] },
    { path: '/aset', icon: Box, label: 'Data Aset', roles: ['ADMIN', 'PJ_TEKNISI'] },
    { path: '/maintenance', icon: CalendarClock, label: 'Jadwal Maintenance', roles: ['ADMIN', 'PJ_TEKNISI'] },
    { path: '/teknisi', icon: Users, label: 'Petugas Lapangan', roles: ['ADMIN', 'PJ_TEKNISI'] },
    { path: '/sparepart', icon: ShoppingCart, label: 'Pengadaan Sparepart', roles: ['ADMIN', 'PJ_TEKNISI', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA'] },
    { path: '/cetak', icon: Printer, label: 'Cetak Laporan', roles: ['ADMIN', 'PJ_TEKNISI', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA'] },
    { path: '/qr-generator', icon: QrCode, label: 'Generator QR', roles: ['ADMIN', 'PJ_TEKNISI'] },
    { path: '/pengaturan', icon: Settings, label: 'Pengaturan', roles: ['ADMIN'] },
  ];

  const userRoleClean = (currentUser.role || '').trim().toUpperCase();
  const filteredNavItems = navItems.filter(item => item.roles.includes(userRoleClean));

  return (
    <div className="min-h-screen bg-neutral-50 print:bg-white flex print:block">
      {/* Loading Overlay */}
      {loading && (
        <div className="fixed inset-0 z-[100] bg-white/80 backdrop-blur-sm flex flex-col items-center justify-center">
          <Loader2 className="w-10 h-10 text-indigo-600 animate-spin mb-4" />
          <p className="text-neutral-600 font-medium animate-pulse">Menyamakan data dengan server...</p>
        </div>
      )}
      {/* Sidebar Desktop */}
      <aside className="hidden md:flex flex-col w-64 bg-white border-r border-neutral-200 print:hidden">
        <div className="p-6 border-b border-neutral-200 flex items-center gap-3">
          <img src="https://ruangan.netlify.app/logo.png" alt="Logo" className="w-10 h-10 object-contain" referrerPolicy="no-referrer" />
          <div>
            <h1 className="text-xl font-bold text-neutral-900 tracking-tight leading-tight">BAGIAN UMUM IAI STIBA MAKASSAR</h1>
            <p className="text-[10px] font-bold text-indigo-600 mt-0.5 uppercase tracking-wider">SI-PRIMA 2026</p>
          </div>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {filteredNavItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                cn(
                  "flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-indigo-50 text-indigo-700" 
                    : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                )
              }
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-neutral-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-bold">
              {(currentUser.name || '').charAt(0) || '?'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-medium text-neutral-900 truncate">{currentUser.name}</p>
              <p className="text-xs text-neutral-500 truncate">{(currentUser.role || '').replace('_', ' ')}</p>
            </div>
          </div>
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium text-red-600 rounded-lg hover:bg-red-50 transition-colors"
          >
            <LogOut className="w-4 h-4" />
            Keluar
          </button>
        </div>
      </aside>

      {/* Mobile Header */}
      <div className="md:hidden fixed top-0 left-0 right-0 h-16 bg-white border-b border-neutral-200 z-50 flex items-center justify-between px-4 print:hidden">
        <div className="flex items-center gap-2">
          <img src="https://ruangan.netlify.app/logo.png" alt="Logo" className="w-8 h-8 object-contain" referrerPolicy="no-referrer" />
          <h1 className="text-lg font-bold text-neutral-900">BAGIAN UMUM</h1>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="p-2 text-neutral-600">
          {isMobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
        </button>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="md:hidden fixed inset-0 top-16 bg-white z-40 flex flex-col border-t border-neutral-200">
          <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
            {filteredNavItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setIsMobileMenuOpen(false)}
                className={({ isActive }) =>
                  cn(
                    "flex items-center gap-3 px-4 py-3 rounded-lg text-base font-medium transition-colors",
                    isActive 
                      ? "bg-indigo-50 text-indigo-700" 
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                  )
                }
              >
                <item.icon className="w-5 h-5" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <div className="p-4 border-t border-neutral-200">
            <button
              onClick={handleLogout}
              className="flex items-center justify-center gap-2 w-full px-4 py-3 text-base font-medium text-red-600 rounded-lg bg-red-50 hover:bg-red-100 transition-colors"
            >
              <LogOut className="w-5 h-5" />
              Keluar
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden print:overflow-visible pt-16 md:pt-0">
        <div className="flex-1 overflow-y-auto print:overflow-visible p-4 md:p-8 print:p-0">
          <div className="max-w-6xl mx-auto print:max-w-none">
            {/* Status Koneksi Offline/Syncing */}
            {!isOnline && (
              <div className="mb-6 px-4 py-3 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 border bg-amber-50 border-amber-200 text-amber-800">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-600" />
                <div>
                  <p className="font-bold text-sm leading-tight">Berjalan dalam Mode Offline</p>
                  <p className="text-xs mt-0.5 opacity-90">Koneksi internet Anda tidak stabil. Anda tetap dapat membuat laporan baru; data akan diarsipkan di dalam perangkat ini dan disinkronkan otomatis saat online kembali.</p>
                </div>
              </div>
            )}

            {isOnline && isSyncing && (
              <div className="mb-6 px-4 py-3 rounded-xl flex items-center gap-3 animate-in fade-in border bg-blue-50 border-blue-200 text-blue-800">
                <Loader2 className="w-5 h-5 text-blue-600 animate-spin flex-shrink-0" />
                <div>
                  <p className="font-bold text-sm leading-tight">Menyinkronkan Laporan Offline</p>
                  <p className="text-xs opacity-90">Sedang mengirimkan data laporan yang tertunda ke server basis data...</p>
                </div>
              </div>
            )}

            {isQuotaExceeded && (
              <div className="mb-6 p-4 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 animate-in fade-in slide-in-from-top-2 border bg-amber-50 border-amber-300 text-amber-900 shadow-sm">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-amber-600" />
                  <div>
                    <p className="font-bold text-sm leading-tight text-amber-900">
                      Batas Kuota Harian Free Tier Database Tercapai (50.000 baca/hari)
                    </p>
                    <p className="text-xs mt-1 text-amber-800 leading-relaxed">
                      Google Firebase membatasi akses baca gratis harian. Sistem beralih sementara ke penyimpanan lokal browser Anda. Agar seluruh data tersinkronisasi 24 jam nonstop tanpa batas limit harian, upgrade ke paket Pay-As-You-Go (Blaze Plan) di Firebase Console.
                    </p>
                  </div>
                </div>
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 active:scale-95 rounded-xl transition-all shadow-sm flex items-center gap-1.5 flex-shrink-0 whitespace-nowrap self-end sm:self-center"
                >
                  <span>Upgrade di Firebase</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            )}

            {error && !isErrorDismissed && !error.includes('Batas kuota') && (
              <div className="mb-6 px-4 py-3 rounded-xl flex items-start gap-3 animate-in fade-in slide-in-from-top-2 border relative pr-10 bg-red-50 border-red-200 text-red-700">
                <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0 text-red-600" />
                <div className="flex-1">
                  <p className="font-bold text-sm leading-tight">Peringatan Sistem</p>
                  <p className="text-xs mt-0.5 opacity-90">{error}</p>
                </div>
                <button 
                  onClick={() => setIsErrorDismissed(true)} 
                  className="absolute top-2.5 right-2.5 p-1 rounded-lg hover:bg-black/5 text-neutral-500 hover:text-neutral-700 transition-colors"
                  title="Sembunyikan pesan"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
            <Outlet />
          </div>
        </div>
      </main>
    </div>
  );
}
