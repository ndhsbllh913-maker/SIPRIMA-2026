import React, { createContext, useContext, useState, useEffect } from 'react';
import { Report, User, Status, Aset, SparepartRequest, PeminjamanAset } from '../src/types';
import { MOCK_REPORTS, MOCK_USERS } from '../src/mockData';
import { SystemSettings, DEFAULT_SETTINGS } from '../src/store';
import { addQueuedReport, getQueuedReports, deleteQueuedReport, clearQueuedReports } from '../src/lib/offlineDb';

// Deklarasi fungsi dari Google Apps Script agar Typescript tidak error
declare const google: any;

// Helper untuk membersihkan payload dari nilai undefined/null demi keamanan RPC Google Apps Script
const cleanPayload = (val: any): any => {
  if (val === undefined || val === null) return '';
  if (Array.isArray(val)) {
    return val.map(cleanPayload);
  }
  if (typeof val === 'object') {
    const cleaned: any = {};
    for (const key in val) {
      if (Object.prototype.hasOwnProperty.call(val, key)) {
        const cleanedVal = cleanPayload(val[key]);
        cleaned[key] = cleanedVal !== undefined && cleanedVal !== null ? cleanedVal : '';
      }
    }
    return cleaned;
  }
  return val;
};

interface AppContextType {
  reports: Report[];
  currentUser: User | null;
  users: User[];
  settings: SystemSettings;
  assets: Aset[];
  spareparts: SparepartRequest[];
  loans: PeminjamanAset[];
  loading: boolean;
  error: string | null;
  login: (userId: string | User) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => void;
  addReport: (report: Omit<Report, 'id' | 'tanggalLapor' | 'status'> & { id?: string; status?: Status; tanggalLapor?: string }) => Promise<void>;
  updateReport: (id: string, updates: Partial<Report>) => Promise<void>;
  updateReportStatus: (id: string, status: Status, byId?: string, byName?: string, repairPhotoUrl?: string | null, estimasiSelesai?: string) => Promise<void>;
  deleteReport: (id: string) => Promise<void>;
  assignReport: (id: string, techId: string, techName: string) => Promise<void>;
  updateSettings: (newSettings: SystemSettings) => Promise<void>;
  isOnline: boolean;
  isSyncing: boolean;
  syncOfflineReports: () => Promise<void>;
  addLoan: (loan: Omit<PeminjamanAset, 'id' | 'createdAt'>) => Promise<void>;
  updateLoan: (id: string, updates: Partial<PeminjamanAset>) => Promise<void>;
  deleteLoan: (id: string) => Promise<void>;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [reports, setReports] = useState<Report[]>([]);
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const local = localStorage.getItem('stiba_user');
    if (local) {
      try {
        return JSON.parse(local);
      } catch {
        return null;
      }
    }
    return null;
  });
  const [rawUsers, setRawUsers] = useState<User[]>([]);
  const [settings, setSettings] = useState<SystemSettings>(DEFAULT_SETTINGS);
  
  const [assets, setAssets] = useState<Aset[]>(() => {
    const saved = localStorage.getItem('stiba_cached_assets');
    return saved ? JSON.parse(saved) : [];
  });

  const [spareparts, setSpareparts] = useState<SparepartRequest[]>(() => {
    const saved = localStorage.getItem('stiba_spareparts_v1');
    return saved ? JSON.parse(saved) : [];
  });

  const [loans, setLoans] = useState<PeminjamanAset[]>(() => {
    const saved = localStorage.getItem('stiba_cached_loans');
    return saved ? JSON.parse(saved) : [];
  });

  // Sync to localStorage
  useEffect(() => {
    localStorage.setItem('stiba_cached_assets', JSON.stringify(assets));
  }, [assets]);

  useEffect(() => {
    localStorage.setItem('stiba_spareparts_v1', JSON.stringify(spareparts));
  }, [spareparts]);

  useEffect(() => {
    localStorage.setItem('stiba_cached_loans', JSON.stringify(loans));
  }, [loans]);

  const addLoan = async (loanData: Omit<PeminjamanAset, 'id' | 'createdAt'>) => {
    const id = `PJ-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`;
    const createdAt = new Date().toISOString();
    const newLoan: PeminjamanAset = {
      ...loanData,
      id,
      createdAt
    };
    setLoans(prev => [newLoan, ...prev]);
  };

  const updateLoan = async (id: string, updates: Partial<PeminjamanAset>) => {
    setLoans(prev => prev.map(l => l.id === id ? { ...l, ...updates } : l));
  };

  const deleteLoan = async (id: string) => {
    setLoans(prev => prev.filter(l => l.id !== id));
  };

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const users = React.useMemo(() => {
    return MOCK_USERS.map(user => {
      switch (user.id) {
        case 'u8': return { ...user, name: settings.nameKeamanan1, noWa: settings.waKeamanan1 };
        case 'u18': return { ...user, name: settings.nameKeamanan2, noWa: settings.waKeamanan2 };
        case 'u23': return { ...user, name: settings.nameKeamanan3, noWa: settings.waKeamanan3 };
        case 'u24': return { ...user, name: settings.nameKeamanan4, noWa: settings.waKeamanan4 };
        case 'u25': return { ...user, name: settings.nameKeamanan5, noWa: settings.waKeamanan5 };
        case 'u26': return { ...user, name: settings.nameKeamanan6, noWa: settings.waKeamanan6 };
        case 'u27': return { ...user, name: settings.nameKeamanan7, noWa: settings.waKeamanan7 };
        case 'u28': return { ...user, name: settings.nameKeamanan8, noWa: settings.waKeamanan8 };
        case 'u29': return { ...user, name: settings.nameKeamanan9, noWa: settings.waKeamanan9 };
        case 'u30': return { ...user, name: settings.nameKeamanan10, noWa: settings.waKeamanan10 };
        case 'u31': return { ...user, name: settings.nameKeamanan11, noWa: settings.waKeamanan11 };
        case 'u32': return { ...user, name: settings.nameKeamanan12, noWa: settings.waKeamanan12 };
        case 'u33': return { ...user, name: settings.nameKeamanan13, noWa: settings.waKeamanan13 };
        case 'u9': return { ...user, name: settings.nameKebersihan1, noWa: settings.waKebersihan1 };
        case 'u19': return { ...user, name: settings.nameKebersihan2, noWa: settings.waKebersihan2 };
        case 'u34': return { ...user, name: settings.nameKebersihan3, noWa: settings.waKebersihan3 };
        case 'u35': return { ...user, name: settings.nameKebersihan4, noWa: settings.waKebersihan4 };
        case 'u36': return { ...user, name: settings.nameKebersihan5, noWa: settings.waKebersihan5 };
        case 'u37': return { ...user, name: settings.nameKebersihan6, noWa: settings.waKebersihan6 };
        case 'u38': return { ...user, name: settings.nameKebersihan7, noWa: settings.waKebersihan7 };
        case 'u39': return { ...user, name: settings.nameKebersihan8, noWa: settings.waKebersihan8 };
        case 'u40': return { ...user, name: settings.nameKebersihan9, noWa: settings.waKebersihan9 };
        case 'u41': return { ...user, name: settings.nameKebersihan10, noWa: settings.waKebersihan10 };
        case 'u42': return { ...user, name: settings.nameKebersihan11, noWa: settings.waKebersihan11 };
        case 'u43': return { ...user, name: settings.nameKebersihan12, noWa: settings.waKebersihan12 };
        case 'u44': return { ...user, name: settings.nameKebersihan13, noWa: settings.waKebersihan13 };
        case 'u45': return { ...user, name: settings.nameKebersihan14, noWa: settings.waKebersihan14 };
        case 'u46': return { ...user, name: settings.nameKebersihan15, noWa: settings.waKebersihan15 };
        case 'u47': return { ...user, name: settings.nameKebersihan16, noWa: settings.waKebersihan16 };
        case 'u51': return { ...user, name: settings.nameKebersihan17, noWa: settings.waKebersihan17 };
        case 'u52': return { ...user, name: settings.nameKebersihan18, noWa: settings.waKebersihan18 };
        case 'u10': return { ...user, name: settings.nameLayanan1, noWa: settings.waLayanan1 };
        case 'u20': return { ...user, name: settings.nameLayanan2, noWa: settings.waLayanan2 };
        case 'u53': return { ...user, name: settings.nameLayanan3, noWa: settings.waLayanan3 };
        case 'u61': return { ...user, name: settings.namePetugasAsrama1, noWa: settings.waPetugasAsrama1 };
        case 'u62': return { ...user, name: settings.namePetugasAsrama2, noWa: settings.waPetugasAsrama2 };
        case 'u63': return { ...user, name: settings.namePetugasAsrama3, noWa: settings.waPetugasAsrama3 };
        case 'u64': return { ...user, name: settings.namePetugasAsrama4, noWa: settings.waPetugasAsrama4 };
        case 'u65': return { ...user, name: settings.namePetugasAsrama5, noWa: settings.waPetugasAsrama5 };
        case 'u66': return { ...user, name: settings.namePetugasAsrama6, noWa: settings.waPetugasAsrama6 };
        case 'u67': return { ...user, name: settings.namePetugasAsrama7, noWa: settings.waPetugasAsrama7 };
        case 'u68': return { ...user, name: settings.namePetugasAsrama8, noWa: settings.waPetugasAsrama8 };
        case 'u69': return { ...user, name: settings.namePetugasAsrama9, noWa: settings.waPetugasAsrama9 };
        case 'u70': return { ...user, name: settings.namePetugasAsrama10, noWa: settings.waPetugasAsrama10 };
        case 'u4': return { ...user, name: settings.nameTek1, noWa: settings.waTek1 };
        case 'u13': return { ...user, name: settings.nameTek2, noWa: settings.waTek2 };
        case 'u14': return { ...user, name: settings.nameTek3, noWa: settings.waTek3 };
        case 'u15': return { ...user, name: settings.nameTek4, noWa: settings.waTek4 };
        case 'u16': return { ...user, name: settings.nameTek5, noWa: settings.waTek5 };
        case 'u17': return { ...user, name: settings.nameTek6, noWa: settings.waTek6 };
        case 'u48': return { ...user, name: settings.nameTek7, noWa: settings.waTek7 };
        case 'u49': return { ...user, name: settings.nameTek8, noWa: settings.waTek8 };
        case 'u50': return { ...user, name: settings.nameTek9, noWa: settings.waTek9 };
        default: return user;
      }
    });
  }, [settings]);

  const mergeAndSetReports = async (serverData: Report[]) => {
    try {
      const queued = await getQueuedReports();
      const queuedFiltered = queued.filter(qItem => !serverData.some(r => r.id === qItem.id));
      const combined = [...queuedFiltered, ...serverData];
      const sorted = combined.sort((a, b) => {
        const dateA = new Date(a.tanggalLapor || 0).getTime();
        const dateB = new Date(b.tanggalLapor || 0).getTime();
        return dateB - dateA;
      });
      setReports(sorted);
    } catch (err) {
      console.error("Gagal menggabungkan laporan offline:", err);
      setReports(serverData);
    }
  };

  const syncOfflineReports = async () => {
    if (!navigator.onLine) return;
    if (typeof google === 'undefined' || !google.script) return;
    setIsSyncing(true);
    try {
      const queued = await getQueuedReports();
      if (queued.length > 0) {
        console.log(`[GAS] Menyinkronkan ${queued.length} laporan offline ke Spreadsheet...`);
        for (const report of queued) {
          try {
            const cleanReport = { ...report };
            delete cleanReport.isOfflineQueued;
            
            // Log synchronization successfully
            const timestamp = new Date().toISOString();
            if (cleanReport.logs) {
              const hasSyncLog = cleanReport.logs.some(l => l.by.includes('Sinkronisasi'));
              if (!hasSyncLog) {
                cleanReport.logs.push({
                  status: cleanReport.status,
                  timestamp,
                  by: 'Sistem (Disinkronkan otomatis setelah online)'
                });
              }
            }

            const cleanData = cleanPayload(cleanReport);
            
            await new Promise<void>((resolve, reject) => {
              google.script.run.withSuccessHandler((res: any) => {
                if (res && res.success === false) {
                  reject(new Error(res.error || 'Server error'));
                } else {
                  resolve();
                }
              }).withFailureHandler(reject).addReport(cleanData);
            });

            await deleteQueuedReport(report.id);
            console.log(`[GAS] Laporan ${report.id} disinkronkan.`);
          } catch (err) {
            console.error(`[GAS] Gagal sinkronisasi laporan ${report.id}:`, err);
          }
        }

        // Refresh reports from sheet
        google.script.run.withSuccessHandler((data: any[]) => {
          mergeAndSetReports(data as Report[]);
        }).getReports();
      }
    } catch (err) {
      console.error('[GAS] Error during offline reports sync:', err);
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineReports();
    };
    
    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial check & auto-sync on load
    if (navigator.onLine) {
      syncOfflineReports();
    }

    // Handle messages from service worker
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'SYNC_REPORTS') {
        console.log('[GAS] Menerima perintah sinkronisasi dari Service Worker');
        syncOfflineReports();
      }
    };
    
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', handleMessage);
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.removeEventListener('message', handleMessage);
      }
    };
  }, []);

  useEffect(() => {
    // Cek apakah aplikasi jalan di dalam Apps Script
    if (typeof google !== 'undefined' && google.script) {
      setLoading(true);
      
      // Ambil Laporan
      google.script.run.withSuccessHandler((data: any[]) => {
        mergeAndSetReports(data as Report[]);
        
        // Setelah laporan, ambil data pengguna
        google.script.run.withSuccessHandler((usersData: any[]) => {
          setRawUsers(usersData as User[]);
          
          // Terakhir ambil setting
          google.script.run.withSuccessHandler((settingsData: any) => {
            const data = settingsData || {};
            setSettings({ ...DEFAULT_SETTINGS, ...data });
            setLoading(false);
          }).withFailureHandler(() => setLoading(false)).getSettings();
          
        }).withFailureHandler(() => setLoading(false)).getUsers();
        
      }).withFailureHandler((err: any) => {
        console.error(err);
        setError("Gagal memuat data dari Google Sheets");
        setLoading(false);
      }).getReports();

    } else {
      // Mode offline/lokal jika tidak dijalankan di GAS
      getQueuedReports().then(queued => {
        const combined = [...queued, ...MOCK_REPORTS];
        setReports(combined.sort((a,b) => new Date(b.tanggalLapor || 0).getTime() - new Date(a.tanggalLapor || 0).getTime()));
      }).catch(() => {
        setReports(MOCK_REPORTS);
      });
      setSettings(DEFAULT_SETTINGS);
      setLoading(false);
      setError("Berjalan di lingkungan lokal (tanpa Google Apps Script). Data tidak akan tersimpan.");
    }
  }, []);

  // Polling background sync setiap 15 detik untuk real-time data di Google Sheet
  useEffect(() => {
    if (typeof google === 'undefined' || !google.script) return;
    const interval = setInterval(() => {
      google.script.run.withSuccessHandler((data: any[]) => {
        mergeAndSetReports(data as Report[]);
      }).getReports();
    }, 15000);
    return () => clearInterval(interval);
  }, []);

  // Sync currentUser dengan localStorage
  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('stiba_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('stiba_user');
    }
  }, [currentUser]);

  // Update currentUser jika datanya berubah di settings
  useEffect(() => {
    if (currentUser) {
      const updatedUser = users.find(u => u.id === currentUser.id);
      if (updatedUser && (updatedUser.name !== currentUser.name || updatedUser.role !== currentUser.role)) {
        setCurrentUser(updatedUser);
      }
    }
  }, [users, currentUser]);

  const login = (userData: string | User) => {
    if (typeof userData === 'string') {
      const user = users.find(u => u.id === userData);
      if (user) setCurrentUser(user);
    } else {
      setCurrentUser(userData);
    }
  };

  const logout = () => {
    setCurrentUser(null);
  }

  const signInWithGoogle = async () => {
    return new Promise<void>((resolve) => {
      alert("Autentikasi Google hanya tersedia pada environment Firebase.");
      resolve();
    });
  };

  const updateReportStatus = async (id: string, status: Status, byId?: string, byName?: string, repairPhotoUrl?: string | null, estimasiSelesai?: string) => {
    const existing = reports.find(r => r.id === id);
    const newLogs = existing?.logs ? [...existing.logs] : [];
    
    let logBy = byName || currentUser?.name || 'Sistem';
    if (status === 'DIPROSES' && estimasiSelesai) {
      logBy = `${logBy} (Estimasi Selesai: ${estimasiSelesai})`;
    }
    
    newLogs.push({
      status,
      timestamp: new Date().toISOString(),
      by: logBy
    });
    
    const updates: Partial<Report> = {
      status,
      logs: newLogs
    };
    
    if (byName) updates.namaTeknisi = byName;
    if (byId) updates.teknisiId = byId;
    if (repairPhotoUrl) updates.fotoPerbaikanUrl = repairPhotoUrl;
    if (estimasiSelesai !== undefined) updates.estimasiSelesai = estimasiSelesai;
    
    if (status === 'SELESAI') {
      updates.tanggalSelesai = new Date().toISOString();
    }
    
    return updateReport(id, updates);
  };

  const deleteReport = async (id: string) => {
    return new Promise<void>((resolve, reject) => {
      if (typeof google === 'undefined') {
        setReports(prev => prev.filter(r => r.id !== id));
        resolve();
        return;
      }
      
      google.script.run.withSuccessHandler(() => {
        setReports(prev => prev.filter(r => r.id !== id));
        resolve();
      }).withFailureHandler((err: any) => reject(err)).deleteReport(id);
    });
  };

  const assignReport = async (id: string, techId: string, techName: string) => {
    const existing = reports.find(r => r.id === id);
    const newLogs = existing?.logs ? [...existing.logs] : [];
    newLogs.push({
      status: 'DIPROSES',
      timestamp: new Date().toISOString(),
      by: techName
    });

    return updateReport(id, { 
      teknisiId: techId, 
      namaTeknisi: techName, 
      status: 'DIPROSES',
      logs: newLogs
    });
  };

  const addReport = async (report: Omit<Report, 'id' | 'tanggalLapor' | 'status'> & { id?: string; status?: Status; tanggalLapor?: string }) => {
    const initialStatus = report.status || 'MENUNGGU';
    const initialLogs = [{
      status: initialStatus,
      timestamp: report.tanggalLapor || new Date().toISOString(),
      by: report.namaPelapor
    }];

    const id = report.id || `REP-${Math.floor(1000 + Math.random() * 9000)}`;
    const reportWithLogs: Report = {
      ...report as Omit<Report, 'id' | 'tanggalLapor' | 'status'>,
      id,
      status: initialStatus,
      tanggalLapor: report.tanggalLapor || new Date().toISOString(),
      logs: initialLogs,
      isOfflineQueued: !navigator.onLine
    };

    // Optimistic local state update
    setReports(prev => {
      const filtered = prev.filter(r => r.id !== id);
      return [reportWithLogs, ...filtered];
    });

    if (!navigator.onLine || typeof google === 'undefined' || !google.script) {
      console.log("[GAS Engine] Device is offline. Safe-queuing report locally:", reportWithLogs);
      await addQueuedReport(reportWithLogs);
      return;
    }

    const cleanData = cleanPayload(reportWithLogs);

    return new Promise<void>((resolve, reject) => {
      google.script.run.withSuccessHandler((res: any) => {
        if (res && res.success === false) {
          console.error("Gagal menambahkan laporan:", res.error);
          setReports(prev => prev.filter(r => r.id !== id));
          reject(new Error(res.error || 'Server error'));
          return;
        }
        // Refresh reports from server spreadsheet
        google.script.run.withSuccessHandler((data: any[]) => {
          mergeAndSetReports(data as Report[]);
          resolve();
        }).getReports();
      }).withFailureHandler((err: any) => {
        console.warn("RPC Gagal, menyimpan laporan di antrean offline:", err);
        reportWithLogs.isOfflineQueued = true;
        setReports(prev => prev.map(r => r.id === id ? { ...r, isOfflineQueued: true } : r));
        addQueuedReport(reportWithLogs)
          .then(() => resolve())
          .catch(reject);
      }).addReport(cleanData);
    });
  };

  const updateReport = async (id: string, updates: Partial<Report>) => {
    return new Promise<void>((resolve, reject) => {
       if (typeof google === 'undefined') {
         setReports(prev => prev.map(r => r.id === id ? { ...r, ...updates } : r));
         resolve();
         return;
       }
       
       const cleanUpdates = cleanPayload(updates);

       setReports(prev => prev.map(r => r.id === id ? { ...r, ...updates } as Report : r));

       google.script.run.withSuccessHandler((res: any) => {
         if (res && res.success === false) {
           reject(new Error(res.error || 'Unknown error'));
           return;
         }
         // Ambil data laporan terbaru agar konsisten
         google.script.run.withSuccessHandler((data: any[]) => {
           setReports(data as Report[]);
           resolve();
         }).getReports();
       }).withFailureHandler((err: any) => reject(err)).updateReport(id, cleanUpdates);
    });
  };

  const updateSettings = async (newSettings: SystemSettings) => {
    return new Promise<void>((resolve, reject) => {
      if (typeof google === 'undefined') {
        setSettings(newSettings);
        resolve();
        return;
      }
      
      const cleanSettings = cleanPayload(newSettings);

      setSettings(newSettings);

      google.script.run.withSuccessHandler(() => {
        resolve();
      }).withFailureHandler((err: any) => reject(err)).updateSettings(cleanSettings);
    });
  };

  return (
    <AppContext.Provider value={{
      reports,
      currentUser,
      users,
      settings,
      assets,
      spareparts,
      loans,
      loading,
      error,
      login,
      signInWithGoogle,
      logout,
      addReport,
      updateReport,
      updateReportStatus,
      deleteReport,
      assignReport,
      updateSettings,
      isOnline,
      isSyncing,
      syncOfflineReports,
      addLoan,
      updateLoan,
      deleteLoan
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
