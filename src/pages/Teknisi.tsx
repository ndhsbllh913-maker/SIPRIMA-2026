import React, { useState, useEffect } from 'react';
import { useAppContext } from '../store';
import { MOCK_TECHNICIANS } from '../mockData';
import { HardHat, Wrench, Briefcase, Activity, Shield, Trash2, HeartHandshake, ChevronDown, ChevronUp, Users, ShoppingCart, Plus, Send, RefreshCw, Layers, CheckCircle2, Clock, PackageCheck, AlertTriangle } from 'lucide-react';
import { cn } from '../utils';
import { format } from 'date-fns';
import { SparepartRequest } from './PengadaanSparepart';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, onSnapshot, doc, setDoc, deleteDoc } from 'firebase/firestore';

interface InlineSparepartFormProps {
  staffName: string;
  staffRole: string;
  onSuccess: (msg: string) => void;
}

function InlineSparepartForm({ staffName, staffRole, onSuccess }: InlineSparepartFormProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [barang, setBarang] = useState('');
  const [jumlah, setJumlah] = useState(1);
  const [kebutuhan, setKebutuhan] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!barang.trim()) return;

    try {
      const targetKey = 'stiba_spareparts_v1';
      let currentReqs: SparepartRequest[] = [];
      const saved = localStorage.getItem(targetKey);
      if (saved) {
        try {
          currentReqs = JSON.parse(saved);
        } catch (_) {}
      }

      const mapRoleToUnit = (role: string): 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA' => {
        if (role === 'KEAMANAN') return 'KEAMANAN';
        if (role === 'KEBERSIHAN') return 'KEBERSIHAN';
        if (role === 'LAYANAN') return 'LAYANAN';
        if (role === 'PETUGAS_ASRAMA') return 'ASRAMA';
        return 'TEKNISI';
      };

      const unit = mapRoleToUnit(staffRole);
      const nextIdNum = currentReqs.length > 0
        ? Math.max(...currentReqs.map(i => parseInt(i.id.replace('SP-', '')) || 0)) + 1
        : 1;
      const newId = `SP-${String(nextIdNum).padStart(3, '0')}`;

      const newRequest: SparepartRequest = {
        id: newId,
        namaBarang: barang.trim(),
        kebutuhan: kebutuhan.trim() || `Kebutuhan operasional harian petugas ${staffName}`,
        jumlah: jumlah,
        perkiraanHarga: 'Rp - (Cek Bagian Umum)',
        status: 'MENUNGGU ACC',
        tanggalPengajuan: format(new Date(), 'yyyy-MM-dd'),
        unit: unit,
        diajukanOleh: staffName
      };

      const updated = [newRequest, ...currentReqs];
      localStorage.setItem(targetKey, JSON.stringify(updated));
      
      try {
        await setDoc(doc(db, 'spareparts', newId), newRequest);
      } catch (fErr) {
        handleFirestoreError(fErr, OperationType.CREATE, `spareparts/${newId}`);
      }
      
      setBarang('');
      setJumlah(1);
      setKebutuhan('');
      setIsOpen(false);
      onSuccess(`Sukses mengajukan ${newId} (${barang}) atas nama ${staffName}!`);
      window.dispatchEvent(new Event('storage'));
    } catch (err) {
      console.error('Failed to save inline sparepart request', err);
    }
  };

  return (
    <div className="mt-2 text-left" onClick={(e) => e.stopPropagation()}>
      {!isOpen ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setIsOpen(true);
          }}
          className="inline-flex items-center gap-1 text-[10px] bg-indigo-50 hover:bg-indigo-150 text-indigo-700 font-bold px-2.5 py-1 rounded-lg transition-all cursor-pointer select-none active:scale-95"
        >
          <ShoppingCart className="w-3 h-3" /> Usulkan Sparepart +
        </button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="space-y-2 mt-2 p-2.5 bg-neutral-100 rounded-xl border border-neutral-200 animate-in slide-in-from-top-1 duration-150 text-left"
        >
          <div className="flex items-center justify-between">
            <span className="text-[9px] font-extrabold text-neutral-500 uppercase tracking-wider">Usulan oleh {staffName.split(' ')[0]}</span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setIsOpen(false);
              }}
              className="text-[9px] text-rose-500 hover:underline font-bold"
            >
              Batal
            </button>
          </div>
          <div className="grid grid-cols-12 gap-1.5">
            <div className="col-span-8">
              <input
                type="text"
                placeholder="Nama barang..."
                value={barang}
                onChange={(e) => setBarang(e.target.value)}
                className="w-full px-2 py-1 text-[11px] border border-neutral-300 rounded-lg bg-white font-medium text-neutral-800"
                required
              />
            </div>
            <div className="col-span-4">
              <input
                type="number"
                min={1}
                placeholder="Qty"
                value={jumlah}
                onChange={(e) => setJumlah(parseInt(e.target.value) || 1)}
                className="w-full px-2 py-1 text-[11px] border border-neutral-300 rounded-lg bg-white font-medium text-neutral-800"
                required
              />
            </div>
          </div>
          <div>
            <input
              type="text"
              placeholder="Spesifikasi / keperluan..."
              value={kebutuhan}
              onChange={(e) => setKebutuhan(e.target.value)}
              className="w-full px-2 py-1 text-[11px] border border-neutral-300 rounded-lg bg-white text-neutral-800"
            />
          </div>
          <button
            type="submit"
            className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[10px] font-heavy py-1 shadow-sm transition-all cursor-pointer"
          >
            Kirim Usulan Suku Cadang
          </button>
        </form>
      )}
    </div>
  );
}

export default function Teknisi() {
  const { users } = useAppContext();
  const [isKantorExpanded, setIsKantorExpanded] = useState(false);
  const [isAsramaExpanded, setIsAsramaExpanded] = useState(false);

  // Sparepart features local state connected to localStorage
  const [spareparts, setSpareparts] = useState<SparepartRequest[]>([]);
  const [requestorId, setRequestorId] = useState('');
  const [barangReq, setBarangReq] = useState('');
  const [kebutuhanReq, setKebutuhanReq] = useState('');
  const [jumlahReq, setJumlahReq] = useState(1);
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'DONE'>('ALL');
  
  // Custom alert state
  const [alertMsg, setAlertMsg] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  // Live sync spareparts from Firestore with local caching and offline fallback
  useEffect(() => {
    // Initial fetch from cache
    try {
      const saved = localStorage.getItem('stiba_spareparts_v1');
      if (saved) {
        setSpareparts(JSON.parse(saved));
      }
    } catch (e) {
      console.error('Failed to load local cached spareparts', e);
    }

    // Live sync from Firestore
    const unsubscribe = onSnapshot(collection(db, 'spareparts'), (snapshot) => {
      const sparepartsList: SparepartRequest[] = [];
      snapshot.forEach((docSnap) => {
        sparepartsList.push(docSnap.data() as SparepartRequest);
      });
      sparepartsList.sort((a, b) => b.id.localeCompare(a.id));
      
      setSpareparts(sparepartsList);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(sparepartsList));
    }, (error) => {
      console.warn("Firestore spareparts sync error:", error);
    });

    return () => unsubscribe();
  }, []);

  const getRoleIcon = (role: string) => {
    switch (role) {
      case 'TEKNISI_KANTOR': return <HardHat className="w-6 h-6" />;
      case 'KEAMANAN': return <Shield className="w-6 h-6" />;
      case 'PETUGAS_ASRAMA': return <Users className="w-6 h-6" />;
      case 'KEBERSIHAN': return <Trash2 className="w-6 h-6" />;
      case 'LAYANAN': return <HeartHandshake className="w-6 h-6" />;
      default: return <Briefcase className="w-6 h-6" />;
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case 'TEKNISI_KANTOR': return "bg-orange-500";
      case 'KEAMANAN': return "bg-purple-500";
      case 'PETUGAS_ASRAMA': return "bg-indigo-500";
      case 'KEBERSIHAN': return "bg-emerald-500";
      case 'LAYANAN': return "bg-pink-500";
      default: return "bg-neutral-500";
    }
  };

  // Pre-filter field staff list for selects
  const fieldStaffUsers = users ? users.filter(u => 
    ['TEKNISI_KANTOR', 'PETUGAS_ASRAMA', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PJ_TEKNISI'].includes(u.role)
  ) : [];

  // Map user role to Sparepart Unit type
  const mapRoleToUnit = (role: string): 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'ASRAMA' => {
    if (role === 'KEAMANAN') return 'KEAMANAN';
    if (role === 'KEBERSIHAN') return 'KEBERSIHAN';
    if (role === 'LAYANAN') return 'LAYANAN';
    if (role === 'PETUGAS_ASRAMA') return 'ASRAMA';
    return 'TEKNISI'; // Default for TEKNISI_KANTOR, PJ_TEKNISI
  };

  // Submit new sparepart request
  const handleRequestSparepart = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestorId) {
      showAlert('Mohon pilih nama petugas pemohon.', 'error');
      return;
    }
    if (!barangReq.trim()) {
      showAlert('Mohon masukkan nama barang / suku cadang.', 'error');
      return;
    }
    if (!kebutuhanReq.trim()) {
      showAlert('Mohon masukkan keperluan pergantian / pemakaian.', 'error');
      return;
    }
    if (jumlahReq < 1) {
      showAlert('Jumlah barang minimal adalah 1.', 'error');
      return;
    }

    // Find requesting staff name & determine his/her Unit
    const staff = users.find(u => u.id === requestorId);
    if (!staff) {
      showAlert('Staf tidak ditemukan dalam database.', 'error');
      return;
    }

    const unit = mapRoleToUnit(staff.role);
    const targetKey = 'stiba_spareparts_v1';
    
    // Read fresh state first
    let currentReqs: SparepartRequest[] = [];
    const saved = localStorage.getItem(targetKey);
    if (saved) {
      try {
        currentReqs = JSON.parse(saved);
      } catch (_) {}
    }

    const nextIdNum = currentReqs.length > 0 
      ? Math.max(...currentReqs.map(i => parseInt(i.id.replace('SP-', '')) || 0)) + 1 
      : 1;
    const newId = `SP-${String(nextIdNum).padStart(3, '0')}`;

    const newRequest: SparepartRequest = {
      id: newId,
      namaBarang: barangReq.trim(),
      kebutuhan: kebutuhanReq.trim(),
      jumlah: jumlahReq,
      perkiraanHarga: 'Rp - (Cek Bagian Umum)',
      status: 'MENUNGGU ACC',
      tanggalPengajuan: format(new Date(), 'yyyy-MM-dd'),
      unit: unit,
      diajukanOleh: staff.name
    };

    const updated = [newRequest, ...currentReqs];
    localStorage.setItem(targetKey, JSON.stringify(updated));
    setSpareparts(updated);

    try {
      await setDoc(doc(db, 'spareparts', newId), newRequest);
    } catch (fErr) {
      handleFirestoreError(fErr, OperationType.CREATE, `spareparts/${newId}`);
    }

    // Reset Form
    setBarangReq('');
    setKebutuhanReq('');
    setJumlahReq(1);

    showAlert(`Sukses! Permintaan ${newId} diterbitkan ke Bagian Umum.`, 'success');
    
    // Fire storage update event
    window.dispatchEvent(new Event('storage'));
  };

  // One-click quick restock request for standard instruments
  const handleQuickRestock = async (itemName: string, category: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN') => {
    // Pick first staff of this unit as requester, or default names
    const unitStaff = users ? users.find(u => {
      if (category === 'KEAMANAN') return u.role === 'KEAMANAN';
      if (category === 'KEBERSIHAN') return u.role === 'KEBERSIHAN';
      return u.role === 'TEKNISI_KANTOR' || u.role === 'PETUGAS_ASRAMA';
    }) : null;

    const requesterName = unitStaff ? unitStaff.name : `Staf Lapangan ${category}`;
    
    try {
      const targetKey = 'stiba_spareparts_v1';
      let currentReqs: SparepartRequest[] = [];
      const saved = localStorage.getItem(targetKey);
      if (saved) {
        try {
          currentReqs = JSON.parse(saved);
        } catch (_) {}
      }

      const nextIdNum = currentReqs.length > 0 
        ? Math.max(...currentReqs.map(i => parseInt(i.id.replace('SP-', '')) || 0)) + 1 
        : 1;
      const newId = `SP-${String(nextIdNum).padStart(3, '0')}`;

      const newRequest: SparepartRequest = {
        id: newId,
        namaBarang: itemName,
        kebutuhan: `Restok rutin peralatan operasional kerja harian Unit ${category}`,
        jumlah: 2,
        perkiraanHarga: 'Rp - (Rutin)',
        status: 'MENUNGGU ACC',
        tanggalPengajuan: format(new Date(), 'yyyy-MM-dd'),
        unit: category,
        diajukanOleh: requesterName
      };

      const updated = [newRequest, ...currentReqs];
      localStorage.setItem(targetKey, JSON.stringify(updated));
      setSpareparts(updated);
      
      try {
        await setDoc(doc(db, 'spareparts', newId), newRequest);
      } catch (fErr) {
        handleFirestoreError(fErr, OperationType.CREATE, `spareparts/${newId}`);
      }
      
      showAlert(`Sukses mengajukan restok ketersediaan ${itemName}!`, 'success');
      window.dispatchEvent(new Event('storage'));
    } catch (e) {
      showAlert('Gagal melakukan restok cepat.', 'error');
    }
  };

  const handleDeleteRequest = async (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus permintaan pengadaan ini?')) {
      const updated = spareparts.filter(i => i.id !== id);
      setSpareparts(updated);
      localStorage.setItem('stiba_spareparts_v1', JSON.stringify(updated));
      window.dispatchEvent(new Event('storage'));

      try {
        await deleteDoc(doc(db, 'spareparts', id));
        showAlert('Berhasil menghapus pengajuan!', 'success');
      } catch (fErr) {
        handleFirestoreError(fErr, OperationType.DELETE, `spareparts/${id}`);
      }
    }
  };

  const showAlert = (text: string, type: 'success' | 'error') => {
    setAlertMsg({ text, type });
    setTimeout(() => {
      setAlertMsg(null);
    }, 4500);
  };

  // Filter local requests
  const filteredRequests = spareparts.filter(item => {
    if (statusFilter === 'PENDING') return item.status === 'MENUNGGU ACC';
    if (statusFilter === 'DONE') return item.status === 'SELESAI' || item.status === 'DISETUJUI';
    return true; // ALL
  });

  const technicians = users
    .filter(u => ['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(u.role))
    .map(user => {
      const techData = MOCK_TECHNICIANS.find(t => t.id === user.id);
      return {
        ...user,
        specialty: techData?.specialty || 'Generalist',
        activeTasks: techData?.activeTasks || 0
      };
    });

  const dormTechnicians = users
    .filter(u => u.role === 'PETUGAS_ASRAMA')
    .map(user => {
      const techData = MOCK_TECHNICIANS.find(t => t.id === user.id);
      return {
        ...user,
        activeTasks: techData?.activeTasks || 0
      };
    });

  const officeTechnicians = users
    .filter(u => u.role === 'TEKNISI_KANTOR')
    .map(user => {
      const techData = MOCK_TECHNICIANS.find(t => t.id === user.id);
      return {
        ...user,
        activeTasks: techData?.activeTasks || 0
      };
    });

  // Standard static stock levels for display
  const STANDARD_TOOLS_STOCK = [
    { name: 'Testpen Digital AC/DC 250V', unit: 'TEKNISI', stock: 'Cukup', status: 'ready' },
    { name: 'Isolasi Kelistrikan Hitam (3M)', unit: 'TEKNISI', stock: 'Hampir Habis', status: 'low' },
    { name: 'Obeng Screwdriver Magnetic Set', unit: 'TEKNISI', stock: 'Cukup', status: 'ready' },
    { name: 'Baterai Komunikasi HT Motorola 1600mAh', unit: 'KEAMANAN', stock: 'Habis', status: 'empty' },
    { name: 'Senter Police LED Rechargeable High-Power', unit: 'KEAMANAN', stock: 'Cukup', status: 'ready' },
    { name: 'Gembok Pagar Kuningan Krisbow 50mm', unit: 'KEAMANAN', stock: 'Cukup', status: 'ready' },
    { name: 'Sapu Lantai Nylon Berkualitas', unit: 'KEBERSIHAN', stock: 'Habis', status: 'empty' },
    { name: 'Sikat Gagang Pembersih Lantai Toilet', unit: 'KEBERSIHAN', stock: 'Cukup', status: 'ready' },
    { name: 'Sarung Tangan Karet Tebal Safety', unit: 'KEBERSIHAN', stock: 'Hampir Habis', status: 'low' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      
      {/* Title Header */}
      <div className="border-b border-neutral-200 pb-5">
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2">
          <Users className="w-7 h-7 text-indigo-600" />
          Petugas Lapangan & Kontrol Suku Cadang
        </h1>
        <p className="text-neutral-500 mt-1">
          Daftar staf teknisi, keamanan, kebersihan yang bertugas, serta panel pengajuan logistik spare part tim lapangan.
        </p>
      </div>

      {/* Grouping Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {/* Teknisi Kantor Group Card */}
        <div 
          onClick={() => setIsKantorExpanded(!isKantorExpanded)}
          className={cn(
            "bg-white rounded-2xl border transition-all cursor-pointer overflow-hidden shadow-sm",
            isKantorExpanded ? "row-span-2 md:col-span-2 border-orange-200 shadow-md" : "border-neutral-200 hover:shadow-md"
          )}
        >
          <div className={cn(
            "p-6 flex items-center justify-between",
            isKantorExpanded ? "bg-orange-50/50" : ""
          )}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-orange-500 flex items-center justify-center text-white shadow-xs">
                <HardHat className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">Teknisi Kantor</h3>
                <p className="text-xs text-neutral-500 font-medium">{officeTechnicians.length} Personil Aktif</p>
              </div>
            </div>
            {isKantorExpanded ? <ChevronUp className="w-5 h-5 text-orange-400" /> : <ChevronDown className="w-5 h-5 text-neutral-400" />}
          </div>
          
          {isKantorExpanded && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border-t border-orange-100">
              {officeTechnicians.map((tech) => (
                <div key={tech.id} className="p-4 rounded-xl border border-neutral-100 bg-neutral-50/50 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {(tech.name || '').charAt(0) || '?'}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900">{tech.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500"
                        )} />
                        <span className="text-[9px] text-neutral-500 uppercase tracking-wider font-semibold">
                          {tech.activeTasks} Tugas Aktif
                        </span>
                      </div>
                    </div>
                  </div>
                  <InlineSparepartForm 
                    staffName={tech.name} 
                    staffRole={tech.role} 
                    onSuccess={(msg) => showAlert(msg, 'success')} 
                  />
                </div>
              ))}
            </div>
          )}
        </div>
        
        {/* Tim Petugas Asrama Group Card */}
        <div 
          onClick={() => setIsAsramaExpanded(!isAsramaExpanded)}
          className={cn(
            "bg-white rounded-2xl border transition-all cursor-pointer overflow-hidden shadow-sm",
            isAsramaExpanded ? "row-span-2 md:col-span-2 border-indigo-200 shadow-md" : "border-neutral-200 hover:shadow-md"
          )}
        >
          <div className={cn(
            "p-6 flex items-center justify-between",
            isAsramaExpanded ? "bg-indigo-50/50" : ""
          )}>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-indigo-500 flex items-center justify-center text-white shadow-xs">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">Tim Petugas Asrama</h3>
                <p className="text-xs text-neutral-500 font-medium">{dormTechnicians.length} Personil Aktif</p>
              </div>
            </div>
            {isAsramaExpanded ? <ChevronUp className="w-5 h-5 text-indigo-400" /> : <ChevronDown className="w-5 h-5 text-neutral-400" />}
          </div>
          
          {isAsramaExpanded && (
            <div className="p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 bg-white border-t border-indigo-100">
              {dormTechnicians.map((tech) => (
                <div key={tech.id} className="p-4 rounded-xl border border-neutral-100 bg-neutral-50/50 flex flex-col gap-2">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold text-xs flex-shrink-0">
                      {(tech.name || '').charAt(0) || '?'}
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-neutral-900">{tech.name}</h4>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn(
                          "w-2 h-2 rounded-full",
                          tech.activeTasks > 0 ? "bg-amber-500" : "bg-emerald-500"
                        )} />
                        <span className="text-[9px] text-neutral-500 uppercase tracking-wider font-semibold">
                          {tech.activeTasks} Tugas Aktif
                        </span>
                      </div>
                    </div>
                  </div>
                  <InlineSparepartForm 
                    staffName={tech.name} 
                    staffRole={tech.role} 
                    onSuccess={(msg) => showAlert(msg, 'success')} 
                  />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Regular Staff Cards */}
        {technicians.map((tech) => (
          <div key={tech.id} className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden hover:shadow-md transition-shadow h-fit">
            <div className="p-6 border-b border-neutral-100 flex items-center gap-4">
              <div className={cn(
                "w-12 h-12 rounded-full flex items-center justify-center text-white font-bold shadow-xs",
                getRoleColor(tech.role)
              )}>
                {getRoleIcon(tech.role)}
              </div>
              <div>
                <h3 className="text-base font-bold text-neutral-900">{tech.name}</h3>
                <p className="text-xs text-neutral-500 font-semibold uppercase tracking-wider">{tech.role.replace('_', ' ')}</p>
              </div>
            </div>
            <div className="p-5 bg-neutral-50 space-y-3">
              <div className="flex items-center gap-3 text-xs text-neutral-700">
                <Briefcase className="w-4 h-4 text-neutral-400" />
                <span>Spesialisasi: <span className="font-bold text-neutral-800">{tech.specialty}</span></span>
              </div>
              <div className="flex items-center gap-3 text-xs text-neutral-700">
                <Activity className="w-4 h-4 text-neutral-400" />
                <span>Tugas Aktif Lapangan: <span className={cn("font-black", tech.activeTasks > 0 ? "text-amber-600" : "text-emerald-600")}>{tech.activeTasks} tugas</span></span>
              </div>
              <InlineSparepartForm 
                staffName={tech.name} 
                staffRole={tech.role} 
                onSuccess={(msg) => showAlert(msg, 'success')} 
              />
            </div>
          </div>
        ))}
      </div>

      {/* Dynamic Pop alerts inside the page */}
      {alertMsg && (
        <div className={cn(
          "p-4 rounded-xl text-xs font-bold shadow-md animate-in slide-in-from-top-2 flex items-center gap-2",
          alertMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-2 border-emerald-300' : 'bg-rose-50 text-rose-800 border-2 border-rose-300'
        )}>
          {alertMsg.type === 'success' ? <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" /> : <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />}
          <span>{alertMsg.text}</span>
        </div>
      )}

      {/* CORE ADDITIONAL FIELD SPARE PART REQUISITIONS AREA requested by user */}
      <div className="border-t-2 border-neutral-250 pt-8 space-y-6">
        <div>
          <h2 className="text-xl font-bold text-neutral-900 flex items-center gap-2">
            <ShoppingCart className="w-6 h-6 text-indigo-600" />
            Pengajuan & Inventaris Suku Cadang Petugas Lapangan
          </h2>
          <p className="text-xs text-neutral-500 mt-1">
            Gunakan modul khusus ini untuk meminta logistik suku cadang atau peralatan langsung dari lapangan ke Bagian Umum.
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          
          {/* Form Box - Requesting Suku Cadang (Left Side, span 4) */}
          <div className="lg:col-span-5 bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm flex flex-col h-fit">
            <h3 className="text-xs font-bold text-neutral-800 uppercase tracking-wider border-b border-neutral-100 pb-3 flex items-center gap-1.5 whitespace-nowrap">
              <span>✍🏼</span> Form Permintaan Suku Cadang Baru
            </h3>
            
            <form onSubmit={handleRequestSparepart} className="space-y-3.5 mt-4">
              {/* Requestor Select */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1.5">Pilih Petugas Pemohon</label>
                <select
                  value={requestorId}
                  onChange={(e) => setRequestorId(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none font-medium"
                  required
                >
                  <option value="">-- Pilih Nama Anda --</option>
                  {fieldStaffUsers.map(u => (
                    <option key={u.id} value={u.id}>{u.name} ({u.role.replace('_', ' ')})</option>
                  ))}
                </select>
              </div>

              {/* Spare part name */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">Nama Suku Cadang / Barang</label>
                <input 
                  type="text"
                  placeholder="Misal: Fitting Lampu Gantung, Batere HT Motorola..."
                  value={barangReq}
                  onChange={(e) => setBarangReq(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              {/* Quantity */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">Jumlah Unit / Qty</label>
                <input 
                  type="number"
                  min={1}
                  value={jumlahReq}
                  onChange={(e) => setJumlahReq(parseInt(e.target.value) || 1)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              {/* Purpose */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-widest mb-1">Keperluan / Penjelasan di Lapangan</label>
                <textarea 
                  placeholder="Deskripsikan lokasi / alat yang sedang rusak..."
                  value={kebutuhanReq}
                  onChange={(e) => setKebutuhanReq(e.target.value)}
                  rows={2}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white py-2 px-4 rounded-xl text-xs font-black transition-all cursor-pointer shadow-sm active:scale-95"
              >
                <Send className="w-3.5 h-3.5" />
                Kirim Usulan Pengadaan
              </button>
            </form>
          </div>

          {/* List & Tracking Box (Middle-Right Side, span 7) */}
          <div className="lg:col-span-7 flex flex-col space-y-4">
            
            {/* Live Progress Tracker lists */}
            <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm flex-1">
              <div className="flex items-center justify-between border-b border-neutral-100 pb-3 flex-wrap gap-2">
                <h3 className="text-xs font-bold text-neutral-800 uppercase tracking-wider flex items-center gap-1.5">
                  <span>📋</span> Lacak Status Permintaan Logistik ({filteredRequests.length})
                </h3>
                
                {/* Minor Filters */}
                <div className="flex gap-1 p-0.5 bg-neutral-100 rounded-lg border border-neutral-150">
                  <button 
                    onClick={() => setStatusFilter('ALL')} 
                    className={cn("px-2 py-1 text-[9px] font-bold rounded", statusFilter === 'ALL' ? 'bg-white text-neutral-800 shadow-xs' : 'text-neutral-500')}
                  >
                    Semua
                  </button>
                  <button 
                    onClick={() => setStatusFilter('PENDING')} 
                    className={cn("px-2 py-1 text-[9px] font-bold rounded", statusFilter === 'PENDING' ? 'bg-amber-500 text-white shadow-xs' : 'text-neutral-500')}
                  >
                    Menunggu ACC
                  </button>
                  <button 
                    onClick={() => setStatusFilter('DONE')} 
                    className={cn("px-2 py-1 text-[9px] font-bold rounded", statusFilter === 'DONE' ? 'bg-indigo-600 text-white shadow-xs' : 'text-neutral-500')}
                  >
                    ACC/Selesai
                  </button>
                </div>
              </div>

              <div className="mt-4 space-y-2.5 max-h-[350px] overflow-y-auto pr-1">
                {filteredRequests.length > 0 ? (
                  filteredRequests.map(item => (
                    <div key={item.id} className="p-3 bg-neutral-50/70 border border-neutral-200 rounded-xl hover:border-indigo-300 transition-colors flex items-center justify-between gap-3 shadow-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-[10px] font-extrabold text-indigo-600">{item.id}</span>
                          <span className={`inline-block text-[8px] font-bold uppercase px-1 rounded-sm ${
                            item.unit === 'TEKNISI' ? 'bg-orange-50 text-orange-700 border border-orange-100' :
                            item.unit === 'KEAMANAN' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                            item.unit === 'KEBERSIHAN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            item.unit === 'LAYANAN' ? 'bg-pink-50 text-pink-700 border border-pink-100' :
                            'bg-violet-50 text-violet-700 border border-violet-100'
                          }`}>
                            {item.unit}
                          </span>
                          <span className="text-[10px] text-neutral-400 font-semibold">{format(new Date(item.tanggalPengajuan), 'dd MMM')}</span>
                        </div>
                        <h4 className="text-xs font-bold text-neutral-800 mt-1 truncate">{item.namaBarang} (x{item.jumlah})</h4>
                        <p className="text-[10px] text-neutral-500 leading-snug line-clamp-1 mt-0.5">Pemohon: <strong>{item.diajukanOleh}</strong> | {item.kebutuhan}</p>
                      </div>
                      
                      {/* State badge */}
                      <div className="flex-shrink-0 flex items-center gap-1.5">
                        {item.status === 'SELESAI' ? (
                          <span className="inline-flex items-center gap-1 bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-1 rounded-full text-[9px] font-black">
                            <PackageCheck className="w-3 h-3" /> SELESAI
                          </span>
                        ) : item.status === 'DISETUJUI' ? (
                          <span className="inline-flex items-center gap-1 bg-blue-50 text-blue-700 border border-blue-200 px-2 py-1 rounded-full text-[9px] font-black animate-pulse">
                            <Clock className="w-3 h-3" /> DISETUJUI
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-full text-[9px] font-black">
                            <Clock className="w-3 h-3" /> WAITING ID
                          </span>
                        )}

                        <button
                          onClick={() => handleDeleteRequest(item.id)}
                          className="p-1 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                          title="Hapus Permintaan"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center text-neutral-400 bg-neutral-50 rounded-xl border border-dashed border-neutral-200">
                    <p className="text-xs">Belum ada pengajuan pemohon pada kategori terpilih.</p>
                  </div>
                )}
              </div>
            </div>

            {/* Standard static tool warehouse monitor with restock button */}
            <div className="bg-white p-5 rounded-2xl border border-neutral-200 shadow-sm">
              <h3 className="text-xs font-bold text-neutral-800 uppercase tracking-wider border-b border-neutral-100 pb-3 flex items-center justify-between">
                <span>📦 Inventaris Alat & Kebutuhan Standar Unit</span>
                <span className="text-[10px] text-indigo-600 font-bold tracking-tight">Ketik & Klik Restok Cepat</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
                {STANDARD_TOOLS_STOCK.map((tool, idx) => (
                  <div key={idx} className="p-3.5 bg-white border border-neutral-250 hover:border-neutral-300 rounded-xl flex items-center justify-between gap-1.5 transition-shadow">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-neutral-800 truncate" title={tool.name}>{tool.name}</p>
                      <div className="flex items-center gap-1.5 mt-1.5">
                        <span className="text-[8px] font-bold text-neutral-400 uppercase tracking-widest">{tool.unit}</span>
                        <span className={cn(
                          "inline-block w-1.5 h-1.5 rounded-full",
                          tool.status === 'ready' ? 'bg-emerald-500' :
                          tool.status === 'low' ? 'bg-amber-500' : 'bg-rose-500'
                        )} />
                        <span className={cn(
                          "text-[9px] font-bold",
                          tool.status === 'ready' ? 'text-emerald-600' :
                          tool.status === 'low' ? 'text-amber-600' : 'text-rose-600'
                        )}>
                          {tool.stock}
                        </span>
                      </div>
                    </div>
                    {/* Restock Button */}
                    <button
                      onClick={() => handleQuickRestock(tool.name, tool.unit as any)}
                      className="px-2 py-1 text-[9px] font-heavy bg-neutral-100 text-neutral-700 hover:bg-orange-500 hover:text-white border border-neutral-200 hover:border-orange-500 rounded-lg transition-all transform active:scale-90 flex items-center gap-0.5 whitespace-nowrap cursor-pointer hover:shadow-xs"
                      title="Minta Restok Cepat"
                    >
                      <RefreshCw className="w-2.5 h-2.5" /> Minta Restok
                    </button>
                  </div>
                ))}
              </div>
            </div>

          </div>

        </div>
      </div>

    </div>
  );
}
