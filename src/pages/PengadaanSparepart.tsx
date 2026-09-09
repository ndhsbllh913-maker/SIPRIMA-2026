import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Search, Edit3, Trash2, CheckCircle, CheckCircle2, HelpCircle, X, Shield, Wrench, Trash2 as BroomIcon, Coins, Check, FileText, HeartHandshake, Home, Wallet, FolderKanban, ArrowLeftRight, RotateCcw, AlertCircle, FileCheck, PiggyBank, Receipt, TrendingDown, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { useAppContext } from '../store';
import { generateUniqueId } from '../utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { SparepartRequest } from '../types';

const parsePrice = (priceStr?: string): number => {
  if (!priceStr) return 0;
  const cleaned = priceStr.replace(/[^0-9]/g, '');
  return parseInt(cleaned) || 0;
};

const formatRupiah = (num: number): string => {
  return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
};

const DEFAULT_SPAREPARTS: SparepartRequest[] = [
  // Teknisi
  { id: 'SP-001', namaBarang: 'Kabel Listrik NYM 2x1.5 (Roll)', kebutuhan: 'Perbaikan Lampu Koridor Asrama Putra', jumlah: 2, perkiraanHarga: 'Rp 600.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'TEKNISI', diajukanOleh: 'Safar', anggaranKegiatan: 'Perbaikan Jaringan Listrik' },
  { id: 'SP-002', namaBarang: 'Lampu LED Philips 12W', kebutuhan: 'Stok Cadangan Gedung Kuliah Utama', jumlah: 15, perkiraanHarga: 'Rp 675.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-10', unit: 'TEKNISI', diajukanOleh: 'Tajuddin dg Tarru', anggaranKegiatan: 'Perbaikan Bangunan', realisasiBiaya: 'Rp 525.000', jumlahPengembalian: 'Rp 150.000', statusPengembalian: 'DIKEMBALIKAN', keteranganPengembalian: 'Diskon pembelian grosir di toko alat listrik. Sisa anggaran Rp 150.000 diserahkan kembali ke Bendahara STIBA.', tanggalLaporanPengembalian: '2026-06-12' },
  { id: 'SP-003', namaBarang: 'Kran Air Siku Onda 1/2 Inch', kebutuhan: 'Pergantian Kran Rusak di Tempat Wudhu Masjid', jumlah: 5, perkiraanHarga: 'Rp 225.000', status: 'SELESAI', tanggalPengajuan: '2026-06-08', unit: 'TEKNISI', diajukanOleh: 'Abdurrahman', anggaranKegiatan: 'Perbaikan Jaringan Air', realisasiBiaya: 'Rp 225.000', jumlahPengembalian: 'Rp 0', statusPengembalian: 'NIHIL', keteranganPengembalian: 'Realisasi biaya pembelian pas sesuai alokasi RAB.', tanggalLaporanPengembalian: '2026-06-10' },
  // Keamanan
  { id: 'SP-004', namaBarang: 'Baterai HT Charger Motorola K70', kebutuhan: 'HT Kordinator Lapangan Sektor Barat', jumlah: 4, perkiraanHarga: 'Rp 800.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'KEAMANAN', diajukanOleh: 'Ary Rosary', anggaranKegiatan: 'Layanan Keamanan 24 jam' },
  { id: 'SP-005', namaBarang: 'Gembok Baja Krisbow Anti-Cut 60mm', kebutuhan: 'Kunci Pengaman Gerbang Utama & Gudang Logistik', jumlah: 3, perkiraanHarga: 'Rp 450.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-09', unit: 'KEAMANAN', diajukanOleh: 'Hidayat Usman', anggaranKegiatan: 'Patroli & monitoring CCTV', realisasiBiaya: 'Rp 0', jumlahPengembalian: 'Rp 450.000', statusPengembalian: 'TIDAK_DIGUNAKAN', keteranganPengembalian: 'Pengadaan dibatalkan karena gembok cadangan lama ditemukan di gudang. 100% dana RAB Rp 450.000 dikembalikan ke Kas.', tanggalLaporanPengembalian: '2026-06-11' },
  // Kebersihan
  { id: 'SP-006', namaBarang: 'Sapu Lidi Tebal & Pengki Seng', kebutuhan: 'Kebersihan Halaman Lingkar Aula Kampus', jumlah: 6, perkiraanHarga: 'Rp 180.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'KEBERSIHAN', diajukanOleh: 'Hamka Haeruddin', anggaranKegiatan: 'Layanan Kebersihan Kampus' },
  { id: 'SP-007', namaBarang: 'Cairan Karbol & Pembersih Kaca Bulanan', kebutuhan: 'Stok Rutin Kebersihan Toilet Gedung Belajar', jumlah: 10, perkiraanHarga: 'Rp 350.000', status: 'SELESAI', tanggalPengajuan: '2026-06-07', unit: 'KEBERSIHAN', diajukanOleh: 'Diaro Hasibuan', anggaranKegiatan: 'Monitoring sarana kebersihan', realisasiBiaya: 'Rp 300.000', jumlahPengembalian: 'Rp 50.000', statusPengembalian: 'DIKEMBALIKAN', keteranganPengembalian: 'Diskon paket promo toko kebersihan. Sisa Rp 50.000 disetor ke Bendahara.', tanggalLaporanPengembalian: '2026-06-09' },
  // Layanan
  { id: 'SP-008', namaBarang: 'Kertas Thermal Roll Printer POS 80mm', kebutuhan: 'Printer Tiket / Antrean Ruang Layanan', jumlah: 8, perkiraanHarga: 'Rp 120.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-10', unit: 'LAYANAN', diajukanOleh: 'Faisal Ahmad', anggaranKegiatan: 'Penyiapan ruang dan logistik kegiatan' },
  // Asrama
  { id: 'SP-009', namaBarang: 'Shower Spray Toilet Onda 1/2', kebutuhan: 'Penggantian Shower Bocor di Kamar Mandi Asrama J-3', jumlah: 3, perkiraanHarga: 'Rp 270.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'ASRAMA', diajukanOleh: 'Aslan', anggaranKegiatan: 'Pemeliharaan Rutin Sarana' }
];

const ANGGARAN_PRESETS = [
  'Pemeliharaan Rutin Sarana',
  'Perbaikan Sarana Lainnya',
  'Penyiapan ruang dan logistik kegiatan',
  'Database pemeliharaan fasilitas',
  'Layanan Keamanan 24 jam',
  'Patroli & monitoring CCTV',
  'Pengelolaan parkir & lalu lintas',
  'Pengamanan acara',
  'Penyusunan Laporan Kinerja Bagian Umum',
  'Layanan Kebersihan Kampus',
  'Monitoring sarana kebersihan',
  'Pengelolaan sampah',
  'Layanan kebersihan acara',
  'Pelaporan kerusakan fasilitas',
  'Pengelolaan kendaraan operasional',
  'Pengadaan Perlengkapan dan Keselamatan Kerja',
  'Perbaikan Jaringan Air',
  'Perbaikan Jaringan Listrik',
  'Perbaikan Emplasemen',
  'Perbaikan Peralatan dan Mesin',
  'Perbaikan Internet dan Server',
  'Perbaikan Bangunan',
  'Perjalanan Dinas',
  'Layanan Konsumsi',
  'Penataan Lingkungan'
];

export default function PengadaanSparepart() {
  const { users, currentUser, settings, spareparts } = useAppContext();
  const [items, setItems] = useState<SparepartRequest[]>([]);

  // Main Page View Mode
  const [mainViewMode, setMainViewMode] = useState<'USULAN_RAB' | 'LAPORAN_PENGEMBALIAN'>('USULAN_RAB');

  const [activeTab, setActiveTab] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA'>('TEKNISI');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI'>('ALL');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  // Modal State for RAB Proposal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Modal State for Budget Refund / Realization Report
  const [isRefundModalOpen, setIsRefundModalOpen] = useState(false);
  const [refundItem, setRefundItem] = useState<SparepartRequest | null>(null);
  const [formRealisasiStatus, setFormRealisasiStatus] = useState<'DIKEMBALIKAN' | 'TIDAK_DIGUNAKAN' | 'NIHIL'>('DIKEMBALIKAN');
  const [formRealisasiBiaya, setFormRealisasiBiaya] = useState('');
  const [formKeteranganRefund, setFormKeteranganRefund] = useState('');
  const [formTanggalRefund, setFormTanggalRefund] = useState('');

  // Refund View Filters
  const [refundUnitFilter, setRefundUnitFilter] = useState<'ALL' | 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA'>('ALL');
  const [refundStatusFilter, setRefundStatusFilter] = useState<'ALL' | 'DIKEMBALIKAN' | 'TIDAK_DIGUNAKAN' | 'NIHIL' | 'BELUM_DILAPORKAN'>('ALL');

  // Form State
  const [formNamaBarang, setFormNamaBarang] = useState('');
  const [formKebutuhan, setFormKebutuhan] = useState('');
  const [formJumlah, setFormJumlah] = useState(1);
  const [formHarga, setFormHarga] = useState('');
  const [formUnit, setFormUnit] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA'>('TEKNISI');
  const [formDiajukanOleh, setFormDiajukanOleh] = useState('');
  const [formManualDiajukan, setFormManualDiajukan] = useState('');
  const [formAnggaranKegiatan, setFormAnggaranKegiatan] = useState('');
  const [formManualAnggaran, setFormManualAnggaran] = useState('');

  // Auto select active tab for the logged-in user based on their role
  useEffect(() => {
    if (currentUser) {
      const role = currentUser.role;
      if (role === 'KEAMANAN') {
        setActiveTab('KEAMANAN');
      } else if (role === 'KEBERSIHAN') {
        setActiveTab('KEBERSIHAN');
      } else if (role === 'LAYANAN') {
        setActiveTab('LAYANAN');
      } else if (role === 'PETUGAS_ASRAMA') {
        setActiveTab('ASRAMA');
      } else {
        setActiveTab('TEKNISI');
      }
    }
  }, [currentUser]);

  // Synchronize spareparts from global store Context
  useEffect(() => {
    if (spareparts && spareparts.length > 0) {
      setItems(spareparts);
    } else {
      const cached = localStorage.getItem('stiba_spareparts_v1');
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          if (parsed && parsed.length > 0) {
            setItems(parsed);
            return;
          }
        } catch (err) {
          console.warn("Error parsing local spareparts:", err);
        }
      }

      // Auto-seeds default spareparts if cloud collection and cache are totally empty
      if (navigator.onLine) {
        const initializedSeed = localStorage.getItem('stiba_spareparts_seeded_v1');
        if (!initializedSeed) {
          localStorage.setItem('stiba_spareparts_seeded_v1', 'true');
          console.log("Database has no spareparts, seed default spareparts...");
          DEFAULT_SPAREPARTS.forEach(async (sp) => {
            try {
              await setDoc(doc(db, 'spareparts', sp.id), sp);
            } catch (err) {
              console.warn("Failed seeding sparepart:", sp.id, err);
            }
          });
          setItems(DEFAULT_SPAREPARTS);
          localStorage.setItem('stiba_spareparts_v1', JSON.stringify(DEFAULT_SPAREPARTS));
        } else {
          setItems(DEFAULT_SPAREPARTS);
        }
      } else {
        setItems(DEFAULT_SPAREPARTS);
      }
    }
  }, [spareparts]);

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus pengajuan pengadaan ini?')) {
      const updatedItems = items.filter(item => item.id !== id);
      setItems(updatedItems);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
      window.dispatchEvent(new Event('storage'));

      try {
        await deleteDoc(doc(db, 'spareparts', id));
      } catch (err) {
        handleFirestoreError(err, OperationType.DELETE, `spareparts/${id}`);
      }
    }
  };

  const updateStatus = async (id: string, newStatus: 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI') => {
    const updatedItems = items.map(item => item.id === id ? { ...item, status: newStatus } : item);
    setItems(updatedItems);
    localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
    window.dispatchEvent(new Event('storage'));

    const itemToUpdate = items.find(item => item.id === id);
    if (itemToUpdate) {
      try {
        await setDoc(doc(db, 'spareparts', id), { ...itemToUpdate, status: newStatus });
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `spareparts/${id}`);
      }
    }
  };

  const handlePrintRAB = (item: SparepartRequest) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const parsePrice = (priceStr: string): number => {
      if (!priceStr) return 0;
      const cleaned = priceStr.replace(/[^0-9]/g, '');
      return parseInt(cleaned) || 0;
    };

    const formatRupiah = (num: number): string => {
      return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
    };

    const countTerbilang = (nominal: number): string => {
      const words = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
      let hasil = "";
      
      if (nominal < 0) {
        return "Minus " + countTerbilang(Math.abs(nominal));
      }
      
      if (nominal < 12) {
        hasil = " " + words[nominal];
      } else if (nominal < 20) {
        hasil = countTerbilang(nominal - 10) + " Belas";
      } else if (nominal < 100) {
        hasil = countTerbilang(Math.floor(nominal / 10)) + " Puluh" + countTerbilang(nominal % 10);
      } else if (nominal < 200) {
        hasil = " Seratus" + countTerbilang(nominal - 100);
      } else if (nominal < 1000) {
        hasil = countTerbilang(Math.floor(nominal / 100)) + " Ratus" + countTerbilang(nominal % 100);
      } else if (nominal < 2000) {
        hasil = " Seribu" + countTerbilang(nominal - 1000);
      } else if (nominal < 1000000) {
        hasil = countTerbilang(Math.floor(nominal / 1000)) + " Ribu" + countTerbilang(nominal % 1000);
      } else if (nominal < 1000000000) {
        hasil = countTerbilang(Math.floor(nominal / 1000000)) + " Juta" + countTerbilang(nominal % 1000000);
      } else {
        hasil = " " + nominal;
      }
      return hasil.trim();
    };

    const totalHarga = parsePrice(item.perkiraanHarga);
    const hargaSatuan = item.jumlah > 0 ? Math.round(totalHarga / item.jumlah) : totalHarga;
    const terbilangStr = totalHarga > 0 ? countTerbilang(totalHarga) + " Rupiah" : "Nol Rupiah";

    const getUnitLabel = (unit: string) => {
      switch(unit) {
        case 'TEKNISI': return 'TEKNISI (SARPRAS)';
        case 'KEAMANAN': return 'KEAMANAN (PROVOS)';
        case 'KEBERSIHAN': return 'KEBERSIHAN (CLEANING SERVICE)';
        case 'LAYANAN': return 'LAYANAN & BENDAHARA';
        case 'ASRAMA': return 'PENGELOLA ASRAMA';
        default: return unit;
      }
    };

    const pjName = settings?.pjUmumName || 'Fadlan dg. Limpo, S.E.';
    const pjNiy = settings?.pjUmumNiy || '2022091102';

    // Indonesian Month localization
    const getIndoDate = () => {
      const dateObj = new Date();
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      return dateObj.getDate() + " " + months[dateObj.getMonth()] + " " + dateObj.getFullYear();
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>RAB - ${item.id} - Bagian ${item.unit}</title>
        <style>
          body { 
            font-family: 'Times New Roman', serif; 
            padding: 40px; 
            color: black; 
            line-height: 1.5; 
            background: white; 
          }
          .container { 
            max-width: 800px; 
            margin: 0 auto; 
            border: 1px solid #ddd; 
            padding: 30px; 
            box-shadow: 0 4px 6px rgba(0,0,0,0.05);
          }
          .kop-container { 
            border-bottom: 3px double #000; 
            padding-bottom: 12px; 
            margin-bottom: 25px; 
            text-align: center; 
          }
          .kop-logo { 
            max-width: 100%; 
            max-height: 120px; 
            display: block; 
            margin: 0 auto; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 25px; 
          }
          .header h2 { 
            text-decoration: underline; 
            margin-bottom: 4px; 
            font-size: 14pt; 
            text-transform: uppercase; 
            font-weight: bold; 
          }
          .header p { 
            margin: 0; 
            font-size: 11pt; 
            font-family: 'Courier New', Courier, monospace; 
            font-weight: bold; 
          }
          .meta-info {
            width: 100%;
            margin-bottom: 25px;
            font-size: 11pt;
          }
          .meta-info td {
            padding: 4px 0;
            vertical-align: top;
          }
          .meta-info td:first-child {
            width: 180px;
            font-weight: bold;
          }
          .rab-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 15px; 
            margin-bottom: 20px; 
          }
          .rab-table th { 
            border: 1px solid black; 
            padding: 8px 10px; 
            background-color: #f5f5f5; 
            font-weight: bold; 
            text-align: center; 
            font-size: 10pt; 
          }
          .rab-table td { 
            border: 1px solid black; 
            padding: 8px 10px; 
            font-size: 10pt; 
            vertical-align: top; 
          }
          .terbilang-box {
            padding: 10px;
            border: 1px dashed #777;
            background-color: #fafafa;
            margin-top: 10px;
            font-size: 10pt;
            border-radius: 4px;
          }
          .signature-container { 
            display: flex; 
            justify-content: space-between; 
            margin-top: 50px; 
            page-break-inside: avoid; 
          }
          .signature-box { 
            text-align: center; 
            width: 45%; 
            font-size: 11pt; 
          }
          .signature-space { 
            height: 75px; 
          }
          .signature-name { 
            font-weight: bold; 
            text-decoration: underline; 
          }
          @media print {
            body { 
              padding: 0; 
            }
            .container { 
              border: none; 
              padding: 0; 
              box-shadow: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="kop-container">
            <img class="kop-logo" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          <div class="header">
            <h2>RENCANA ANGGARAN BELANJA (RAB) LOGISTIK</h2>
            <p>No Reff: RAB/SP-${item.id.replace('SP-', '')}/${format(new Date(item.tanggalPengajuan), 'yyyyMMdd')}</p>
          </div>

          <div>
            <p>Sehubungan dengan kebutuhan sarana dan prasarana penunjang operasional, diajukan rencana kebutuhan anggaran pengadaan suku cadang / peralatan logistik untuk disetujui:</p>
            
            <table class="meta-info">
              <tr><td>Bidang / Unit Pengaju</td><td>: ${getUnitLabel(item.unit)}</td></tr>
              <tr><td>Anggaran Kegiatan</td><td>: <strong style="color: #b45309;">${item.anggaranKegiatan || 'Anggaran Operasional Sarpras'}</strong></td></tr>
              <tr><td>Diusulkan Oleh (Petugas)</td><td>: <strong>${item.diajukanOleh}</strong></td></tr>
              <tr><td>Tanggal Usulan</td><td>: ${format(new Date(item.tanggalPengajuan), 'dd MMMM yyyy')}</td></tr>
              <tr><td>Status Persetujuan</td><td>: <span style="font-weight: bold; color: green; text-decoration: underline;">DISETUJUI / RESMI ACC PIMPINAN</span></td></tr>
            </table>

            <table class="rab-table">
              <thead>
                <tr>
                  <th style="width: 5%">No</th>
                  <th style="width: 40%">Nama Suku Cadang / Barang Kerja</th>
                  <th style="width: 25%">Keterangan / Keperluannya</th>
                  <th style="width: 10%">Qty</th>
                  <th style="width: 10%">Satuan (Est)</th>
                  <th style="width: 10%">Jumlah (Est)</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td style="text-align: center;">1</td>
                  <td style="font-weight: bold;">${item.namaBarang}</td>
                  <td>${item.kebutuhan}</td>
                  <td style="text-align: center; font-weight: bold;">${item.jumlah}</td>
                  <td style="text-align: right;">${formatRupiah(hargaSatuan)}</td>
                  <td style="text-align: right; font-weight: bold;">${formatRupiah(totalHarga)}</td>
                </tr>
                <tr style="background-color: #fafafa; font-weight: bold;">
                  <td colspan="5" style="text-align: right; font-size: 10pt; text-transform: uppercase;">Total Usulan Anggaran:</td>
                  <td style="text-align: right; text-decoration: underline;">${formatRupiah(totalHarga)}</td>
                </tr>
              </tbody>
            </table>

            <div class="terbilang-box">
              <strong>Terbilang:</strong> <em>"${terbilangStr}"</em>
            </div>
            
            <p style="font-size: 9.5pt; color: #555; margin-top: 15px; font-style: italic;">
              *Catatan: Estimasi biaya di atas dihitung berdasarkan harga pasar terkini dan diajukan untuk proses realisasi pembelian sesuai kebijakan logistik STIBA Makassar.
            </p>
          </div>

          <div class="signature-container">
            <div class="signature-box">
              <p>Makassar, ${getIndoDate()}</p>
              <p>Diajukan Oleh (Pemohon),</p>
              <div class="signature-space"></div>
              <p class="signature-name">${item.diajukanOleh}</p>
              <p>Petugas Lapangan Bagian ${item.unit}</p>
            </div>
            <div class="signature-box">
              <p>Disetujui Oleh,</p>
              <p>Kepala Bagian Umum</p>
              <div class="signature-space"></div>
              <p class="signature-name">${pjName}</p>
              <p>NIY. ${pjNiy}</p>
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const handlePrintMultipleRAB = (ids: string[]) => {
    const selectedItems = items.filter(item => ids.includes(item.id));
    if (selectedItems.length === 0) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const parsePrice = (priceStr: string): number => {
      if (!priceStr) return 0;
      const cleaned = priceStr.replace(/[^0-9]/g, '');
      return parseInt(cleaned) || 0;
    };

    const formatRupiah = (num: number): string => {
      return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
    };

    const countTerbilang = (nominal: number): string => {
      const words = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
      let hasil = "";
      
      if (nominal < 0) {
        return "Minus " + countTerbilang(Math.abs(nominal));
      }
      
      if (nominal < 12) {
        hasil = " " + words[nominal];
      } else if (nominal < 20) {
        hasil = countTerbilang(nominal - 10) + " Belas";
      } else if (nominal < 100) {
        hasil = countTerbilang(Math.floor(nominal / 10)) + " Puluh" + countTerbilang(nominal % 10);
      } else if (nominal < 200) {
        hasil = " Seratus" + countTerbilang(nominal - 100);
      } else if (nominal < 1000) {
        hasil = countTerbilang(Math.floor(nominal / 100)) + " Ratus" + countTerbilang(nominal % 100);
      } else if (nominal < 2000) {
        hasil = " Seribu" + countTerbilang(nominal - 1000);
      } else if (nominal < 1000000) {
        hasil = countTerbilang(Math.floor(nominal / 1000)) + " Ribu" + countTerbilang(nominal % 1000);
      } else if (nominal < 1000000000) {
        hasil = countTerbilang(Math.floor(nominal / 1000000)) + " Juta" + countTerbilang(nominal % 1000000);
      } else {
        hasil = " " + nominal;
      }
      return hasil.trim();
    };

    let totalKeseluruhan = 0;
    const tableRowsHtml = selectedItems.map((item, index) => {
      const itemTotal = parsePrice(item.perkiraanHarga);
      const isSingleQty = item.jumlah === 0 || !item.jumlah;
      const qtyVal = isSingleQty ? 1 : item.jumlah;
      const itemHargaSatuan = Math.round(itemTotal / qtyVal);
      totalKeseluruhan += itemTotal;

      return `
        <tr>
          <td style="text-align: center;">${index + 1}</td>
          <td style="font-mono text-xs">${item.id}</td>
          <td style="font-weight: bold;">${item.namaBarang}</td>
          <td>${item.kebutuhan}</td>
          <td><span style="font-size: 8pt; background: #fffbe6; border: 1px solid #fde68a; padding: 2px 5px; border-radius: 4px; font-weight: bold; color: #92400e;">${item.anggaranKegiatan || 'Anggaran Operasional Sarpras'}</span></td>
          <td style="font-weight: 600; color: #1e293b;">${item.diajukanOleh || '-'}</td>
          <td style="text-align: center; font-weight: bold;">${item.jumlah}</td>
          <td style="text-align: right;">${formatRupiah(itemHargaSatuan)}</td>
          <td style="text-align: right; font-weight: bold;">${formatRupiah(itemTotal)}</td>
        </tr>
      `;
    }).join('');

    const uniquePengaju = Array.from(new Set(selectedItems.map(i => i.diajukanOleh).filter(Boolean)));
    const pemohonLabel = uniquePengaju.length > 0 ? uniquePengaju.join(', ') : 'Bagian Umum / Petugas';

    const terbilangStr = totalKeseluruhan > 0 ? countTerbilang(totalKeseluruhan) + " Rupiah" : "Nol Rupiah";

    const getUnitLabel = (unit: string) => {
      switch(unit) {
        case 'TEKNISI': return 'TEKNISI (SARPRAS)';
        case 'KEAMANAN': return 'KEAMANAN (PROVOS)';
        case 'KEBERSIHAN': return 'KEBERSIHAN (CLEANING SERVICE)';
        case 'LAYANAN': return 'LAYANAN & BENDAHARA';
        case 'ASRAMA': return 'PENGELOLA ASRAMA';
        default: return unit;
      }
    };

    const pjName = settings?.pjUmumName || 'Fadlan dg. Limpo, S.E.';
    const pjNiy = settings?.pjUmumNiy || '2022091102';

    const getIndoDate = () => {
      const dateObj = new Date();
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      return dateObj.getDate() + " " + months[dateObj.getMonth()] + " " + dateObj.getFullYear();
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>RAB Gabungan - Bagian ${selectedItems[0]?.unit}</title>
        <style>
          body { 
            font-family: 'Times New Roman', serif; 
            padding: 40px; 
            color: black; 
            line-height: 1.5; 
            background: white; 
          }
          .container { 
            max-width: 880px; 
            margin: 0 auto; 
            border: 1px solid #ddd; 
            padding: 30px; 
            box-shadow: 0 4px 6px rgba(0,0,0,0.05);
          }
          .kop-container { 
            border-bottom: 3px double #000; 
            padding-bottom: 12px; 
            margin-bottom: 25px; 
            text-align: center; 
          }
          .kop-logo { 
            max-width: 100%; 
            max-height: 120px; 
            display: block; 
            margin: 0 auto; 
          }
          .header { 
            text-align: center; 
            margin-bottom: 25px; 
          }
          .header h2 { 
            text-decoration: underline; 
            margin-bottom: 4px; 
            font-size: 14pt; 
            text-transform: uppercase; 
            font-weight: bold; 
          }
          .header p { 
            margin: 0; 
            font-size: 11pt; 
            font-family: 'Courier New', Courier, monospace; 
            font-weight: bold; 
          }
          .meta-info {
            width: 100%;
            margin-bottom: 25px;
            font-size: 11pt;
          }
          .meta-info td {
            padding: 4px 0;
            vertical-align: top;
          }
          .meta-info td:first-child {
            width: 180px;
            font-weight: bold;
          }
          .rab-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 15px; 
            margin-bottom: 20px; 
          }
          .rab-table th { 
            border: 1px solid black; 
            padding: 8px 10px; 
            background-color: #f5f5f5; 
            font-weight: bold; 
            text-align: center; 
            font-size: 10pt; 
          }
          .rab-table td { 
            border: 1px solid black; 
            padding: 8px 10px; 
            font-size: 10pt; 
            vertical-align: top; 
          }
          .terbilang-box {
            padding: 10px;
            border: 1px dashed #777;
            background-color: #fafafa;
            margin-top: 10px;
            font-size: 10pt;
            border-radius: 4px;
          }
          .signature-container { 
            display: flex; 
            justify-content: space-between; 
            margin-top: 50px; 
            page-break-inside: avoid; 
          }
          .signature-box { 
            text-align: center; 
            width: 45%; 
            font-size: 11pt; 
          }
          .signature-space { 
            height: 75px; 
          }
          .signature-name { 
            font-weight: bold; 
            text-decoration: underline; 
          }
          @media print {
            body { 
              padding: 0; 
            }
            .container { 
              border: none; 
              padding: 0; 
              box-shadow: none;
            }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="kop-container">
            <img class="kop-logo" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          <div class="header">
            <h2>REKAPITULASI RENCANA ANGGARAN BELANJA (RAB) GABUNGAN</h2>
            <p>Tanggal Cetak: ${getIndoDate()}</p>
          </div>

          <div>
            <p>Sehubungan dengan kebutuhan sarana dan prasarana logistik penunjang operasional, diajukan rencana kebutuhan anggaran pengadaan suku cadang / peralatan logistik gabungan sebagai berikut:</p>
            
            <table class="meta-info">
              <tr><td>Bidang / Unit Pengaju</td><td>: ${getUnitLabel(selectedItems[0]?.unit || '')}</td></tr>
              <tr><td>Jumlah Pengajuan RAB</td><td>: <strong>${selectedItems.length} Pengajuan</strong></td></tr>
              <tr><td>Status Persetujuan</td><td>: <span style="font-weight: bold; color: green; text-decoration: underline;">DISETUJUI / RESMI ACC PIMPINAN</span></td></tr>
            </table>

            <table class="rab-table">
              <thead>
                <tr>
                  <th style="width: 4%">No</th>
                  <th style="width: 11%">Ref ID</th>
                  <th style="width: 21%">Nama Suku Cadang / Barang</th>
                  <th style="width: 16%">Keterangan / Keperluan</th>
                  <th style="width: 15%">Anggaran Kegiatan</th>
                  <th style="width: 13%">Diajukan Oleh</th>
                  <th style="width: 4%">Qty</th>
                  <th style="width: 8%">Satuan (Est)</th>
                  <th style="width: 8%">Jumlah (Est)</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
                <tr style="background-color: #fafafa; font-weight: bold;">
                  <td colspan="8" style="text-align: right; font-size: 10pt; text-transform: uppercase;">Total Gabungan Anggaran:</td>
                  <td style="text-align: right; text-decoration: underline;">${formatRupiah(totalKeseluruhan)}</td>
                </tr>
              </tbody>
            </table>

            <div class="terbilang-box">
              <strong>Terbilang:</strong> <em>"${terbilangStr}"</em>
            </div>
            
            <p style="font-size: 9.5pt; color: #555; margin-top: 15px; font-style: italic;">
              *Catatan: Estimasi biaya di atas dihitung berdasarkan harga pasar terkini dan diajukan untuk proses realisasi pembelian sesuai kebijakan logistik STIBA Makassar.
            </p>
          </div>

          <div class="signature-container">
            <div class="signature-box">
              <p>Makassar, ${getIndoDate()}</p>
              <p>Diajukan Oleh (Pemohon),</p>
              <div class="signature-space"></div>
              <p class="signature-name">${pemohonLabel}</p>
              <p>Petugas Unit ${selectedItems[0]?.unit || ''}</p>
            </div>
            <div class="signature-box">
              <p>Disetujui Oleh,</p>
              <p>Kepala Bagian Umum</p>
              <div class="signature-space"></div>
              <p class="signature-name">${pjName}</p>
              <p>NIY. ${pjNiy}</p>
            </div>
          </div>
        </div>

        <script>
          window.onload = function() {
            window.print();
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const openRefundModal = (item: SparepartRequest) => {
    setRefundItem(item);
    const initialStatus = item.statusPengembalian === 'TIDAK_DIGUNAKAN' 
      ? 'TIDAK_DIGUNAKAN' 
      : (item.statusPengembalian === 'NIHIL' ? 'NIHIL' : 'DIKEMBALIKAN');
    setFormRealisasiStatus(initialStatus);
    setFormRealisasiBiaya(item.realisasiBiaya ? item.realisasiBiaya.replace(/[^0-9]/g, '') : '');
    setFormKeteranganRefund(item.keteranganPengembalian || '');
    setFormTanggalRefund(item.tanggalLaporanPengembalian || format(new Date(), 'yyyy-MM-dd'));
    setIsRefundModalOpen(true);
  };

  const handleSaveRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundItem) return;

    const parsePriceLocal = (priceStr?: string): number => {
      if (!priceStr) return 0;
      const cleaned = priceStr.replace(/[^0-9]/g, '');
      return parseInt(cleaned) || 0;
    };

    const formatRupiahLocal = (num: number): string => {
      return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
    };

    const rabNum = parsePriceLocal(refundItem.perkiraanHarga);
    let realisasiNum = 0;

    if (formRealisasiStatus === 'TIDAK_DIGUNAKAN') {
      realisasiNum = 0;
    } else if (formRealisasiStatus === 'NIHIL') {
      realisasiNum = rabNum;
    } else {
      realisasiNum = parseInt(formRealisasiBiaya.replace(/[^0-9]/g, '')) || 0;
    }

    const sisaNum = Math.max(0, rabNum - realisasiNum);
    const formattedRealisasi = formRealisasiStatus === 'TIDAK_DIGUNAKAN' ? 'Rp 0' : formatRupiahLocal(realisasiNum);
    const formattedSisa = formatRupiahLocal(sisaNum);

    const updatedItem: SparepartRequest = {
      ...refundItem,
      realisasiBiaya: formattedRealisasi,
      jumlahPengembalian: formattedSisa,
      statusPengembalian: formRealisasiStatus === 'TIDAK_DIGUNAKAN' ? 'TIDAK_DIGUNAKAN' : (sisaNum > 0 ? 'DIKEMBALIKAN' : 'NIHIL'),
      keteranganPengembalian: formKeteranganRefund.trim() || (formRealisasiStatus === 'TIDAK_DIGUNAKAN' ? 'Pengadaan tidak digunakan / dibatalkan. 100% dana RAB dikembalikan ke Bendahara.' : 'Realisasi penggunaan alokasi RAB sparepart.'),
      tanggalLaporanPengembalian: formTanggalRefund || format(new Date(), 'yyyy-MM-dd')
    };

    const updatedItems = items.map(i => i.id === refundItem.id ? updatedItem : i);
    setItems(updatedItems);
    localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
    window.dispatchEvent(new Event('storage'));

    try {
      await setDoc(doc(db, 'spareparts', refundItem.id), updatedItem);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `spareparts/${refundItem.id}`);
    }

    setIsRefundModalOpen(false);
    setRefundItem(null);
  };

  const handlePrintLaporanPengembalian = (item: SparepartRequest) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const parsePriceLocal = (priceStr?: string): number => {
      if (!priceStr) return 0;
      const cleaned = priceStr.replace(/[^0-9]/g, '');
      return parseInt(cleaned) || 0;
    };

    const formatRupiahLocal = (num: number): string => {
      return 'Rp ' + new Intl.NumberFormat('id-ID').format(num);
    };

    const countTerbilangLocal = (nominal: number): string => {
      const words = ["", "Satu", "Dua", "Tiga", "Empat", "Lima", "Enam", "Tujuh", "Delapan", "Sembilan", "Sepuluh", "Sebelas"];
      let hasil = "";
      if (nominal < 0) return "Minus " + countTerbilangLocal(Math.abs(nominal));
      if (nominal < 12) hasil = " " + words[nominal];
      else if (nominal < 20) hasil = countTerbilangLocal(nominal - 10) + " Belas";
      else if (nominal < 100) hasil = countTerbilangLocal(Math.floor(nominal / 10)) + " Puluh" + countTerbilangLocal(nominal % 10);
      else if (nominal < 200) hasil = " Seratus" + countTerbilangLocal(nominal - 100);
      else if (nominal < 1000) hasil = countTerbilangLocal(Math.floor(nominal / 100)) + " Ratus" + countTerbilangLocal(nominal % 100);
      else if (nominal < 2000) hasil = " Seribu" + countTerbilangLocal(nominal - 1000);
      else if (nominal < 1000000) hasil = countTerbilangLocal(Math.floor(nominal / 1000)) + " Ribu" + countTerbilangLocal(nominal % 1000);
      else if (nominal < 1000000000) hasil = countTerbilangLocal(Math.floor(nominal / 1000000)) + " Juta" + countTerbilangLocal(nominal % 1000000);
      else hasil = " " + nominal;
      return hasil.trim();
    };

    const rabNum = parsePriceLocal(item.perkiraanHarga);
    const realisasiNum = item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? 0 : parsePriceLocal(item.realisasiBiaya || '');
    const sisaNum = item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? rabNum : Math.max(0, rabNum - realisasiNum);

    const terbilangStr = sisaNum > 0 ? countTerbilangLocal(sisaNum) + " Rupiah" : "Nol Rupiah (Nihil)";

    const pjName = settings?.pjUmumName || 'Fadlan dg. Limpo, S.E.';
    const pjNiy = settings?.pjUmumNiy || '2022091102';

    const getIndoDate = () => {
      const dateObj = new Date();
      const months = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
      return dateObj.getDate() + " " + months[dateObj.getMonth()] + " " + dateObj.getFullYear();
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Laporan Pengembalian Sisa Anggaran - ${item.id}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 40px; color: black; line-height: 1.5; background: white; }
          .kop-surat { text-align: center; border-bottom: 3px double #000; padding-bottom: 12px; margin-bottom: 20px; }
          .kop-surat h2 { margin: 0; font-size: 16pt; text-transform: uppercase; letter-spacing: 1px; }
          .kop-surat h3 { margin: 2px 0; font-size: 13pt; text-transform: uppercase; font-weight: normal; }
          .kop-surat p { margin: 0; font-size: 9pt; font-style: italic; color: #333; }
          .judul-dokumen { text-align: center; margin: 20px 0 25px 0; }
          .judul-dokumen h4 { margin: 0; font-size: 13pt; text-decoration: underline; text-transform: uppercase; font-weight: bold; }
          .judul-dokumen p { margin: 3px 0 0 0; font-size: 10pt; color: #444; }
          .meta-info { width: 100%; border-collapse: collapse; margin-bottom: 20px; font-size: 10pt; }
          .meta-info td { padding: 4px 6px; vertical-align: top; }
          .meta-info td:first-child { width: 230px; font-weight: bold; }
          .financial-box { border: 2px solid #000; padding: 15px; margin: 20px 0; background: #fafafa; border-radius: 6px; }
          .financial-row { display: flex; justify-content: space-between; font-size: 11pt; margin-bottom: 8px; border-bottom: 1px dashed #ccc; padding-bottom: 5px; }
          .financial-row.highlight { font-weight: bold; font-size: 13pt; border-bottom: 2px solid #000; color: #b45309; margin-top: 10px; }
          .terbilang-box { background: #fef3c7; border: 1px solid #f59e0b; padding: 10px 15px; margin-top: 15px; border-radius: 4px; font-size: 10pt; }
          .signature-container { display: flex; justify-content: space-between; margin-top: 50px; page-break-inside: avoid; }
          .signature-box { text-align: center; width: 30%; font-size: 10pt; }
          .signature-space { height: 75px; }
          .signature-name { font-weight: bold; text-decoration: underline; }
          @media print { body { padding: 0; } }
        </style>
      </head>
      <body>
        <div class="kop-surat">
          <h2>SEKOLAH TINGGI ILMU ISLAM DAN BAHASA ARAB (STIBA)</h2>
          <h3>BAGIAN UMUM &amp; LOGISTIK - BENDAHARA PENGELOLA SARPRAS</h3>
          <p>Jl. Manggala Mulia No. 1, Manggala, Kec. Manggala, Kota Makassar, Sulawesi Selatan 90234</p>
        </div>

        <div class="judul-dokumen">
          <h4>BERITA ACARA PENGEMBALIAN SISA ANGGARAN (SILPA) SPAREPART</h4>
          <p>Nomor Laporan: BAP-REFUND/${item.id}/${format(new Date(), 'yyyyMM')}</p>
        </div>

        <table class="meta-info">
          <tr><td>ID Referensi RAB</td><td>: <strong>${item.id}</strong></td></tr>
          <tr><td>Nama Barang / Sparepart</td><td>: <strong>${item.namaBarang}</strong> (${item.jumlah} Unit)</td></tr>
          <tr><td>Unit Pengaju</td><td>: ${item.unit}</td></tr>
          <tr><td>Anggaran Kegiatan / Sumber Dana</td><td>: <span style="background: #fffbe6; padding: 2px 6px; border: 1px solid #fde68a; font-weight: bold;">${item.anggaranKegiatan || 'Anggaran Operasional Sarpras'}</span></td></tr>
          <tr><td>Petugas Lapangan / Pemohon</td><td>: ${item.diajukanOleh}</td></tr>
          <tr><td>Tanggal Pengajuan RAB</td><td>: ${format(new Date(item.tanggalPengajuan), 'dd MMMM yyyy')}</td></tr>
          <tr><td>Tanggal Pelaporan Refund</td><td>: ${item.tanggalLaporanPengembalian ? format(new Date(item.tanggalLaporanPengembalian), 'dd MMMM yyyy') : getIndoDate()}</td></tr>
          <tr><td>Status Realisasi / Refund</td><td>: <strong>${item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? 'PENGADAAN DIBATALKAN / 100% REFUND' : (sisaNum > 0 ? 'SISA ANGGARAN DIKEMBALIKAN' : 'NIHIL (REALISASI PAS)')}</strong></td></tr>
        </table>

        <div class="financial-box">
          <div class="financial-row">
            <span>1. Alokasi Dana RAB Disetujui Pimpinan:</span>
            <strong>${formatRupiahLocal(rabNum)}</strong>
          </div>
          <div class="financial-row">
            <span>2. Realisasi Biaya Belanja Aktual (Kuitansi):</span>
            <strong>${formatRupiahLocal(realisasiNum)}</strong>
          </div>
          <div class="financial-row highlight">
            <span>TOTAL DANA DIKEMBALIKAN KE KAS BENDAHARA:</span>
            <span>${formatRupiahLocal(sisaNum)}</span>
          </div>
        </div>

        <div class="terbilang-box">
          <strong>Terbilang Dana Dikembalikan:</strong> <em>"${terbilangStr}"</em>
        </div>

        <div style="margin-top: 20px; font-size: 10pt;">
          <strong>Keterangan / Alasan Pengembalian:</strong>
          <p style="margin: 5px 0; padding: 10px; background: #f4f4f5; border-left: 4px solid #6366f1; font-style: italic;">
            "${item.keteranganPengembalian || 'Pencatatan sisa alokasi anggaran pengadaan sparepart.'}"
          </p>
        </div>

        <div class="signature-container">
          <div class="signature-box">
            <p>Petugas Pelaksana,</p>
            <div class="signature-space"></div>
            <p class="signature-name">${item.diajukanOleh}</p>
            <p>Staf Lapangan ${item.unit}</p>
          </div>

          <div class="signature-box">
            <p>Diterima Oleh Bendahara,</p>
            <div class="signature-space"></div>
            <p class="signature-name">Kasir / Bendahara Sarpras</p>
            <p>Bagian Keuangan STIBA</p>
          </div>

          <div class="signature-box">
            <p>Mengetahui,</p>
            <p>Kepala Bagian Umum</p>
            <div class="signature-space"></div>
            <p class="signature-name">${pjName}</p>
            <p>NIY. ${pjNiy}</p>
          </div>
        </div>

        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormNamaBarang('');
    setFormKebutuhan('');
    setFormJumlah(1);
    setFormHarga('');
    setFormUnit(activeTab);
    setFormDiajukanOleh('');
    setFormManualDiajukan('');
    setFormAnggaranKegiatan(ANGGARAN_PRESETS[0]);
    setFormManualAnggaran('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: SparepartRequest) => {
    setEditingId(item.id);
    setFormNamaBarang(item.namaBarang);
    setFormKebutuhan(item.kebutuhan);
    setFormJumlah(item.jumlah);
    setFormHarga(item.perkiraanHarga);
    setFormUnit(item.unit);

    const isKnownStaff = sortedStaffForUnit(item.unit).some(s => s.name === item.diajukanOleh);
    if (isKnownStaff) {
      setFormDiajukanOleh(item.diajukanOleh);
      setFormManualDiajukan('');
    } else {
      setFormDiajukanOleh('MANUAL');
      setFormManualDiajukan(item.diajukanOleh);
    }

    const currAnggaran = item.anggaranKegiatan || '';
    if (ANGGARAN_PRESETS.includes(currAnggaran)) {
      setFormAnggaranKegiatan(currAnggaran);
      setFormManualAnggaran('');
    } else if (currAnggaran) {
      setFormAnggaranKegiatan('MANUAL');
      setFormManualAnggaran(currAnggaran);
    } else {
      setFormAnggaranKegiatan(ANGGARAN_PRESETS[0]);
      setFormManualAnggaran('');
    }

    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNamaBarang.trim() || !formKebutuhan.trim() || formJumlah < 1) {
      alert('Mohon lengkapi seluruh kolom wajib.');
      return;
    }

    const finalDiajukan = formDiajukanOleh === 'MANUAL' ? formManualDiajukan.trim() : formDiajukanOleh;
    if (!finalDiajukan) {
      alert('Mohon tentukan nama pemohon / staf yang mengajukan.');
      return;
    }

    const finalAnggaran = formAnggaranKegiatan === 'MANUAL' 
      ? formManualAnggaran.trim() 
      : formAnggaranKegiatan.trim();

    let formattedHarga = formHarga.trim();
    if (formattedHarga && !formattedHarga.toLowerCase().startsWith('rp')) {
      formattedHarga = 'Rp ' + formattedHarga;
    } else if (!formattedHarga) {
      formattedHarga = 'Rp - (Belum Diinput)';
    }

    if (editingId) {
      // Edit
      const origItem = items.find(item => item.id === editingId);
      if (!origItem) return;

      const updatedItem: SparepartRequest = {
        ...origItem,
        namaBarang: formNamaBarang.trim(),
        kebutuhan: formKebutuhan.trim(),
        jumlah: formJumlah,
        perkiraanHarga: formattedHarga,
        unit: formUnit,
        diajukanOleh: finalDiajukan,
        anggaranKegiatan: finalAnggaran || 'Anggaran Operasional Sarpras'
      };

      const updatedItems = items.map(item => item.id === editingId ? updatedItem : item);
      setItems(updatedItems);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
      window.dispatchEvent(new Event('storage'));

      try {
        await setDoc(doc(db, 'spareparts', editingId), updatedItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `spareparts/${editingId}`);
      }
    } else {
      // Add
      const newId = generateUniqueId('SP');
      const newItem: SparepartRequest = {
        id: newId,
        namaBarang: formNamaBarang.trim(),
        kebutuhan: formKebutuhan.trim(),
        jumlah: formJumlah,
        perkiraanHarga: formattedHarga,
        status: 'MENUNGGU ACC',
        tanggalPengajuan: format(new Date(), 'yyyy-MM-dd'),
        unit: formUnit,
        diajukanOleh: finalDiajukan,
        anggaranKegiatan: finalAnggaran || 'Anggaran Operasional Sarpras'
      };

      const updatedItems = [newItem, ...items];
      setItems(updatedItems);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
      window.dispatchEvent(new Event('storage'));

      try {
        await setDoc(doc(db, 'spareparts', newId), newItem);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `spareparts/${newId}`);
      }
    }

    setIsModalOpen(false);
  };

  const sortedStaffForUnit = (unit: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA') => {
    if (!users) return [];
    if (unit === 'TEKNISI') {
      return users.filter(u => u.role === 'TEKNISI_KANTOR' || u.role === 'PJ_TEKNISI');
    }
    if (unit === 'ASRAMA') {
      return users.filter(u => u.role === 'PETUGAS_ASRAMA');
    }
    return users.filter(u => u.role === unit);
  };

  const isAdmin = currentUser?.role === 'ADMIN';
  const isPjTeknisi = currentUser?.role === 'PJ_TEKNISI';
  const isPimpinan = currentUser?.role === 'PIMPINAN';
  const canApprove = isAdmin || isPjTeknisi || isPimpinan;

  const filteredItems = items.filter(item => {
    const matchesTab = item.unit === activeTab;
    const matchesSearch = item.namaBarang.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.kebutuhan.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.diajukanOleh.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.anggaranKegiatan && item.anggaranKegiatan.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    return matchesTab && matchesSearch && matchesStatus;
  });

  // Tab stats
  const activeTabItems = items.filter(i => i.unit === activeTab);
  const totalCount = activeTabItems.length;
  const pendingCount = activeTabItems.filter(i => i.status === 'MENUNGGU ACC').length;
  const approvedCount = activeTabItems.filter(i => i.status === 'DISETUJUI').length;
  const completedCount = activeTabItems.filter(i => i.status === 'SELESAI').length;

  // Laporan Refund Stats
  const reportedRefundItems = items.filter(i => i.statusPengembalian && i.statusPengembalian !== 'BELUM_DILAPORKAN');

  let totalApprovedRabNum = 0;
  let totalRealisasiBelanjaNum = 0;
  let totalSisaPengembalianNum = 0;
  let totalUnusedCount = 0;

  items.forEach(item => {
    if (item.status === 'DISETUJUI' || item.status === 'SELESAI') {
      const rabNum = parsePrice(item.perkiraanHarga);
      totalApprovedRabNum += rabNum;

      if (item.statusPengembalian === 'TIDAK_DIGUNAKAN') {
        totalSisaPengembalianNum += rabNum;
        totalUnusedCount += 1;
      } else if (item.realisasiBiaya) {
        const realisasiNum = parsePrice(item.realisasiBiaya);
        totalRealisasiBelanjaNum += realisasiNum;
        const sisa = Math.max(0, rabNum - realisasiNum);
        totalSisaPengembalianNum += sisa;
      }
    }
  });

  const filteredRefundItems = items.filter(item => {
    const isApprovedOrCompleted = item.status === 'DISETUJUI' || item.status === 'SELESAI';
    if (!isApprovedOrCompleted) return false;

    const matchesUnit = refundUnitFilter === 'ALL' || item.unit === refundUnitFilter;
    const matchesStatus = refundStatusFilter === 'ALL' || 
      (refundStatusFilter === 'BELUM_DILAPORKAN' ? (!item.statusPengembalian || item.statusPengembalian === 'BELUM_DILAPORKAN') : item.statusPengembalian === refundStatusFilter);
    const matchesSearch = item.namaBarang.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.kebutuhan.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.diajukanOleh.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          (item.anggaranKegiatan && item.anggaranKegiatan.toLowerCase().includes(searchTerm.toLowerCase()));

    return matchesUnit && matchesStatus && matchesSearch;
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Page Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2.5">
            <ShoppingCart className="w-7 h-7 text-indigo-600" />
            Pengadaan Sparepart &amp; Alat
          </h1>
          <p className="text-neutral-500 mt-1">Kelola permohonan logistik suku cadang, alokasi RAB, dan pertanggungjawaban sisa anggaran.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {selectedItemIds.length > 0 && mainViewMode === 'USULAN_RAB' && (
            <button
              onClick={() => handlePrintMultipleRAB(selectedItemIds)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold rounded-xl hover:from-violet-700 hover:to-indigo-700 transition-all shadow-md shadow-indigo-100 cursor-pointer active:scale-95 animate-in slide-in-from-right duration-200"
              title="Cetak Gabungan semua proposal yang dipilih"
            >
              <FileText className="w-4 h-4" />
              <span>Cetak Gabungan ({selectedItemIds.length} Terpilih)</span>
            </button>
          )}

          {mainViewMode === 'LAPORAN_PENGEMBALIAN' ? (
            <button
              onClick={() => {
                const target = items.find(i => (i.status === 'DISETUJUI' || i.status === 'SELESAI') && !i.statusPengembalian) || items.find(i => i.status === 'DISETUJUI' || i.status === 'SELESAI');
                if (target) {
                  openRefundModal(target);
                } else {
                  alert('Belum ada pengadaan sparepart yang disetujui untuk dilaporkan realisasinya.');
                }
              }}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-amber-600 text-white text-xs font-bold rounded-xl hover:bg-amber-700 transition-all shadow-md shadow-amber-100 cursor-pointer active:scale-95"
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>+ Laporkan Realisasi &amp; Refund RAB</span>
            </button>
          ) : (
            <button
              onClick={openAddModal}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 cursor-pointer self-start sm:self-auto active:scale-95"
            >
              <Plus className="w-4 h-4" />
              <span>Ajukan Pengadaan Baru</span>
            </button>
          )}
        </div>
      </div>

      {/* Main Mode Navigation Bar */}
      <div className="flex flex-col sm:flex-row items-center gap-2 p-1.5 bg-neutral-900 rounded-2xl shadow-sm text-white">
        <button
          onClick={() => setMainViewMode('USULAN_RAB')}
          className={`w-full sm:w-auto flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer ${
            mainViewMode === 'USULAN_RAB'
              ? 'bg-indigo-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Pengajuan &amp; RAB Sparepart</span>
        </button>

        <button
          onClick={() => setMainViewMode('LAPORAN_PENGEMBALIAN')}
          className={`w-full sm:w-auto flex-1 flex items-center justify-center gap-2.5 py-3 px-4 rounded-xl text-xs font-bold transition-all cursor-pointer relative ${
            mainViewMode === 'LAPORAN_PENGEMBALIAN'
              ? 'bg-amber-600 text-white shadow-md'
              : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <ArrowLeftRight className="w-4 h-4" />
          <span>Laporan Pengembalian Anggaran (Sisa / Unused RAB)</span>
          {reportedRefundItems.length > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] bg-amber-400 text-amber-950 font-black">
              {reportedRefundItems.length} Laporan
            </span>
          )}
        </button>
      </div>

      {/* VIEW 1: USULAN RAB */}
      {mainViewMode === 'USULAN_RAB' && (
        <>
          {/* Unit Filter Tabs */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 p-1.5 bg-neutral-100 rounded-xl border border-neutral-200">
            <button
              onClick={() => { setActiveTab('TEKNISI'); setStatusFilter('ALL'); setSelectedItemIds([]); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'TEKNISI' 
                  ? 'bg-white text-indigo-700 shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
              }`}
            >
              <Wrench className={`w-3.5 h-3.5 ${activeTab === 'TEKNISI' ? 'text-indigo-600' : ''}`} />
              <span>TEKNISI</span>
            </button>
            <button
              onClick={() => { setActiveTab('KEAMANAN'); setStatusFilter('ALL'); setSelectedItemIds([]); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'KEAMANAN' 
                  ? 'bg-white text-blue-700 shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
              }`}
            >
              <Shield className={`w-3.5 h-3.5 ${activeTab === 'KEAMANAN' ? 'text-blue-600' : ''}`} />
              <span>KEAMANAN</span>
            </button>
            <button
              onClick={() => { setActiveTab('KEBERSIHAN'); setStatusFilter('ALL'); setSelectedItemIds([]); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'KEBERSIHAN' 
                  ? 'bg-white text-emerald-700 shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
              }`}
            >
              <BroomIcon className={`w-3.5 h-3.5 ${activeTab === 'KEBERSIHAN' ? 'text-emerald-600' : ''}`} />
              <span>KEBERSIHAN</span>
            </button>
            <button
              onClick={() => { setActiveTab('LAYANAN'); setStatusFilter('ALL'); setSelectedItemIds([]); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'LAYANAN' 
                  ? 'bg-white text-pink-700 shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
              }`}
            >
              <HeartHandshake className={`w-3.5 h-3.5 ${activeTab === 'LAYANAN' ? 'text-pink-600' : ''}`} />
              <span>LAYANAN</span>
            </button>
            <button
              onClick={() => { setActiveTab('ASRAMA'); setStatusFilter('ALL'); setSelectedItemIds([]); }}
              className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'ASRAMA' 
                  ? 'bg-white text-violet-700 shadow-sm' 
                  : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
              }`}
            >
              <Home className={`w-3.5 h-3.5 ${activeTab === 'ASRAMA' ? 'text-violet-600' : ''}`} />
              <span>ASRAMA</span>
            </button>
          </div>

          {/* Stats row */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm">
              <span className="text-[10px] font-bold text-neutral-400 uppercase block tracking-wider">TOTAL PENGAJUAN</span>
              <p className="text-xl font-black text-neutral-950 mt-1">{totalCount} Item</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm border-l-4 border-l-amber-500">
              <span className="text-[10px] font-bold text-neutral-400 uppercase block tracking-wider">MENUNGGU ACC</span>
              <p className="text-xl font-black text-amber-600 mt-1">{pendingCount} Item</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm border-l-4 border-l-blue-500">
              <span className="text-[10px] font-bold text-neutral-400 uppercase block tracking-wider">DISETUJUI (PROSES)</span>
              <p className="text-xl font-black text-blue-600 mt-1">{approvedCount} Item</p>
            </div>
            <div className="bg-white p-4 rounded-xl border border-neutral-200 shadow-sm border-l-4 border-l-emerald-500">
              <span className="text-[10px] font-bold text-neutral-400 uppercase block tracking-wider">TERALOKASI / SELESAI</span>
              <p className="text-xl font-black text-emerald-600 mt-1">{completedCount} Item</p>
            </div>
          </div>

          {/* Requisitions List */}
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
            <div className="p-4 border-b border-neutral-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-neutral-50/40">
              <div className="relative flex-1 max-w-sm">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input 
                  type="text" 
                  placeholder="Cari sparepart, kegunaan, atau nama pemohon..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none text-xs"
                />
              </div>

              <div className="flex items-center gap-1.5 p-1 bg-neutral-100 rounded-lg border border-neutral-200">
                <button 
                  onClick={() => setStatusFilter('ALL')}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'ALL' ? 'bg-white text-neutral-800 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
                >
                  Semua
                </button>
                <button 
                  onClick={() => setStatusFilter('MENUNGGU ACC')}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'MENUNGGU ACC' ? 'bg-amber-500 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
                >
                  Menunggu ACC
                </button>
                <button 
                  onClick={() => setStatusFilter('DISETUJUI')}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'DISETUJUI' ? 'bg-blue-500 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
                >
                  Disetujui
                </button>
                <button 
                  onClick={() => setStatusFilter('SELESAI')}
                  className={`px-3 py-1.5 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'SELESAI' ? 'bg-emerald-600 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
                >
                  Selesai
                </button>
              </div>
            </div>

            {/* Table representation */}
            <div className="overflow-x-auto">
              {filteredItems.length > 0 ? (
                <table className="w-full text-left border-collapse min-w-[950px]">
                  <thead className="text-[10px] text-neutral-400 uppercase bg-neutral-50 border-b border-neutral-100 font-bold tracking-wider">
                    <tr>
                      <th className="px-4 py-4 w-12 text-center">
                        <input 
                          type="checkbox" 
                          className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                          checked={filteredItems.length > 0 && filteredItems.filter(item => item.status === 'DISETUJUI' || item.status === 'SELESAI').every(item => selectedItemIds.includes(item.id))}
                          onChange={(e) => {
                            if (e.target.checked) {
                              const appAndComp = filteredItems.filter(item => item.status === 'DISETUJUI' || item.status === 'SELESAI').map(item => item.id);
                              setSelectedItemIds(appAndComp);
                            } else {
                              setSelectedItemIds([]);
                            }
                          }}
                          title="Pilih Semua yang sudah disetujui"
                        />
                      </th>
                      <th className="px-6 py-4 w-28">ID Reff</th>
                      <th className="px-6 py-4">Nama Sparepart / Alat</th>
                      <th className="px-6 py-4">Kebutuhan Pemakaian</th>
                      <th className="px-6 py-4 w-44">Anggaran Kegiatan</th>
                      <th className="px-6 py-4 w-16 text-center">Jumlah</th>
                      <th className="px-6 py-4 w-32">Est. Biaya</th>
                      <th className="px-6 py-4 w-36">Diajukan Oleh</th>
                      <th className="px-6 py-4 w-32">Status &amp; Refund</th>
                      <th className="px-6 py-4 text-right w-56">Tindakan Logistik</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100">
                    {filteredItems.map(item => (
                      <tr key={item.id} className="hover:bg-neutral-50/50 transition-colors">
                        <td className="px-4 py-4 text-center">
                          {(item.status === 'DISETUJUI' || item.status === 'SELESAI') ? (
                            <input 
                              type="checkbox" 
                              className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer"
                              checked={selectedItemIds.includes(item.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setSelectedItemIds(prev => [...prev, item.id]);
                                } else {
                                  setSelectedItemIds(prev => prev.filter(id => id !== item.id));
                                }
                              }}
                            />
                          ) : (
                            <span className="text-neutral-300 text-[10px] font-bold" title="Hanya proposal disetujui yang dapat digabung">-</span>
                          )}
                        </td>
                        <td className="px-6 py-4 font-mono text-xs font-bold text-indigo-600">{item.id}</td>
                        <td className="px-6 py-4">
                          <p className="text-xs font-bold text-neutral-800 leading-snug">{item.namaBarang}</p>
                          <p className="text-[10px] text-neutral-400 mt-0.5">Tanggal: {format(new Date(item.tanggalPengajuan), 'dd MMM yyyy')}</p>
                        </td>
                        <td className="px-6 py-4 text-xs font-semibold text-neutral-600">{item.kebutuhan}</td>
                        <td className="px-6 py-4">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-bold bg-amber-50 text-amber-900 border border-amber-200/80">
                            <Wallet className="w-3.5 h-3.5 text-amber-600 flex-shrink-0" />
                            {item.anggaranKegiatan || 'Anggaran Operasional Sarpras'}
                          </span>
                        </td>
                        <td className="px-6 py-4 text-center text-xs font-black text-neutral-800">{item.jumlah}</td>
                        <td className="px-6 py-4 text-xs text-neutral-600 font-bold">
                          <span className="inline-flex items-center gap-1.5">
                            <Coins className="w-3.5 h-3.5 text-amber-500" />
                            {item.perkiraanHarga}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <span className="text-xs text-neutral-800 font-bold block">👤 {item.diajukanOleh}</span>
                          <span className="text-[9px] text-indigo-500 font-bold block">Bagian {item.unit}</span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="space-y-1">
                            <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold ${
                              item.status === 'SELESAI' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                              item.status === 'DISETUJUI' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                              'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}>
                              {item.status}
                            </span>

                            {item.statusPengembalian === 'DIKEMBALIKAN' && (
                              <span className="block text-[9px] font-black text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
                                💰 Sisa Refund: {item.jumlahPengembalian}
                              </span>
                            )}
                            {item.statusPengembalian === 'TIDAK_DIGUNAKAN' && (
                              <span className="block text-[9px] font-black text-rose-700 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
                                ❌ 100% Refund ({item.perkiraanHarga})
                              </span>
                            )}
                            {item.statusPengembalian === 'NIHIL' && (
                              <span className="block text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                                ✓ Realisasi Pas (Nihil)
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 text-right">
                          <div className="flex justify-end gap-1.5 items-center flex-wrap">
                            {(item.status === 'DISETUJUI' || item.status === 'SELESAI') && (
                              <>
                                <button 
                                  onClick={() => handlePrintRAB(item)} 
                                  className="p-1 px-2 text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Cetak Rencana Anggaran Belanja (RAB)"
                                >
                                  <FileText className="w-3 h-3" /> RAB
                                </button>
                                <button 
                                  onClick={() => openRefundModal(item)} 
                                  className="p-1 px-2 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                  title="Laporkan Realisasi &amp; Pengembalian Anggaran ke Kas Bendahara"
                                >
                                  <ArrowLeftRight className="w-3 h-3 text-amber-600" />
                                  {item.statusPengembalian ? 'EDIT REFUND' : 'REFUND'}
                                </button>
                                {item.statusPengembalian && item.statusPengembalian !== 'BELUM_DILAPORKAN' && (
                                  <button 
                                    onClick={() => handlePrintLaporanPengembalian(item)} 
                                    className="p-1 px-2 text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-300 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                    title="Cetak Berita Acara Pengembalian Sisa Anggaran (BAP)"
                                  >
                                    <Receipt className="w-3 h-3 text-emerald-600" /> BAP
                                  </button>
                                )}
                              </>
                            )}
                            {canApprove && item.status === 'MENUNGGU ACC' && (
                              <button 
                                onClick={() => updateStatus(item.id, 'DISETUJUI')} 
                                className="p-1 px-2 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                title="Setujui Pengadaan"
                              >
                                <Check className="w-3 h-3" /> SETUJUI
                              </button>
                            )}
                            {canApprove && item.status === 'DISETUJUI' && (
                              <button 
                                onClick={() => updateStatus(item.id, 'SELESAI')} 
                                className="p-1 px-2 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                                title="Tandai Sudah Diterima &amp; Selesai"
                              >
                                <CheckCircle className="w-3 h-3" /> SELESAI
                              </button>
                            )}
                            <button 
                              onClick={() => openEditModal(item)}
                              className="p-1.5 text-neutral-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer"
                              title="Ubah Pengajuan"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button 
                              onClick={() => handleDelete(item.id)}
                              className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                              title="Hapus Pengajuan"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <div className="py-20 text-center">
                  <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-neutral-100 mb-4 border border-dashed border-neutral-300">
                    <ShoppingCart className="w-6 h-6 text-neutral-400" />
                  </div>
                  <h3 className="text-sm font-bold text-neutral-800 mb-1">Pengajuan pengadaan kosong</h3>
                  <p className="text-xs text-neutral-500 max-w-sm mx-auto">Belum ada usulan pengadaan sparepart/alat pada kategori {activeTab} dengan kriteria filter saat ini.</p>
                </div>
              )}
            </div>
          </div>
        </>
      )}

      {/* VIEW 2: LAPORAN PENGEMBALIAN ANGGARAN (SILPA / UNUSED RAB) */}
      {mainViewMode === 'LAPORAN_PENGEMBALIAN' && (
        <div className="space-y-6">
          
          {/* Summary Cards for Budget Return */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-xs relative overflow-hidden">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">TOTAL RAB DISETUJUI</span>
              <p className="text-2xl font-black text-neutral-900 mt-1">{formatRupiah(totalApprovedRabNum)}</p>
              <div className="mt-2 text-[11px] text-neutral-500 flex items-center gap-1 font-medium">
                <Coins className="w-3.5 h-3.5 text-indigo-500" />
                Alokasi anggaran disetujui pimpinan
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-xs relative overflow-hidden">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">REALISASI BELANJA NYATA</span>
              <p className="text-2xl font-black text-indigo-600 mt-1">{formatRupiah(totalRealisasiBelanjaNum)}</p>
              <div className="mt-2 text-[11px] text-indigo-600 flex items-center gap-1 font-medium">
                <Receipt className="w-3.5 h-3.5 text-indigo-500" />
                Pengeluaran sesuai nota/kuitansi
              </div>
            </div>

            <div className="bg-gradient-to-br from-amber-50 to-orange-50/50 p-5 rounded-2xl border border-amber-200/90 shadow-xs relative overflow-hidden">
              <span className="text-[10px] font-bold text-amber-800 uppercase tracking-wider block">SISA DANA DIKEMBALIKAN (SILPA)</span>
              <p className="text-2xl font-black text-amber-700 mt-1">{formatRupiah(totalSisaPengembalianNum)}</p>
              <div className="mt-2 text-[11px] text-amber-800 font-bold flex items-center gap-1">
                <PiggyBank className="w-3.5 h-3.5 text-amber-600" />
                Total dana disetor kembali ke Bendahara
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-xs relative overflow-hidden">
              <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block">PENGAJUAN DIBATALKAN</span>
              <p className="text-2xl font-black text-rose-600 mt-1">{totalUnusedCount} RAB</p>
              <div className="mt-2 text-[11px] text-rose-600 font-medium flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5 text-rose-500" />
                100% refund dana tidak digunakan
              </div>
            </div>
          </div>

          {/* Filter Bar & Header for Laporan Refund */}
          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="relative flex-1">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
                <input 
                  type="text" 
                  placeholder="Cari ID Reff, sparepart, anggaran kegiatan, atau nama pemohon..." 
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-neutral-200 focus:ring-1 focus:ring-amber-500 outline-none text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={refundUnitFilter}
                  onChange={(e) => setRefundUnitFilter(e.target.value as any)}
                  className="px-3 py-2 text-xs bg-neutral-50 border border-neutral-200 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none font-bold text-neutral-700"
                >
                  <option value="ALL">Semua Unit (Teknisi, Keamanan, dll)</option>
                  <option value="TEKNISI">Unit TEKNISI</option>
                  <option value="KEAMANAN">Unit KEAMANAN</option>
                  <option value="KEBERSIHAN">Unit KEBERSIHAN</option>
                  <option value="LAYANAN">Unit LAYANAN</option>
                  <option value="ASRAMA">Unit ASRAMA</option>
                </select>

                <select
                  value={refundStatusFilter}
                  onChange={(e) => setRefundStatusFilter(e.target.value as any)}
                  className="px-3 py-2 text-xs bg-amber-50/60 border border-amber-200 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none font-bold text-amber-900"
                >
                  <option value="ALL">Semua Status Realisasi &amp; Refund</option>
                  <option value="DIKEMBALIKAN">Sisa Dana Dikembalikan (Sisa RAB)</option>
                  <option value="TIDAK_DIGUNAKAN">Tidak Digunakan (100% Refund)</option>
                  <option value="NIHIL">Nihil (Realisasi Pas Sesuai RAB)</option>
                  <option value="BELUM_DILAPORKAN">Belum Dilaporkan</option>
                </select>
              </div>
            </div>

            {/* Table of Refund Reports */}
            <div className="overflow-x-auto border border-neutral-100 rounded-xl">
              {filteredRefundItems.length > 0 ? (
                <table className="w-full text-left border-collapse min-w-[950px]">
                  <thead className="text-[10px] text-neutral-400 uppercase bg-neutral-50 border-b border-neutral-100 font-bold tracking-wider">
                    <tr>
                      <th className="px-5 py-3.5 w-28">ID Reff</th>
                      <th className="px-5 py-3.5">Sparepart &amp; Pengaju</th>
                      <th className="px-5 py-3.5">Anggaran Kegiatan</th>
                      <th className="px-5 py-3.5 w-32 text-right">RAB Disetujui</th>
                      <th className="px-5 py-3.5 w-32 text-right">Realisasi Belanja</th>
                      <th className="px-5 py-3.5 w-36 text-right">Sisa Refund (Kas)</th>
                      <th className="px-5 py-3.5 w-36">Status Pengembalian</th>
                      <th className="px-5 py-3.5">Keterangan / Alasan</th>
                      <th className="px-5 py-3.5 text-right w-44">Tindakan</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 text-xs">
                    {filteredRefundItems.map(item => {
                      const rabNum = parsePrice(item.perkiraanHarga);
                      const realisasiNum = item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? 0 : parsePrice(item.realisasiBiaya || '');
                      const sisaNum = item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? rabNum : Math.max(0, rabNum - realisasiNum);

                      return (
                        <tr key={item.id} className="hover:bg-neutral-50/60 transition-colors">
                          <td className="px-5 py-4 font-mono font-bold text-indigo-600">{item.id}</td>
                          <td className="px-5 py-4">
                            <p className="font-bold text-neutral-900">{item.namaBarang}</p>
                            <p className="text-[10px] text-neutral-400">Pemohon: {item.diajukanOleh} ({item.unit})</p>
                          </td>
                          <td className="px-5 py-4">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-900 border border-amber-200">
                              <Wallet className="w-3 h-3 text-amber-600 shrink-0" />
                              {item.anggaranKegiatan || 'Anggaran Operasional Sarpras'}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-neutral-600">{formatRupiah(rabNum)}</td>
                          <td className="px-5 py-4 text-right font-bold text-indigo-600">
                            {item.statusPengembalian === 'TIDAK_DIGUNAKAN' ? 'Rp 0' : (item.realisasiBiaya || 'Belum Diinput')}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <span className={`font-black text-xs ${sisaNum > 0 ? 'text-amber-600' : 'text-neutral-400'}`}>
                              {formatRupiah(sisaNum)}
                            </span>
                          </td>
                          <td className="px-5 py-4">
                            {item.statusPengembalian === 'DIKEMBALIKAN' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                <ArrowLeftRight className="w-3 h-3 text-amber-600" /> Sisa Dikembalikan
                              </span>
                            )}
                            {item.statusPengembalian === 'TIDAK_DIGUNAKAN' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-rose-50 text-rose-800 border border-rose-200">
                                <RotateCcw className="w-3 h-3 text-rose-600" /> 100% Refund (Dibatalkan)
                              </span>
                            )}
                            {item.statusPengembalian === 'NIHIL' && (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-50 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Realisasi Pas (Nihil)
                              </span>
                            )}
                            {(!item.statusPengembalian || item.statusPengembalian === 'BELUM_DILAPORKAN') && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[10px] font-bold bg-neutral-100 text-neutral-500 border border-neutral-200">
                                Belum Dilaporkan
                              </span>
                            )}
                          </td>
                          <td className="px-5 py-4 max-w-xs">
                            <p className="text-[11px] text-neutral-600 line-clamp-2 italic">
                              "{item.keteranganPengembalian || 'Belum ada uraian realisasi.'}"
                            </p>
                            {item.tanggalLaporanPengembalian && (
                              <p className="text-[9px] font-semibold text-neutral-400 mt-1">
                                Tanggal Lapor: {format(new Date(item.tanggalLaporanPengembalian), 'dd MMM yyyy')}
                              </p>
                            )}
                          </td>
                          <td className="px-5 py-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => openRefundModal(item)}
                                className="px-2.5 py-1 text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100 rounded-lg transition-all cursor-pointer flex items-center gap-1"
                                title="Input atau Ubah Laporan Realisasi &amp; Refund"
                              >
                                <Edit3 className="w-3 h-3" /> Input/Edit
                              </button>
                              <button
                                onClick={() => handlePrintLaporanPengembalian(item)}
                                className="px-2.5 py-1 text-[10px] font-bold bg-neutral-900 text-white hover:bg-neutral-800 rounded-lg transition-all cursor-pointer flex items-center gap-1 shadow-xs"
                                title="Cetak Berita Acara Pertanggungjawaban Sisa Anggaran (BAP Refund)"
                              >
                                <Receipt className="w-3 h-3 text-amber-400" /> BAP Refund
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <div className="text-center py-12 bg-neutral-50/50">
                  <ArrowLeftRight className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                  <p className="text-sm font-bold text-neutral-700">Belum ada laporan pengembalian anggaran ditemukan</p>
                  <p className="text-xs text-neutral-400 mt-1">Klik tombol "+ Laporkan Realisasi &amp; Refund RAB" untuk mencatat pengembalian sisa dana.</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Information Alert */}
      <div className="bg-amber-50 border border-amber-200 p-4 rounded-xl flex items-start gap-3">
        <HelpCircle className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-amber-950 leading-relaxed">
          <p className="font-bold">Alur Permintaan & Serah Terima Suku Cadang:</p>
          <ol className="list-decimal list-inside mt-1 leading-relaxed text-amber-900 space-y-0.5">
            <li><strong>Pengajuan:</strong> Pemohon (Petugas Lapangan maupun PJ Teknis) menginput spesifikasi barang & estimasi biaya.</li>
            <li><strong>Tahap ACC:</strong> Kepala Bagian Umum meninjau kebutuhan anggaran dan meluncurkan status <strong>DISETUJUI</strong> jika disetujui.</li>
            <li><strong>Realisasi Belanja & Serah Terima:</strong> Logistik membeli suku cadang, menyerahkan ke petugas lapangan, lalu menandainya sebagai <strong>SELESAI</strong>.</li>
          </ol>
        </div>
      </div>

      {/* Refund Modal */}
      {isRefundModalOpen && refundItem && (
        <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-neutral-100 bg-amber-500 text-white flex items-center justify-between">
              <h3 className="text-sm font-black uppercase tracking-widest flex items-center gap-2">
                <ArrowLeftRight className="w-4.5 h-4.5 text-amber-100" />
                Laporan Realisasi &amp; Refund Anggaran
              </h3>
              <button 
                onClick={() => setIsRefundModalOpen(false)}
                className="p-1 rounded-lg hover:bg-amber-600 text-amber-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveRefund} className="p-6 space-y-4">
              <div className="bg-amber-50/80 p-3 rounded-xl border border-amber-200/80 text-xs text-amber-950 space-y-1">
                <p className="font-bold text-amber-900">{refundItem.namaBarang} (ID: {refundItem.id})</p>
                <p className="text-[11px] text-amber-800">Unit: <strong>{refundItem.unit}</strong> | Anggaran: <strong>{refundItem.anggaranKegiatan || 'Anggaran Operasional'}</strong></p>
                <p className="text-[11px] text-amber-800">RAB Disetujui: <strong className="text-amber-950">{refundItem.perkiraanHarga}</strong></p>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1.5">Status Penggunaan RAB</label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setFormRealisasiStatus('DIKEMBALIKAN');
                    }}
                    className={`p-2.5 text-center rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      formRealisasiStatus === 'DIKEMBALIKAN'
                        ? 'bg-amber-50 border-amber-400 text-amber-900 shadow-xs'
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Ada Sisa Refund
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormRealisasiStatus('TIDAK_DIGUNAKAN');
                      setFormRealisasiBiaya('0');
                    }}
                    className={`p-2.5 text-center rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      formRealisasiStatus === 'TIDAK_DIGUNAKAN'
                        ? 'bg-rose-50 border-rose-400 text-rose-900 shadow-xs'
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Tidak Digunakan (100%)
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setFormRealisasiStatus('NIHIL');
                      setFormRealisasiBiaya(refundItem.perkiraanHarga);
                    }}
                    className={`p-2.5 text-center rounded-xl border text-xs font-bold transition-all cursor-pointer ${
                      formRealisasiStatus === 'NIHIL'
                        ? 'bg-emerald-50 border-emerald-400 text-emerald-900 shadow-xs'
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Realisasi Pas (Nihil)
                  </button>
                </div>
              </div>

              {formRealisasiStatus !== 'TIDAK_DIGUNAKAN' && (
                <div>
                  <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">Realisasi Biaya Belanja Nyata (Rp)</label>
                  <input 
                    type="text" 
                    value={formRealisasiBiaya}
                    onChange={(e) => setFormRealisasiBiaya(e.target.value)}
                    placeholder="Misal: 380.000 atau Rp 380.000"
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none text-neutral-900 font-bold"
                    required={formRealisasiStatus !== 'TIDAK_DIGUNAKAN'}
                  />
                  {formRealisasiStatus === 'DIKEMBALIKAN' && (
                    <div className="mt-1.5 p-2 bg-amber-50 rounded-lg text-[11px] font-bold text-amber-900 border border-amber-200 flex items-center justify-between">
                      <span>Estimasi Sisa Dikembalikan Ke Kas:</span>
                      <span className="text-xs font-black text-amber-700">
                        {formatRupiah(Math.max(0, parsePrice(refundItem.perkiraanHarga) - parsePrice(formRealisasiBiaya)))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-1">Keterangan / Alasan Realisasi / Refund</label>
                <textarea 
                  value={formKeteranganRefund}
                  onChange={(e) => setFormKeteranganRefund(e.target.value)}
                  placeholder="Misal: Dibelikan kran merk Onda 2 pcs total Rp 120.000, sisa Rp 30.000 disetor ke kas bendahara..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none text-neutral-800"
                  required
                />
              </div>

              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100 bg-neutral-50/50 -mx-6 -mb-6 p-4">
                <button
                  type="button"
                  onClick={() => setIsRefundModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-black bg-amber-600 hover:bg-amber-700 text-white rounded-xl shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  Simpan Laporan Refund
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Creation Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
            
            <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50 flex items-center justify-between">
              <h3 className="text-sm font-black text-neutral-800 uppercase tracking-widest flex items-center gap-2">
                <ShoppingCart className="w-4.5 h-4.5 text-indigo-500" />
                {editingId ? 'Ubah Rincian Usulan Sparepart' : 'Ajukan Pengadaan Sparepart Baru'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-neutral-200 text-neutral-500 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              
              {/* Unit Selection Row */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">Unit Yang Membutuhkan</label>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
                  <button
                    type="button"
                    onClick={() => { setFormUnit('TEKNISI'); setFormDiajukanOleh(''); }}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'TEKNISI' 
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Teknisi
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('KEAMANAN'); setFormDiajukanOleh(''); }}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'KEAMANAN' 
                        ? 'bg-blue-50 border-blue-300 text-blue-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Keamanan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('KEBERSIHAN'); setFormDiajukanOleh(''); }}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'KEBERSIHAN' 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Kebersihan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('LAYANAN'); setFormDiajukanOleh(''); }}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'LAYANAN' 
                        ? 'bg-pink-50 border-pink-300 text-pink-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Layanan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('ASRAMA'); setFormDiajukanOleh(''); }}
                    className={`px-2.5 py-2 text-[11px] font-bold rounded-lg border text-center transition-all cursor-pointer col-span-2 md:col-span-1 ${
                      formUnit === 'ASRAMA' 
                        ? 'bg-violet-50 border-violet-300 text-violet-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Asrama
                  </button>
                </div>
              </div>

              {/* Item Name */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Suku Cadang / Barang Kerja</label>
                <input 
                  type="text" 
                  value={formNamaBarang}
                  onChange={(e) => setFormNamaBarang(e.target.value)}
                  placeholder="Misal: Kran Air Onda 1/2, Battery Pack HT Motorola, Sapu Sapu..."
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              {/* Quantity & Est Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Jumlah / Quantity (Qty)</label>
                  <input 
                    type="number" 
                    min={1}
                    value={formJumlah}
                    onChange={(e) => setFormJumlah(parseInt(e.target.value) || 1)}
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Perkiraan Harga Total (IDR)</label>
                  <input 
                    type="text" 
                    value={formHarga}
                    onChange={(e) => setFormHarga(e.target.value)}
                    placeholder="Misal: 450.000 atau Rp 450.000"
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  />
                </div>
              </div>

              {/* Request Purpose */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Keperluan / Kebutuhan Pemakaian</label>
                <input 
                  type="text" 
                  value={formKebutuhan}
                  onChange={(e) => setFormKebutuhan(e.target.value)}
                  placeholder="Misal: Untuk stop kontak asrama j-1, sikat pembersih masjid..."
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              {/* Anggaran Kegiatan Khusus */}
              <div>
                <label className="block text-[10px] font-bold text-amber-700 uppercase tracking-wider mb-1 flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-amber-600" />
                  Anggaran Kegiatan Khusus / Sumber Dana
                </label>
                <select
                  value={formAnggaranKegiatan}
                  onChange={(e) => setFormAnggaranKegiatan(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-amber-50/30 border border-amber-300/80 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none text-neutral-800 font-semibold"
                  required
                >
                  {ANGGARAN_PRESETS.map((preset, idx) => (
                    <option key={idx} value={preset}>{preset}</option>
                  ))}
                  <option value="MANUAL">--- Ketik Manual Anggaran Kegiatan ---</option>
                </select>
              </div>

              {formAnggaranKegiatan === 'MANUAL' && (
                <div className="animate-in fade-in slide-in-from-top-1 duration-100">
                  <label className="block text-[10px] font-bold text-amber-600 uppercase tracking-wider mb-1">Nama / Kode Anggaran Kegiatan Manual</label>
                  <input 
                    type="text" 
                    value={formManualAnggaran}
                    onChange={(e) => setFormManualAnggaran(e.target.value)}
                    placeholder="Contoh: Anggaran Kegiatan Renovasi Laboratorium..."
                    className="w-full px-3 py-2 text-xs bg-amber-50/40 border border-amber-300 rounded-xl focus:ring-1 focus:ring-amber-500 outline-none text-neutral-800 font-bold"
                    required
                  />
                </div>
              )}

              {/* Requesting Officer */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Diajukan Oleh (Nama Staf)</label>
                <select
                  value={formDiajukanOleh}
                  onChange={(e) => setFormDiajukanOleh(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                >
                  <option value="">-- Pilih Staf Pengaju ({formUnit}) --</option>
                  {sortedStaffForUnit(formUnit).map(s => (
                    <option key={s.id} value={s.name}>{s.name} ({s.role.replace('_', ' ')})</option>
                  ))}
                  <option value="MANUAL">--- Ketik Manual Nama Lain ---</option>
                </select>
              </div>

              {formDiajukanOleh === 'MANUAL' && (
                <div className="animate-in fade-in slide-in-from-top-1 duration-100">
                  <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-wider mb-1">Ketik Nama Manual Pemohon</label>
                  <input 
                    type="text" 
                    value={formManualDiajukan}
                    onChange={(e) => setFormManualDiajukan(e.target.value)}
                    placeholder="Ketik nama lengkap pemohon..."
                    className="w-full px-3 py-2 text-xs bg-indigo-50/20 border border-indigo-200 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800 font-bold"
                    required
                  />
                </div>
              )}

              {/* Modal controls */}
              <div className="flex justify-end gap-3 pt-3 border-t border-neutral-100 bg-neutral-50/50 -mx-6 -mb-6 p-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 rounded-xl transition-colors cursor-pointer"
                >
                  Urungkan
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-black bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Kirimkan Pengajuan'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
