import React, { useState, useEffect } from 'react';
import { Plus, Search, Edit3, Trash2, Box, Info, Tag, MapPin, Activity, HelpCircle, CheckCircle, AlertTriangle, Layers, User, Printer } from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';
import { useAppContext } from '../store';

interface Aset {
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

const DEFAULT_ASSETS: Aset[] = [
  // TEKNISI_KANTOR
  { id: 'AST-001', nama: 'AC Daikin 1 PK', kategori: 'Elektronik', lokasi: 'Ruang Dosen 1', kondisi: 'Baik', jumlah: 2, group: 'TEKNISI_KANTOR', addedBy: 'Sari (Admin)', createdAt: '2026-06-01T08:00:00Z' },
  { id: 'AST-002', nama: 'Tang Ampere Fluke 302', kategori: 'Alat Kerja', lokasi: 'Bengkel Kantor', kondisi: 'Baik', jumlah: 1, group: 'TEKNISI_KANTOR', addedBy: 'Sistem', createdAt: '2026-06-02T09:00:00Z' },
  
  // KEAMANAN
  { id: 'AST-003', nama: 'Handie Talkie Toriphone', kategori: 'Alat Komunikasi', lokasi: 'Pos Satpam Utama', kondisi: 'Baik', jumlah: 10, group: 'KEAMANAN', addedBy: 'Ust. Abu Keamanan', createdAt: '2026-06-01T10:00:00Z' },
  { id: 'AST-004', nama: 'Senter SWAT LED', kategori: 'Alat Jaga', lokasi: 'Pos Jaga Samping', kondisi: 'Baik', jumlah: 5, group: 'KEAMANAN', addedBy: 'Sistem', createdAt: '2026-06-03T11:00:00Z' },
  
  // KEBERSIHAN
  { id: 'AST-005', nama: 'Vacuum Cleaner Philips', kategori: 'Mesin Pembersih', lokasi: 'Masjid Kampus', kondisi: 'Baik', jumlah: 3, group: 'KEBERSIHAN', addedBy: 'Abu Ahmad (Kebersihan)', createdAt: '2026-06-01T12:00:00Z' },
  { id: 'AST-006', nama: 'Floor Polisher Nilfisk', kategori: 'Mesin Pembersih', lokasi: 'Gudang Kebersihan', kondisi: 'Perlu Perbaikan', jumlah: 1, group: 'KEBERSIHAN', addedBy: 'Sistem', createdAt: '2026-06-04T13:00:00Z' },
  
  // LAYANAN
  { id: 'AST-007', nama: 'Dispenser Air Sanken', kategori: 'Dispenser/Air', lokasi: 'R. Rapat Utama', kondisi: 'Baik', jumlah: 2, group: 'LAYANAN', addedBy: 'Layanan Unit', createdAt: '2026-06-01T14:00:00Z' },
  { id: 'AST-008', nama: 'Set Meja Prasmanan Kayu', kategori: 'Mebel', lokasi: 'Aula STIBA', kondisi: 'Perlu Perbaikan', jumlah: 8, group: 'LAYANAN', addedBy: 'Sistem', createdAt: '2026-06-05T15:00:00Z' },
  
  // MAHASISWA
  { id: 'AST-009', nama: 'Proyektor Epson EB-X100', kategori: 'Elektronik Kelas', lokasi: 'Ruang Kelas A1', kondisi: 'Baik', jumlah: 1, group: 'MAHASISWA', addedBy: 'Syahrul (Mhs)', createdAt: '2026-06-01T16:00:00Z' },
  { id: 'AST-010', nama: 'Kipas Angin Dinding Cosmos', kategori: 'Infrastruktur Kamar', lokasi: 'Asrama Ibnu Umar 2 Room 4', kondisi: 'Baik', jumlah: 2, group: 'MAHASISWA', addedBy: 'Ibnu Faruq (PJ)', createdAt: '2026-06-06T17:00:00Z' }
];

const GROUP_LABELS = {
  TEKNISI_KANTOR: 'Teknisi Kantor',
  KEAMANAN: 'Keamanan',
  KEBERSIHAN: 'Kebersihan',
  LAYANAN: 'Layanan',
  MAHASISWA: 'Mahasiswa'
};

const GROUP_ICONS = {
  TEKNISI_KANTOR: '🛠️',
  KEAMANAN: '🛡️',
  KEBERSIHAN: '🧹',
  LAYANAN: '🍽️',
  MAHASISWA: '🎓'
};

export default function DataAset() {
  const { currentUser, settings } = useAppContext();
  const [items, setItems] = useState<Aset[]>([]);

  // Print rekap assets list
  const handlePrintAssets = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const groupLabel = GROUP_LABELS[activeTab];
    const getIndoDateString = () => {
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const today = new Date();
      return today.getDate() + " " + months[today.getMonth()] + " " + today.getFullYear();
    };

    const printRows = filteredItems.map((item, idx) => `
      <tr>
        <td style="border: 1px solid black; padding: 8px; text-align: center;">${idx + 1}</td>
        <td style="border: 1px solid black; padding: 8px; font-weight: bold; font-family: monospace;">${item.id}</td>
        <td style="border: 1px solid black; padding: 8px;">${item.nama}</td>
        <td style="border: 1px solid black; padding: 8px;">${item.kategori}</td>
        <td style="border: 1px solid black; padding: 8px;">${item.lokasi}</td>
        <td style="border: 1px solid black; padding: 8px; text-align: center;">${item.kondisi}</td>
        <td style="border: 1px solid black; padding: 8px; text-align: center; font-weight: bold;">${item.jumlah}</td>
      </tr>
    `).join('');

    const pjName = settings?.pjUmumName || 'Andi Hasbullah';
    const pjNiy = settings?.pjUmumNiy || '27101984102014318';

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>REKAP DATA INVENTARIS ASET - ${groupLabel.toUpperCase()}</title>
        <style>
          body { 
            font-family: 'Times New Roman', Times, serif; 
            margin: 0; 
            padding: 40px; 
            color: #000; 
            background-color: #fff;
            line-height: 1.4;
          }
          .container { 
            max-width: 900px; 
            margin: auto; 
          }
          .kop-container { 
            text-align: center; 
            margin-bottom: 20px; 
            border-bottom: 3px double #000; 
            padding-bottom: 10px;
          }
          .kop-logo { 
            max-width: 100%; 
            max-height: 110px;
          }
          .header { 
            text-align: center; 
            margin-bottom: 25px; 
          }
          .header h2 { 
            margin: 0; 
            font-size: 14pt; 
            font-weight: bold; 
            text-transform: uppercase;
          }
          .header p { 
            margin: 5px 0 0 0; 
            font-size: 11pt; 
          }
          .meta-info {
            margin-bottom: 15px;
            font-size: 10.5pt;
          }
          .data-table {
            width: 100%;
            border-collapse: collapse;
            margin: 15px 0;
            font-size: 10pt;
          }
          .data-table th {
            border: 1.5px solid black;
            padding: 10px 8px;
            background-color: #f2f2f2 !important;
            font-weight: bold;
            text-transform: uppercase;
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
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="kop-container">
            <img class="kop-logo" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          <div class="header">
            <h2>REKAPITULASI DATA INVENTARIS SARANA & PRASARANA</h2>
            <h3 style="margin: 5px 0 0 0; font-size: 12pt;">UNIT/KELOMPOK PEMEGANG: ${groupLabel.toUpperCase()}</h3>
          </div>

          <table class="meta-info">
            <tr>
              <td style="width: 150px; font-weight: bold;">Sektor Pemegang</td>
              <td>: UNIT ${groupLabel.toUpperCase()}</td>
            </tr>
            <tr>
              <td style="font-weight: bold;">Tanggal Cetak Rekap</td>
              <td>: ${getIndoDateString()}</td>
            </tr>
            <tr>
              <td style="font-weight: bold;">Jumlah Macam Aset</td>
              <td>: ${filteredItems.length} jenis barang</td>
            </tr>
            <tr>
              <td style="font-weight: bold;">Akumulasi Kuantitas</td>
              <td>: ${filteredItems.reduce((acc, curr) => acc + curr.jumlah, 0)} unit</td>
            </tr>
          </table>

          <table class="data-table">
            <thead>
              <tr>
                <th style="width: 5%;">No</th>
                <th style="width: 15%;">Id Barang</th>
                <th>Nama Barang / Inventaris</th>
                <th style="width: 20%;">Kategori</th>
                <th style="width: 20%;">Lokasi Simpan</th>
                <th style="width: 10%;">Kondisi</th>
                <th style="width: 10%;">Qty</th>
              </tr>
            </thead>
            <tbody>
              ${printRows || '<tr><td colspan="7" style="text-align: center; padding: 12px; border: 1px solid black;">Tidak ada data aset pada unit ini.</td></tr>'}
            </tbody>
          </table>

          <div class="signature-container">
            <div class="signature-box">
              <p>&nbsp;</p>
              <p>Mengetahui,</p>
              <p>Kepala Bagian Umum</p>
              <div class="signature-space"></div>
              <p class="signature-name">${pjName}</p>
              <p>NIY. ${pjNiy}</p>
            </div>
            <div class="signature-box">
              <p>Makassar, ${getIndoDateString()}</p>
              <p>Penyusun Laporan,</p>
              <p>Penanggung Jawab Unit</p>
              <div class="signature-space"></div>
              <p style="height: 18px; margin: 0;"></p>
              <p class="signature-name" style="text-decoration: none;">................................................</p>
              <p>Sektor Pemegang ${groupLabel}</p>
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
  const [loading, setLoading] = useState(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  
  // Active group tab (defaulted based on logged-in user role)
  const [activeTab, setActiveTab] = useState<'TEKNISI_KANTOR' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'MAHASISWA'>('TEKNISI_KANTOR');
  
  const [searchTerm, setSearchTerm] = useState('');
  const [conditionFilter, setConditionFilter] = useState<string>('');

  // Auto-set the active tab based on the user's role on login
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'TEKNISI_KANTOR' || currentUser.role === 'PJ_TEKNISI') {
        setActiveTab('TEKNISI_KANTOR');
      } else if (currentUser.role === 'KEAMANAN') {
        setActiveTab('KEAMANAN');
      } else if (currentUser.role === 'KEBERSIHAN') {
        setActiveTab('KEBERSIHAN');
      } else if (currentUser.role === 'LAYANAN') {
        setActiveTab('LAYANAN');
      } else if (currentUser.role === 'MAHASISWA' || currentUser.role === 'UMUM') {
        setActiveTab('MAHASISWA');
      }
    }
  }, [currentUser]);

  // Sync assets from Firestore with graceful local fallback
  useEffect(() => {
    // Check local storage first
    const cached = localStorage.getItem('stiba_cached_assets');
    if (cached) {
      try {
        setItems(JSON.parse(cached));
      } catch (err) {
        console.warn("Error parsing local assets:", err);
      }
    }

    const unsubscribe = onSnapshot(collection(db, 'assets'), (snapshot) => {
      const assetsList: Aset[] = [];
      snapshot.forEach((docSnap) => {
        assetsList.push(docSnap.data() as Aset);
      });

      // Auto-seeds default assets if cloud collection is totally empty
      if (snapshot.empty && navigator.onLine) {
        const initializedSeed = localStorage.getItem('stiba_assets_seeded_09');
        if (!initializedSeed) {
          localStorage.setItem('stiba_assets_seeded_09', 'true');
          console.log("Database has no assets, seed default assets...");
          DEFAULT_ASSETS.forEach(async (asset) => {
            try {
              await setDoc(doc(db, 'assets', asset.id), asset);
            } catch (err) {
              console.warn("Failed seeding asset:", asset.id, err);
            }
          });
          setItems(DEFAULT_ASSETS);
          setLoading(false);
          return;
        }
      }

      // Update state & cache
      setItems(assetsList);
      localStorage.setItem('stiba_cached_assets', JSON.stringify(assetsList));
      setLoading(false);
    }, (error) => {
      const errMsg = error instanceof Error ? error.message : String(error);
      console.warn("Error loading Firestore assets collection:", errMsg);
      
      // Fallback
      if (items.length === 0) {
        setItems(DEFAULT_ASSETS);
      }
      
      const isOfflineErr = errMsg.includes('unavailable') || 
                            errMsg.includes('Could not reach') || 
                            errMsg.includes('offline') || 
                            errMsg.includes('network') ||
                            errMsg.includes('Connection failed') ||
                            !navigator.onLine;
                            
      if (isOfflineErr) {
        // No need for alarming banners on the asset page, handled nicely by global layout banner!
        setErrorText(null);
      } else {
        setErrorText("Terjadi hambatan sinkronisasi data online. Menggunakan data cadangan lokal.");
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Modal Dialog states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Aset | null>(null);

  const [formData, setFormData] = useState({
    nama: '',
    kategori: '',
    lokasi: '',
    kondisi: 'Baik' as 'Baik' | 'Perlu Perbaikan' | 'Rusak Berat',
    jumlah: 1,
    group: 'TEKNISI_KANTOR' as 'TEKNISI_KANTOR' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'MAHASISWA'
  });

  const openAddModal = () => {
    setEditingItem(null);
    
    // Auto preset the group logic based on active tab or user's group
    let initialGroup = activeTab;
    if (currentUser) {
      const r = currentUser.role;
      if (['TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'MAHASISWA'].includes(r)) {
        initialGroup = r as any;
      } else if (r === 'PJ_TEKNISI') {
        initialGroup = 'TEKNISI_KANTOR';
      } else if (r === 'PETUGAS_ASRAMA') {
        initialGroup = 'MAHASISWA';
      }
    }

    setFormData({
      nama: '',
      kategori: '',
      lokasi: '',
      kondisi: 'Baik',
      jumlah: 1,
      group: initialGroup
    });
    setModalOpen(true);
  };

  const openEditModal = (item: Aset) => {
    // Only allow edit if Admin/Pengelola OR user belongs to the asset's group
    if (!canManageAsset(item.group)) {
      alert("Anda hanya diperbolehkan mengedit data aset kelompok/unit Anda sendiri.");
      return;
    }
    setEditingItem(item);
    setFormData({
      nama: item.nama,
      kategori: item.kategori,
      lokasi: item.lokasi,
      kondisi: item.kondisi,
      jumlah: item.jumlah,
      group: item.group
    });
    setModalOpen(true);
  };

  const deleteItem = async (item: Aset) => {
    if (!canManageAsset(item.group)) {
      alert("Anda hanya diperbolehkan menghapus data aset kelompok/unit Anda sendiri.");
      return;
    }
    if (confirm(`Apakah Anda yakin ingin menghapus data aset "${item.nama}"?`)) {
      // Optimistic update
      const updatedList = items.filter(it => it.id !== item.id);
      setItems(updatedList);
      localStorage.setItem('stiba_cached_assets', JSON.stringify(updatedList));

      try {
        await deleteDoc(doc(db, 'assets', item.id));
      } catch (err) {
        console.error("Gagal menghapus aset dari cloud server:", err);
      }
    }
  };

  const cleanInput = (val: string) => val.trim();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama.trim()) {
      alert("Harap masukkan nama aset.");
      return;
    }

    if (!canManageAsset(formData.group)) {
      alert("Anda tidak memiliki wewenang untuk mengelola aset kelompok ini.");
      return;
    }

    const id = editingItem ? editingItem.id : `AST-${Math.floor(Math.random() * 9000 + 1000)}`;
    const newAsset: Aset = {
      id,
      nama: cleanInput(formData.nama),
      kategori: cleanInput(formData.kategori) || 'Lain-lain',
      lokasi: cleanInput(formData.lokasi) || 'Tidak ditentukan',
      kondisi: formData.kondisi,
      jumlah: Math.max(1, Math.round(formData.jumlah)),
      group: formData.group,
      addedBy: editingItem ? editingItem.addedBy : (currentUser?.name || 'Umum'),
      createdAt: editingItem ? editingItem.createdAt : new Date().toISOString()
    };

    // Optimistic Save
    const updatedList = editingItem
      ? items.map(it => it.id === id ? newAsset : it)
      : [newAsset, ...items];
    setItems(updatedList);
    localStorage.setItem('stiba_cached_assets', JSON.stringify(updatedList));

    setModalOpen(false);

    try {
      await setDoc(doc(db, 'assets', id), newAsset);
    } catch (err) {
      console.error("Gagal menyimpan aset ke cloud server:", err);
    }
  };

  // Authorization helper: Can current user edit/delete/add for this group?
  const canManageAsset = (targetGroup: string) => {
    if (!currentUser) return false;
    const role = currentUser.role;
    if (role === 'ADMIN' || role === 'PENGELOLA' || role === 'PIMPINAN') {
      return true;
    }
    // Match specific user groups
    if (role === 'TEKNISI_KANTOR' || role === 'PJ_TEKNISI') {
      return targetGroup === 'TEKNISI_KANTOR';
    }
    if (role === 'PETUGAS_ASRAMA') {
      return targetGroup === 'MAHASISWA';
    }
    // Standard direct matches
    return role === targetGroup;
  };

  // Filter items logic
  const filteredItems = items
    .filter(item => item.group === activeTab)
    .filter(item => {
      // Search term
      if (searchTerm) {
        const term = searchTerm.toLowerCase();
        const matchesName = item.nama.toLowerCase().includes(term);
        const matchesLoc = item.lokasi.toLowerCase().includes(term);
        const matchesId = item.id.toLowerCase().includes(term);
        const matchesCat = item.kategori.toLowerCase().includes(term);
        if (!matchesName && !matchesLoc && !matchesId && !matchesCat) return false;
      }
      // Condition filter
      if (conditionFilter && item.kondisi !== conditionFilter) {
        return false;
      }
      return true;
    });

  // Calculate statistics of the CURRENT selected activeTab group
  const totalItemsCount = filteredItems.reduce((acc, curr) => acc + curr.jumlah, 0);
  const goodConditionCount = filteredItems.filter(i => i.kondisi === 'Baik').reduce((acc, curr) => acc + curr.jumlah, 0);
  const badConditionCount = filteredItems.filter(i => i.kondisi !== 'Baik').reduce((acc, curr) => acc + curr.jumlah, 0);

  // Common prefilled categories depending on selected group
  const getPredefinedCategories = (groupVal: string) => {
    switch (groupVal) {
      case 'TEKNISI_KANTOR':
        return ["Elektronik", "Alat Kerja", "Kelistrikan", "Plumbing", "Mebel", "Alat Ukur"];
      case 'KEAMANAN':
        return ["ALat Komunikasi", "Alat Jaga", "Keamanan", "Senter/Lampu", "Seragam", "Sarana Pos"];
      case 'KEBERSIHAN':
        return ["Alat Sapu/Pel", "Mesin Pembersih", "Bahan Kimia", "Wadah Sampah", "Peralatan Taman"];
      case 'LAYANAN':
        return ["Meja/Kursi", "Peralatan Dapur", "Dispenser/Air", "Alat Prasmanan", "Elektronik Layanan"];
      case 'MAHASISWA':
        return ["Elektronik Kelas", "Infrastruktur Kamar", "Mebel Belajar", "Alat Inventaris"];
      default:
        return ["Elektronik", "Mebel", "Peralatan", "Alat Kerja", "Lain-lain"];
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">
      
      {/* Header Panel */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
            <Layers className="w-6 h-6 text-indigo-600" />
            Data Aset Kelompok
          </h1>
          <p className="text-neutral-500 mt-1">
            Pengelolaan aset sarana dan prasarana berdasarkan unit & kelompok pelaksana.
          </p>
        </div>
        
        <div className="flex flex-wrap gap-2">
          <button 
            type="button"
            onClick={handlePrintAssets}
            className="inline-flex items-center gap-2 bg-neutral-100 hover:bg-neutral-200 text-neutral-800 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all border border-neutral-300 cursor-pointer"
            id="btn-cetak-rekap-aset"
          >
            <Printer className="w-4 h-4 text-neutral-600" />
            Cetak Rekap Aset
          </button>
          <button 
            type="button"
            onClick={openAddModal}
            className="inline-flex items-center gap-2 bg-indigo-600 text-white px-5 py-2.5 rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm focus:ring-4 focus:ring-indigo-100 cursor-pointer"
            id="btn-tambah-aset"
          >
            <Plus className="w-4 h-4 text-white" />
            Tambah Aset Baru
          </button>
        </div>
      </div>

      {/* Access Right Alert Panel */}
      <div className="bg-neutral-50 border border-neutral-200 rounded-2xl p-4 text-sm text-neutral-700 flex items-start gap-3">
        <Info className="w-5 h-5 text-indigo-500 shrink-0 mt-0.5" />
        <div>
          {currentUser ? (
            <p>
              Anda masuk sebagai <strong className="text-neutral-900">{currentUser.name}</strong> dengan unit/peran <strong className="text-indigo-600 uppercase">{(currentUser.role || '').replace('_', ' ')}</strong>. 
              {canManageAsset(activeTab) ? (
                <span> Anda memiliki hak akses penuh untuk <strong>menambah, mengubah, dan menghapus</strong> data aset pada tab <span className="font-semibold text-indigo-600">{GROUP_LABELS[activeTab]}</span>.</span>
              ) : (
                <span> Anda hanya dapat <strong>melihat (Read-Only)</strong> aset pada tab <span className="font-semibold text-neutral-900">{GROUP_LABELS[activeTab]}</span> karena bukan bagian dari kelompok ini.</span>
              )}
            </p>
          ) : (
            <p className="text-neutral-600">
              Silakan login atau hubungi administrator untuk menambahkan dan memperbarui aset kelompok/unit Anda. Saat ini Anda dapat melihat daftar aset unit lain secara bebas.
            </p>
          )}
        </div>
      </div>

      {/* Tab Management Navigation */}
      <div className="border-b border-neutral-200">
        <div className="flex overflow-x-auto pb-px scrollbar-hide gap-1.5">
          {(Object.keys(GROUP_LABELS) as Array<keyof typeof GROUP_LABELS>).map((groupKey) => {
            const isActive = activeTab === groupKey;
            const belongsToThisGroup = currentUser && (
              (groupKey === 'TEKNISI_KANTOR' && (currentUser.role === 'TEKNISI_KANTOR' || currentUser.role === 'PJ_TEKNISI')) ||
              currentUser.role === groupKey
            );
            
            return (
              <button
                key={groupKey}
                onClick={() => setActiveTab(groupKey)}
                id={`tab-group-${groupKey}`}
                className={`flex items-center gap-2 px-5 py-3 border-b-2 font-medium text-sm whitespace-nowrap transition-all duration-200 ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 font-semibold'
                    : 'border-transparent text-neutral-500 hover:text-neutral-950 hover:border-neutral-300'
                }`}
              >
                <span className="text-base">{GROUP_ICONS[groupKey]}</span>
                <span>{GROUP_LABELS[groupKey]}</span>
                {belongsToThisGroup && (
                  <span className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse ml-1" title="Unit Anda" />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Stats Summary Panel */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {/* Total Item stat */}
        <div id="stat-total-aset" className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Total Unit Aset</span>
            <p className="text-2xl font-bold text-neutral-900">{totalItemsCount} <span className="text-xs font-normal text-neutral-500">Unit</span></p>
          </div>
          <div className="p-3 bg-indigo-50 rounded-xl">
            <Box className="w-5 h-5 text-indigo-600" />
          </div>
        </div>

        {/* Good Item stat */}
        <div id="stat-aset-baik" className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Kondisi Baik</span>
            <p className="text-2xl font-bold text-emerald-700">{goodConditionCount} <span className="text-xs font-normal text-neutral-500">Unit</span></p>
          </div>
          <div className="p-3 bg-emerald-50 rounded-xl">
            <CheckCircle className="w-5 h-5 text-emerald-600" />
          </div>
        </div>

        {/* Bad Item stat */}
        <div id="stat-aset-rusak" className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm flex items-center justify-between">
          <div className="space-y-1">
            <span className="text-xs text-neutral-500 uppercase tracking-wider font-semibold">Butuh Perbaikan / Rusak</span>
            <p className="text-2xl font-bold text-amber-700">{badConditionCount} <span className="text-xs font-normal text-neutral-500">Unit</span></p>
          </div>
          <div className="p-3 bg-amber-50 rounded-xl">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
          </div>
        </div>
      </div>

      {/* Filters and List panel */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
        
        {/* Search & Inputs Bar */}
        <div className="p-4 border-b border-neutral-100 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input 
              type="text" 
              placeholder={`Cari aset, kategori, atau lokasi di ${GROUP_LABELS[activeTab]}...`}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              id="search-input-aset"
              className="w-full pl-9 pr-4 py-2 text-sm rounded-xl border border-neutral-200 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>

          <div className="flex items-center gap-2 self-stretch sm:self-auto w-full sm:w-auto">
            <span className="text-xs text-neutral-500 font-medium whitespace-nowrap hidden md:inline">Kondisi:</span>
            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              id="filter-kondisi-aset"
              className="w-full sm:w-44 px-3 py-2 text-sm rounded-xl border border-neutral-200 bg-white outline-none focus:ring-2 focus:ring-indigo-500 transition-all text-neutral-700"
            >
              <option value="">Semua Kondisi</option>
              <option value="Baik">🟢 Baik</option>
              <option value="Perlu Perbaikan">🟡 Perlu Perbaikan</option>
              <option value="Rusak Berat">🔴 Rusak Berat</option>
            </select>
          </div>
        </div>

        {/* Database Table view */}
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs text-neutral-500 uppercase bg-neutral-50/50 border-b border-neutral-100">
              <tr>
                <th className="px-6 py-4 font-medium">ID Aset</th>
                <th className="px-6 py-4 font-medium">Nama Aset</th>
                <th className="px-6 py-4 font-medium">Kategori</th>
                <th className="px-6 py-4 font-medium">Lokasi</th>
                <th className="px-6 py-4 font-medium">Kondisi</th>
                <th className="px-6 py-4 font-medium">Jumlah</th>
                <th className="px-6 py-4 font-medium text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100">
              {filteredItems.map(item => {
                const userCanManage = canManageAsset(item.group);
                return (
                  <tr key={item.id} className="hover:bg-neutral-50/20 transition-colors group">
                    <td className="px-6 py-4 font-mono text-xs font-semibold text-neutral-800 bg-neutral-50/10">
                      {item.id}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-neutral-900">{item.nama}</div>
                      <div className="text-[10px] text-neutral-400 flex items-center gap-1 mt-0.5">
                        <User className="w-3 h-3" /> Oleh: {item.addedBy || 'Sistem'}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-medium text-neutral-600">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-neutral-100 text-neutral-700 text-xs font-normal">
                        <Tag className="w-3 h-3 text-neutral-400" />
                        {item.kategori}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-neutral-600">
                      <span className="flex items-center gap-1 text-xs">
                        <MapPin className="w-3.5 h-3.5 text-neutral-400 shrink-0" />
                        {item.lokasi}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-medium border ${
                        item.kondisi === 'Baik' 
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-100' 
                          : item.kondisi === 'Perlu Perbaikan'
                            ? 'bg-amber-50 text-amber-700 border-amber-100'
                            : 'bg-red-50 text-red-700 border-red-100'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full mr-1.5 ${
                          item.kondisi === 'Baik' 
                            ? 'bg-emerald-500' 
                            : item.kondisi === 'Perlu Perbaikan'
                              ? 'bg-amber-500'
                              : 'bg-red-500'
                        }`} />
                        {item.kondisi}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-neutral-900 font-bold">
                      {item.jumlah} <span className="text-xs font-normal text-neutral-500">unit</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button 
                          onClick={() => openEditModal(item)}
                          disabled={!userCanManage}
                          className={`p-2 rounded-lg transition-colors ${
                            userCanManage 
                              ? 'text-neutral-500 hover:text-indigo-600 hover:bg-indigo-50' 
                              : 'text-neutral-300 cursor-not-allowed'
                          }`}
                          title={userCanManage ? "Ubah data aset" : "Anda tidak berwenang mengedit aset ini"}
                          id={`btn-edit-aset-${item.id}`}
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button 
                          onClick={() => deleteItem(item)}
                          disabled={!userCanManage}
                          className={`p-2 rounded-lg transition-colors ${
                            userCanManage 
                              ? 'text-neutral-500 hover:text-red-600 hover:bg-red-50' 
                              : 'text-neutral-300 cursor-not-allowed'
                          }`}
                          title={userCanManage ? "Hapus data aset" : "Anda tidak berwenang menghapus aset ini"}
                          id={`btn-hapus-aset-${item.id}`}
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
              
              {/* Empty Data placeholder */}
              {filteredItems.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-16 text-center">
                    <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-neutral-100 mb-4">
                      <Box className="w-6 h-6 text-neutral-400" />
                    </div>
                    <h3 className="text-base font-semibold text-neutral-900 mb-1">Aset kelompok tidak ditemukan</h3>
                    <p className="text-sm text-neutral-500">
                      Belum ada aset terdaftar untuk unit <span className="font-semibold text-indigo-600">{GROUP_LABELS[activeTab]}</span> {searchTerm ? 'yang cocok dengan pencarian Anda.' : '.'}
                    </p>
                    {canManageAsset(activeTab) && !searchTerm && (
                      <button
                        onClick={openAddModal}
                        className="mt-4 px-4 py-2 text-xs font-semibold text-indigo-600 bg-indigo-50 hover:bg-indigo-100 rounded-xl transition-all"
                      >
                        + Tambahkan Inventaris Pertama Anda
                      </button>
                    )}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Overlay Create & Edit Modal Dialog */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-neutral-900/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="relative bg-white rounded-2xl max-w-md w-full shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[90vh]">
            
            {/* Modal Title */}
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
              <h3 className="text-lg font-bold text-neutral-900">
                {editingItem ? 'Ubah Data Aset' : 'Tambah Aset Kelompok'}
              </h3>
              <span className="text-xs px-2.5 py-1 bg-indigo-50 text-indigo-700 font-semibold rounded-full uppercase">
                {GROUP_LABELS[formData.group]}
              </span>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSave} className="p-6 space-y-4 overflow-y-auto">
              
              {/* Group / Unit select - Disabled for non-admins to prevent spoofing/wrong mapping */}
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Kelompok / Unit Pemegang</label>
                <select
                  value={formData.group}
                  onChange={(e) => setFormData(prev => ({ ...prev, group: e.target.value as any }))}
                  disabled={!(currentUser?.role === 'ADMIN' || currentUser?.role === 'PENGELOLA')}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 bg-neutral-50 focus:bg-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all text-neutral-800 font-medium disabled:opacity-75 disabled:cursor-not-allowed"
                  required
                >
                  <option value="TEKNISI_KANTOR">Teknisi Kantor</option>
                  <option value="KEAMANAN">Keamanan</option>
                  <option value="KEBERSIHAN">Kebersihan</option>
                  <option value="LAYANAN">Layanan</option>
                  <option value="MAHASISWA">Inventaris Mahasiswa</option>
                </select>
                <p className="text-[10px] text-neutral-400 mt-1">
                  *(Hanya Admin yang dapat memindahkan kepemilikan aset antar-kelompok)
                </p>
              </div>

              {/* Asset Name text input */}
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Nama Aset / Inventaris</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Vacuum Cleaner, Kipas Angin, HT..."
                  value={formData.nama}
                  onChange={(e) => setFormData(prev => ({ ...prev, nama: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                  required
                  maxLength={100}
                />
              </div>

              {/* Asset Category list dropdown with free entry */}
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Kategori Aset</label>
                <div className="space-y-2">
                  <select
                    onChange={(e) => {
                      if (e.target.value) {
                        setFormData(prev => ({ ...prev, kategori: e.target.value }));
                      }
                    }}
                    value={getPredefinedCategories(formData.group).includes(formData.kategori) ? formData.kategori : ''}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all text-neutral-700 bg-white"
                  >
                    <option value="">-- Pilih Kategori Utama --</option>
                    {getPredefinedCategories(formData.group).map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                    <option value="custom">Kustom... (Ketik manual di bawah)</option>
                  </select>
                  
                  {(!getPredefinedCategories(formData.group).includes(formData.kategori) || formData.kategori === 'custom') && (
                    <input 
                      type="text" 
                      placeholder="Masukkan kategori manual..."
                      value={formData.kategori === 'custom' ? '' : formData.kategori}
                      onChange={(e) => setFormData(prev => ({ ...prev, kategori: e.target.value }))}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                    />
                  )}
                </div>
              </div>

              {/* Lokasi Aset */}
              <div>
                <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Lokasi Penempatan</label>
                <input 
                  type="text" 
                  placeholder="Contoh: Ruang Dosen, Asrama Kamar 2, Pos 4..."
                  value={formData.lokasi}
                  onChange={(e) => setFormData(prev => ({ ...prev, lokasi: e.target.value }))}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all"
                  required
                />
              </div>

              {/* Asset Condition Selection & Quantity */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Kondisi</label>
                  <select
                    value={formData.kondisi}
                    onChange={(e) => setFormData(prev => ({ ...prev, kondisi: e.target.value as any }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 bg-white outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all text-neutral-700"
                    required
                  >
                    <option value="Baik">🟢 Baik</option>
                    <option value="Perlu Perbaikan">🟡 Perlu Perbaikan</option>
                    <option value="Rusak Berat">🔴 Rusak Berat</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-2">Jumlah (Pcs/Unit)</label>
                  <input 
                    type="number" 
                    min={1}
                    value={formData.jumlah}
                    onChange={(e) => setFormData(prev => ({ ...prev, jumlah: Math.max(1, parseInt(e.target.value) || 1) }))}
                    className="w-full px-3 py-2.5 rounded-xl border border-neutral-200 outline-none focus:ring-2 focus:ring-indigo-500 text-sm transition-all text-neutral-800"
                    required
                  />
                </div>
              </div>

              {/* Save or cancel action buttons */}
              <div className="pt-4 border-t border-neutral-100 flex items-center justify-end gap-3 mt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2.5 text-sm font-medium text-neutral-600 hover:bg-neutral-50 rounded-xl transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-colors shadow-md"
                >
                  Simpan Aset
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {/* Online/Offline Warning Bar */}
      {errorText && (
        <div className="text-center text-xs text-amber-700 bg-amber-50 rounded-xl p-3 border border-amber-100 flex items-center justify-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-600" />
          <span>{errorText}</span>
        </div>
      )}

    </div>
  );
}
