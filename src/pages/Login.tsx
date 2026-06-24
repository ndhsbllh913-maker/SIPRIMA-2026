import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppContext } from '../store';
import { MOCK_USERS } from '../mockData';
import { Building2, ShieldCheck, Wrench, HardHat, User, Briefcase, BookOpen, Shield, Sparkles, HeartHandshake, Activity, Lock, ArrowLeft, ChevronDown, ChevronUp } from 'lucide-react';
import { cn } from '../utils';

const roleIcons = {
  PENGELOLA: Briefcase,
  DOSEN: BookOpen,
  MAHASISWA: User,
  PJ_ASRAMA: Building2,
  TEKNISI_ASRAMA: Wrench,
  TEKNISI_KANTOR: HardHat,
  KEAMANAN: Shield,
  KEBERSIHAN: Sparkles,
  LAYANAN: HeartHandshake,
  ADMIN: ShieldCheck,
  UMUM: User,
  PIMPINAN: Activity,
};

export default function Login() {
  const { login, signInWithGoogle, settings, updateSettings, users } = useAppContext();
  const navigate = useNavigate();

  const [showAdminPrompt, setShowAdminPrompt] = useState(false);
  const [adminCode, setAdminCode] = useState('');
  const [adminError, setAdminError] = useState(false);
  const [selectedAdminId, setSelectedAdminId] = useState('');
  const [isKantorExpanded, setIsKantorExpanded] = useState(false);
  const [isKeamananExpanded, setIsKeamananExpanded] = useState(false);
  const [isKebersihanExpanded, setIsKebersihanExpanded] = useState(false);
  const [isLayananExpanded, setIsLayananExpanded] = useState(false);
  const [isAsramaExpanded, setIsAsramaExpanded] = useState(false);
  const [isEditMode, setIsEditMode] = useState(false);

  const updateDynamicName = (userId: string, newName: string) => {
    const newSettings = { ...settings };
    if (userId.startsWith('custom_')) {
      newSettings.customStaff = (newSettings.customStaff || []).map(cs => {
        if (cs.id === userId) {
          return { ...cs, name: newName };
        }
        return cs;
      });
    } else {
      switch (userId) {
        case 'u8': newSettings.nameKeamanan1 = newName; break;
        case 'u18': newSettings.nameKeamanan2 = newName; break;
        case 'u9': newSettings.nameKebersihan1 = newName; break;
        case 'u19': newSettings.nameKebersihan2 = newName; break;
        case 'u10': newSettings.nameLayanan1 = newName; break;
        case 'u20': newSettings.nameLayanan2 = newName; break;
        case 'u53': newSettings.nameLayanan3 = newName; break;
        case 'u21': newSettings.namePjIbnuAbbas = newName; break;
        case 'u22': newSettings.namePjIbnuUmar = newName; break;
        case 'u23': newSettings.nameKeamanan3 = newName; break;
        case 'u24': newSettings.nameKeamanan4 = newName; break;
        case 'u25': newSettings.nameKeamanan5 = newName; break;
        case 'u26': newSettings.nameKeamanan6 = newName; break;
        case 'u27': newSettings.nameKeamanan7 = newName; break;
        case 'u28': newSettings.nameKeamanan8 = newName; break;
        case 'u29': newSettings.nameKeamanan9 = newName; break;
        case 'u30': newSettings.nameKeamanan10 = newName; break;
        case 'u31': newSettings.nameKeamanan11 = newName; break;
        case 'u32': newSettings.nameKeamanan12 = newName; break;
        case 'u33': newSettings.nameKeamanan13 = newName; break;
        case 'u34': newSettings.nameKebersihan3 = newName; break;
        case 'u35': newSettings.nameKebersihan4 = newName; break;
        case 'u36': newSettings.nameKebersihan5 = newName; break;
        case 'u37': newSettings.nameKebersihan6 = newName; break;
        case 'u38': newSettings.nameKebersihan7 = newName; break;
        case 'u39': newSettings.nameKebersihan8 = newName; break;
        case 'u40': newSettings.nameKebersihan9 = newName; break;
        case 'u41': newSettings.nameKebersihan10 = newName; break;
        case 'u42': newSettings.nameKebersihan11 = newName; break;
        case 'u43': newSettings.nameKebersihan12 = newName; break;
        case 'u44': newSettings.nameKebersihan13 = newName; break;
        case 'u45': newSettings.nameKebersihan14 = newName; break;
        case 'u46': newSettings.nameKebersihan15 = newName; break;
        case 'u47': newSettings.nameKebersihan16 = newName; break;
        case 'u51': newSettings.nameKebersihan17 = newName; break;
        case 'u52': newSettings.nameKebersihan18 = newName; break;
        case 'u4': newSettings.nameTek1 = newName; break;
        case 'u13': newSettings.nameTek2 = newName; break;
        case 'u14': newSettings.nameTek3 = newName; break;
        case 'u15': newSettings.nameTek4 = newName; break;
        case 'u16': newSettings.nameTek5 = newName; break;
        case 'u17': newSettings.nameTek6 = newName; break;
        case 'u48': newSettings.nameTek7 = newName; break;
        case 'u49': newSettings.nameTek8 = newName; break;
        case 'u50': newSettings.nameTek9 = newName; break;
      }
    }
    updateSettings(newSettings);
  };

  const handleLogin = (userId: string, role: string) => {
    if (role === 'ADMIN') {
      setSelectedAdminId(userId);
      setShowAdminPrompt(true);
      setAdminError(false);
      setAdminCode('');
    } else {
      login(userId);
      navigate('/');
    }
  };

  const handleAdminSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (adminCode === 'admin123') { // Kode admin yang ditentukan
      login(selectedAdminId);
      navigate('/');
    } else {
      setAdminError(true);
    }
  };

  const categories = [
    {
      title: 'Sivitas (Pelapor)',
      description: 'Laporan oleh Pengelola, Dosen, Mahasiswa, atau Umum',
      roles: ['PENGELOLA', 'DOSEN', 'MAHASISWA', 'UMUM']
    },
    {
      title: 'Petugas Lapangan',
      description: 'Petugas yang mengerjakan laporan di lokasi',
      roles: ['TEKNISI_ASRAMA', 'TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA']
    },
    {
      title: 'Manajemen & Admin',
      description: 'Pimpinan, Pengelola sistem dan admin utama',
      roles: ['ADMIN', 'PJ_ASRAMA', 'PIMPINAN']
    }
  ];

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4 py-12">
      <div className="max-w-2xl w-full bg-white rounded-3xl shadow-xl overflow-hidden">
        <div className="p-8 text-center bg-indigo-600 text-white relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-10 pointer-events-none">
            <div className="absolute top-[-10%] right-[-10%] w-64 h-64 rounded-full bg-white blur-3xl"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-64 h-64 rounded-full bg-indigo-400 blur-3xl"></div>
          </div>
          
          <img src="https://ruangan.netlify.app/logo.png" alt="Logo" className="w-20 h-20 mx-auto mb-4 object-contain drop-shadow-md relative z-10" referrerPolicy="no-referrer" />
          <h1 className="text-2xl font-bold tracking-tight relative z-10 text-pretty">BAGIAN UMUM IAI STIBA MAKASSAR</h1>
          <p className="text-indigo-100 mt-2 text-sm relative z-10 max-w-sm mx-auto">Sistem Informasi Pelaporan Perbaikan dan Pemeliharaan Aset (SI-PRIMA) 2026</p>
        </div>
        
        <div className="p-8">
          {!showAdminPrompt ? (
            <div className="space-y-8">
              <div className="text-center relative">
                <h2 className="text-xl font-bold text-neutral-900 uppercase tracking-tight">Akses Portal SI-PRIMA</h2>
                <p className="text-sm text-neutral-500 mt-1">Silakan pilih identitas petugas atau masuk dengan akun Google</p>
                <div className="mt-6 flex flex-col gap-3">
                  <button 
                    onClick={async () => {
                      await signInWithGoogle();
                      navigate('/');
                    }}
                    className="flex items-center justify-center gap-2 w-full py-3 px-4 bg-white border border-neutral-300 rounded-xl font-semibold text-neutral-700 hover:bg-neutral-50 transition-all shadow-sm group"
                  >
                    <svg className="w-5 h-5 group-hover:scale-110 transition-transform" viewBox="0 0 24 24">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                    Masuk dengan Akun Google
                  </button>
                  
                  <div className="flex items-center gap-4 my-2">
                    <div className="h-px flex-1 bg-neutral-200"></div>
                    <span className="text-[10px] text-neutral-400 font-bold uppercase tracking-widest">Atau Pilih Petugas</span>
                    <div className="h-px flex-1 bg-neutral-200"></div>
                  </div>
                </div>

                <button 
                  onClick={() => setIsEditMode(!isEditMode)}
                  className={cn(
                    "absolute top-0 right-0 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider transition-all",
                    isEditMode ? "bg-orange-600 text-white shadow-md shadow-orange-100" : "bg-neutral-100 text-neutral-400 hover:bg-neutral-200"
                  )}
                >
                  {isEditMode ? 'Simpan Nama' : 'Ubah Nama'}
                </button>
              </div>

              <div className="space-y-8">
                {categories.map((category, idx) => (
                  <div key={idx} className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-px flex-1 bg-neutral-200"></div>
                      <div className="text-center">
                        <h3 className="text-xs font-bold text-indigo-600 uppercase tracking-widest leading-none">{category.title}</h3>
                        <p className="text-[10px] text-neutral-400 mt-1">{category.description}</p>
                      </div>
                      <div className="h-px flex-1 bg-neutral-200"></div>
                    </div>
                    
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {/* Special Handling for Teknisi Kantor Group */}
                      {idx === 1 && (
                        <div className={cn(
                          "col-span-1 sm:col-span-2 lg:col-span-3 space-y-3 transition-all",
                          isKantorExpanded ? "bg-orange-50/50 p-4 rounded-2xl border border-orange-100" : ""
                        )}>
                          <button
                            onClick={() => setIsKantorExpanded(!isKantorExpanded)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all group bg-white shadow-sm",
                              isKantorExpanded ? "border-orange-300 ring-2 ring-orange-100" : "border-neutral-200 hover:border-orange-400"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-orange-100 flex items-center justify-center text-orange-600 transition-colors">
                                <HardHat className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-xs text-neutral-900 leading-tight">Teknisi Kantor</p>
                                <p className="text-[9px] text-neutral-500 mt-0.5 uppercase tracking-tighter">Personil Lapangan (Pilih Petugas)</p>
                              </div>
                            </div>
                            {isKantorExpanded ? <ChevronUp className="w-4 h-4 text-orange-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                          </button>

                          {isKantorExpanded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                              {users
                                .filter(user => user.role === 'TEKNISI_KANTOR')
                                .map((user) => (
                                  <div key={user.id} className="relative group/item">
                                    {isEditMode && ['u4', 'u13', 'u14', 'u15', 'u16', 'u17', 'u48', 'u49', 'u50'].includes(user.id) ? (
                                      <div className="flex flex-col gap-1 p-2 rounded-lg border border-orange-300 bg-white shadow-sm">
                                        <input 
                                          type="text" 
                                          value={user.name} 
                                          onChange={(e) => updateDynamicName(user.id, e.target.value)}
                                          className="w-full px-2 py-1 text-[10px] font-bold border-b border-orange-100 outline-none focus:border-orange-500"
                                          placeholder="Ganti Nama..."
                                        />
                                        <p className="text-[7px] text-neutral-400 uppercase px-2">Petugas {user.role.replace('_', ' ')}</p>
                                      </div>
                                    ) : (
                                      <button
                                        onClick={() => handleLogin(user.id, user.role)}
                                        className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-orange-200 bg-white hover:bg-orange-50 hover:border-orange-400 transition-all text-left"
                                      >
                                        <div className="w-7 h-7 shrink-0 rounded-md bg-orange-100 text-orange-700 flex items-center justify-center text-[10px] font-bold">
                                          {(user.name || '').charAt(0) || '?'}
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-bold text-[11px] text-neutral-900 truncate">{user.name}</p>
                                          <p className="text-[8px] text-neutral-500 truncate uppercase mt-0.5">Petugas {user.role.replace('_', ' ')}</p>
                                        </div>
                                      </button>
                                    )}
                                  </div>
                                ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Group for Keamanan (13 Petugas) */}
                      {idx === 1 && (
                        <div className={cn(
                          "col-span-1 sm:col-span-2 lg:col-span-3 space-y-3 transition-all",
                          isKeamananExpanded ? "bg-blue-50/50 p-4 rounded-2xl border border-blue-100" : ""
                        )}>
                          <button
                            onClick={() => setIsKeamananExpanded(!isKeamananExpanded)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all group bg-white shadow-sm",
                              isKeamananExpanded ? "border-blue-300 ring-2 ring-blue-100" : "border-neutral-200 hover:border-blue-400"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-blue-100 flex items-center justify-center text-blue-600 transition-colors">
                                <Shield className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-xs text-neutral-900 leading-tight">Petugas Keamanan</p>
                                <p className="text-[9px] text-neutral-500 mt-0.5 uppercase tracking-tighter">Total 13 Personil (Pilih Petugas)</p>
                              </div>
                            </div>
                            {isKeamananExpanded ? <ChevronUp className="w-4 h-4 text-blue-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                          </button>

                          {isKeamananExpanded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                              {users
                                .filter(user => user.role === 'KEAMANAN')
                                .map((user) => {
                                  const Icon = roleIcons[user.role as keyof typeof roleIcons] || User;
                                  return (
                                    <div key={user.id} className="relative group/item">
                                      {isEditMode ? (
                                        <div className="flex flex-col gap-1 p-2 rounded-lg border border-blue-300 bg-white shadow-sm">
                                          <input 
                                            type="text" 
                                            value={user.name} 
                                            onChange={(e) => updateDynamicName(user.id, e.target.value)}
                                            className="w-full px-2 py-1 text-[10px] font-bold border-b border-blue-100 outline-none focus:border-blue-500"
                                            placeholder="Ganti Nama..."
                                          />
                                          <p className="text-[7px] text-neutral-400 uppercase px-2">KEAMANAN</p>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleLogin(user.id, user.role)}
                                          className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-blue-200 bg-white hover:bg-blue-50 hover:border-blue-400 transition-all text-left"
                                        >
                                          <div className="w-7 h-7 shrink-0 rounded-md bg-blue-100 text-blue-700 flex items-center justify-center">
                                            <Icon className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="font-bold text-[10px] text-neutral-900 truncate leading-tight">{user.name}</p>
                                            <p className="text-[7px] text-neutral-500 truncate uppercase mt-0.5 tracking-tighter">KEAMANAN</p>
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Group for Kebersihan (16 Petugas) */}
                      {idx === 1 && (
                        <div className={cn(
                          "col-span-1 sm:col-span-2 lg:col-span-3 space-y-3 transition-all",
                          isKebersihanExpanded ? "bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100" : ""
                        )}>
                          <button
                            onClick={() => setIsKebersihanExpanded(!isKebersihanExpanded)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all group bg-white shadow-sm",
                              isKebersihanExpanded ? "border-emerald-300 ring-2 ring-emerald-100" : "border-neutral-200 hover:border-emerald-400"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-emerald-100 flex items-center justify-center text-emerald-600 transition-colors">
                                <Sparkles className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-xs text-neutral-900 leading-tight">Petugas Kebersihan</p>
                                <p className="text-[9px] text-neutral-500 mt-0.5 uppercase tracking-tighter">Total 18 Personil (Pilih Petugas)</p>
                              </div>
                            </div>
                            {isKebersihanExpanded ? <ChevronUp className="w-4 h-4 text-emerald-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                          </button>

                          {isKebersihanExpanded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                              {users
                                .filter(user => user.role === 'KEBERSIHAN')
                                .map((user) => {
                                  const Icon = roleIcons[user.role as keyof typeof roleIcons] || User;
                                  return (
                                    <div key={user.id} className="relative group/item">
                                      {isEditMode ? (
                                        <div className="flex flex-col gap-1 p-2 rounded-lg border border-emerald-300 bg-white shadow-sm">
                                          <input 
                                            type="text" 
                                            value={user.name} 
                                            onChange={(e) => updateDynamicName(user.id, e.target.value)}
                                            className="w-full px-2 py-1 text-[10px] font-bold border-b border-emerald-100 outline-none focus:border-emerald-500"
                                            placeholder="Ganti Nama..."
                                          />
                                          <p className="text-[7px] text-neutral-400 uppercase px-2">KEBERSIHAN</p>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleLogin(user.id, user.role)}
                                          className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-emerald-200 bg-white hover:bg-emerald-50 hover:border-emerald-400 transition-all text-left"
                                        >
                                          <div className="w-7 h-7 shrink-0 rounded-md bg-emerald-100 text-emerald-700 flex items-center justify-center">
                                            <Icon className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="font-bold text-[10px] text-neutral-900 truncate leading-tight">{user.name}</p>
                                            <p className="text-[7px] text-neutral-500 truncate uppercase mt-0.5 tracking-tighter">KEBERSIHAN</p>
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Group for Layanan */}
                      {idx === 1 && (
                        <div className={cn(
                          "col-span-1 sm:col-span-2 lg:col-span-3 space-y-3 transition-all",
                          isLayananExpanded ? "bg-amber-50/50 p-4 rounded-2xl border border-amber-100" : ""
                        )}>
                          <button
                            onClick={() => setIsLayananExpanded(!isLayananExpanded)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all group bg-white shadow-sm",
                              isLayananExpanded ? "border-amber-300 ring-2 ring-amber-100" : "border-neutral-200 hover:border-amber-400"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-amber-100 flex items-center justify-center text-amber-600 transition-colors">
                                <Activity className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-xs text-neutral-900 leading-tight">Petugas Layanan</p>
                                <p className="text-[9px] text-neutral-500 mt-0.5 uppercase tracking-tighter">Pilih Personil Layanan Lapangan</p>
                              </div>
                            </div>
                            {isLayananExpanded ? <ChevronUp className="w-4 h-4 text-amber-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                          </button>

                          {isLayananExpanded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                              {users
                                .filter(user => user.role === 'LAYANAN')
                                .map((user) => {
                                  const Icon = roleIcons[user.role as keyof typeof roleIcons] || User;
                                  return (
                                    <div key={user.id} className="relative group/item">
                                      {isEditMode && ['u10', 'u20', 'u53'].includes(user.id) ? (
                                        <div className="flex flex-col gap-1 p-2 rounded-lg border border-amber-300 bg-white shadow-sm">
                                          <input 
                                            type="text" 
                                            value={user.name} 
                                            onChange={(e) => updateDynamicName(user.id, e.target.value)}
                                            className="w-full px-2 py-1 text-[10px] font-bold border-b border-amber-100 outline-none focus:border-amber-500"
                                            placeholder="Ganti Nama..."
                                          />
                                          <p className="text-[7px] text-neutral-400 uppercase px-2">LAYANAN</p>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleLogin(user.id, user.role)}
                                          className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-amber-200 bg-white hover:bg-amber-50 hover:border-amber-400 transition-all text-left"
                                        >
                                          <div className="w-7 h-7 shrink-0 rounded-md bg-amber-100 text-amber-700 flex items-center justify-center">
                                            <Icon className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="font-bold text-[10px] text-neutral-900 truncate leading-tight">{user.name}</p>
                                            <p className="text-[7px] text-neutral-500 truncate uppercase mt-0.5 tracking-tighter">LAYANAN</p>
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Group for Petugas Asrama */}
                      {idx === 1 && (
                        <div className={cn(
                          "col-span-1 sm:col-span-2 lg:col-span-3 space-y-3 transition-all",
                          isAsramaExpanded ? "bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100" : ""
                        )}>
                          <button
                            onClick={() => setIsAsramaExpanded(!isAsramaExpanded)}
                            className={cn(
                              "w-full flex items-center justify-between p-3 rounded-xl border transition-all group bg-white shadow-sm",
                              isAsramaExpanded ? "border-indigo-300 ring-2 ring-indigo-100" : "border-neutral-200 hover:border-indigo-400"
                            )}
                          >
                            <div className="flex items-center gap-3">
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-indigo-100 flex items-center justify-center text-indigo-600 transition-colors">
                                <Building2 className="w-5 h-5" />
                              </div>
                              <div className="text-left">
                                <p className="font-bold text-xs text-neutral-900 leading-tight">Penanggung Jawab Asrama (Otomatis)</p>
                                <p className="text-[9px] text-neutral-500 mt-0.5 uppercase tracking-tighter">Petugas Penanggung Jawab Gedung Asrama</p>
                              </div>
                            </div>
                            {isAsramaExpanded ? <ChevronUp className="w-4 h-4 text-indigo-400" /> : <ChevronDown className="w-4 h-4 text-neutral-400" />}
                          </button>

                          {isAsramaExpanded && (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 mt-2">
                              {users
                                .filter(user => user.role === 'PETUGAS_ASRAMA')
                                .map((user) => {
                                  const Icon = roleIcons[user.role as keyof typeof roleIcons] || User;
                                  
                                  return (
                                    <div key={user.id} className="relative group/item">
                                      {isEditMode ? (
                                        <div className="flex flex-col gap-1 p-2 rounded-lg border border-indigo-300 bg-white shadow-sm">
                                          <input 
                                            type="text" 
                                            value={user.name} 
                                            onChange={(e) => updateDynamicName(user.id, e.target.value)}
                                            className="w-full px-2 py-1 text-[10px] font-bold border-b border-indigo-100 outline-none focus:border-indigo-500"
                                            placeholder="Ganti Nama..."
                                          />
                                          <p className="text-[7px] text-neutral-400 uppercase px-2">PETUGAS ASRAMA</p>
                                        </div>
                                      ) : (
                                        <button
                                          onClick={() => handleLogin(user.id, user.role)}
                                          className="w-full flex items-center gap-2.5 p-2.5 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 hover:border-indigo-400 transition-all text-left"
                                        >
                                          <div className="w-7 h-7 shrink-0 rounded-md bg-indigo-100 text-indigo-700 flex items-center justify-center">
                                            <Icon className="w-3.5 h-3.5" />
                                          </div>
                                          <div className="min-w-0">
                                            <p className="font-bold text-[10px] text-neutral-900 truncate leading-tight">{user.name}</p>
                                            <p className="text-[7px] text-neutral-500 truncate uppercase mt-0.5 tracking-tighter">PETUGAS ASRAMA</p>
                                          </div>
                                        </button>
                                      )}
                                    </div>
                                  );
                                })}
                            </div>
                          )}
                        </div>
                      )}

                      {users
                        .filter(user => category.roles.includes(user.role))
                        .filter(user => {
                          // Filter out grouped roles in the field staff category and management
                          if (idx === 1 && (user.role === 'TEKNISI_KANTOR' || ['KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PJ_ASRAMA', 'TEKNISI_ASRAMA', 'PETUGAS_ASRAMA'].includes(user.role))) return false;
                          if (idx === 2 && user.role === 'PJ_ASRAMA') return false;
                          return true;
                        })
                        .map((user) => {
                          const Icon = roleIcons[user.role as keyof typeof roleIcons] || User;
                          return (
                            <button
                              key={user.id}
                              onClick={() => handleLogin(user.id, user.role)}
                              className="w-full flex items-center gap-3 p-3 rounded-xl border border-neutral-200 hover:border-indigo-500 hover:bg-indigo-50 transition-all group text-left bg-neutral-50/50"
                            >
                              <div className="w-10 h-10 shrink-0 rounded-lg bg-white border border-neutral-200 group-hover:bg-indigo-100 group-hover:border-indigo-200 flex items-center justify-center text-neutral-500 group-hover:text-indigo-600 transition-colors shadow-sm">
                                <Icon className="w-5 h-5" />
                              </div>
                              <div className="min-w-0">
                                <p className="font-bold text-xs text-neutral-900 truncate leading-tight">{user.name}</p>
                                <p className="text-[9px] text-neutral-500 truncate mt-0.5 uppercase tracking-tighter">{user.role.replace('_', ' ')}</p>
                              </div>
                            </button>
                          );
                        })}
                    </div>
                  </div>
                ))}
              </div>

              <div className="pt-6 border-t border-neutral-100 text-center">
                <p className="text-[11px] text-neutral-400">© 2026 Bagian Umum IAI STIBA Makassar • SI-PRIMA v2.1</p>
              </div>
            </div>
          ) : (
            <div>
              <button 
                onClick={() => setShowAdminPrompt(false)}
                className="flex items-center gap-2 text-sm text-neutral-500 hover:text-indigo-600 mb-6 transition-colors"
              >
                <ArrowLeft className="w-4 h-4" /> Kembali
              </button>
              
              <div className="text-center mb-6">
                <div className="w-12 h-12 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <h2 className="text-lg font-semibold text-neutral-900">Akses Bagian Umum</h2>
                <p className="text-sm text-neutral-500 mt-1">Masukkan kode keamanan untuk melanjutkan.</p>
              </div>

              <form onSubmit={handleAdminSubmit} className="space-y-4">
                <div>
                  <input
                    type="password"
                    value={adminCode}
                    onChange={(e) => setAdminCode(e.target.value)}
                    placeholder="Kode Admin"
                    className={cn(
                      "w-full px-4 py-3 rounded-xl border focus:ring-2 outline-none transition-all text-center tracking-widest text-lg",
                      adminError 
                        ? "border-red-300 focus:ring-red-500 focus:border-red-500 bg-red-50" 
                        : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500 bg-white"
                    )}
                    autoFocus
                  />
                  {adminError && (
                    <p className="text-red-500 text-xs mt-2 text-center">Kode yang Anda masukkan salah.</p>
                  )}
                </div>
                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-3 px-4 rounded-xl transition-colors"
                >
                  Masuk sebagai Bagian Umum
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
