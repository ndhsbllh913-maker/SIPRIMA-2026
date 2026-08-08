import React, { useState, useEffect } from 'react';
import { ShoppingCart, Plus, Search, Edit3, Trash2, CheckCircle, HelpCircle, X, Shield, Wrench, Trash2 as BroomIcon, Coins, Check, FileText, HeartHandshake, Home } from 'lucide-react';
import { format } from 'date-fns';
import { useAppContext } from '../store';
import { generateUniqueId } from '../utils';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, doc, setDoc, deleteDoc } from 'firebase/firestore';

export interface SparepartRequest {
  id: string;
  namaBarang: string;
  kebutuhan: string;
  jumlah: number;
  perkiraanHarga: string;
  status: 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI';
  tanggalPengajuan: string;
  unit: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA';
  diajukanOleh: string;
  kegiatanAnggaran?: string;
}

const DEFAULT_SPAREPARTS: SparepartRequest[] = [
  // Teknisi
  { id: 'SP-001', namaBarang: 'Kabel Listrik NYM 2x1.5 (Roll)', kegiatanAnggaran: 'Pemeliharaan Sarpras Gedung & Koridor', kebutuhan: 'Perbaikan Lampu Koridor Asrama Putra', jumlah: 2, perkiraanHarga: 'Rp 600.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'TEKNISI', diajukanOleh: 'Safar' },
  { id: 'SP-002', namaBarang: 'Lampu LED Philips 12W', kegiatanAnggaran: 'Pemeliharaan Sarpras Gedung & Koridor', kebutuhan: 'Stok Cadangan Gedung Kuliah Utama', jumlah: 15, perkiraanHarga: 'Rp 675.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-10', unit: 'TEKNISI', diajukanOleh: 'Tajuddin dg Tarru' },
  { id: 'SP-003', namaBarang: 'Kran Air Siku Onda 1/2 Inch', kegiatanAnggaran: 'Operasional Sanitasi Masjid Kampus', kebutuhan: 'Pergantian Kran Rusak di Tempat Wudhu Masjid', jumlah: 5, perkiraanHarga: 'Rp 225.000', status: 'SELESAI', tanggalPengajuan: '2026-06-08', unit: 'TEKNISI', diajukanOleh: 'Abdurrahman' },
  // Keamanan
  { id: 'SP-004', namaBarang: 'Baterai HT Charger Motorola K70', kegiatanAnggaran: 'Operasional Keamanan Sektor Barat', kebutuhan: 'HT Kordinator Lapangan Sektor Barat', jumlah: 4, perkiraanHarga: 'Rp 800.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'KEAMANAN', diajukanOleh: 'Ary Rosary' },
  { id: 'SP-005', namaBarang: 'Gembok Baja Krisbow Anti-Cut 60mm', kegiatanAnggaran: 'Pengamanan Aset Gerbang & Logistik', kebutuhan: 'Kunci Pengaman Gerbang Utama & Gudang Logistik', jumlah: 3, perkiraanHarga: 'Rp 450.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-09', unit: 'KEAMANAN', diajukanOleh: 'Hidayat Usman' },
  // Kebersihan
  { id: 'SP-006', namaBarang: 'Sapu Lidi Tebal & Pengki Seng', kegiatanAnggaran: 'Kebersihan Halaman & Sanitasi Kampus', kebutuhan: 'Kebersihan Halaman Lingkar Aula Kampus', jumlah: 6, perkiraanHarga: 'Rp 180.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'KEBERSIHAN', diajukanOleh: 'Hamka Haeruddin' },
  { id: 'SP-007', namaBarang: 'Cairan Karbol & Pembersih Kaca Bulanan', kegiatanAnggaran: 'Kebersihan Halaman & Sanitasi Kampus', kebutuhan: 'Stok Rutin Kebersihan Toilet Gedung Belajar', jumlah: 10, perkiraanHarga: 'Rp 350.000', status: 'SELESAI', tanggalPengajuan: '2026-06-07', unit: 'KEBERSIHAN', diajukanOleh: 'Diaro Hasibuan' },
  // Layanan
  { id: 'SP-008', namaBarang: 'Kertas Thermal Roll Printer POS 80mm', kegiatanAnggaran: 'Operasional Layanan Administrasi', kebutuhan: 'Printer Tiket / Antrean Ruang Layanan', jumlah: 8, perkiraanHarga: 'Rp 120.000', status: 'DISETUJUI', tanggalPengajuan: '2026-06-10', unit: 'LAYANAN', diajukanOleh: 'Faisal Ahmad' },
  // Asrama
  { id: 'SP-009', namaBarang: 'Shower Spray Toilet Onda 1/2', kegiatanAnggaran: 'Pemeliharaan Sarpras Asrama Mahasiswa', kebutuhan: 'Penggantian Shower Bocor di Kamar Mandi Asrama J-3', jumlah: 3, perkiraanHarga: 'Rp 270.000', status: 'MENUNGGU ACC', tanggalPengajuan: '2026-06-11', unit: 'ASRAMA', diajukanOleh: 'Aslan' }
];

export default function PengadaanSparepart() {
  const { users, currentUser, settings, spareparts } = useAppContext();
  const [items, setItems] = useState<SparepartRequest[]>([]);

  const [activeTab, setActiveTab] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA'>('TEKNISI');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI'>('ALL');
  const [selectedItemIds, setSelectedItemIds] = useState<string[]>([]);

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  // Form State
  const [formNamaBarang, setFormNamaBarang] = useState('');
  const [formKegiatanAnggaran, setFormKegiatanAnggaran] = useState('');
  const [formKebutuhan, setFormKebutuhan] = useState('');
  const [formJumlah, setFormJumlah] = useState(1);
  const [formHarga, setFormHarga] = useState('');
  const [formUnit, setFormUnit] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA'>('TEKNISI');
  const [formDiajukanOleh, setFormDiajukanOleh] = useState('');
  const [formManualDiajukan, setFormManualDiajukan] = useState('');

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

      fetch(`/api/spareparts/${id}`, { method: 'DELETE' }).catch(err => console.warn("API delete:", err));
    }
  };

  const updateStatus = async (id: string, newStatus: 'MENUNGGU ACC' | 'DISETUJUI' | 'SELESAI') => {
    const updatedItems = items.map(item => item.id === id ? { ...item, status: newStatus } : item);
    setItems(updatedItems);
    localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
    window.dispatchEvent(new Event('storage'));

    const itemToUpdate = items.find(item => item.id === id);
    if (itemToUpdate) {
      const updatedItem = { ...itemToUpdate, status: newStatus };
      fetch('/api/spareparts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem)
      }).catch(err => console.warn("API status update:", err));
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
              <tr><td>Kegiatan Anggaran</td><td>: <strong>${item.kegiatanAnggaran || 'Pemeliharaan Sarpras & Operational Logistik'}</strong></td></tr>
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
          <td style="text-align: center; font-weight: bold;">${item.jumlah}</td>
          <td style="text-align: right;">${formatRupiah(itemHargaSatuan)}</td>
          <td style="text-align: right; font-weight: bold;">${formatRupiah(itemTotal)}</td>
        </tr>
      `;
    }).join('');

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
                  <th style="width: 5%">No</th>
                  <th style="width: 15%">Ref ID</th>
                  <th style="width: 28%">Nama Suku Cadang / Barang</th>
                  <th style="width: 22%">Keterangan / Keperluan</th>
                  <th style="width: 8%">Qty</th>
                  <th style="width: 11%">Satuan (Est)</th>
                  <th style="width: 11%">Jumlah (Est)</th>
                </tr>
              </thead>
              <tbody>
                ${tableRowsHtml}
                <tr style="background-color: #fafafa; font-weight: bold;">
                  <td colspan="6" style="text-align: right; font-size: 10pt; text-transform: uppercase;">Total Gabungan Anggaran:</td>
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
              <p class="signature-name">Bagian Umum / Petugas</p>
              <p>Unit Logistik ${selectedItems[0]?.unit || ''}</p>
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

  const openAddModal = () => {
    setEditingId(null);
    setFormNamaBarang('');
    setFormKegiatanAnggaran('');
    setFormKebutuhan('');
    setFormJumlah(1);
    setFormHarga('');
    setFormUnit(activeTab);
    setFormDiajukanOleh('');
    setFormManualDiajukan('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: SparepartRequest) => {
    setEditingId(item.id);
    setFormNamaBarang(item.namaBarang);
    setFormKegiatanAnggaran(item.kegiatanAnggaran || '');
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
        kegiatanAnggaran: formKegiatanAnggaran.trim(),
        kebutuhan: formKebutuhan.trim(),
        jumlah: formJumlah,
        perkiraanHarga: formattedHarga,
        unit: formUnit,
        diajukanOleh: finalDiajukan
      };

      const updatedItems = items.map(item => item.id === editingId ? updatedItem : item);
      setItems(updatedItems);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
      window.dispatchEvent(new Event('storage'));

      fetch('/api/spareparts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updatedItem)
      }).catch(err => console.warn("Saved locally, server API sync:", err));
    } else {
      // Add
      const newId = generateUniqueId('SP');
      const newItem: SparepartRequest = {
        id: newId,
        namaBarang: formNamaBarang.trim(),
        kegiatanAnggaran: formKegiatanAnggaran.trim(),
        kebutuhan: formKebutuhan.trim(),
        jumlah: formJumlah,
        perkiraanHarga: formattedHarga,
        status: 'MENUNGGU ACC',
        tanggalPengajuan: format(new Date(), 'yyyy-MM-dd'),
        unit: formUnit,
        diajukanOleh: finalDiajukan
      };

      const updatedItems = [newItem, ...items];
      setItems(updatedItems);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updatedItems));
      window.dispatchEvent(new Event('storage'));

      fetch('/api/spareparts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newItem)
      }).catch(err => console.warn("Saved locally, server API sync:", err));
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
                          item.diajukanOleh.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    return matchesTab && matchesSearch && matchesStatus;
  });

  // Tab stats
  const activeTabItems = items.filter(i => i.unit === activeTab);
  const totalCount = activeTabItems.length;
  const pendingCount = activeTabItems.filter(i => i.status === 'MENUNGGU ACC').length;
  const approvedCount = activeTabItems.filter(i => i.status === 'DISETUJUI').length;
  const completedCount = activeTabItems.filter(i => i.status === 'SELESAI').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Page Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2.5">
            <ShoppingCart className="w-7 h-7 text-indigo-600" />
            Pengadaan Sparepart & Alat
          </h1>
          <p className="text-neutral-500 mt-1">Kelola permohonan logistik suku cadang dan peralatan kerja untuk petugas lapangan STIBA.</p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          {selectedItemIds.length > 0 && (
            <button
              onClick={() => handlePrintMultipleRAB(selectedItemIds)}
              className="flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white text-xs font-bold rounded-xl hover:from-violet-700 hover:to-indigo-700 transition-all shadow-md shadow-indigo-100 cursor-pointer active:scale-95 animate-in slide-in-from-right duration-200"
              title="Cetak Gabungan semua proposal yang dipilih"
            >
              <FileText className="w-4 h-4" />
              <span>Cetak Gabungan ({selectedItemIds.length} Terpilih)</span>
            </button>
          )}
          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 px-4 py-2 bg-indigo-600 text-white text-xs font-bold rounded-xl hover:bg-indigo-700 transition-all shadow-md shadow-indigo-100 cursor-pointer self-start sm:self-auto active:scale-95"
          >
            <Plus className="w-4 h-4" />
            <span>Ajukan Pengadaan Baru</span>
          </button>
        </div>
      </div>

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
            <table className="w-full text-left border-collapse min-w-[850px]">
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
                  <th className="px-6 py-4">Kegiatan Anggaran</th>
                  <th className="px-6 py-4">Kebutuhan Pemakaian</th>
                  <th className="px-6 py-4 w-16 text-center">Jumlah</th>
                  <th className="px-6 py-4 w-32">Est. Biaya</th>
                  <th className="px-6 py-4 w-36">Diajukan Oleh</th>
                  <th className="px-6 py-4 w-28">Status</th>
                  <th className="px-6 py-4 text-right w-44">Tindakan Logistik</th>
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
                    <td className="px-6 py-4">
                      <span className="text-xs font-semibold text-indigo-950 bg-indigo-50 border border-indigo-100 px-2.5 py-1 rounded-lg inline-block">
                        {item.kegiatanAnggaran || 'Pemeliharaan Sarpras'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-xs font-semibold text-neutral-600">{item.kebutuhan}</td>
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
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[9px] font-bold ${
                        item.status === 'SELESAI' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' :
                        item.status === 'DISETUJUI' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                        'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-1.5 items-center">
                        {(item.status === 'DISETUJUI' || item.status === 'SELESAI') && (
                          <button 
                            onClick={() => handlePrintRAB(item)} 
                            className="p-1 px-2 text-[10px] font-bold bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="Cetak Rencana Anggaran Belanja (RAB)"
                          >
                            <FileText className="w-3 h-3" /> CETAK RAB
                          </button>
                        )}
                        {canApprove && item.status === 'MENUNGGU ACC' && (
                          <button 
                            onClick={() => updateStatus(item.id, 'DISETUJUI')} 
                            className="p-1 px-2 text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="Setujui Pengadaan"
                          >
                            <Check className="w-3 h-3" /> SETUJUI ACC
                          </button>
                        )}
                        {canApprove && item.status === 'DISETUJUI' && (
                          <button 
                            onClick={() => updateStatus(item.id, 'SELESAI')} 
                            className="p-1 px-2 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100 rounded-lg transition-colors flex items-center gap-1 cursor-pointer"
                            title="Tandai Sudah Diterima & Selesai"
                          >
                            <CheckCircle className="w-3 h-3" /> SELESAIKAN ALOKASI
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

              {/* Kegiatan Anggaran */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Kegiatan Anggaran / Program</label>
                <input 
                  type="text" 
                  value={formKegiatanAnggaran}
                  onChange={(e) => setFormKegiatanAnggaran(e.target.value)}
                  placeholder="Misal: Pemeliharaan Sarpras Gedung, Operasional Asrama, Sanitasi Masjid..."
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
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
