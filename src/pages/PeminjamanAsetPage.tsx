import React, { useState, useMemo } from 'react';
import { useAppContext } from '../store';
import { PeminjamanAset, Aset } from '../types';
import { 
  ClipboardList, Plus, Search, Filter, Printer, FileText, CheckCircle2, 
  XCircle, Clock, RotateCcw, Building2, User as UserIcon, Calendar, 
  Trash2, AlertTriangle, Info, Check, X, ShieldAlert, ArrowLeftRight,
  Camera, Upload
} from 'lucide-react';
import SignaturePadModal from '../components/SignaturePadModal';
import { compressImage } from '../utils';

export default function PeminjamanAsetPage() {
  const { 
    currentUser, 
    assets, 
    loans, 
    addLoan, 
    updateLoan, 
    deleteLoan, 
    settings, 
    isOnline,
    users = []
  } = useAppContext();

  // State
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [unitFilter, setUnitFilter] = useState<string>('ALL');
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [selectedLoan, setSelectedLoan] = useState<PeminjamanAset | null>(null);
  const [isPreviewMode, setIsPreviewMode] = useState(false); // For official Print Preview

  // Signature States
  const [isSignatureModalOpen, setIsSignatureModalOpen] = useState(false);
  const [signatureRole, setSignatureRole] = useState<'PEMINJAM' | 'PETUGAS' | null>(null);

  const handleOpenSignatureModal = (role: 'PEMINJAM' | 'PETUGAS') => {
    setSignatureRole(role);
    setIsSignatureModalOpen(true);
  };

  const handleSaveSignature = async (dataUrl: string) => {
    if (!selectedLoan || !signatureRole) return;
    
    const updates = signatureRole === 'PEMINJAM' 
      ? { peminjamTtd: dataUrl } 
      : { petugasTtd: dataUrl };

    try {
      await updateLoan(selectedLoan.id, updates);
      setSelectedLoan(prev => prev ? { ...prev, ...updates } : null);
    } catch (err) {
      console.error("Gagal menyimpan tanda tangan:", err);
    }
  };

  // Form Fields State
  const [peminjamNama, setPeminjamNama] = useState(currentUser?.name || '');
  const [peminjamIdentitas, setPeminjamIdentitas] = useState('');
  const [peminjamWa, setPeminjamWa] = useState(currentUser?.noWa || '');
  const [peminjamUnit, setPeminjamUnit] = useState('MAHASISWA');
  const [customUnit, setCustomUnit] = useState('');
  const [asetId, setAsetId] = useState('CUSTOM');
  const [customAsetNama, setCustomAsetNama] = useState('');
  const [jumlah, setJumlah] = useState<number>(1);
  const [tanggalPinjam, setTanggalPinjam] = useState(new Date().toISOString().split('T')[0]);
  const [tanggalRencanaKembali, setTanggalRencanaKembali] = useState('');
  const [keperluan, setKeperluan] = useState('');
  const [kondisiPinjam, setKondisiPinjam] = useState('Baik');
  const [customKondisi, setCustomKondisi] = useState('');
  const [catatan, setCatatan] = useState('');
  const [fotoBarangUrl, setFotoBarangUrl] = useState<string | null>(null);
  const [fotoBarangUrls, setFotoBarangUrls] = useState<string[]>([]);
  const [formError, setFormError] = useState('');

  // Multiple Borrowed Items State
  const [borrowedItems, setBorrowedItems] = useState<{ id: string; type: string; customName: string; jumlah: number }[]>([
    { id: 'item-1', type: 'SOFA', customName: '', jumlah: 1 }
  ]);

  // Parser to convert serialized string back to individual items
  const parseBorrowedItems = (asetNamaStr: string, defaultQty: number) => {
    const items: { nama: string; jumlah: number }[] = [];
    if (!asetNamaStr) return [{ nama: '-', jumlah: defaultQty }];
    
    const parts = asetNamaStr.split(', ');
    let isValidFormat = true;
    for (const part of parts) {
      const match = part.match(/^(.*?)\s*\((\d+)\s*(?:Unit)?\)$/i);
      if (match) {
        items.push({
          nama: match[1].trim(),
          jumlah: parseInt(match[2], 10) || 1
        });
      } else {
        isValidFormat = false;
        break;
      }
    }
    
    if (isValidFormat && items.length > 0) {
      return items;
    }
    return [{ nama: asetNamaStr, jumlah: defaultQty }];
  };

  // Admin Review State
  const [kondisiKembali, setKondisiKembali] = useState('Baik');
  const [adminCatatan, setAdminCatatan] = useState('');

  const isAdminOrStaff = useMemo(() => {
    if (!currentUser) return false;
    const role = currentUser.role.toUpperCase();
    return ['ADMIN', 'PJ_TEKNISI', 'PENGELOLA', 'TEKNISI_KANTOR', 'PIMPINAN'].includes(role);
  }, [currentUser]);

  const teknisiKantorList = useMemo(() => {
    const list: { id: string; name: string }[] = [];
    
    // Add from users with role TEKNISI_KANTOR
    if (users) {
      users.forEach(u => {
        if (u.role === 'TEKNISI_KANTOR' && u.name) {
          list.push({ id: u.id, name: u.name });
        }
      });
    }
    
    // Add from settings slots
    if (settings) {
      const settingsTechs = [
        settings.nameTek1,
        settings.nameTek2,
        settings.nameTek3,
        settings.nameTek4,
        settings.nameTek5,
        settings.nameTek6,
        settings.nameTek7,
        settings.nameTek8,
        settings.nameTek9,
      ];
      
      settingsTechs.forEach((name, idx) => {
        if (name && name.trim()) {
          const alreadyExists = list.some(item => item.name.toLowerCase() === name.toLowerCase());
          if (!alreadyExists) {
            list.push({ id: `settings-tek-${idx + 1}`, name });
          }
        }
      });
    }

    // Include pjUmumName if not in list
    const defaultPj = settings?.pjUmumName || 'Andi Hasbullah';
    if (!list.some(item => item.name.toLowerCase() === defaultPj.toLowerCase())) {
      list.push({ id: 'default-pj', name: defaultPj });
    }
    
    return list;
  }, [users, settings]);

  // Statistics
  const stats = useMemo(() => {
    const list = loans || [];
    return {
      total: list.length,
      menunggu: list.filter(l => l.status === 'MENUNGGU').length,
      dipinjam: list.filter(l => l.status === 'DIPINJAM').length,
      kembali: list.filter(l => l.status === 'DIKEMBALIKAN').length,
      ditolak: list.filter(l => l.status === 'DITOLAK').length,
    };
  }, [loans]);

  // Filter and Search
  const filteredLoans = useMemo(() => {
    const list = loans || [];
    return list.filter(l => {
      const matchSearch = 
        l.peminjamNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.asetNama.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.id.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchStatus = statusFilter === 'ALL' || l.status === statusFilter;
      const matchUnit = unitFilter === 'ALL' || l.peminjamUnit === unitFilter;
      
      // Regular users only see their own requested loans
      const matchUser = isAdminOrStaff || l.peminjamId === currentUser?.id;

      return matchSearch && matchStatus && matchUnit && matchUser;
    });
  }, [loans, searchQuery, statusFilter, unitFilter, isAdminOrStaff, currentUser]);

  // Selected asset stock checking
  const selectedAssetObj = useMemo(() => {
    return assets.find(a => a.id === asetId);
  }, [assets, asetId]);

  // Handle Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!peminjamNama.trim()) {
      setFormError('Nama peminjam wajib diisi');
      return;
    }
    if (!peminjamWa.trim()) {
      setFormError('Nomor WhatsApp wajib diisi');
      return;
    }
    if (!peminjamUnit.trim() || peminjamUnit === 'CUSTOM') {
      setFormError('Unit kerja / status peminjam wajib diisi atau dipilih');
      return;
    }

    // Validate borrowed items
    if (borrowedItems.length === 0) {
      setFormError('Minimal satu barang harus ditambahkan');
      return;
    }

    for (const item of borrowedItems) {
      if (item.type === 'CUSTOM' && !item.customName.trim()) {
        setFormError('Nama barang manual wajib diisi');
        return;
      }
      if (item.jumlah <= 0) {
        setFormError('Jumlah barang harus lebih dari 0');
        return;
      }
    }

    if (!tanggalPinjam) {
      setFormError('Tanggal peminjaman wajib diisi');
      return;
    }
    if (!tanggalRencanaKembali) {
      setFormError('Rencana tanggal pengembalian wajib diisi');
      return;
    }
    if (new Date(tanggalRencanaKembali) < new Date(tanggalPinjam)) {
      setFormError('Tanggal rencana kembali tidak boleh sebelum tanggal pinjam');
      return;
    }
    if (!keperluan.trim()) {
      setFormError('Keperluan peminjaman wajib diisi');
      return;
    }

    // Format individual item name labels
    const itemStrings = borrowedItems.map(item => {
      let name = '';
      if (item.type === 'SOFA') name = 'Sofa';
      else if (item.type === 'KURSI') name = 'Kursi';
      else if (item.type === 'MEJA') name = 'Meja';
      else name = item.customName.trim();
      return `${name} (${item.jumlah} Unit)`;
    });

    const consolidatedAsetNama = itemStrings.join(', ');
    const totalJumlah = borrowedItems.reduce((acc, curr) => acc + curr.jumlah, 0);

    try {
      await addLoan({
        peminjamNama,
        peminjamId: currentUser?.id || 'GUEST',
        peminjamIdentitas: '-',
        peminjamWa,
        peminjamUnit,
        asetId: 'CUSTOM',
        asetNama: consolidatedAsetNama,
        jumlah: totalJumlah,
        tanggalPinjam,
        tanggalRencanaKembali,
        keperluan,
        status: 'MENUNGGU',
        kondisiPinjam: kondisiPinjam === 'CUSTOM' ? customKondisi : kondisiPinjam,
        catatan,
        fotoBarangUrl: fotoBarangUrls[0] || null,
        fotoBarangUrls: fotoBarangUrls
      });

      // Reset form
      setIsFormOpen(false);
      setPeminjamNama(currentUser?.name || '');
      setPeminjamIdentitas('');
      setPeminjamWa(currentUser?.noWa || '');
      setPeminjamUnit('MAHASISWA');
      setCustomUnit('');
      setAsetId('CUSTOM');
      setCustomAsetNama('');
      setJumlah(1);
      setBorrowedItems([{ id: 'item-1', type: 'SOFA', customName: '', jumlah: 1 }]);
      setTanggalPinjam(new Date().toISOString().split('T')[0]);
      setTanggalRencanaKembali('');
      setKeperluan('');
      setKondisiPinjam('Baik');
      setCustomKondisi('');
      setCatatan('');
      setFotoBarangUrl(null);
      setFotoBarangUrls([]);
    } catch (err) {
      setFormError('Gagal mengirim permohonan peminjaman.');
    }
  };

  // Admin Actions
  const handleApprove = async (loan: PeminjamanAset) => {
    try {
      await updateLoan(loan.id, { 
        status: 'DISETUJUI',
        petugasDiserahkanId: currentUser?.id,
        petugasDiserahkanNama: currentUser?.name
      });
      // Update selected view
      if (selectedLoan?.id === loan.id) {
        setSelectedLoan(prev => prev ? { ...prev, status: 'DISETUJUI', petugasDiserahkanId: currentUser?.id, petugasDiserahkanNama: currentUser?.name } : null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleHandover = async (loan: PeminjamanAset) => {
    try {
      await updateLoan(loan.id, { 
        status: 'DIPINJAM',
        petugasDiserahkanId: currentUser?.id,
        petugasDiserahkanNama: currentUser?.name
      });
      // Update selected view
      if (selectedLoan?.id === loan.id) {
        setSelectedLoan(prev => prev ? { ...prev, status: 'DIPINJAM', petugasDiserahkanId: currentUser?.id, petugasDiserahkanNama: currentUser?.name } : null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReturn = async (loan: PeminjamanAset) => {
    try {
      await updateLoan(loan.id, { 
        status: 'DIKEMBALIKAN',
        tanggalRealisasiKembali: new Date().toISOString().split('T')[0],
        kondisiKembali,
        catatan: adminCatatan || loan.catatan,
        petugasDiterimaId: currentUser?.id,
        petugasDiterimaNama: currentUser?.name
      });
      // Update selected view
      if (selectedLoan?.id === loan.id) {
        setSelectedLoan(prev => prev ? { 
          ...prev, 
          status: 'DIKEMBALIKAN', 
          tanggalRealisasiKembali: new Date().toISOString().split('T')[0],
          kondisiKembali,
          catatan: adminCatatan || loan.catatan,
          petugasDiterimaId: currentUser?.id,
          petugasDiterimaNama: currentUser?.name
        } : null);
      }
      setAdminCatatan('');
    } catch (err) {
      console.error(err);
    }
  };

  const handleReject = async (loan: PeminjamanAset) => {
    try {
      await updateLoan(loan.id, { status: 'DITOLAK' });
      if (selectedLoan?.id === loan.id) {
        setSelectedLoan(prev => prev ? { ...prev, status: 'DITOLAK' } : null);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus arsip peminjaman ini?')) {
      try {
        await deleteLoan(id);
        setSelectedLoan(null);
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Format Indo Dates
  const formatTanggalIndo = (dateStr: string) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BAR (Hidden on print preview if active) */}
      {!isPreviewMode && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
          <div>
            <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
              <ClipboardList className="w-7 h-7 text-indigo-600" />
              Peminjaman Barang Inventaris
            </h1>
            <p className="text-neutral-500 mt-1">
              Pencatatan, pengesahan, dan cetak Berita Acara peminjaman aset Bagian Umum IAI STIBA Makassar.
            </p>
          </div>
          <button
            onClick={() => setIsFormOpen(true)}
            className="flex items-center justify-center gap-2 px-4 py-2.5 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 font-medium transition-all shadow-sm"
          >
            <Plus className="w-5 h-5" />
            Pinjam Barang Baru
          </button>
        </div>
      )}

      {/* STATISTICS CARDS (Hidden on print) */}
      {!isPreviewMode && (
        <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 print:hidden">
          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-3">
            <div className="p-3 bg-neutral-100 rounded-xl text-neutral-600">
              <ClipboardList className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-500">Total Pengajuan</p>
              <p className="text-xl font-bold text-neutral-900">{stats.total}</p>
            </div>
          </div>
          
          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-3">
            <div className="p-3 bg-amber-50 rounded-xl text-amber-600">
              <Clock className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <p className="text-xs text-neutral-500">Menunggu Acc</p>
              <p className="text-xl font-bold text-amber-600">{stats.menunggu}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-3">
            <div className="p-3 bg-blue-50 rounded-xl text-blue-600">
              <ArrowLeftRight className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-500">Sedang Dipinjam</p>
              <p className="text-xl font-bold text-blue-600">{stats.dipinjam}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-3">
            <div className="p-3 bg-green-50 rounded-xl text-green-600">
              <CheckCircle2 className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-500">Telah Kembali</p>
              <p className="text-xl font-bold text-green-600">{stats.kembali}</p>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex items-center gap-3 col-span-2 lg:col-span-1">
            <div className="p-3 bg-red-50 rounded-xl text-red-600">
              <XCircle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs text-neutral-500">Ditolak</p>
              <p className="text-xl font-bold text-red-600">{stats.ditolak}</p>
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD CONTENT (Hidden on print preview if active) */}
      {!isPreviewMode && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start print:hidden">
          
          {/* LEFT: LOANS LISTING */}
          <div className="lg:col-span-2 space-y-4">
            {/* Search and Filters */}
            <div className="bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm flex flex-col md:flex-row gap-3">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-2.5 w-5 h-5 text-neutral-400" />
                <input
                  type="text"
                  placeholder="Cari nama peminjam, nama aset, atau kode..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>
              <div className="flex gap-2">
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="ALL">Semua Status</option>
                  <option value="MENUNGGU">MENUNGGU ACC</option>
                  <option value="DISETUJUI">DISETUJUI</option>
                  <option value="DIPINJAM">SEDANG DIPINJAM</option>
                  <option value="DIKEMBALIKAN">TELAH KEMBALI</option>
                  <option value="DITOLAK">DITOLAK</option>
                </select>
                <select
                  value={unitFilter}
                  onChange={e => setUnitFilter(e.target.value)}
                  className="px-3 py-2 text-sm rounded-xl border border-neutral-300 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                >
                  <option value="ALL">Semua Unit</option>
                  <option value="MAHASISWA">Mahasiswa</option>
                  <option value="DOSEN">Dosen</option>
                  <option value="ASRAMA">Asrama / Ustazah</option>
                  <option value="UMUM">Staf / Kantor / Umum</option>
                </select>
              </div>
            </div>

            {/* List */}
            <div className="space-y-3">
              {filteredLoans.length === 0 ? (
                <div className="bg-white py-12 px-4 rounded-2xl border border-neutral-200 shadow-sm text-center">
                  <ClipboardList className="w-12 h-12 text-neutral-300 mx-auto mb-3" />
                  <p className="text-neutral-500 font-medium">Belum ada arsip peminjaman yang cocok</p>
                  <p className="text-neutral-400 text-xs mt-1">Gunakan tombol "Pinjam Barang Baru" untuk merekam pengajuan baru.</p>
                </div>
              ) : (
                filteredLoans.map(loan => {
                  const isSelected = selectedLoan?.id === loan.id;
                  let statusBg = 'bg-neutral-100 text-neutral-700';
                  let statusText = 'Menunggu';

                  if (loan.status === 'DISETUJUI') {
                    statusBg = 'bg-indigo-50 text-indigo-700 border border-indigo-200';
                    statusText = 'Disetujui (Siap Diambil)';
                  } else if (loan.status === 'DIPINJAM') {
                    statusBg = 'bg-blue-50 text-blue-700 border border-blue-200';
                    statusText = 'Sedang Dipinjam';
                  } else if (loan.status === 'DIKEMBALIKAN') {
                    statusBg = 'bg-green-50 text-green-700 border border-green-200';
                    statusText = 'Telah Kembali';
                  } else if (loan.status === 'DITOLAK') {
                    statusBg = 'bg-red-50 text-red-700 border border-red-200';
                    statusText = 'Ditolak';
                  }

                  return (
                    <div
                      key={loan.id}
                      onClick={() => {
                        setSelectedLoan(loan);
                        setKondisiKembali(loan.kondisiKembali || 'Baik');
                        setAdminCatatan(loan.catatan || '');
                      }}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer bg-white ${
                        isSelected 
                          ? 'border-indigo-600 ring-2 ring-indigo-50/50 shadow-md' 
                          : 'border-neutral-200 hover:border-neutral-300 shadow-sm'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div>
                          <span className="text-[10px] font-mono bg-neutral-100 text-neutral-600 px-2 py-0.5 rounded-md font-bold">
                            {loan.id}
                          </span>
                          <h3 className="text-sm font-bold text-neutral-900 mt-1">
                            {loan.asetNama} <span className="text-indigo-600">({loan.jumlah}x)</span>
                          </h3>
                        </div>
                        <span className={`text-[11px] font-bold px-2 py-1 rounded-lg ${statusBg}`}>
                          {statusText}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-y-2 mt-3 pt-3 border-t border-neutral-100 text-xs text-neutral-500">
                        <div className="flex items-center gap-1.5">
                          <UserIcon className="w-3.5 h-3.5" />
                          <span className="truncate max-w-[150px]">{loan.peminjamNama}</span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end">
                          <Building2 className="w-3.5 h-3.5" />
                          <span>{loan.peminjamUnit}</span>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-3.5 h-3.5" />
                          <span>Pinjam: {loan.tanggalPinjam.split('-').reverse().join('/')}</span>
                        </div>
                        <div className="flex items-center gap-1.5 justify-end text-neutral-600 font-medium">
                          <Clock className="w-3.5 h-3.5 text-neutral-400" />
                          <span>Kembali: {loan.tanggalRencanaKembali.split('-').reverse().join('/')}</span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* RIGHT: DETAIL DISPLAY PANEL */}
          <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
            {selectedLoan ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between pb-4 border-b border-neutral-100">
                  <h2 className="font-bold text-neutral-900 text-base">Detail Peminjaman</h2>
                  <span className="text-[11px] font-mono font-bold bg-neutral-100 text-neutral-600 px-2.5 py-1 rounded-lg">
                    {selectedLoan.id}
                  </span>
                </div>

                {/* Main attributes */}
                <div className="space-y-4">
                  <div>
                    <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider">Aset / Barang yang Dipinjam</p>
                    <div className="mt-1.5 space-y-1.5 bg-neutral-50 p-3 rounded-xl border border-neutral-150">
                      {parseBorrowedItems(selectedLoan.asetNama, selectedLoan.jumlah).map((item, idx) => (
                        <div key={idx} className="flex justify-between items-center text-sm">
                          <span className="font-bold text-neutral-800">{item.nama}</span>
                          <span className="text-xs font-bold bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full">
                            {item.jumlah} Unit
                          </span>
                        </div>
                      ))}
                      <div className="border-t border-neutral-200/60 pt-1.5 flex justify-between items-center text-xs font-bold text-neutral-500">
                        <span>Total Akumulasi:</span>
                        <span>{selectedLoan.jumlah} Unit</span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 bg-neutral-50 p-3 rounded-xl border border-neutral-150">
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase font-bold">Tanggal Pinjam</p>
                      <p className="text-xs font-bold text-neutral-800 mt-0.5">{formatTanggalIndo(selectedLoan.tanggalPinjam)}</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-neutral-400 uppercase font-bold">Rencana Kembali</p>
                      <p className="text-xs font-bold text-red-700 mt-0.5">{formatTanggalIndo(selectedLoan.tanggalRencanaKembali)}</p>
                    </div>
                  </div>

                  {selectedLoan.tanggalRealisasiKembali && (
                    <div className="p-3 bg-green-50 rounded-xl border border-green-200 text-green-800">
                      <p className="text-[10px] text-green-600 uppercase font-bold">Realisasi Dikembalikan</p>
                      <p className="text-xs font-extrabold mt-0.5">{formatTanggalIndo(selectedLoan.tanggalRealisasiKembali)}</p>
                      {selectedLoan.kondisiKembali && (
                        <p className="text-[11px] mt-1">Kondisi saat kembali: <span className="font-bold">{selectedLoan.kondisiKembali}</span></p>
                      )}
                    </div>
                  )}

                  <div className="border-t border-neutral-100 pt-3">
                    <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider">Identitas Peminjam</p>
                    <div className="mt-1.5 space-y-1.5 text-sm text-neutral-700">
                      <p><span className="font-medium text-neutral-400">Nama Lengkap Peminjam:</span> <span className="font-bold text-neutral-900">{selectedLoan.peminjamNama}</span></p>
                      <p><span className="font-medium text-neutral-400">Unit Kerja/status peminjam:</span> <span className="font-bold text-neutral-900">{selectedLoan.peminjamUnit}</span></p>
                      <p>
                        <span className="font-medium text-neutral-400">No WA peminjam:</span>{' '}
                        <a 
                          href={`https://wa.me/${selectedLoan.peminjamWa.replace(/\D/g, '')}`} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="text-indigo-600 hover:underline font-bold"
                        >
                          {selectedLoan.peminjamWa}
                        </a>
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-neutral-100 pt-3">
                    <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider">Kebutuhan & Catatan</p>
                    <div className="mt-1.5 space-y-1.5 text-xs text-neutral-700 bg-neutral-50 p-3 rounded-lg border border-neutral-200">
                      <p><span className="font-bold block text-neutral-500">Tujuan/Keperluan Peminjam:</span> {selectedLoan.keperluan}</p>
                      <p><span className="font-bold block text-neutral-500 mt-2">Kondisi saat diserahkan:</span> <span className="text-indigo-700 font-bold">{selectedLoan.kondisiPinjam}</span></p>
                      {selectedLoan.catatan && (
                        <p><span className="font-bold block text-neutral-500 mt-2">Catatan Tambahan:</span> {selectedLoan.catatan}</p>
                      )}
                    </div>
                  </div>

                  {(selectedLoan.fotoBarangUrls && selectedLoan.fotoBarangUrls.length > 0) ? (
                    <div className="border-t border-neutral-100 pt-3">
                      <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider mb-1.5">Foto Barang yang Dipinjam ({selectedLoan.fotoBarangUrls.length} Foto)</p>
                      <div className="grid grid-cols-2 gap-2">
                        {selectedLoan.fotoBarangUrls.map((url, idx) => (
                          <div key={idx} className="relative rounded-lg border border-neutral-200 overflow-hidden bg-neutral-50 flex items-center justify-center p-1">
                            <img 
                              src={url} 
                              alt={`Foto Barang ${idx + 1}`} 
                              className="max-h-32 object-contain rounded w-full"
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute bottom-1.5 left-1.5 bg-black/60 text-white text-[8px] px-1 py-0.5 rounded font-mono">
                              {idx + 1}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : selectedLoan.fotoBarangUrl ? (
                    <div className="border-t border-neutral-100 pt-3">
                      <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider">Foto Barang yang Dipinjam</p>
                      <div className="mt-1.5 rounded-lg border border-neutral-200 overflow-hidden bg-neutral-50 flex items-center justify-center p-2">
                        <img 
                          src={selectedLoan.fotoBarangUrl} 
                          alt="Foto Barang" 
                          className="max-h-48 object-contain rounded"
                          referrerPolicy="no-referrer"
                        />
                      </div>
                    </div>
                  ) : null}

                  {/* Officers Signatures log */}
                  {(selectedLoan.petugasDiserahkanNama || selectedLoan.petugasDiterimaNama) && (
                    <div className="border-t border-neutral-100 pt-3 space-y-1.5 text-xs text-neutral-500">
                      {selectedLoan.petugasDiserahkanNama && (
                        <p>✓ Diserahkan oleh: <span className="font-bold text-neutral-700">{selectedLoan.petugasDiserahkanNama}</span></p>
                      )}
                      {selectedLoan.petugasDiterimaNama && (
                        <p>✓ Diterima kembali oleh: <span className="font-bold text-neutral-700">{selectedLoan.petugasDiterimaNama}</span></p>
                      )}
                    </div>
                  )}

                  {/* Tanda Tangan Digital Panel */}
                  <div className="border-t border-neutral-100 pt-3 space-y-2">
                    <p className="text-[11px] text-neutral-400 uppercase font-bold tracking-wider">Tanda Tangan Digital Berita Acara</p>
                    <div className="grid grid-cols-2 gap-3 text-xs">
                      <div className="p-3 border border-neutral-200 rounded-xl bg-neutral-50 text-center flex flex-col justify-between h-28">
                        <p className="font-bold text-[10px] text-neutral-500 uppercase">Peminjam</p>
                        {selectedLoan.peminjamTtd ? (
                          <div className="bg-white p-1 rounded-lg border border-neutral-200 flex-1 flex items-center justify-center overflow-hidden">
                            <img src={selectedLoan.peminjamTtd} alt="Ttd Peminjam" className="max-h-12 object-contain" />
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenSignatureModal('PEMINJAM')}
                            className="w-full py-2 px-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-[10px] transition"
                          >
                            Tanda Tangan
                          </button>
                        )}
                      </div>
                      <div className="p-3 border border-neutral-200 rounded-xl bg-neutral-50 text-center flex flex-col justify-between h-28">
                        <p className="font-bold text-[10px] text-neutral-500 uppercase">Petugas</p>
                        {selectedLoan.petugasTtd ? (
                          <div className="bg-white p-1 rounded-lg border border-neutral-200 flex-1 flex items-center justify-center overflow-hidden">
                            <img src={selectedLoan.petugasTtd} alt="Ttd Petugas" className="max-h-12 object-contain" />
                          </div>
                        ) : (
                          <button
                            onClick={() => handleOpenSignatureModal('PETUGAS')}
                            className="w-full py-2 px-2 bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg font-bold text-[10px] transition"
                          >
                            Tanda Tangan
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Print button & Administrative Controls */}
                <div className="border-t border-neutral-100 pt-4 space-y-3">
                  
                  {/* GENERATE PRINT OUT BERITA ACARA */}
                  {['DISETUJUI', 'DIPINJAM', 'DIKEMBALIKAN'].includes(selectedLoan.status) && (
                    <button
                      onClick={() => setIsPreviewMode(true)}
                      className="flex items-center justify-center gap-2 w-full px-4 py-2.5 bg-neutral-900 text-white text-sm font-bold rounded-xl hover:bg-black transition-all shadow"
                    >
                      <Printer className="w-4 h-4" />
                      Cetak Berita Acara (BA)
                    </button>
                  )}

                  {/* ADMIN REVIEW BOX */}
                  {isAdminOrStaff && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-3">
                      <p className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                        <ShieldAlert className="w-4 h-4 text-slate-600" />
                        Panel Kontrol Bagian Umum
                      </p>

                      {/* Dropdown Petugas Lapangan yang Menyerahkan */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Pihak Pertama (Nama Petugas)
                        </label>
                        <select
                          value={
                            selectedLoan.petugasDiserahkanNama
                              ? (teknisiKantorList.some(tk => tk.name === selectedLoan.petugasDiserahkanNama)
                                ? selectedLoan.petugasDiserahkanNama
                                : 'CUSTOM')
                              : ''
                          }
                          onChange={async (e) => {
                            const val = e.target.value;
                            try {
                              if (val === 'CUSTOM') {
                                await updateLoan(selectedLoan.id, { petugasDiserahkanNama: 'Input Manual' });
                                setSelectedLoan(prev => prev ? { ...prev, petugasDiserahkanNama: 'Input Manual' } : null);
                              } else {
                                await updateLoan(selectedLoan.id, { petugasDiserahkanNama: val });
                                setSelectedLoan(prev => prev ? { ...prev, petugasDiserahkanNama: val } : null);
                              }
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                          className="w-full p-2 bg-neutral-50 rounded-lg border border-neutral-300 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer"
                        >
                          <option value="">-- Pilih Petugas Lapangan --</option>
                          {teknisiKantorList.map(tk => (
                            <option key={tk.id} value={tk.name}>{tk.name}</option>
                          ))}
                          <option value="CUSTOM">Input Manual (Lainnya)...</option>
                        </select>
                      </div>

                      {/* Input Manual Nama Petugas */}
                      {selectedLoan.petugasDiserahkanNama && !teknisiKantorList.some(tk => tk.name === selectedLoan.petugasDiserahkanNama) && (
                        <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5 animate-in slide-in-from-top-2 duration-150">
                          <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                            Nama Petugas (Input Manual) *
                          </label>
                          <input
                            type="text"
                            value={selectedLoan.petugasDiserahkanNama === 'Input Manual' ? '' : selectedLoan.petugasDiserahkanNama}
                            onChange={async (e) => {
                              const val = e.target.value;
                              try {
                                await updateLoan(selectedLoan.id, { petugasDiserahkanNama: val });
                                setSelectedLoan(prev => prev ? { ...prev, petugasDiserahkanNama: val } : null);
                              } catch (err) {
                                console.error(err);
                              }
                            }}
                            placeholder="Masukkan nama petugas..."
                            className="w-full p-2 bg-neutral-50 rounded-lg border border-neutral-300 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        </div>
                      )}

                      {/* Jabatan Pihak Pertama (Input Manual) */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Jabatan Pihak Pertama (Input Manual)
                        </label>
                        <input
                          type="text"
                          value={selectedLoan.petugasDiserahkanJabatan || ''}
                          onChange={async (e) => {
                            const val = e.target.value;
                            try {
                              await updateLoan(selectedLoan.id, { petugasDiserahkanJabatan: val });
                              setSelectedLoan(prev => prev ? { ...prev, petugasDiserahkanJabatan: val } : null);
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                          placeholder="Contoh: Staf Teknisi, Staff Bagian Umum, dll."
                          className="w-full p-2 bg-neutral-50 rounded-lg border border-neutral-300 text-xs font-medium focus:ring-2 focus:ring-indigo-500 outline-none"
                        />
                      </div>

                      {/* Dropdown Koreksi/Ubah Status Peminjaman */}
                      <div className="bg-white p-3 rounded-xl border border-slate-200 space-y-1.5">
                        <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                          Status Peminjaman (Bisa Diubah jika Salah Pilih) *
                        </label>
                        <select
                          value={selectedLoan.status}
                          onChange={async (e) => {
                            const newStatus = e.target.value as PeminjamanAset['status'];
                            try {
                              const updates: Partial<PeminjamanAset> = { status: newStatus };
                              if (newStatus === 'DIKEMBALIKAN') {
                                updates.tanggalRealisasiKembali = selectedLoan.tanggalRealisasiKembali || new Date().toISOString().split('T')[0];
                                updates.kondisiKembali = selectedLoan.kondisiKembali || 'Baik';
                                updates.petugasDiterimaId = selectedLoan.petugasDiterimaId || currentUser?.id;
                                updates.petugasDiterimaNama = selectedLoan.petugasDiterimaNama || currentUser?.name;
                              }
                              await updateLoan(selectedLoan.id, updates);
                              setSelectedLoan(prev => prev ? { ...prev, ...updates } : null);
                            } catch (err) {
                              console.error(err);
                            }
                          }}
                          className="w-full p-2 bg-indigo-50 hover:bg-indigo-100 text-indigo-900 font-bold rounded-lg border border-indigo-200 text-xs focus:ring-2 focus:ring-indigo-500 outline-none cursor-pointer transition-colors"
                        >
                          <option value="MENUNGGU">MENUNGGU (Menunggu Persetujuan)</option>
                          <option value="DISETUJUI">DISETUJUI (Disetujui / Belum Diambil)</option>
                          <option value="DIPINJAM">DIPINJAM (Sedang Dipinjam)</option>
                          <option value="DIKEMBALIKAN">DIKEMBALIKAN (Telah Kembali / Selesai)</option>
                          <option value="DITOLAK">DITOLAK (Ditolak / Batal)</option>
                        </select>
                      </div>

                      {/* Status: MENUNGGU -> Approve / Reject */}
                      {selectedLoan.status === 'MENUNGGU' && (
                        <div className="grid grid-cols-2 gap-2">
                          <button
                            onClick={() => handleApprove(selectedLoan)}
                            className="flex items-center justify-center gap-1 py-2 px-3 bg-indigo-600 text-white rounded-lg font-bold text-xs hover:bg-indigo-700 transition"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Setujui
                          </button>
                          <button
                            onClick={() => handleReject(selectedLoan)}
                            className="flex items-center justify-center gap-1 py-2 px-3 bg-red-100 text-red-700 rounded-lg font-bold text-xs hover:bg-red-200 transition"
                          >
                            <X className="w-3.5 h-3.5" />
                            Tolak
                          </button>
                        </div>
                      )}

                      {/* Status: DISETUJUI -> Mark as Borrowed (Diserahkan) */}
                      {selectedLoan.status === 'DISETUJUI' && (
                        <button
                          onClick={() => handleHandover(selectedLoan)}
                          className="w-full py-2 px-3 bg-blue-600 text-white rounded-lg font-bold text-xs hover:bg-blue-700 transition"
                        >
                          Konfirmasi Penyerahan (Dipinjam)
                        </button>
                      )}

                      {/* Status: DIPINJAM -> Mark as Returned (Dikembalikan) */}
                      {selectedLoan.status === 'DIPINJAM' && (
                        <div className="space-y-3 pt-2 border-t border-slate-200">
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Kondisi saat Kembali</label>
                            <select
                              value={kondisiKembali}
                              onChange={e => setKondisiKembali(e.target.value)}
                              className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs"
                            >
                              <option value="Baik">Baik & Berfungsi</option>
                              <option value="Perlu Perbaikan">Rusak Ringan / Perlu Perbaikan</option>
                              <option value="Rusak Berat">Rusak Berat / Hilang</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Catatan Pengembalian</label>
                            <textarea
                              rows={2}
                              value={adminCatatan}
                              onChange={e => setAdminCatatan(e.target.value)}
                              placeholder="Masukkan catatan jika ada kerusakan/kehilangan..."
                              className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs outline-none"
                            />
                          </div>
                          <button
                            onClick={() => handleReturn(selectedLoan)}
                            className="w-full py-2 px-3 bg-green-600 text-white rounded-lg font-bold text-xs hover:bg-green-700 transition"
                          >
                            Konfirmasi Pengembalian Barang
                          </button>
                        </div>
                      )}

                      {selectedLoan.status === 'DIKEMBALIKAN' && (
                        <div className="space-y-3 pt-2 border-t border-slate-200">
                          <div className="text-xs text-green-700 font-medium bg-green-100/50 p-2 rounded border border-green-200 text-center font-bold">
                            ✓ Peminjaman selesai. Barang telah dikembalikan.
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Kondisi saat Kembali</label>
                            <select
                              value={selectedLoan.kondisiKembali || 'Baik'}
                              onChange={async (e) => {
                                const val = e.target.value;
                                try {
                                  await updateLoan(selectedLoan.id, { kondisiKembali: val });
                                  setSelectedLoan(prev => prev ? { ...prev, kondisiKembali: val } : null);
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs font-medium text-neutral-800"
                            >
                              <option value="Baik">Baik & Berfungsi</option>
                              <option value="Perlu Perbaikan">Rusak Ringan / Perlu Perbaikan</option>
                              <option value="Rusak Berat">Rusak Berat / Hilang</option>
                            </select>
                          </div>
                          <div>
                            <label className="block text-[10px] font-bold text-slate-600 uppercase mb-1">Catatan Pengembalian</label>
                            <textarea
                              rows={2}
                              value={selectedLoan.catatan || ''}
                              onChange={async (e) => {
                                const val = e.target.value;
                                try {
                                  await updateLoan(selectedLoan.id, { catatan: val });
                                  setSelectedLoan(prev => prev ? { ...prev, catatan: val } : null);
                                } catch (err) {
                                  console.error(err);
                                }
                              }}
                              placeholder="Masukkan catatan jika ada kerusakan/kehilangan..."
                              className="w-full p-2 bg-white rounded-lg border border-slate-300 text-xs outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {selectedLoan.status === 'DITOLAK' && (
                        <div className="text-xs text-red-700 font-medium bg-red-100/50 p-2 rounded border border-red-200 text-center font-bold">
                          Pengajuan ini telah ditolak oleh petugas.
                        </div>
                      )}
                    </div>
                  )}

                  {/* DELETE OPTION (Admin or creator can delete pending) */}
                  {(isAdminOrStaff || selectedLoan.status === 'MENUNGGU') && (
                    <button
                      onClick={() => handleDelete(selectedLoan.id)}
                      className="flex items-center justify-center gap-1.5 w-full py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-all"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Hapus Arsip Peminjaman
                    </button>
                  )}
                </div>
              </div>
            ) : (
              <div className="py-12 text-center text-neutral-400">
                <Info className="w-8 h-8 mx-auto mb-2 text-neutral-300" />
                <p className="text-sm font-medium">Pilih arsip peminjaman dari daftar sebelah kiri untuk mengelola detail atau mencetak berita acara formal.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* FORM MODAL (Hidden on print) */}
      {isFormOpen && (
        <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 print:hidden animate-in fade-in">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto flex flex-col animate-in zoom-in-95 duration-150">
            {/* Form Header */}
            <div className="p-6 border-b border-neutral-100 flex items-center justify-between">
              <h2 className="text-lg font-bold text-neutral-950 flex items-center gap-2">
                <ClipboardList className="w-5 h-5 text-indigo-600" />
                Pengajuan Peminjaman Barang
              </h2>
              <button 
                onClick={() => setIsFormOpen(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form Body */}
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
              {formError && (
                <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs font-bold rounded-lg flex items-center gap-2 animate-in shake">
                  <AlertTriangle className="w-4 h-4 flex-shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Peminjam Info */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold uppercase text-indigo-600 tracking-wider">Informasi Peminjam</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Nama Lengkap Peminjam *</label>
                    <input
                      type="text"
                      required
                      value={peminjamNama}
                      onChange={e => setPeminjamNama(e.target.value)}
                      placeholder="Masukkan nama lengkap peminjam..."
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-neutral-700 mb-1">No WA peminjam *</label>
                    <input
                      type="text"
                      required
                      value={peminjamWa}
                      onChange={e => setPeminjamWa(e.target.value)}
                      placeholder="Contoh: 0852xxxx"
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Unit Kerja/status peminjam *</label>
                    <select
                      value={['MAHASISWA', 'DOSEN', 'ASRAMA', 'UMUM'].includes(peminjamUnit) ? peminjamUnit : 'CUSTOM'}
                      onChange={e => {
                        const val = e.target.value;
                        if (val === 'CUSTOM') {
                          setPeminjamUnit('CUSTOM');
                          setCustomUnit('');
                        } else {
                          setPeminjamUnit(val);
                        }
                      }}
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    >
                      <option value="MAHASISWA">Mahasiswa / Organisasi Kampus</option>
                      <option value="DOSEN">Dosen / Tenaga Pengajar</option>
                      <option value="ASRAMA">Asrama / Staff Pengawas Asrama</option>
                      <option value="UMUM">Kantor / Bagian Umum / Staff Kampus</option>
                      <option value="CUSTOM">Input Manual (Lainnya)...</option>
                    </select>
                  </div>

                  {/* Input Manual Unit Kerja / Status Peminjam */}
                  {(!['MAHASISWA', 'DOSEN', 'ASRAMA', 'UMUM'].includes(peminjamUnit)) && (
                    <div className="col-span-2 animate-in slide-in-from-top-2 duration-150">
                      <label className="block text-[11px] font-bold text-neutral-500 mb-1">Masukkan Unit Kerja/status peminjam Secara Manual *</label>
                      <input
                        type="text"
                        required
                        value={peminjamUnit === 'CUSTOM' ? customUnit : peminjamUnit}
                        onChange={e => {
                          const val = e.target.value;
                          setCustomUnit(val);
                          setPeminjamUnit(val);
                        }}
                        placeholder="Contoh: Unit IT, Lab Bahasa, Panitia Kajian, Dll..."
                        className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                      />
                    </div>
                  )}
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Tujuan/Keperluan Peminjam *</label>
                    <textarea
                      required
                      rows={2}
                      value={keperluan}
                      onChange={e => setKeperluan(e.target.value)}
                      placeholder="Tulis alasan, kegiatan, atau keperluan detail..."
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Aset / Barang Info */}
              <div className="space-y-4 pt-3 border-t border-neutral-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase text-indigo-600 tracking-wider">Barang / Aset yang Dipinjam</h3>
                  <button
                    type="button"
                    onClick={() => setBorrowedItems(prev => [...prev, { id: `item-${Date.now()}-${Math.random()}`, type: 'SOFA', customName: '', jumlah: 1 }])}
                    className="flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:text-indigo-800 bg-indigo-50 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition duration-150"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    Tambah Barang
                  </button>
                </div>

                <div className="space-y-3">
                  {borrowedItems.map((item, index) => (
                    <div key={item.id} className="p-3.5 bg-neutral-50 rounded-xl border border-neutral-200 relative space-y-3">
                      <div className="flex items-center justify-between pb-1.5 border-b border-neutral-150">
                        <span className="text-xs font-bold text-neutral-500">Barang #{index + 1}</span>
                        {borrowedItems.length > 1 && (
                          <button
                            type="button"
                            onClick={() => setBorrowedItems(prev => prev.filter(i => i.id !== item.id))}
                            className="text-neutral-400 hover:text-red-500 hover:bg-red-50 p-1 rounded-md transition"
                            title="Hapus barang"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-neutral-600 mb-1">Pilih Barang *</label>
                          <select
                            value={item.type}
                            onChange={e => {
                              const val = e.target.value;
                              setBorrowedItems(prev => prev.map(i => i.id === item.id ? { ...i, type: val, customName: '' } : i));
                            }}
                            className="w-full p-2 text-xs bg-white rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none font-medium"
                          >
                            <option value="SOFA">Sofa</option>
                            <option value="KURSI">Kursi</option>
                            <option value="MEJA">Meja</option>
                            <option value="CUSTOM">Input Manual (Lainnya)...</option>
                          </select>
                        </div>

                        <div>
                          <label className="block text-[11px] font-bold text-neutral-600 mb-1">Jumlah Unit *</label>
                          <input
                            type="number"
                            required
                            min={1}
                            value={item.jumlah}
                            onChange={e => {
                              const val = parseInt(e.target.value, 10) || 1;
                              setBorrowedItems(prev => prev.map(i => i.id === item.id ? { ...i, jumlah: val } : i));
                            }}
                            className="w-full p-2 text-xs bg-white rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none font-semibold"
                          />
                        </div>
                      </div>

                      {item.type === 'CUSTOM' && (
                        <div className="animate-in slide-in-from-top-2 duration-150">
                          <label className="block text-[11px] font-bold text-neutral-600 mb-1">Masukkan Nama Barang Secara Manual *</label>
                          <input
                            type="text"
                            required
                            value={item.customName}
                            onChange={e => {
                              const val = e.target.value;
                              setBorrowedItems(prev => prev.map(i => i.id === item.id ? { ...i, customName: val } : i));
                            }}
                            placeholder="Contoh: Proyektor Epson, Sound System portable, dll..."
                            className="w-full p-2 text-xs bg-white rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                          />
                        </div>
                      )}
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Kondisi saat Diserahkan *</label>
                  <select
                    value={['Baik', 'Perlu Perbaikan'].includes(kondisiPinjam) ? kondisiPinjam : 'CUSTOM'}
                    onChange={e => {
                      const val = e.target.value;
                      if (val === 'CUSTOM') {
                        setKondisiPinjam('CUSTOM');
                        setCustomKondisi('');
                      } else {
                        setKondisiPinjam(val);
                      }
                    }}
                    className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="Baik">Baik & Berfungsi Baik</option>
                    <option value="Perlu Perbaikan">Normal (Minor defect)</option>
                    <option value="CUSTOM">Input Manual (Lainnya)...</option>
                  </select>
                </div>

                {(!['Baik', 'Perlu Perbaikan'].includes(kondisiPinjam)) && (
                  <div className="animate-in slide-in-from-top-2 duration-150">
                    <label className="block text-[11px] font-bold text-neutral-500 mb-1">Masukkan Kondisi Barang Secara Manual *</label>
                    <input
                      type="text"
                      required
                      value={kondisiPinjam === 'CUSTOM' ? customKondisi : kondisiPinjam}
                      onChange={e => {
                        const val = e.target.value;
                        setCustomKondisi(val);
                        setKondisiPinjam(val);
                      }}
                      placeholder="Contoh: Sangat Baik, Rusak di bagian tombol, dll..."
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                )}

                {/* Foto Barang yang Ingin Dipinjam */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-neutral-700 mb-1">Foto Barang yang Ingin Dipinjam (Bisa Beberapa Foto - Opsional)</label>
                  
                  {fotoBarangUrls.length > 0 && (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mb-2">
                      {fotoBarangUrls.map((url, idx) => (
                        <div key={idx} className="relative aspect-video bg-neutral-100 rounded-lg border border-neutral-300 overflow-hidden flex items-center justify-center group">
                          <img src={url} alt={`Foto Barang ${idx + 1}`} className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={() => {
                              setFotoBarangUrls(prev => prev.filter((_, i) => i !== idx));
                            }}
                            className="absolute top-1 right-1 p-1 bg-black/60 hover:bg-black/80 text-white rounded-full transition opacity-90 sm:opacity-0 group-hover:opacity-100"
                            title="Hapus foto"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[9px] px-1.5 py-0.5 rounded-md font-mono">
                            {idx + 1}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="relative border-2 border-dashed border-neutral-300 hover:border-indigo-400 bg-neutral-50 hover:bg-neutral-50/50 rounded-xl p-4 transition duration-150 flex flex-col items-center justify-center text-center">
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      multiple
                      onChange={async (e) => {
                        if (e.target.files && e.target.files.length > 0) {
                          const files = Array.from(e.target.files);
                          for (const file of files) {
                            const reader = new FileReader();
                            await new Promise<void>((resolve) => {
                              reader.onloadend = async () => {
                                const base64 = reader.result as string;
                                try {
                                  const compressed = await compressImage(base64);
                                  setFotoBarangUrls(prev => [...prev, compressed]);
                                } catch (err) {
                                  console.error("Gagal kompres foto:", err);
                                }
                                resolve();
                              };
                              reader.readAsDataURL(file as Blob);
                            });
                          }
                        }
                      }}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-10"
                    />
                    <Camera className="w-6 h-6 text-neutral-400 mb-1" />
                    <p className="text-xs font-semibold text-neutral-600">Ambil / Tambahkan Foto Barang</p>
                    <p className="text-[9px] text-neutral-400 mt-0.5">Mendukung beberapa foto (Kamera / Unggah)</p>
                  </div>
                </div>
              </div>

              {/* Schedule Info */}
              <div className="space-y-3 pt-3 border-t border-neutral-100">
                <h3 className="text-xs font-bold uppercase text-indigo-600 tracking-wider">Jadwal Peminjaman</h3>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Tanggal Peminjaman *</label>
                    <input
                      type="date"
                      required
                      value={tanggalPinjam}
                      onChange={e => setTanggalPinjam(e.target.value)}
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Rencana Pengembalian *</label>
                    <input
                      type="date"
                      required
                      value={tanggalRencanaKembali}
                      onChange={e => setTanggalRencanaKembali(e.target.value)}
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                  <div className="col-span-2">
                    <label className="block text-xs font-bold text-neutral-700 mb-1">Catatan Tambahan (Opsional)</label>
                    <input
                      type="text"
                      value={catatan}
                      onChange={e => setCatatan(e.target.value)}
                      placeholder="Contoh: kabel bawaan lengkap, dll"
                      className="w-full p-2.5 text-sm bg-white rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Form Footer */}
              <div className="pt-4 border-t border-neutral-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsFormOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-neutral-600 hover:bg-neutral-100 rounded-xl transition"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-bold bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition shadow"
                >
                  Kirim Pengajuan
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* BERITA ACARA OFFICIAL PRINT PREVIEW & PRINT PAGE */}
      {isPreviewMode && selectedLoan && (
        <div className="bg-white min-h-screen p-4 md:p-8 animate-in fade-in z-50 absolute inset-0 flex flex-col items-center">
          
          {/* CONTROL BOX (HIDDEN ON PRINT) */}
          <div className="flex items-center justify-between gap-4 w-full max-w-3xl mb-6 bg-neutral-900 text-white p-4 rounded-2xl print:hidden">
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsPreviewMode(false)}
                className="p-1 rounded-lg hover:bg-neutral-800 transition text-neutral-300 hover:text-white"
                title="Kembali ke Dashboard"
              >
                <ArrowLeftRight className="w-5 h-5 rotate-180" />
              </button>
              <span className="text-sm font-bold">Pratinjau Berita Acara Peminjaman</span>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-1.5 bg-indigo-600 text-white text-xs font-bold rounded-lg hover:bg-indigo-700 transition shadow"
              >
                <Printer className="w-4 h-4" />
                Cetak Sekarang
              </button>
              <button
                onClick={() => setIsPreviewMode(false)}
                className="px-3 py-1.5 bg-neutral-800 text-neutral-300 hover:text-white rounded-lg text-xs hover:bg-neutral-700 transition"
              >
                Tutup
              </button>
            </div>
          </div>

          {/* FORMAL DOCUMENT SHEETS (FORMULIR BERITA ACARA STIBA MAKASSAR) */}
          <div className="w-full max-w-[21cm] bg-white border border-neutral-300 p-8 md:p-12 shadow-md print:border-none print:shadow-none print:p-0 font-serif text-neutral-900 leading-relaxed">
            
            {/* KOP SURAT (LETTERHEAD) */}
            <div className="border-b-4 border-double border-black pb-4 mb-4 text-center">
              <img 
                src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" 
                alt="KOP STIBA" 
                className="max-h-[110px] md:max-h-[130px] mx-auto block object-contain"
                referrerPolicy="no-referrer"
              />
            </div>

            {/* DOCUMENT TITLE */}
            <div className="text-center my-6 space-y-1">
              <h2 className="text-base font-bold underline tracking-wide">BERITA ACARA SERAH TERIMA PINJAM PAKAI INVENTARIS</h2>
              <p className="text-xs font-mono">No: {selectedLoan.id}/BA-PJ/BU-STIBA/{new Date(selectedLoan.tanggalPinjam).getFullYear()}</p>
            </div>

            {/* BODY PARAGRAPH */}
            <div className="text-xs space-y-4">
              <p>
                Pada hari ini, <span className="font-bold">{new Date(selectedLoan.tanggalPinjam).toLocaleDateString('id-ID', { weekday: 'long' })}</span>,{' '}
                tanggal <span className="font-bold">{formatTanggalIndo(selectedLoan.tanggalPinjam)}</span>, bertempat di Kampus IAI STIBA Makassar, kami yang bertanda tangan di bawah ini:
              </p>

              {/* PIHAK PERTAMA (GIVER) */}
              <div className="pl-4 space-y-1">
                <p className="font-bold">1. PIHAK PERTAMA (Yang Menyerahkan):</p>
                <table className="table-auto w-full text-xs ml-4">
                  <tbody>
                    <tr>
                      <td className="w-24 py-0.5 text-neutral-500 font-medium">Nama</td>
                      <td className="w-4 py-0.5">:</td>
                      <td className="py-0.5 font-bold">{selectedLoan.petugasDiserahkanNama || settings.pjUmumName || 'Andi Hasbullah'}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 text-neutral-500 font-medium">Jabatan</td>
                      <td className="py-0.5">:</td>
                      <td className="py-0.5">{selectedLoan.petugasDiserahkanJabatan || (selectedLoan.petugasDiserahkanNama ? 'Staf Teknisi' : 'Staff Bagian Umum')}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 text-neutral-500 font-medium">Instansi</td>
                      <td className="py-0.5">:</td>
                      <td className="py-0.5">Bagian Umum IAI STIBA MAKASSAR</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* PIHAK KEDUA (RECEIVER) */}
              <div className="pl-4 space-y-1">
                <p className="font-bold">2. PIHAK KEDUA (Yang Menerima / Peminjam):</p>
                <table className="table-auto w-full text-xs ml-4">
                  <tbody>
                    <tr>
                      <td className="w-24 py-0.5 text-neutral-500 font-medium">Nama Lengkap Peminjam</td>
                      <td className="w-4 py-0.5">:</td>
                      <td className="py-0.5 font-bold">{selectedLoan.peminjamNama}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 text-neutral-500 font-medium">Unit Kerja/status peminjam</td>
                      <td className="py-0.5">:</td>
                      <td className="py-0.5">{selectedLoan.peminjamUnit}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 text-neutral-500 font-medium">No WA peminjam</td>
                      <td className="py-0.5">:</td>
                      <td className="py-0.5">{selectedLoan.peminjamWa}</td>
                    </tr>
                    <tr>
                      <td className="py-0.5 text-neutral-500 font-medium">Tujuan/Keperluan Peminjam</td>
                      <td className="py-0.5">:</td>
                      <td className="py-0.5">{selectedLoan.keperluan}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <p>
                Bahwa PIHAK PERTAMA telah menyerahkan kepada PIHAK KEDUA, dan PIHAK KEDUA menyatakan telah menerima dari PIHAK PERTAMA barang milik Inventaris IAI STIBA Makassar dalam kondisi <span className="font-bold uppercase text-indigo-800">{selectedLoan.kondisiPinjam}</span> dengan spesifikasi rincian sebagai berikut:
              </p>

              {/* DETAILS TABLE */}
              <table className="table-auto w-full border-collapse border border-black text-center text-xs my-4">
                <thead>
                  <tr className="bg-neutral-100">
                    <th className="border border-black py-2 w-12 font-bold">No</th>
                    <th className="border border-black py-2 font-bold text-left px-3">Nama Barang / Spesifikasi Aset</th>
                    <th className="border border-black py-2 w-24 font-bold">Jumlah</th>
                    <th className="border border-black py-2 w-32 font-bold">Kondisi Serah</th>
                    <th className="border border-black py-2 w-40 font-bold">Rencana Pengembalian</th>
                  </tr>
                </thead>
                <tbody>
                  {parseBorrowedItems(selectedLoan.asetNama, selectedLoan.jumlah).map((item, idx) => (
                    <tr key={idx}>
                      <td className="border border-black py-3">{idx + 1}</td>
                      <td className="border border-black py-3 text-left px-3 font-bold">{item.nama}</td>
                      <td className="border border-black py-3 font-bold">{item.jumlah} Unit</td>
                      <td className="border border-black py-3">{selectedLoan.kondisiPinjam}</td>
                      <td className="border border-black py-3 font-bold text-red-700">{formatTanggalIndo(selectedLoan.tanggalRencanaKembali)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* RULES SECTION */}
              <div className="space-y-1.5 p-3.5 border border-neutral-300 rounded-lg text-[11px] bg-neutral-50 leading-relaxed">
                <p className="font-bold text-neutral-800 flex items-center gap-1">
                  <Info className="w-3.5 h-3.5 text-indigo-600" />
                  Kewajiban & Ketentuan Peminjam (PIHAK KEDUA):
                </p>
                <ol className="list-decimal pl-4 text-neutral-600 space-y-1">
                  <li>PIHAK KEDUA berkewajiban merawat, menjaga, dan mengoperasikan barang inventaris di atas secara bertanggung jawab dan sesuai prosedur penggunaan.</li>
                  <li>Segala kerusakan, kehilangan, atau kendala teknis lainnya yang terjadi selama masa peminjaman sepenuhnya menjadi tanggung jawab pemegang (PIHAK KEDUA) untuk memperbaiki atau mengganti rugi.</li>
                  <li>Barang wajib dikembalikan paling lambat pada tanggal rencana pengembalian (<span className="font-bold">{formatTanggalIndo(selectedLoan.tanggalRencanaKembali)}</span>) kepada petugas Bagian Umum IAI STIBA Makassar.</li>
                  <li>Saat pengembalian, kondisi barang akan dinilai kembali oleh petugas Bagian Umum untuk dicatatkan sebagai bukti penyelesaian peminjaman.</li>
                </ol>
              </div>

              {((selectedLoan.fotoBarangUrls && selectedLoan.fotoBarangUrls.length > 0) || selectedLoan.fotoBarangUrl) && (
                <div className="mt-4 p-3 border border-neutral-300 rounded-lg bg-neutral-50/50 text-left">
                  <p className="font-bold text-[10px] text-neutral-500 uppercase tracking-wide mb-2">LAMPIRAN FOTO BARANG YANG DIPINJAM:</p>
                  <div className="flex flex-wrap gap-2 justify-start">
                    {selectedLoan.fotoBarangUrls && selectedLoan.fotoBarangUrls.length > 0 ? (
                      selectedLoan.fotoBarangUrls.map((url, idx) => (
                        <div key={idx} className="relative">
                          <img 
                            src={url} 
                            alt={`Lampiran Foto Barang ${idx + 1}`} 
                            className="max-h-24 md:max-h-32 object-contain rounded border border-neutral-300"
                            referrerPolicy="no-referrer"
                          />
                          <span className="absolute bottom-1 left-1 bg-black/60 text-white text-[8px] px-1 py-0.5 rounded font-mono">
                            {idx + 1}
                          </span>
                        </div>
                      ))
                    ) : (
                      <img 
                        src={selectedLoan.fotoBarangUrl || ''} 
                        alt="Lampiran Foto Barang" 
                        className="max-h-24 md:max-h-32 object-contain rounded border border-neutral-300"
                        referrerPolicy="no-referrer"
                      />
                    )}
                  </div>
                </div>
              )}

              <p>
                Demikian Berita Acara ini dibuat rangkap 2 (dua) yang masing-masing mempunyai kekuatan hukum yang sama untuk dapat dipergunakan sebagaimana mestinya.
              </p>
            </div>

            {/* SIGNATURES AREA */}
            <div className="mt-12 text-xs">
              <div className="grid grid-cols-2 text-center gap-y-12">
                
                {/* PIHAK KEDUA */}
                <div className="flex flex-col items-center">
                  <p>PIHAK KEDUA</p>
                  <p className="font-bold">Yang Menerima / Peminjam,</p>
                  
                  <div className="h-20 flex items-center justify-center my-2 relative w-48">
                    {selectedLoan.peminjamTtd ? (
                      <div className="relative group">
                        <img 
                          src={selectedLoan.peminjamTtd} 
                          alt="Tanda Tangan Peminjam" 
                          className="max-h-16 object-contain" 
                        />
                        <button
                          onClick={() => handleOpenSignatureModal('PEMINJAM')}
                          className="absolute -top-1 -right-4 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition text-[9px] print:hidden opacity-0 group-hover:opacity-100 font-bold"
                          title="Tanda tangan ulang"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleOpenSignatureModal('PEMINJAM')}
                        className="flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 hover:border-indigo-500 hover:text-indigo-600 rounded-xl px-3 py-1 text-neutral-400 transition w-36 h-12 print:hidden text-[10px] font-bold"
                      >
                        Bubuhkan TTD
                      </button>
                    )}
                  </div>
                  
                  <div className="h-6 flex items-end justify-center">
                    <p className="border-b border-black w-48 font-bold pb-1 uppercase">{selectedLoan.peminjamNama}</p>
                  </div>
                </div>

                {/* PIHAK PERTAMA */}
                <div className="flex flex-col items-center">
                  <p>PIHAK PERTAMA</p>
                  <p className="font-bold">Yang Menyerahkan / Petugas,</p>
                  
                  <div className="h-20 flex items-center justify-center my-2 relative w-48">
                    {selectedLoan.petugasTtd ? (
                      <div className="relative group">
                        <img 
                          src={selectedLoan.petugasTtd} 
                          alt="Tanda Tangan Petugas" 
                          className="max-h-16 object-contain" 
                        />
                        <button
                          onClick={() => handleOpenSignatureModal('PETUGAS')}
                          className="absolute -top-1 -right-4 p-1 bg-red-100 text-red-600 rounded-full hover:bg-red-200 transition text-[9px] print:hidden opacity-0 group-hover:opacity-100 font-bold"
                          title="Tanda tangan ulang"
                        >
                          ✕
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => handleOpenSignatureModal('PETUGAS')}
                        className="flex flex-col items-center justify-center border-2 border-dashed border-neutral-300 hover:border-indigo-500 hover:text-indigo-600 rounded-xl px-3 py-1 text-neutral-400 transition w-36 h-12 print:hidden text-[10px] font-bold"
                      >
                        Bubuhkan TTD
                      </button>
                    )}
                  </div>

                  <div className="h-6 flex items-end justify-center">
                    <p className="border-b border-black w-48 font-bold pb-1 uppercase">
                      {selectedLoan.petugasDiserahkanNama || settings.pjUmumName || 'Andi Hasbullah'}
                    </p>
                  </div>
                  <p className="text-[10px] text-neutral-400 mt-1">
                    {selectedLoan.petugasDiserahkanJabatan || (selectedLoan.petugasDiserahkanNama ? 'Staf Teknisi' : 'Staff Bagian Umum')}
                  </p>
                </div>

                {/* MENGETAHUI */}
                <div className="col-span-2 flex flex-col items-center mt-4">
                  <p>Mengetahui,</p>
                  <p className="font-bold uppercase tracking-wider text-neutral-700">Kepala Bagian Umum IAI STIBA MAKASSAR</p>
                  
                  {/* Verified Digital Stamp */}
                  <div className="h-20 flex items-center justify-center my-2 relative w-56">
                    <div className="border border-indigo-200 bg-indigo-50/30 text-indigo-700 rounded-lg px-3 py-1.5 flex items-center gap-1.5 text-[10px] font-bold">
                      <CheckCircle2 className="w-3.5 h-3.5 text-indigo-600" />
                      <span>DISAHKAN SECARA DIGITAL</span>
                    </div>
                  </div>

                  <div className="h-6 flex items-end justify-center">
                    <div>
                      <p className="border-b border-black w-56 font-bold pb-1 uppercase">
                        {settings.pjUmumName || 'Andi Hasbullah'}
                      </p>
                    </div>
                  </div>
                  <p className="text-[10px] text-neutral-500 mt-1">NIY: {settings.pjUmumNiy || '27101984102014318'}</p>
                </div>

              </div>
            </div>

          </div>
        </div>
      )}

      {/* Signature Pad Modal */}
      <SignaturePadModal
        isOpen={isSignatureModalOpen}
        onClose={() => {
          setIsSignatureModalOpen(false);
          setSignatureRole(null);
        }}
        onSave={handleSaveSignature}
        title={signatureRole === 'PEMINJAM' ? 'Tanda Tangan Peminjam (Pihak Kedua)' : 'Tanda Tangan Petugas (Pihak Pertama)'}
      />
    </div>
  );
}
