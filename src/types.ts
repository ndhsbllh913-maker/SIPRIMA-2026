export type Role = 'PENGELOLA' | 'DOSEN' | 'MAHASISWA' | 'UMUM' | 'TEKNISI_KANTOR' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ADMIN' | 'PJ_TEKNISI' | 'PETUGAS_ASRAMA' | 'PIMPINAN';

export type Category = 'RINGAN' | 'BERAT' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'BANGUNAN' | 'LISTRIK' | 'PLUMBING' | 'PETUGAS_ASRAMA' | 'ELEKTRONIK' | 'IT' | (string & {});

export type Status = 'MENUNGGU' | 'DIPROSES' | 'SELESAI' | 'PENDING' | 'BUTUH_SPAREPART';

export type ReportType = 'KERUSAKAN' | 'HARIAN';

export interface User {
  id: string;
  name: string;
  role: Role;
  nim?: string;
  asrama?: string;
  kamar?: string;
  noWa?: string;
}

export interface Report {
  id: string;
  pelaporId: string;
  namaPelapor: string;
  noWaPelapor: string;
  rolePelapor: Role;
  tipeLaporan: ReportType;
  nim: string;
  asrama: string;
  kamar: string;
  kategori: Category;
  jenisKerusakan: string;
  deskripsi: string;
  fotoUrl?: string | null;
  // Specific fields for Daily Reports (Laporan Harian)
  shift?: string;
  areaPenugasan?: string;
  inventaris?: string;
  kondisiLingkungan?: string;
  logistikHabis?: string;
  jenisLayanan?: 'TAMU' | 'PEGAWAI' | string;
  
  tanggalLapor: string;
  status: Status;
  teknisiId?: string;
  namaTeknisi?: string;
  teknisiIds?: string[];
  namaTeknisis?: string[];
  fotoPerbaikanUrl?: string | null;
  tanggalSelesai?: string;
  estimasiSelesai?: string;
  logs?: { status: Status; timestamp: string; by: string }[];
  isOfflineQueued?: boolean;
}

export interface Technician {
  id: string;
  name: string;
  role: Role;
  specialty: string;
  activeTasks: number;
}

export interface AsramaItem {
  id: string;
  label: string;
  defaultName: string;
  defaultWa: string;
}

export const ASRAMA_LIST: AsramaItem[] = [
  { id: 'AbuHurairah1', label: 'Abu Hurairah 1', defaultName: 'Syahrul Muhammad', defaultWa: '081543220104' },
  { id: 'AbuHurairah2', label: 'Abu Hurairah 2', defaultName: 'Syahrul Muhammad', defaultWa: '081543220104' },
  { id: 'ZaidBinTsabit1', label: 'Zaid bin Tsabit 1', defaultName: 'Ahmad Maulana Tahir', defaultWa: '085210848458' },
  { id: 'ZaidBinTsabit2', label: 'Zaid bin Tsabit 2', defaultName: 'Fajri', defaultWa: '082246869718' },
  { id: 'ZaidBinTsabit3', label: 'Zaid bin Tsabit 3', defaultName: 'Muhammad Aslan', defaultWa: '081354728004' },
  { id: 'ZaidBinTsabit4', label: 'Zaid bin Tsabit 4', defaultName: 'Firjan Moha', defaultWa: '085257203622' },
  { id: 'IbnuUmar1', label: 'Ibnu Umar 1', defaultName: 'Ibnu Al Faruq', defaultWa: '082343075200' },
  { id: 'IbnuUmar2', label: 'Ibnu Umar 2', defaultName: 'Moh. Ma\'ruf', defaultWa: '085317604881' },
  { id: 'IbnuUmar3', label: 'Ibnu Umar 3', defaultName: 'Ahmad Mursyid Balumbi', defaultWa: '082119453504' },
  { id: 'IbnuUmar4', label: 'Ibnu Umar 4', defaultName: '', defaultWa: '' },
  { id: 'Khadijah1', label: 'Khadijah 1', defaultName: 'Ustazah Fulanah', defaultWa: '082191076113' },
  { id: 'Khadijah2', label: 'Khadijah 2', defaultName: '', defaultWa: '082191076113' },
  { id: 'Khadijah3', label: 'Khadijah 3', defaultName: '', defaultWa: '082191076113' },
  { id: 'Khadijah4', label: 'Khadijah 4', defaultName: '', defaultWa: '082191076113' },
  { id: 'Khadijah5', label: 'Khadijah 5', defaultName: '', defaultWa: '082191076113' },
  { id: 'AisyahLantai1', label: 'Aisyah Lantai 1', defaultName: 'Ustazah Fulanah 2', defaultWa: '082191076113' },
  { id: 'AisyahLantai2', label: 'Aisyah Lantai 2', defaultName: '', defaultWa: '082191076113' }
];

export interface Aset {
  id: string;
  nama: string;
  kategori: string;
  lokasi: string;
  kondisi: 'Baik' | 'Perlu Perbaikan' | 'Rusak Berat';
  jumlah: number;
  group: 'TEKNISI_KANTOR' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'MAHASISWA';
  addedBy: string;
  createdAt: string;
}

export interface SparepartRequest {
  id: string;
  namaBarang: string;
  kebutuhan: string;
  jumlah: number;
  perkiraanHarga: string;
  status: 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI' | 'BUTUH REALISASI';
  tanggalPengajuan: string;
  unit: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA';
  diajukanOleh: string;
  anggaranKegiatan?: string;
  // Lap. Pengembalian Anggaran & Realisasi RAB
  realisasiBiaya?: string;
  jumlahPengembalian?: string;
  statusPengembalian?: 'BELUM_DILAPORKAN' | 'DIKEMBALIKAN' | 'NIHIL' | 'TIDAK_DIGUNAKAN';
  keteranganPengembalian?: string;
  tanggalLaporanPengembalian?: string;
}

export interface PeminjamanAset {
  id: string; // Format: PJ-YYYYMMDD-XXXX
  peminjamNama: string;
  peminjamId: string;
  peminjamIdentitas: string; // NIM / NIK
  peminjamWa: string;
  peminjamUnit: string;
  asetId: string; // ID Aset atau 'CUSTOM'
  asetNama: string;
  jumlah: number;
  tanggalPinjam: string;
  tanggalRencanaKembali: string;
  tanggalRealisasiKembali?: string;
  keperluan: string;
  status: 'MENUNGGU' | 'DISETUJUI' | 'DIPINJAM' | 'DIKEMBALIKAN' | 'DITOLAK';
  petugasDiserahkanId?: string;
  petugasDiserahkanNama?: string;
  petugasDiserahkanJabatan?: string;
  petugasDiterimaId?: string;
  petugasDiterimaNama?: string;
  kondisiPinjam: string;
  kondisiKembali?: string;
  catatan?: string;
  peminjamTtd?: string;
  petugasTtd?: string;
  fotoBarangUrl?: string | null;
  fotoBarangUrls?: string[] | null;
  createdAt: string;
}


