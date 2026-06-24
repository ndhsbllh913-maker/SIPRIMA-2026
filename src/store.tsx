import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Report, User, Status, ASRAMA_LIST } from './types';
import { MOCK_REPORTS, MOCK_USERS } from './mockData';

import { db, auth, googleProvider, handleFirestoreError, OperationType } from './lib/firebase';
import { collection, onSnapshot, doc, getDoc, setDoc, updateDoc, deleteDoc, query, orderBy, serverTimestamp, arrayUnion, limit } from 'firebase/firestore';
import { signInWithPopup, signOut } from 'firebase/auth';
import { addQueuedReport, getQueuedReports, deleteQueuedReport, clearQueuedReports } from './lib/offlineDb';

export interface CustomStaffMember {
  id: string;
  name: string;
  noWa: string;
  role: 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'TEKNISI_KANTOR' | 'MAHASISWA';
}

export interface SystemSettings {
  customStaff?: CustomStaffMember[];
  pjPengelola: string;
  pjTeknisiKantor: string;
  pjKeamanan: string;
  pjKebersihanLayanan: string;
  pjTeknisi: string;
  pjIbrahim: string;
  pjAbdurrahman: string;
  pjSapar: string;
  pjBaso: string;
  pjAmin: string;
  pjSaipul: string;
  pjTek7: string;
  pjTek8: string;
  pjTek9: string;
  pjUmumName: string;
  pjUmumNiy: string;
  noDarurat: string;
  noDarurat2: string;
  noDarurat3: string;
  noDaruratAkhwat: string;
  // Dynamic Names for Simulation
  nameKeamanan1: string;
  nameKeamanan2: string;
  nameKeamanan3: string;
  nameKeamanan4: string;
  nameKeamanan5: string;
  nameKeamanan6: string;
  nameKeamanan7: string;
  nameKeamanan8: string;
  nameKeamanan9: string;
  nameKeamanan10: string;
  nameKeamanan11: string;
  nameKeamanan12: string;
  nameKeamanan13: string;
  nameKebersihan1: string;
  nameKebersihan2: string;
  nameKebersihan3: string;
  nameKebersihan4: string;
  nameKebersihan5: string;
  nameKebersihan6: string;
  nameKebersihan7: string;
  nameKebersihan8: string;
  nameKebersihan9: string;
  nameKebersihan10: string;
  nameKebersihan11: string;
  nameKebersihan12: string;
  nameKebersihan13: string;
  nameKebersihan14: string;
  nameKebersihan15: string;
  nameKebersihan16: string;
  nameKebersihan17: string;
  nameKebersihan18: string;
  nameLayanan1: string;
  nameLayanan2: string;
  nameLayanan3: string;
  nameTek1: string;
  nameTek2: string;
  nameTek3: string;
  nameTek4: string;
  nameTek5: string;
  nameTek6: string;
  nameTek7: string;
  nameTek8: string;
  nameTek9: string;
  waTek1: string;
  waTek2: string;
  waTek3: string;
  waTek4: string;
  waTek5: string;
  waTek6: string;
  waTek7: string;
  waTek8: string;
  waTek9: string;
  waKeamanan1: string;
  waKeamanan2: string;
  waKeamanan3: string;
  waKeamanan4: string;
  waKeamanan5: string;
  waKeamanan6: string;
  waKeamanan7: string;
  waKeamanan8: string;
  waKeamanan9: string;
  waKeamanan10: string;
  waKeamanan11: string;
  waKeamanan12: string;
  waKeamanan13: string;
  waKebersihan1: string;
  waKebersihan2: string;
  waKebersihan3: string;
  waKebersihan4: string;
  waKebersihan5: string;
  waKebersihan6: string;
  waKebersihan7: string;
  waKebersihan8: string;
  waKebersihan9: string;
  waKebersihan10: string;
  waKebersihan11: string;
  waKebersihan12: string;
  waKebersihan13: string;
  waKebersihan14: string;
  waKebersihan15: string;
  waKebersihan16: string;
  waKebersihan17: string;
  waKebersihan18: string;
  waLayanan1: string;
  waLayanan2: string;
  waLayanan3: string;
  // Petugas Asrama slots (10)
  namePetugasAsrama1: string;
  namePetugasAsrama2: string;
  namePetugasAsrama3: string;
  namePetugasAsrama4: string;
  namePetugasAsrama5: string;
  namePetugasAsrama6: string;
  namePetugasAsrama7: string;
  namePetugasAsrama8: string;
  namePetugasAsrama9: string;
  namePetugasAsrama10: string;
  waPetugasAsrama1: string;
  waPetugasAsrama2: string;
  waPetugasAsrama3: string;
  waPetugasAsrama4: string;
  waPetugasAsrama5: string;
  waPetugasAsrama6: string;
  waPetugasAsrama7: string;
  waPetugasAsrama8: string;
  waPetugasAsrama9: string;
  waPetugasAsrama10: string;
  // 17 Specific Dorm Captain fields for Mahasiswa auto routing
  asramaPjName_AbuHurairah1: string;
  asramaPjWa_AbuHurairah1: string;
  asramaPjName_AbuHurairah2: string;
  asramaPjWa_AbuHurairah2: string;
  asramaPjName_ZaidBinTsabit1: string;
  asramaPjWa_ZaidBinTsabit1: string;
  asramaPjName_ZaidBinTsabit2: string;
  asramaPjWa_ZaidBinTsabit2: string;
  asramaPjName_ZaidBinTsabit3: string;
  asramaPjWa_ZaidBinTsabit3: string;
  asramaPjName_ZaidBinTsabit4: string;
  asramaPjWa_ZaidBinTsabit4: string;
  asramaPjName_IbnuUmar1: string;
  asramaPjWa_IbnuUmar1: string;
  asramaPjName_IbnuUmar2: string;
  asramaPjWa_IbnuUmar2: string;
  asramaPjName_IbnuUmar3: string;
  asramaPjWa_IbnuUmar3: string;
  asramaPjName_IbnuUmar4: string;
  asramaPjWa_IbnuUmar4: string;
  asramaPjName_Khadijah1: string;
  asramaPjWa_Khadijah1: string;
  asramaPjName_Khadijah2: string;
  asramaPjWa_Khadijah2: string;
  asramaPjName_Khadijah3: string;
  asramaPjWa_Khadijah3: string;
  asramaPjName_Khadijah4: string;
  asramaPjWa_Khadijah4: string;
  asramaPjName_Khadijah5: string;
  asramaPjWa_Khadijah5: string;
  asramaPjName_AisyahLantai1: string;
  asramaPjWa_AisyahLantai1: string;
  asramaPjName_AisyahLantai2: string;
  asramaPjWa_AisyahLantai2: string;
}

interface AppState {
  currentUser: User | null;
  reports: Report[];
  users: User[];
  settings: SystemSettings;
  loading: boolean;
  error: string | null;
  login: (userId: string | User) => void;
  signInWithGoogle: () => Promise<void>;
  logout: () => void;
  addReport: (report: Omit<Report, 'id' | 'tanggalLapor' | 'status'> & { id?: string; status?: Status; tanggalLapor?: string }) => Promise<void>;
  updateReport: (id: string, updates: Partial<Report>, customLogBy?: string) => Promise<void>;
  updateReportStatus: (id: string, status: Status, byId?: string, byName?: string, repairPhotoUrl?: string | null, estimasiSelesai?: string) => Promise<void>;
  deleteReport: (id: string) => Promise<void>;
  assignReport: (id: string, techId: string, techName: string) => Promise<void>;
  updateSettings: (settings: SystemSettings) => Promise<void>;
  reseedDefaultReports: () => Promise<void>;
  isOnline: boolean;
  isSyncing: boolean;
  syncOfflineReports: () => Promise<void>;
}

export const DEFAULT_SETTINGS: SystemSettings = {
  customStaff: [],
  pjPengelola: "6285255237905",
  pjTeknisiKantor: "6285255237905",
  pjKeamanan: "6289658129471",
  pjKebersihanLayanan: "6281341393738",
  pjTeknisi: "6285255237905",
  pjIbrahim: "6285242061895",
  pjAbdurrahman: "6281238708227",
  pjSapar: "6285397969727",
  pjBaso: "6285298035500",
  pjAmin: "6282292218642",
  pjSaipul: "6285338351404",
  pjTek7: "",
  pjTek8: "",
  pjTek9: "",
  pjUmumName: "Andi Hasbullah",
  pjUmumNiy: "27101984102014318",
  noDarurat: "6281242825607",
  noDarurat2: "6282194809564",
  noDarurat3: "6285255237905",
  noDaruratAkhwat: "628152455-005",
  nameKeamanan1: "Ary Rosary (Kordinator)",
  nameKeamanan2: "Hidayat Usman",
  nameKeamanan3: "Hasan dg Se're",
  nameKeamanan4: "Rendy Astomo",
  nameKeamanan5: "Nasrun",
  nameKeamanan6: "Muh. Rifai",
  nameKeamanan7: "Muh.Rusli",
  nameKeamanan8: "Syafruddiansah",
  nameKeamanan9: "LM. Arjuna",
  nameKeamanan10: "Adrianis",
  nameKeamanan11: "Nurbia",
  nameKeamanan12: "Ida Subaedah",
  nameKeamanan13: "Dahar",
  nameKebersihan1: "Hamka Haeruddin (Kordinator)",
  nameKebersihan2: "Diaro Hasibuan",
  nameKebersihan3: "Abd.Rahman",
  nameKebersihan4: "Rezky",
  nameKebersihan5: "Muh. Takdir",
  nameKebersihan6: "Amaldin",
  nameKebersihan7: "Faisal",
  nameKebersihan8: "Hasnawir",
  nameKebersihan9: "Sahabudding dg Sewang",
  nameKebersihan10: "Muh. Nasir",
  nameKebersihan11: "Syamsul Malik",
  nameKebersihan12: "Muhsin Wakiden",
  nameKebersihan13: "Mantasia",
  nameKebersihan14: "Pahdiana",
  nameKebersihan15: "Rubiana",
  nameKebersihan16: "Badariah",
  nameKebersihan17: "",
  nameKebersihan18: "",
  nameLayanan1: "Anwar Nasir",
  nameLayanan2: "Abdullah",
  nameLayanan3: "Salmiah Mustakim",
  nameTek1: "Tajuddin dg Tarru (Kordinator Teknisi)",
  nameTek2: "Safar (Teknisi)",
  nameTek3: "Abdurrahman (Teknisi)",
  nameTek4: "Baso Hamka (Teknisi)",
  nameTek5: "Ibrahim (Teknisi)",
  nameTek6: "Muh. Amin (Teknisi)",
  nameTek7: "Saipul (Teknisi)",
  nameTek8: "",
  nameTek9: "",
  waTek1: "6285255237905",
  waTek2: "6285397969727",
  waTek3: "6281238708227",
  waTek4: "6285298035500",
  waTek5: "6285242061895",
  waTek6: "6282292218642",
  waTek7: "6285338351404",
  waTek8: "",
  waTek9: "",
  waKeamanan1: "6281199998888",
  waKeamanan2: "6281122334455",
  waKeamanan3: "",
  waKeamanan4: "",
  waKeamanan5: "",
  waKeamanan6: "",
  waKeamanan7: "",
  waKeamanan8: "",
  waKeamanan9: "",
  waKeamanan10: "",
  waKeamanan11: "",
  waKeamanan12: "",
  waKeamanan13: "",
  waKebersihan1: "6281177776666",
  waKebersihan2: "6281144556677",
  waKebersihan3: "",
  waKebersihan4: "",
  waKebersihan5: "",
  waKebersihan6: "",
  waKebersihan7: "",
  waKebersihan8: "",
  waKebersihan9: "",
  waKebersihan10: "",
  waKebersihan11: "",
  waKebersihan12: "",
  waKebersihan13: "",
  waKebersihan14: "",
  waKebersihan15: "",
  waKebersihan16: "",
  waKebersihan17: "",
  waKebersihan18: "",
  waLayanan1: "6281155554444",
  waLayanan2: "6281188990011",
  waLayanan3: "",
  namePetugasAsrama1: "Petugas Asrama 1",
  namePetugasAsrama2: "Petugas Asrama 2",
  namePetugasAsrama3: "Petugas Asrama 3",
  namePetugasAsrama4: "Petugas Asrama 4",
  namePetugasAsrama5: "Petugas Asrama 5",
  namePetugasAsrama6: "Petugas Asrama 6",
  namePetugasAsrama7: "Petugas Asrama 7",
  namePetugasAsrama8: "Petugas Asrama 8",
  namePetugasAsrama9: "Petugas Asrama 9",
  namePetugasAsrama10: "Petugas Asrama 10",
  waPetugasAsrama1: "",
  waPetugasAsrama2: "",
  waPetugasAsrama3: "",
  waPetugasAsrama4: "",
  waPetugasAsrama5: "",
  waPetugasAsrama6: "",
  waPetugasAsrama7: "",
  waPetugasAsrama8: "",
  waPetugasAsrama9: "",
  waPetugasAsrama10: "",
  // 17 Specific Dorm Captain default configurations
  asramaPjName_AbuHurairah1: "Syahrul Muhammad",
  asramaPjWa_AbuHurairah1: "081543220104",
  asramaPjName_AbuHurairah2: "Syahrul Muhammad",
  asramaPjWa_AbuHurairah2: "081543220104",
  asramaPjName_ZaidBinTsabit1: "Ahmad Maulana Tahir",
  asramaPjWa_ZaidBinTsabit1: "085210848458",
  asramaPjName_ZaidBinTsabit2: "Fajri",
  asramaPjWa_ZaidBinTsabit2: "082246869718",
  asramaPjName_ZaidBinTsabit3: "Muhammad Aslan",
  asramaPjWa_ZaidBinTsabit3: "081354728004",
  asramaPjName_ZaidBinTsabit4: "Firjan Moha",
  asramaPjWa_ZaidBinTsabit4: "085257203622",
  asramaPjName_IbnuUmar1: "Ibnu Al Faruq",
  asramaPjWa_IbnuUmar1: "082343075200",
  asramaPjName_IbnuUmar2: "Moh. Ma'ruf",
  asramaPjWa_IbnuUmar2: "085317604881",
  asramaPjName_IbnuUmar3: "Ahmad Mursyid Balumbi",
  asramaPjWa_IbnuUmar3: "082119453504",
  asramaPjName_IbnuUmar4: "",
  asramaPjWa_IbnuUmar4: "",
  asramaPjName_Khadijah1: "Ustazah Fulanah",
  asramaPjWa_Khadijah1: "082191076113",
  asramaPjName_Khadijah2: "",
  asramaPjWa_Khadijah2: "082191076113",
  asramaPjName_Khadijah3: "",
  asramaPjWa_Khadijah3: "082191076113",
  asramaPjName_Khadijah4: "",
  asramaPjWa_Khadijah4: "082191076113",
  asramaPjName_Khadijah5: "",
  asramaPjWa_Khadijah5: "082191076113",
  asramaPjName_AisyahLantai1: "Ustazah Fulanah 2",
  asramaPjWa_AisyahLantai1: "082191076113",
  asramaPjName_AisyahLantai2: "",
  asramaPjWa_AisyahLantai2: "082191076113"
};

const AppContext = createContext<AppState | undefined>(undefined);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('stiba_user');
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  const [reports, setReports] = useState<Report[]>(() => {
    const saved = localStorage.getItem('stiba_cached_reports');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (parsed && parsed.length > 0) {
          return parsed;
        }
      } catch (e) {
        // Fallback to MOCK_REPORTS
      }
    }
    return MOCK_REPORTS;
  });
  const [settings, setSettings] = useState<SystemSettings>(() => {
    const saved = localStorage.getItem('stiba_settings');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        const merged = { ...DEFAULT_SETTINGS };
        Object.keys(DEFAULT_SETTINGS).forEach(k => {
          const key = k as keyof SystemSettings;
          if (parsed[key] !== undefined) {
            merged[key] = parsed[key];
          }
        });
        return merged;
      } catch (e) {
        return DEFAULT_SETTINGS;
      }
    }
    return DEFAULT_SETTINGS;
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);

  const users = React.useMemo(() => {
    const mappedUsers = MOCK_USERS.map(user => {
      switch (user.id) {
        case 'u8': return { ...user, name: settings.nameKeamanan1 || user.name, noWa: settings.waKeamanan1 || user.noWa };
        case 'u18': return { ...user, name: settings.nameKeamanan2 || user.name, noWa: settings.waKeamanan2 || user.noWa };
        case 'u23': return { ...user, name: settings.nameKeamanan3 || user.name, noWa: settings.waKeamanan3 || user.noWa };
        case 'u24': return { ...user, name: settings.nameKeamanan4 || user.name, noWa: settings.waKeamanan4 || user.noWa };
        case 'u25': return { ...user, name: settings.nameKeamanan5 || user.name, noWa: settings.waKeamanan5 || user.noWa };
        case 'u26': return { ...user, name: settings.nameKeamanan6 || user.name, noWa: settings.waKeamanan6 || user.noWa };
        case 'u27': return { ...user, name: settings.nameKeamanan7 || user.name, noWa: settings.waKeamanan7 || user.noWa };
        case 'u28': return { ...user, name: settings.nameKeamanan8 || user.name, noWa: settings.waKeamanan8 || user.noWa };
        case 'u29': return { ...user, name: settings.nameKeamanan9 || user.name, noWa: settings.waKeamanan9 || user.noWa };
        case 'u30': return { ...user, name: settings.nameKeamanan10 || user.name, noWa: settings.waKeamanan10 || user.noWa };
        case 'u31': return { ...user, name: settings.nameKeamanan11 || user.name, noWa: settings.waKeamanan11 || user.noWa };
        case 'u32': return { ...user, name: settings.nameKeamanan12 || user.name, noWa: settings.waKeamanan12 || user.noWa };
        case 'u33': return { ...user, name: settings.nameKeamanan13 || user.name, noWa: settings.waKeamanan13 || user.noWa };
        case 'u9': return { ...user, name: settings.nameKebersihan1 || user.name, noWa: settings.waKebersihan1 || user.noWa };
        case 'u19': return { ...user, name: settings.nameKebersihan2 || user.name, noWa: settings.waKebersihan2 || user.noWa };
        case 'u34': return { ...user, name: settings.nameKebersihan3 || user.name, noWa: settings.waKebersihan3 || user.noWa };
        case 'u35': return { ...user, name: settings.nameKebersihan4 || user.name, noWa: settings.waKebersihan4 || user.noWa };
        case 'u36': return { ...user, name: settings.nameKebersihan5 || user.name, noWa: settings.waKebersihan5 || user.noWa };
        case 'u37': return { ...user, name: settings.nameKebersihan6 || user.name, noWa: settings.waKebersihan6 || user.noWa };
        case 'u38': return { ...user, name: settings.nameKebersihan7 || user.name, noWa: settings.waKebersihan7 || user.noWa };
        case 'u39': return { ...user, name: settings.nameKebersihan8 || user.name, noWa: settings.waKebersihan8 || user.noWa };
        case 'u40': return { ...user, name: settings.nameKebersihan9 || user.name, noWa: settings.waKebersihan9 || user.noWa };
        case 'u41': return { ...user, name: settings.nameKebersihan10 || user.name, noWa: settings.waKebersihan10 || user.noWa };
        case 'u42': return { ...user, name: settings.nameKebersihan11 || user.name, noWa: settings.waKebersihan11 || user.noWa };
        case 'u43': return { ...user, name: settings.nameKebersihan12 || user.name, noWa: settings.waKebersihan12 || user.noWa };
        case 'u44': return { ...user, name: settings.nameKebersihan13 || user.name, noWa: settings.waKebersihan13 || user.noWa };
        case 'u45': return { ...user, name: settings.nameKebersihan14 || user.name, noWa: settings.waKebersihan14 || user.noWa };
        case 'u46': return { ...user, name: settings.nameKebersihan15 || user.name, noWa: settings.waKebersihan15 || user.noWa };
        case 'u47': return { ...user, name: settings.nameKebersihan16 || user.name, noWa: settings.waKebersihan16 || user.noWa };
        case 'u51': return { ...user, name: settings.nameKebersihan17 || user.name, noWa: settings.waKebersihan17 || user.noWa };
        case 'u52': return { ...user, name: settings.nameKebersihan18 || user.name, noWa: settings.waKebersihan18 || user.noWa };
        case 'u10': return { ...user, name: settings.nameLayanan1 || user.name, noWa: settings.waLayanan1 || user.noWa };
        case 'u20': return { ...user, name: settings.nameLayanan2 || user.name, noWa: settings.waLayanan2 || user.noWa };
        case 'u53': return { ...user, name: settings.nameLayanan3 || user.name, noWa: settings.waLayanan3 || user.noWa };
        case 'u4': return { ...user, name: settings.nameTek1 || user.name, noWa: settings.waTek1 || user.noWa };
        case 'u13': return { ...user, name: settings.nameTek2 || user.name, noWa: settings.waTek2 || user.noWa };
        case 'u14': return { ...user, name: settings.nameTek3 || user.name, noWa: settings.waTek3 || user.noWa };
        case 'u15': return { ...user, name: settings.nameTek4 || user.name, noWa: settings.waTek4 || user.noWa };
        case 'u16': return { ...user, name: settings.nameTek5 || user.name, noWa: settings.waTek5 || user.noWa };
        case 'u17': return { ...user, name: settings.nameTek6 || user.name, noWa: settings.waTek6 || user.noWa };
        case 'u48': return { ...user, name: settings.nameTek7 || user.name, noWa: settings.waTek7 || user.noWa };
        case 'u49': return { ...user, name: settings.nameTek8 || user.name, noWa: settings.waTek8 || user.noWa };
        case 'u50': return { ...user, name: settings.nameTek9 || user.name, noWa: settings.waTek9 || user.noWa };
        default: return user;
      }
    });

    const asramaPjs: User[] = [];
    ASRAMA_LIST.forEach(item => {
      const name = (settings as any)[`asramaPjName_${item.id}`] || item.defaultName;
      const wa = (settings as any)[`asramaPjWa_${item.id}`] || item.defaultWa;
      if (name) {
        asramaPjs.push({
          id: `asramaPj_${item.id}`,
          name: `${name} (PJ ${item.label})`,
          role: 'PETUGAS_ASRAMA',
          noWa: wa
        });
      }
    });

    const customStaffList: User[] = (settings.customStaff || []).map(cs => ({
      id: cs.id,
      name: cs.name,
      role: cs.role,
      noWa: cs.noWa
    }));

    return [...mappedUsers, ...asramaPjs, ...customStaffList];
  }, [settings]);

  // Sync Reports
  useEffect(() => {
    // Kita hapus orderBy('tanggalLapor') agar Firestore tidak menyembunyikan laporan yang tidak sengaja tidak memiliki tanggalLapor (field missing/null exclusion bug di Firestore).
    // Kita tingkatkan limit menjadi 2000 agar semua laporan dari 1 Juni dst selalu terambil tanpa ada kendala terpotong (laporan tidak tampil).
    const q = query(collection(db, 'reports'), limit(2000));
    const unsubscribe = onSnapshot(q, async (snapshot) => {
      const reportsData: Report[] = [];
      snapshot.forEach((doc) => {
        reportsData.push(doc.data() as Report);
      });
      
      // Jika database di server kosong sama sekali, lakukan auto-seeding data laporan bulan Juni
      if ((snapshot.empty || reportsData.length === 0) && navigator.onLine) {
        const hasSeededOriginal = localStorage.getItem('stiba_has_seeded_original');
        if (!hasSeededOriginal) {
          console.log("Database kosong, menyemai data default laporan bulan Juni...");
          localStorage.setItem('stiba_has_seeded_original', 'true');
          for (const rep of MOCK_REPORTS) {
            try {
              await setDoc(doc(db, 'reports', rep.id), sanitize(rep));
            } catch (seedErr) {
              console.warn("Gagal menyemai laporan:", rep.id, seedErr);
            }
          }
          return;
        }
      }
      
      // Simpan salinan terbaru yang berhasil diambil ke localStorage
      try {
        localStorage.setItem('stiba_cached_reports', JSON.stringify(reportsData));
      } catch (e) {
        console.warn("Gagal menyimpan salinan lokal laporan:", e);
      }
      
      try {
         const queued = await getQueuedReports();
         const queuedFiltered = queued.filter(qItem => !reportsData.some(r => r.id === qItem.id));
         const combined = [...queuedFiltered, ...reportsData];
         // Urutkan laporan berdasarkan tanggal paling baru di memori
         combined.sort((a, b) => {
           const dateA = new Date(a.tanggalLapor || 0).getTime();
           const dateB = new Date(b.tanggalLapor || 0).getTime();
           return dateB - dateA;
         });
         setReports(combined);
      } catch (err) {
         console.error("Gagal menggabungkan data offline:", err);
         reportsData.sort((a, b) => {
           const dateA = new Date(a.tanggalLapor || 0).getTime();
           const dateB = new Date(b.tanggalLapor || 0).getTime();
           return dateB - dateA;
         });
         setReports(reportsData);
      }
      
      setLoading(false);
      setError(null);
    }, async (error) => {
      const errMessage = error instanceof Error ? error.message : String(error);
      
      // Ambil salinan cadangan terakhir dari penyimpanan lokal browser
      let baseReports: Report[] = [];
      const saved = localStorage.getItem('stiba_cached_reports');
      if (saved) {
        try {
          baseReports = JSON.parse(saved);
        } catch (e) {
          baseReports = [];
        }
      }
      if (baseReports.length === 0) {
        baseReports = MOCK_REPORTS;
      }
      
      const isOfflineErr = errMessage.includes('unavailable') || 
                            errMessage.includes('Could not reach') || 
                            errMessage.includes('network') || 
                            errMessage.includes('offline') ||
                            !navigator.onLine;

      if (errMessage.includes('Quota exceeded') || errMessage.includes('quota') || errMessage.includes('permission-denied')) {
        setError("Batas kuota harian database server tercapai. Menampilkan data cadangan lokal agar Anda tetap dapat melihat data.");
      } else if (isOfflineErr) {
        // Just let isOnline and the beautiful yellow offline banner handle this!
        setError(null);
        setIsOnline(false);
      } else {
        setError("Sistem mengalami masalah saat sinkronisasi data online. Menampilkan data cadangan lokal.");
      }
      
      try {
        const queued = await getQueuedReports();
        const combined = [...queued, ...baseReports];
        setReports(combined);
      } catch {
        setReports(baseReports);
      }
      
      setLoading(false);
      console.warn("Mendapatkan error Firestore (ditangani dengan mode cadangan lokal):", errMessage);
    });
    return () => unsubscribe();
  }, []);

  const syncOfflineReports = async () => {
    setIsSyncing(true);
    try {
      const queued = await getQueuedReports();
      if (queued.length > 0) {
        console.log(`Menyinkronkan ${queued.length} laporan offline ke Firestore...`);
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
            
            await setDoc(doc(db, 'reports', report.id), sanitize(cleanReport));
            await deleteQueuedReport(report.id);
            console.log(`Laporan ${report.id} berhasil disinkronkan.`);
          } catch (err) {
            console.error(`Gagal menyinkronkan laporan ${report.id}:`, err);
          }
        }
        
        // Trigger manual update to local reports state by filtering out successfully synced items
        const updatedQueued = await getQueuedReports();
        setReports(prev => {
          const allQueuedIds = new Set(queued.map(q => q.id));
          const stillQueuedIds = new Set(updatedQueued.map(uq => uq.id));
          const syncedIds = new Set([...allQueuedIds].filter(id => !stillQueuedIds.has(id)));
          
          return prev.map(r => {
            if (syncedIds.has(r.id)) {
              const clean = { ...r };
              delete clean.isOfflineQueued;
              return clean;
            }
            return r;
          });
        });
      }
    } catch (err) {
      console.error('Terjadi kesalahan saat menyinkronkan data offline:', err);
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

    // Initial check & auto-sync on load if online
    if (navigator.onLine) {
      syncOfflineReports();
    }

    // Handle messages from service worker
    const handleMessage = (event: MessageEvent) => {
      if (event.data && event.data.type === 'SYNC_REPORTS') {
        console.log('Menerima perintah sinkronisasi dari Service Worker');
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

  // Sync Settings
  useEffect(() => {
    const cached = localStorage.getItem('stiba_settings');
    if (cached) {
      try {
        setSettings(prev => ({ ...prev, ...JSON.parse(cached) }));
      } catch (e) {
        console.warn("Gagal parse cached settings:", e);
      }
    }

    const unsubscribe = onSnapshot(doc(db, 'settings', 'global'), (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        // Merge with defaults to ensure new fields or empty fields are backed by defaults
        const merged = { ...DEFAULT_SETTINGS };
        Object.keys(DEFAULT_SETTINGS).forEach((k) => {
          const key = k as keyof SystemSettings;
          if (data[key] !== undefined) {
            merged[key] = data[key] as any;
          }
        });

        // Force patented defaults if they still match old values
        let needsDbUpdate = false;
        if (merged.pjUmumName === "Bagian Umum" || merged.pjUmumName === "Fadlan dg. Limpo, S.E.") {
          merged.pjUmumName = "Andi Hasbullah";
          needsDbUpdate = true;
        }
        if (merged.pjUmumNiy === "12345678" || merged.pjUmumNiy === "2022091102") {
          merged.pjUmumNiy = "27101984102014318";
          needsDbUpdate = true;
        }
        if (merged.pjKeamanan === "6281199998888") {
          merged.pjKeamanan = "6289658129471";
          needsDbUpdate = true;
        }
        if (merged.pjKebersihanLayanan === "6281177776666") {
          merged.pjKebersihanLayanan = "6281341393738";
          needsDbUpdate = true;
        }
        if (merged.noDarurat === "6281199998888") {
          merged.noDarurat = "6281242825607";
          needsDbUpdate = true;
        }
        if (merged.noDarurat2 === "6281122334455") {
          merged.noDarurat2 = "6282194809564";
          needsDbUpdate = true;
        }
        if (!merged.noDaruratAkhwat || merged.noDaruratAkhwat === "") {
          merged.noDaruratAkhwat = "628152455-005";
          needsDbUpdate = true;
        }

        if (needsDbUpdate && navigator.onLine) {
          setDoc(doc(db, 'settings', 'global'), merged).catch(e => {
            console.warn("Gagal otomatis update default settings ke Firestore:", e);
          });
        }

        setSettings(merged);
        localStorage.setItem('stiba_settings', JSON.stringify(merged));
        setError(null);
      } else {
        // Initialize settings if not exists
        setDoc(doc(db, 'settings', 'global'), DEFAULT_SETTINGS);
      }
    }, (err) => {
      const errMessage = err instanceof Error ? err.message : String(err);
      if (errMessage.includes('Quota exceeded') || errMessage.includes('quota') || errMessage.includes('permission-denied')) {
        console.warn("Batas kuota database terdeteksi saat membaca setelan. Menggunakan versi lokal.");
        setError("Batas kuota database harian telah tercapai. Beberapa data setelan mungkin menggunakan salinan lokal.");
        return;
      }
      handleFirestoreError(err, OperationType.GET, 'settings/global');
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (currentUser) {
      const updatedUser = users.find(u => u.id === currentUser.id);
      if (updatedUser && (updatedUser.name !== currentUser.name || updatedUser.role !== currentUser.role)) {
        setCurrentUser(updatedUser);
      }
    }
  }, [users, currentUser]);

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem('stiba_user', JSON.stringify(currentUser));
    } else {
      localStorage.removeItem('stiba_user');
    }
  }, [currentUser]);

  const login = (userId: string) => {
    const user = users.find((u) => u.id === userId);
    if (user) setCurrentUser(user);
  };

  const signInWithGoogle = async () => {
    try {
      const result = await signInWithPopup(auth, googleProvider);
      const firebaseUser = result.user;
      const newUser: User = {
        id: firebaseUser.uid,
        name: firebaseUser.displayName || 'User Google',
        role: 'UMUM', // Default role for Google login
        noWa: firebaseUser.phoneNumber || ''
      };
      setCurrentUser(newUser);
    } catch (err) {
      console.error("Auth Error:", err);
      setError("Gagal masuk dengan Google. Silakan coba lagi.");
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setCurrentUser(null);
    } catch (err) {
      setCurrentUser(null);
    }
  };

  const updateSettings = async (newSettings: SystemSettings) => {
    // Simpan ke local state & localStorage terlebih dahulu
    setSettings(newSettings);
    localStorage.setItem('stiba_settings', JSON.stringify(newSettings));
    
    try {
      if (navigator.onLine) {
        await setDoc(doc(db, 'settings', 'global'), newSettings);
      } else {
        console.warn("Koneksi offline, setelan disimpan secara lokal di browser Anda.");
      }
    } catch (saveError) {
      console.warn("Gagal menyimpan setelan ke database server, menggunakan penyimpanan lokal browser:", saveError);
      const errMessage = saveError instanceof Error ? saveError.message : String(saveError);
      // Jika error karena kuota atau dilarang, jangan lempar agar tidak crash
      if (errMessage.includes('Quota exceeded') || errMessage.includes('quota') || errMessage.includes('permission-denied') || errMessage.includes('Batas kuota')) {
        setError("Batas kuota database harian telah tercapai. Perubahan setelan disimpan secara lokal di perangkat ini.");
      } else {
        handleFirestoreError(saveError, OperationType.WRITE, 'settings/global');
      }
    }
  };

  const sanitize = (obj: any) => {
    const newObj: any = {};
    Object.keys(obj).forEach(key => {
      if (obj[key] !== undefined) {
        newObj[key] = obj[key];
      }
    });
    return newObj;
  };

  const addReport = async (reportData: Omit<Report, 'id' | 'tanggalLapor' | 'status'> & { id?: string; status?: Status; tanggalLapor?: string }) => {
    const timestamp = reportData.tanggalLapor || new Date().toISOString();
    const id = reportData.id || `REP-${Math.floor(Math.random() * 10000).toString().padStart(4, '0')}`;
    const status = reportData.status || 'MENUNGGU';
    
    const newReport: Report = {
      ...reportData as Omit<Report, 'id' | 'tanggalLapor' | 'status'>,
      id,
      tipeLaporan: (reportData as any).tipeLaporan || 'KERUSAKAN',
      tanggalLapor: timestamp,
      status,
      logs: [{ status, timestamp, by: reportData.namaPelapor }],
      isOfflineQueued: false
    };
    if (status === 'SELESAI') {
      newReport.tanggalSelesai = timestamp;
    }
    
    // Update local state immediately
    setReports(prev => {
      const filtered = prev.filter(r => r.id !== id);
      return [newReport, ...filtered];
    });

    try {
      // Selalu coba simpan langsung ke Firestore terlebih dahulu
      await setDoc(doc(db, 'reports', id), sanitize(newReport));
      console.log("Laporan berhasil disimpan ke server Firestore:", id);
      // Hapus dari antrean offline jika sempat tersimpan di sana
      await deleteQueuedReport(id);
    } catch (error) {
      console.warn("Gagal menyimpan ke server Firestore, menyimpan ke antrean offline lokal:", error);
      newReport.isOfflineQueued = true;
      setReports(prev => prev.map(r => r.id === id ? { ...r, isOfflineQueued: true } : r));
      await addQueuedReport(newReport);
    }
  };

  const updateReport = async (id: string, updates: Partial<Report>, customLogBy?: string) => {
    const timestamp = new Date().toISOString();
    const newLog = { 
      status: updates.status || 'UPDATE', 
      timestamp, 
      by: customLogBy || `Disesuaikan oleh ${currentUser?.name || 'Admin'}` 
    };

    let updatedReport: Report | null = null;
    
    // Update local state immediately
    setReports(prev => {
      return prev.map(r => {
        if (r.id === id) {
          updatedReport = {
            ...r, 
            ...updates,
            logs: [...(r.logs || []), newLog] as any,
            isOfflineQueued: r.isOfflineQueued
          };
          return updatedReport;
        }
        return r;
      });
    });

    try {
      // Selalu coba update langsung ke server
      await updateDoc(doc(db, 'reports', id), {
        ...sanitize(updates),
        logs: arrayUnion(newLog)
      });
      console.log("Laporan berhasil diperbarui di server Firestore:", id);
    } catch (error) {
      console.warn("Gagal update server, menyimpan ke offline:", error);
      if (updatedReport) {
        (updatedReport as Report).isOfflineQueued = true;
        setReports(prev => prev.map(r => r.id === id ? { ...r, isOfflineQueued: true } : r));
        await addQueuedReport(updatedReport);
      }
    }
  };

  const deleteReport = async (id: string) => {
    // Update local state immediately
    setReports(prev => prev.filter(r => r.id !== id));
    
    // Hapus dari cache localStorage jika ada
    const cached = localStorage.getItem('stiba_cached_reports');
    if (cached) {
      try {
        const cachedList = JSON.parse(cached) as Report[];
        const updatedCache = cachedList.filter(r => r.id !== id);
        localStorage.setItem('stiba_cached_reports', JSON.stringify(updatedCache));
      } catch (e) {
        console.warn("Gagal memperbarui cache setelah penghapusan:", e);
      }
    }
    
    // Hapus dari antrean offline jika ada
    try {
      await deleteQueuedReport(id);
    } catch (err) {
      console.error("Gagal menghapus dari antrean offline:", err);
    }

    try {
      // Selalu coba hapus dari server
      await deleteDoc(doc(db, 'reports', id));
      console.log("Laporan berhasil dihapus dari server Firestore:", id);
    } catch (error) {
      console.warn("Gagal menghapus dari server:", error);
      // Mode demo/kapasitas tercapai, tidak memblokir hapus lokal
    }
  };

  const reseedDefaultReports = async () => {
    localStorage.removeItem('stiba_has_seeded_original');
    // Seed initial mock reports
    for (const rep of MOCK_REPORTS) {
      try {
        await setDoc(doc(db, 'reports', rep.id), sanitize(rep));
      } catch (seedErr) {
        console.warn("Gagal menyemai ulang laporan:", rep.id, seedErr);
      }
    }
    // Set localStorage cache as well so user gets immediate feedback
    localStorage.setItem('stiba_cached_reports', JSON.stringify(MOCK_REPORTS));
    setReports(MOCK_REPORTS);
  };

  const updateReportStatus = async (id: string, status: Status, teknisiId?: string, namaTeknisi?: string, repairPhotoUrl?: string | null, estimasiSelesai?: string) => {
    const timestamp = new Date().toISOString();
    const updates: any = { status };
    if (teknisiId) updates.teknisiId = teknisiId;
    if (namaTeknisi) updates.namaTeknisi = namaTeknisi;
    if (repairPhotoUrl) updates.fotoPerbaikanUrl = repairPhotoUrl;
    if (status === 'SELESAI') updates.tanggalSelesai = timestamp;
    if (estimasiSelesai !== undefined) updates.estimasiSelesai = estimasiSelesai;

    let logBy = namaTeknisi || currentUser?.name || 'Sistem';
    if (status === 'DIPROSES' && estimasiSelesai) {
      logBy = `${logBy} (Estimasi Selesai: ${estimasiSelesai})`;
    }
    const newLog = { status, timestamp, by: logBy };

    let updatedReport: Report | null = null;
    
    // Update local state immediately
    setReports(prev => {
      return prev.map(r => {
        if (r.id === id) {
          updatedReport = {
            ...r, 
            ...updates,
            logs: [...(r.logs || []), newLog] as any,
            isOfflineQueued: r.isOfflineQueued
          };
          return updatedReport;
        }
        return r;
      });
    });

    try {
      // Selalu coba update langsung ke server
      await updateDoc(doc(db, 'reports', id), {
        ...updates,
        logs: arrayUnion(newLog)
      });
      console.log("Status laporan berhasil diperbarui di server Firestore:", id);
    } catch (error) {
      console.warn("Gagal update status di server, menyimpan ke offline:", error);
      if (updatedReport) {
        (updatedReport as Report).isOfflineQueued = true;
        setReports(prev => prev.map(r => r.id === id ? { ...r, isOfflineQueued: true } : r));
        await addQueuedReport(updatedReport);
      }
    }
  };

  const assignReport = async (id: string, teknisiId: string, namaTeknisi: string) => {
    const timestamp = new Date().toISOString();
    const newLog = { status: 'DIPROSES', timestamp, by: `Ditugaskan ke ${namaTeknisi}` };
    const updates = {
      teknisiId,
      namaTeknisi,
      status: 'DIPROSES' as Status
    };

    let updatedReport: Report | null = null;

    setReports(prev => {
      return prev.map(r => {
        if (r.id === id) {
          updatedReport = {
            ...r,
            ...updates,
            logs: [...(r.logs || []), newLog] as any,
            isOfflineQueued: r.isOfflineQueued
          };
          return updatedReport;
        }
        return r;
      });
    });

    try {
      // Selalu coba assign langsung ke server
      await updateDoc(doc(db, 'reports', id), {
        teknisiId,
        namaTeknisi,
        status: 'DIPROSES',
        logs: arrayUnion(newLog)
      });
      console.log("Penugasan laporan berhasil diperbarui di server Firestore:", id);
    } catch (error) {
      console.warn("Gagal menetapkan teknisi di server, menyimpan ke offline:", error);
      if (updatedReport) {
        (updatedReport as Report).isOfflineQueued = true;
        setReports(prev => prev.map(r => r.id === id ? { ...r, isOfflineQueued: true } : r));
        await addQueuedReport(updatedReport);
      }
    }
  };

  return (
    <AppContext.Provider value={{ 
      currentUser, 
      reports, 
      users, 
      settings,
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
      reseedDefaultReports,
      isOnline,
      isSyncing,
      syncOfflineReports
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = () => {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};
