import { pgTable, text, timestamp, integer, jsonb } from 'drizzle-orm/pg-core';

export const reports = pgTable('reports', {
  id: text('id').primaryKey(),
  pelaporId: text('pelapor_id').notNull(),
  namaPelapor: text('nama_pelapor').notNull(),
  noWaPelapor: text('no_wa_pelapor').notNull(),
  rolePelapor: text('role_pelapor').notNull(),
  tipeLaporan: text('tipe_laporan').notNull().default('KERUSAKAN'),
  nim: text('nim').default(''),
  asrama: text('asrama').default(''),
  kamar: text('kamar').default(''),
  kategori: text('kategori').notNull(),
  jenisKerusakan: text('jenis_kerusakan').notNull(),
  deskripsi: text('deskripsi').notNull(),
  fotoUrl: text('foto_url'),
  
  // Specific fields for Daily Reports (Laporan Harian)
  shift: text('shift'),
  areaPenugasan: text('area_penugasan'),
  inventaris: text('inventaris'),
  kondisiLingkungan: text('kondisi_lingkungan'),
  logistikHabis: text('logistik_habis'),
  jenisLayanan: text('jenis_layanan'),
  
  tanggalLapor: text('tanggal_lapor').notNull(),
  status: text('status').notNull().default('MENUNGGU'),
  teknisiId: text('teknisi_id'),
  namaTeknisi: text('nama_teknisi'),
  teknisiIds: jsonb('teknisi_ids'),
  namaTeknisis: jsonb('nama_teknisis'),
  fotoPerbaikanUrl: text('foto_perbaikan_url'),
  tanggalSelesai: text('tanggal_selesai'),
  estimasiSelesai: text('estimasi_selesai'),
  logs: jsonb('logs'),
  createdAt: timestamp('created_at').defaultNow()
});

export const asets = pgTable('asets', {
  id: text('id').primaryKey(),
  nama: text('nama').notNull(),
  kategori: text('kategori').notNull(),
  lokasi: text('lokasi').notNull(),
  kondisi: text('kondisi').notNull(),
  jumlah: integer('jumlah').notNull().default(1),
  group: text('group').notNull(),
  addedBy: text('added_by').notNull(),
  createdAt: text('created_at').notNull()
});

export const sparepartRequests = pgTable('sparepart_requests', {
  id: text('id').primaryKey(),
  namaBarang: text('nama_barang').notNull(),
  kebutuhan: text('kebutuhan').notNull(),
  jumlah: integer('jumlah').notNull().default(1),
  perkiraanHarga: text('perkiraan_harga').notNull(),
  status: text('status').notNull(),
  tanggalPengajuan: text('tanggal_pengajuan').notNull(),
  unit: text('unit').notNull(),
  diajukanOleh: text('diajukan_oleh').notNull(),
  kegiatanAnggaran: text('kegiatan_anggaran').default('')
});

export const peminjamanAsets = pgTable('peminjaman_asets', {
  id: text('id').primaryKey(),
  peminjamNama: text('peminjam_nama').notNull(),
  peminjamId: text('peminjam_id').notNull(),
  peminjamIdentitas: text('peminjam_identitas').notNull(),
  peminjamWa: text('peminjam_wa').notNull(),
  peminjamUnit: text('peminjam_unit').notNull(),
  asetId: text('aset_id').notNull(),
  asetNama: text('aset_nama').notNull(),
  jumlah: integer('jumlah').notNull().default(1),
  tanggalPinjam: text('tanggal_pinjam').notNull(),
  tanggalRencanaKembali: text('tanggal_rencana_kembali').notNull(),
  tanggalRealisasiKembali: text('tanggal_realisasi_kembali'),
  keperluan: text('keperluan').notNull(),
  status: text('status').notNull(),
  petugasDiserahkanId: text('petugas_diserahkan_id'),
  petugasDiserahkanNama: text('petugas_diserahkan_nama'),
  petugasDiserahkanJabatan: text('petugas_diserahkan_jabatan'),
  petugasDiterimaId: text('petugas_diterima_id'),
  petugasDiterimaNama: text('petugas_diterima_nama'),
  kondisiPinjam: text('kondisi_pinjam').notNull(),
  kondisiKembali: text('kondisi_kembali'),
  catatan: text('catatan'),
  peminjamTtd: text('peminjam_ttd'),
  petugasTtd: text('petugas_ttd'),
  fotoBarangUrl: text('foto_barang_url'),
  fotoBarangUrls: jsonb('foto_barang_urls'),
  createdAt: text('created_at').notNull()
});
