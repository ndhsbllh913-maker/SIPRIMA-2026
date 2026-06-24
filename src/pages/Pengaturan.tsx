import React, { useState, useEffect } from 'react';
import { Save, Bell, Shield, Database, Download, CheckCircle, Phone, Wrench, Users, Trash2 } from 'lucide-react';
import { useAppContext } from '../store';
import { ASRAMA_LIST } from '../types';
import { format } from 'date-fns';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';

export default function Pengaturan() {
  const { reports, settings, updateSettings, error, reseedDefaultReports } = useAppContext();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupSuccess, setBackupSuccess] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isReseeding, setIsReseeding] = useState(false);

  const [localSettings, setLocalSettings] = useState(settings);
  const isDemoMode = error?.includes('Batas kuota');

  const [newStaffName, setNewStaffName] = useState('');
  const [newStaffWa, setNewStaffWa] = useState('');
  const [newStaffRole, setNewStaffRole] = useState<'KEAMANAN' | 'KEBERSIHAN' | 'LAYANAN' | 'TEKNISI_KANTOR' | 'MAHASISWA'>('KEAMANAN');

  useEffect(() => {
    setLocalSettings(settings);
  }, [settings]);

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await updateSettings(localSettings);
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (err) {
      console.error("Gagal menyimpan pengaturan:", err);
      alert("Gagal menyimpan perubahan ke server database: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSaving(false);
    }
  };

  const handleInputChange = (field: keyof typeof localSettings, value: any) => {
    setLocalSettings(prev => ({ ...prev, [field]: value }));
  };

  const handleAddCustomStaff = async () => {
    if (!newStaffName.trim()) return;
    const newMember = {
      id: `custom_${Date.now()}`,
      name: newStaffName.trim(),
      noWa: newStaffWa.trim(),
      role: newStaffRole
    };
    const updatedCustomStaff = [...(localSettings.customStaff || []), newMember];
    const newSettings = { ...localSettings, customStaff: updatedCustomStaff };
    setLocalSettings(newSettings);
    setNewStaffName('');
    setNewStaffWa('');
    
    try {
      await updateSettings(newSettings);
    } catch (e) {
      console.error("Gagal otomatis menyimpan penambahan staf:", e);
    }
  };

  const handleRemoveCustomStaff = async (id: string) => {
    const updatedCustomStaff = (localSettings.customStaff || []).filter((cs: any) => cs.id !== id);
    const newSettings = { ...localSettings, customStaff: updatedCustomStaff };
    setLocalSettings(newSettings);
    
    try {
      await updateSettings(newSettings);
    } catch (e) {
      console.error("Gagal otomatis menyimpan penghapusan staf:", e);
    }
  };

  const handleClearPersonil = () => {
    if (window.confirm("Yakin ingin mengosongkan seluruh nama dan nomor personil?")) {
      const updates: any = {};
      
      // Teknisi 1-9
      for(let i=1; i<=9; i++) {
        updates[`nameTek${i}`] = "";
        updates[`waTek${i}`] = "";
      }
      
      // Keamanan 1-13
      for(let i=1; i<=13; i++) {
        updates[`nameKeamanan${i}`] = "";
        updates[`waKeamanan${i}`] = "";
      }
      
      // Kebersihan 1-18
      for(let i=1; i<=18; i++) {
        updates[`nameKebersihan${i}`] = "";
        updates[`waKebersihan${i}`] = "";
      }

      // Petugas Asrama 1-10
      for(let i=1; i<=10; i++) {
        updates[`namePetugasAsrama${i}`] = "";
        updates[`waPetugasAsrama${i}`] = "";
      }

      setLocalSettings(prev => ({ ...prev, ...updates }));
    }
  };

  const handleClearReports = async () => {
    const pwd = window.prompt("Tindakan ini akan menghapus SELURUH laporan dari database secara permanen. Ketik 'HAPUS' untuk melanjutkan:");
    if (pwd === 'HAPUS') {
      try {
        setIsSaving(true);
        // Loop over local reports state and delete each from DB
        const ids = reports.map(r => r.id);
        
        let success = 0;
        for (const id of ids) {
          try {
            await deleteDoc(doc(db, 'reports', id));
            success++;
          } catch (e) {
            console.error("Gagal hapus:", id);
          }
        }
        
        alert(`Berhasil menghapus ${success} dari ${ids.length} laporan.`);
        // Set flag so we don't automatically seed the database again after they manually cleared it
        localStorage.setItem('stiba_has_seeded_original', 'true');
      } catch (err) {
        console.error(err);
        alert("Gagal menghapus laporan.");
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleClearCompletedReports = async () => {
    const completedReports = reports.filter(r => r.status === 'SELESAI');
    if (completedReports.length === 0) {
      alert("Tidak ada laporan berstatus 'SELESAI' untuk dibersihkan saat ini.");
      return;
    }
    const confirmed = window.confirm(`Apakah Anda yakin ingin menghapus ${completedReports.length} laporan yang telah berstatus SELESAI secara permanen dari database?`);
    if (confirmed) {
      try {
        setIsSaving(true);
        const ids = completedReports.map(r => r.id);
        
        let success = 0;
        for (const id of ids) {
          try {
            await deleteDoc(doc(db, 'reports', id));
            success++;
          } catch (e) {
            console.error("Gagal hapus:", id);
          }
        }
        
        alert(`Berhasil membersihkan ${success} laporan berstatus selesai dari database.`);
      } catch (err) {
        console.error(err);
        alert("Gagal membersihkan laporan.");
      } finally {
        setIsSaving(false);
      }
    }
  };

  const handleReseedReports = async () => {
    const pwd = window.prompt("Tindakan ini akan memulihkan data laporan bawaan (default) bulan Juni ke database. Ketik 'PEMULIHAN' untuk melanjutkan:");
    if (pwd === 'PEMULIHAN') {
      try {
        setIsReseeding(true);
        await reseedDefaultReports();
        alert("Berhasil memulihkan laporan harian dan data bawaan ke database!");
      } catch (err) {
        console.error(err);
        alert("Gagal memulihkan laporan.");
      } finally {
        setIsReseeding(false);
      }
    }
  };

  const handleBackup = () => {
    setIsBackingUp(true);
    
    // Simulate a slight delay for UX
    setTimeout(() => {
      try {
        // Create CSV header
        const headers = ['ID Laporan', 'Tanggal Lapor', 'Nama Pelapor', 'No WA', 'Gedung/Asrama', 'Lantai/Ruang', 'Kategori', 'Jenis', 'Deskripsi', 'Status', 'Nama Teknisi/Petugas', 'Foto URL'];
        
        // Create CSV rows
        const csvRows = reports.map(report => {
          return [
            report.id,
            format(new Date(report.tanggalLapor), 'yyyy-MM-dd HH:mm:ss'),
            `"${report.namaPelapor}"`,
            `"${report.noWaPelapor}"`,
            `"${report.asrama}"`,
            `"${report.kamar}"`,
            report.kategori,
            `"${report.jenisKerusakan}"`,
            `"${report.deskripsi.replace(/"/g, '""')}"`, // Escape quotes in description
            report.status,
            `"${report.namaTeknisi || ''}"`,
            report.fotoUrl ? `"${report.fotoUrl}"` : '-'
          ].join(',');
        });

        // Combine header and rows
        const csvContent = [headers.join(','), ...csvRows].join('\n');
        
        // Create a Blob and download link
        const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.setAttribute('href', url);
        link.setAttribute('download', `Backup_Laporan_IAI_STIBA_${format(new Date(), 'yyyyMMdd_HHmmss')}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        setBackupSuccess(true);
        setTimeout(() => setBackupSuccess(false), 3000);
      } catch (error) {
        console.error("Failed to generate backup", error);
        alert("Gagal membuat file backup.");
      } finally {
        setIsBackingUp(false);
      }
    }, 800);
  };

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Pengaturan Sistem</h1>
        <p className="text-neutral-500 mt-1">Konfigurasi aplikasi manajemen sarana & prasarana.</p>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        {/* Nomor WhatsApp PJ */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-blue-50 flex items-center justify-center text-blue-600">
              <Phone className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Nomor WhatsApp PJ</h2>
              <p className="text-sm text-neutral-500">Nomor tujuan notifikasi otomatis (gunakan format 628...).</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 ml-0 md:ml-12">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Kabag Umum (Penerima Laporan Utama)</label>
              <input 
                type="text" 
                value={localSettings.pjPengelola || ''}
                onChange={(e) => handleInputChange('pjPengelola', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">PJ Teknisi Kantor</label>
              <input 
                type="text" 
                value={localSettings.pjTeknisiKantor || ''}
                onChange={(e) => handleInputChange('pjTeknisiKantor', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">PJ Keamanan</label>
              <input 
                type="text" 
                value={localSettings.pjKeamanan || ''}
                onChange={(e) => handleInputChange('pjKeamanan', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">PJ Kebersihan / Layanan</label>
              <input 
                type="text" 
                value={localSettings.pjKebersihanLayanan || ''}
                onChange={(e) => handleInputChange('pjKebersihanLayanan', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">PJ Teknisi</label>
              <input 
                type="text" 
                value={localSettings.pjTeknisi || ''}
                onChange={(e) => handleInputChange('pjTeknisi', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Nama Kepala Bagian Umum</label>
              <input 
                type="text" 
                value={localSettings.pjUmumName || ''}
                onChange={(e) => handleInputChange('pjUmumName', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="Nama Lengkap..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">NIY Kepala Bagian Umum</label>
              <input 
                type="text" 
                value={localSettings.pjUmumNiy || ''}
                onChange={(e) => handleInputChange('pjUmumNiy', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                placeholder="NIY..."
              />
            </div>
          </div>
        </div>

        {/* Manajemen Personil Lapangan */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600">
              <Users className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Manajemen Personil Lapangan</h2>
              <p className="text-sm text-neutral-500">Atur nama dan nomor WhatsApp seluruh petugas lapangan.</p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 ml-0 md:ml-12">
            <div className="space-y-4 col-span-1 md:col-span-2">
              <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-1">Teknisi Kantor (Kordinator & Staf)</h3>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
                {[1,2,3,4,5,6,7,8,9].map(n => {
                  return (
                    <div key={n} className="space-y-1 p-2 bg-neutral-50 rounded-lg border border-neutral-100">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase block">Teknisi {n}</label>
                      <input 
                        type="text" 
                        value={(localSettings as any)[`nameTek${n}`] || ''} 
                        onChange={(e) => handleInputChange(`nameTek${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 focus:ring-1 focus:ring-orange-500 outline-none mb-1"
                        placeholder="Nama Petugas"
                      />
                      <input 
                        type="text" 
                        value={(localSettings as any)[`waTek${n}`] || ''} 
                        onChange={(e) => handleInputChange(`waTek${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 focus:ring-1 focus:ring-orange-500 outline-none"
                        placeholder="WhatsApp: 628..."
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 col-span-1 md:col-span-2">
              <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-1">Keamanan (Kordinator & Staf)</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1,2,3,4,5,6,7,8,9,10,11,12,13].map(n => {
                  return (
                    <div key={n} className="space-y-1 p-2 bg-neutral-50 rounded-lg border border-neutral-100">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase block">Keamanan {n}</label>
                      <input 
                        type="text" 
                        value={(localSettings as any)[`nameKeamanan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`nameKeamanan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none mb-1"
                        placeholder="Nama"
                      />
                      <input 
                        type="text" 
                        value={(localSettings as any)[`waKeamanan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`waKeamanan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none"
                        placeholder="WA: 628..."
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 col-span-1 md:col-span-2">
              <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-1">Kebersihan (Kordinator & Staf)</h3>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {[1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18].map(n => {
                  return (
                    <div key={n} className="space-y-1 p-2 bg-neutral-50 rounded-lg border border-neutral-100">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase block">Kebersihan {n}</label>
                      <input 
                        type="text" 
                        value={(localSettings as any)[`nameKebersihan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`nameKebersihan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 focus:ring-1 focus:ring-emerald-500 outline-none mb-1"
                        placeholder="Nama"
                      />
                      <input 
                        type="text" 
                        value={(localSettings as any)[`waKebersihan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`waKebersihan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 focus:ring-1 focus:ring-emerald-500 outline-none"
                        placeholder="WA: 628..."
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4 col-span-1 md:col-span-2 bg-indigo-50/20 p-4 rounded-2xl border border-indigo-100/50">
              <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-widest border-b border-indigo-150 pb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-indigo-600"></span>
                Penanggung Jawab Laporan Listrik & Plumbing per Gedung Asrama
              </h3>
              <p className="text-[11px] text-neutral-500 mt-1">
                Laporan kerusakan ber-kategori <strong>Listrik (Lampu)</strong> atau <strong>Plumbing (Keran)</strong> yang diajukan oleh sivitas <strong>Mahasiswa</strong> akan otomatis dirutekan langsung melalui tautan WhatsApp ke penanggung jawab gedung terkait di bawah:
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mt-3">
                {ASRAMA_LIST.map(item => (
                  <div key={item.id} className="space-y-1.5 p-2.5 bg-white rounded-xl border border-neutral-200/60 shadow-sm hover:border-indigo-300 transition-colors">
                    <label className="text-[10px] font-bold text-indigo-700 block truncate" title={item.label}>
                      🏢 {item.label}
                    </label>
                    <input 
                      type="text" 
                      value={(localSettings as any)[`asramaPjName_${item.id}`] || ''} 
                      onChange={(e) => handleInputChange(`asramaPjName_${item.id}` as any, e.target.value)} 
                      className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                      placeholder="Nama Petugas"
                    />
                    <input 
                      type="text" 
                      value={(localSettings as any)[`asramaPjWa_${item.id}`] || ''} 
                      onChange={(e) => handleInputChange(`asramaPjWa_${item.id}` as any, e.target.value)} 
                      className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 bg-neutral-50/50 hover:bg-neutral-50 focus:bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                      placeholder="No. WA (CONTOH: 081...)"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-4 col-span-1 md:col-span-2">
              <h3 className="text-xs font-bold text-neutral-400 uppercase tracking-widest border-b border-neutral-100 pb-1">Unit Layanan</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {[1, 2, 3].map(n => {
                  const names = ["", "Anwar", "Abdullah", "Salmiah"];
                  return (
                    <div key={n} className="space-y-1 p-2 bg-neutral-50 rounded-lg border border-neutral-100">
                      <label className="text-[10px] font-bold text-neutral-400 uppercase block">Layanan {n} {names[n] ? `(${names[n]})` : ''}</label>
                      <input 
                        type="text" 
                        value={(localSettings as any)[`nameLayanan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`nameLayanan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none mb-1"
                        placeholder="Nama"
                      />
                      <input 
                        type="text" 
                        value={(localSettings as any)[`waLayanan${n}`] || ''} 
                        onChange={(e) => handleInputChange(`waLayanan${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none"
                        placeholder="WA: 628..."
                      />
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Custom Staff Manager - Input Manual Nama/Staf Baru */}
            <div className="space-y-4 col-span-1 md:col-span-2 border-t border-neutral-150 pt-6 mt-4 bg-indigo-50/10 p-5 rounded-2xl border border-dashed border-indigo-100">
              <div>
                <h3 className="text-xs font-bold text-indigo-950 uppercase tracking-widest flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-indigo-600 animate-pulse"></span>
                  Input Manual Nama Staf Baru (Pilihan Tambahan)
                </h3>
                <p className="text-[11px] text-neutral-500 mt-1">
                  Tambahkan personil tambahan secara mandiri untuk tim <strong>Keamanan</strong>, <strong>Kebersihan</strong>, atau <strong>Layanan</strong> ke dalam sistem. Staf yang ditambahkan di sini akan tampil di dropdown petugas & menu login.
                </p>
              </div>

              {/* Add form */}
              <div className="bg-white p-4 rounded-xl border border-neutral-200 grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase">Kategori Peran / Tim</label>
                  <select 
                    value={newStaffRole}
                    onChange={(e) => setNewStaffRole(e.target.value as any)}
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-300 bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  >
                    <option value="KEAMANAN">KEAMANAN</option>
                    <option value="KEBERSIHAN">KEBERSIHAN</option>
                    <option value="LAYANAN">UNIT LAYANAN</option>
                    <option value="TEKNISI_KANTOR">TEKNISI</option>
                    <option value="MAHASISWA">MAHASISWA</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase">Nama Lengkap Petugas</label>
                  <input 
                    type="text"
                    value={newStaffName}
                    onChange={(e) => setNewStaffName(e.target.value)}
                    placeholder="Masukkan nama lengkap..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-300 bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-neutral-400 uppercase">WhatsApp (628...)</label>
                  <input 
                    type="text"
                    value={newStaffWa}
                    onChange={(e) => setNewStaffWa(e.target.value)}
                    placeholder="Contoh: 628..."
                    className="w-full px-3 py-1.5 text-xs rounded-lg border border-neutral-300 bg-white focus:ring-1 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <button
                    type="button"
                    onClick={handleAddCustomStaff}
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all shadow-sm active:scale-95 cursor-pointer"
                  >
                    Tambah Staf Baru
                  </button>
                </div>
              </div>

              {/* List of Custom Staff */}
              <div className="mt-4">
                <h4 className="text-[10px] font-bold text-neutral-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                  📁 Daftar Staf Inputan Manual ({localSettings.customStaff?.length || 0})
                </h4>
                {(!localSettings.customStaff || localSettings.customStaff.length === 0) ? (
                  <div className="text-center py-6 bg-white rounded-xl border border-dashed border-neutral-200 text-neutral-400 text-xs">
                    Belum ada staf tambahan yang diinput manual. Masukkan nama di atas untuk mendaftarkan.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                    {localSettings.customStaff.map((cs: any) => (
                      <div key={cs.id} className="flex items-center justify-between p-3 bg-white rounded-xl border border-neutral-200 hover:border-indigo-300 transition-colors shadow-sm">
                        <div className="min-w-0 pr-2">
                          <p className="text-xs font-bold text-neutral-800 truncate">{cs.name}</p>
                          {cs.noWa && <p className="text-[10px] text-neutral-500 font-medium truncate">WA: {cs.noWa}</p>}
                          <span className={`inline-block text-[8px] font-bold px-1.5 py-0.5 rounded uppercase mt-1 tracking-tight ${
                            cs.role === 'KEAMANAN' ? 'bg-blue-50 text-blue-700 border border-blue-100' :
                            cs.role === 'KEBERSIHAN' ? 'bg-emerald-50 text-emerald-700 border border-emerald-100' :
                            cs.role === 'LAYANAN' ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                            cs.role === 'TEKNISI_KANTOR' ? 'bg-indigo-50 text-indigo-700 border border-indigo-100' :
                            cs.role === 'MAHASISWA' ? 'bg-purple-50 text-purple-700 border border-purple-100' :
                            'bg-neutral-50 text-neutral-700 border border-neutral-100'
                          }`}>
                            {cs.role === 'TEKNISI_KANTOR' ? 'TEKNISI' : cs.role}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveCustomStaff(cs.id)}
                          className="p-1 px-2 text-[10px] font-bold text-rose-500 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-lg transition-colors flex items-center gap-1 mt-0.5 cursor-pointer"
                          title="Hapus Staff"
                        >
                          <Trash2 className="w-3 h-3" /> Hapus
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Notifikasi */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-indigo-50 flex items-center justify-center text-indigo-600">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Notifikasi WhatsApp</h2>
              <p className="text-sm text-neutral-500">Pengaturan pengiriman pesan otomatis.</p>
            </div>
          </div>
          
          <div className="space-y-4 ml-0 md:ml-12">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded border-neutral-300 focus:ring-indigo-500" />
              <span className="text-sm text-neutral-700">Kirim notifikasi ke PJ saat ada laporan masuk</span>
            </label>
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded border-neutral-300 focus:ring-indigo-500" />
              <span className="text-sm text-neutral-700">Kirim update status ke pelapor</span>
            </label>
          </div>
        </div>

        {/* Darurat & Keamanan */}
        <div className="p-6 border-b border-neutral-200">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-full bg-red-50 flex items-center justify-center text-red-600">
              <Shield className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Kontak Darurat & Keamanan Akses</h2>
              <p className="text-sm text-neutral-500">Nomor bantuan cepat dan pengaturan akses aplikasi.</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 ml-0 md:ml-12 mb-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Pos Keamanan Badar</label>
              <input 
                type="text" 
                value={localSettings.noDarurat || ''}
                onChange={(e) => handleInputChange('noDarurat', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Pos Keamanan Masjid</label>
              <input 
                type="text" 
                value={localSettings.noDarurat2 || ''}
                onChange={(e) => handleInputChange('noDarurat2', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Pos Keamanan Akhwat</label>
              <input 
                type="text" 
                value={localSettings.noDaruratAkhwat || ''}
                onChange={(e) => handleInputChange('noDaruratAkhwat', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-neutral-500 uppercase tracking-wider">Sarpras Mendesak (Kordinator Teknisi)</label>
              <input 
                type="text" 
                value={localSettings.noDarurat3 || ''}
                onChange={(e) => handleInputChange('noDarurat3', e.target.value)}
                className="w-full px-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-red-500 outline-none transition-all"
                placeholder="628..."
              />
            </div>
          </div>
          
          <div className="space-y-4 ml-0 md:ml-12">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" defaultChecked className="w-4 h-4 text-indigo-600 rounded border-neutral-300 focus:ring-indigo-500" />
              <span className="text-sm text-neutral-700">Batasi login hanya menggunakan email kampus (@stiba.ac.id)</span>
            </label>
          </div>
        </div>

        {/* Database / Connection */}
        <div className="p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-full bg-amber-50 flex items-center justify-center text-amber-600">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Koneksi & Sinkronisasi Spreadsheet</h2>
              <p className="text-sm text-neutral-500">Unduh dan hubungkan data ke Google Sheets atau Excel.</p>
            </div>
          </div>
          
          <div className="space-y-4 ml-0 md:ml-12">
            <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl border border-neutral-200">
              <div>
                <p className="text-sm font-medium text-neutral-900">Koneksikan ke Spreadsheet (CSV)</p>
                <p className="text-xs text-neutral-500 mt-1">Unduh seluruh database laporan untuk cadangan atau analisis.</p>
              </div>
              <button 
                onClick={handleBackup}
                disabled={isBackingUp || backupSuccess}
                className="px-4 py-2 text-sm font-medium text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
              >
                {isBackingUp ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-indigo-600 border-t-transparent rounded-full animate-spin" />
                    Memproses...
                  </span>
                ) : backupSuccess ? (
                  <span className="flex items-center gap-2 text-emerald-600">
                    <CheckCircle className="w-4 h-4" />
                    Berhasil
                  </span>
                ) : (
                  <span className="flex items-center gap-2">
                    <Download className="w-4 h-4" />
                    Unduh CSV
                  </span>
                )}
              </button>
            </div>
          </div>
        </div>

        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex justify-end gap-3 flex-wrap items-center">
          <button
            onClick={handleReseedReports}
            disabled={isSaving || isReseeding}
            className="px-4 py-2 text-sm font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {isReseeding ? 'Memulihkan Laporan...' : 'Pulihkan Laporan Harian Default'}
          </button>
          <button
            onClick={handleClearCompletedReports}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-amber-600 bg-amber-50 hover:bg-amber-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
          >
            <CheckCircle className="w-4 h-4" />
            Bersihkan Laporan Selesai
          </button>
          <button
            onClick={handleClearReports}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            <Trash2 className="w-4 h-4" />
            Hapus Semua Laporan
          </button>
          <button
            onClick={handleClearPersonil}
            disabled={isSaving}
            className="px-4 py-2 text-sm font-medium text-red-600 bg-red-50 hover:bg-red-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            Kosongkan Personil
          </button>
          <button 
            onClick={handleSave}
            disabled={isSaving}
            className="px-6 py-2.5 font-medium bg-indigo-600 text-white hover:bg-slate-800 focus:ring-indigo-500 active:scale-95 shadow-sm rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-2 transition-all flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
          >
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Menyimpan...
              </>
            ) : saveSuccess ? (
              <>
                <CheckCircle className="w-4 h-4" />
                Tersimpan
              </>
            ) : (
              <>
                <Save className="w-4 h-4" />
                Simpan Perubahan
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
