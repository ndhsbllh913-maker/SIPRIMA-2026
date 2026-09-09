import React, { useState, useEffect } from 'react';
import { Save, Bell, Shield, Database, Download, CheckCircle, Phone, Wrench, Users, Trash2, FileSpreadsheet, Copy, ExternalLink, Code2, RefreshCw, X, Check, Upload, AlertTriangle } from 'lucide-react';
import { useAppContext } from '../store';
import { ASRAMA_LIST } from '../types';
import { format } from 'date-fns';
import { doc, deleteDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { getStoredWebAppUrl, setStoredWebAppUrl, syncBatchReportsToGoogleSheet, APPS_SCRIPT_CODE_GS, TARGET_SPREADSHEET_URL, copyAllReportsToClipboard } from '../lib/googleSheetsSync';

export default function Pengaturan() {
  const { reports, settings, updateSettings, error, reseedDefaultReports, isQuotaExceeded, upgradeUrl, importReports } = useAppContext();
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [backupSuccess, setBackupSuccess] = useState(false);
  const [isBackingUpJson, setIsBackingUpJson] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [isReseeding, setIsReseeding] = useState(false);

  const [localSettings, setLocalSettings] = useState(settings);
  const isDemoMode = false;

  const [webAppUrl, setWebAppUrl] = useState(getStoredWebAppUrl());
  const [isSyncingSheets, setIsSyncingSheets] = useState(false);
  const [syncProgress, setSyncProgress] = useState('');
  const [syncStatusMsg, setSyncStatusMsg] = useState('');
  const [showCodeModal, setShowCodeModal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const handleSaveWebAppUrl = (url: string) => {
    setWebAppUrl(url);
    setStoredWebAppUrl(url);
  };

  const handleManualBatchSync = async () => {
    if (!webAppUrl.trim()) {
      alert("Harap masukkan URL Web App Apps Script terlebih dahulu.");
      return;
    }
    setIsSyncingSheets(true);
    setSyncStatusMsg("Menghubungkan ke Google Spreadsheet...");
    setSyncProgress(`0 / ${reports.length}`);

    try {
      const res = await syncBatchReportsToGoogleSheet(reports, webAppUrl, (sent, total) => {
        setSyncProgress(`${sent} / ${total}`);
      });
      setSyncStatusMsg(res.message);
    } catch (err) {
      setSyncStatusMsg("Gagal melakukan sinkronisasi: " + (err instanceof Error ? err.message : String(err)));
    } finally {
      setIsSyncingSheets(false);
    }
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(APPS_SCRIPT_CODE_GS);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2500);
  };

  const [copiedTsv, setCopiedTsv] = useState(false);
  const handleCopyTsv = () => {
    const ok = copyAllReportsToClipboard(reports);
    if (ok) {
      setCopiedTsv(true);
      setTimeout(() => setCopiedTsv(false), 3000);
    }
  };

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
    setLocalSettings(prev => {
      const next = { ...prev, [field]: value };
      updateSettings(next);
      return next;
    });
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

      const nextSettings = { ...localSettings, ...updates };
      setLocalSettings(nextSettings);
      updateSettings(nextSettings);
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

  const handleBackupJson = () => {
    setIsBackingUpJson(true);
    try {
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(reports, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", `Cadangan_Lengkap_SI-PRIMA_Laporan_${format(new Date(), 'yyyyMMdd_HHmmss')}.json`);
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    } catch (e) {
      console.error(e);
      alert("Gagal mengunduh berkas cadangan JSON.");
    } finally {
      setIsBackingUpJson(false);
    }
  };

  const handleRestoreJson = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        setIsRestoring(true);
        const content = event.target?.result as string;
        const parsed = JSON.parse(content);
        if (!Array.isArray(parsed)) {
          alert("Format file tidak valid. File harus berupa array JSON data laporan.");
          return;
        }
        const count = await importReports(parsed);
        alert(`Alhamdulillah! Berhasil memulihkan ${count} laporan dari file cadangan.`);
      } catch (err) {
        console.error("Gagal mengimpor file cadangan", err);
        alert("Gagal membaca atau memulihkan file cadangan. Pastikan format file adalah file JSON valid yang diunduh dari aplikasi ini.");
      } finally {
        setIsRestoring(false);
        e.target.value = '';
      }
    };
    reader.readAsText(file);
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
                  const isCoord = n === 1;
                  return (
                    <div key={n} className={`space-y-1 p-2 rounded-lg border ${isCoord ? 'bg-orange-50/70 border-orange-200 ring-1 ring-orange-200' : 'bg-neutral-50 border-neutral-100'}`}>
                      <div className="flex items-center justify-between">
                        <label className={`text-[10px] font-bold uppercase block ${isCoord ? 'text-orange-700' : 'text-neutral-400'}`}>
                          {isCoord ? 'Teknisi 1 (Kordinator)' : `Teknisi ${n}`}
                        </label>
                        {isCoord && (
                          <span className="text-[9px] font-bold bg-orange-150 text-orange-800 px-1.5 py-0.2 rounded-full border border-orange-300">
                            Kordinator
                          </span>
                        )}
                      </div>
                      <input 
                        type="text" 
                        value={(localSettings as any)[`nameTek${n}`] || ''} 
                        onChange={(e) => handleInputChange(`nameTek${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[11px] rounded border border-neutral-200 focus:ring-1 focus:ring-orange-500 outline-none mb-1 bg-white"
                        placeholder={isCoord ? "Nama Kordinator Teknisi" : "Nama Petugas"}
                      />
                      <input 
                        type="text" 
                        value={(localSettings as any)[`waTek${n}`] || ''} 
                        onChange={(e) => handleInputChange(`waTek${n}` as any, e.target.value)} 
                        className="w-full px-2 py-1 text-[10px] rounded border border-neutral-200 focus:ring-1 focus:ring-orange-500 outline-none bg-white"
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
            <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
              <FileSpreadsheet className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-neutral-900">Integrasi Otomatis Google Spreadsheet</h2>
              <p className="text-sm text-neutral-500">Kirim & sinkronkan laporan otomatis langsung ke dokumen Google Spreadsheet target.</p>
            </div>
          </div>
          
          <div className="space-y-4 ml-0 md:ml-12">
            {/* Target Google Spreadsheet Banner */}
            <div className="p-4 bg-emerald-50/80 border-2 border-emerald-300 rounded-xl space-y-3">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 text-xs font-bold bg-emerald-600 text-white rounded-md">1. GOOGLE SPREADSHEET TARGET</span>
                  <span className="text-xs text-emerald-900 font-mono font-bold">1KA2MnmO9QMq9Go9kIYCT6AKaklHmlukgd6Z7XhZAMaE</span>
                </div>
                <a 
                  href={TARGET_SPREADSHEET_URL} 
                  target="_blank" 
                  rel="noreferrer" 
                  className="text-xs font-bold text-emerald-800 hover:text-emerald-950 flex items-center gap-1.5 bg-emerald-100 px-3 py-1.5 rounded-lg border border-emerald-300 shadow-sm"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Buka Dokumen Google Spreadsheet
                </a>
              </div>
              <p className="text-xs text-emerald-800 leading-relaxed font-medium">
                Semua data laporan yang dibuat atau diperbarui akan otomatis dikirim secara real-time ke spreadsheet ini.
              </p>
            </div>

            {/* Quick Guide Card */}
            <div className="p-4 bg-amber-50/90 border border-amber-200 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-amber-900 font-bold text-xs uppercase tracking-wider">
                <Check className="w-4 h-4 text-amber-600" />
                <span>Petunjuk Menempelkan URL Web App:</span>
              </div>
              <ol className="text-xs text-amber-800 space-y-1.5 list-decimal list-inside font-medium leading-relaxed">
                <li>Buka menu <strong className="text-amber-900">Pengaturan</strong> di aplikasi ini, lalu scroll ke bagian <strong className="text-amber-900">"Integrasi Otomatis Google Spreadsheet"</strong>.</li>
                <li>Salin (Copy) URL Web App hasil deploy Apps Script Anda (URL yang berakhiran <code className="bg-amber-100 px-1 py-0.5 rounded font-mono font-bold text-amber-950">/exec</code>).</li>
                <li>Tempelkan (Paste) URL tersebut ke dalam kolom input berlabel <strong className="text-amber-900">"URL Web App Google Apps Script (/exec)"</strong> di bawah ini.</li>
                <li>Klik tombol <strong className="text-amber-900 font-bold">"Sinkronkan Semua Data"</strong> untuk mengirim seluruh laporan ke spreadsheet secara langsung.</li>
              </ol>
            </div>

            {/* Web App URL Configuration Input */}
            <div className="p-5 bg-white rounded-xl border-2 border-emerald-500 shadow-md space-y-3 relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-emerald-500 text-white text-[10px] font-bold px-3 py-1 rounded-bl-lg uppercase tracking-wider">
                Kolom Tempat Menempelkan URL
              </div>

              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-800 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs">2</span>
                  URL Web App Google Apps Script (Berakhiran /exec)
                </label>
                <button
                  onClick={() => setShowCodeModal(true)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1.5 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200"
                >
                  <Code2 className="w-3.5 h-3.5" />
                  Lihat & Salin Kode Code.gs
                </button>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <input 
                    type="url"
                    value={webAppUrl}
                    onChange={(e) => handleSaveWebAppUrl(e.target.value)}
                    placeholder="https://script.google.com/macros/s/AKfycb.../exec"
                    className="flex-1 px-4 py-3 text-xs font-mono rounded-xl border-2 border-emerald-300 focus:ring-2 focus:ring-emerald-500 outline-none bg-neutral-50 focus:bg-white text-neutral-900 font-medium shadow-inner"
                  />
                  <button
                    onClick={handleManualBatchSync}
                    disabled={isSyncingSheets || !webAppUrl.trim()}
                    className="px-5 py-3 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl transition-all flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed shadow-md flex-shrink-0"
                  >
                    <RefreshCw className={`w-4 h-4 ${isSyncingSheets ? 'animate-spin' : ''}`} />
                    {isSyncingSheets ? `Menyinkronkan (${syncProgress})...` : 'Sinkronkan Semua Data'}
                  </button>
                </div>
                
                <p className="text-[11px] text-neutral-500 italic">
                  * Contoh URL valid: <span className="font-mono text-neutral-700">https://script.google.com/macros/s/AKfycb.../exec</span>
                </p>
              </div>

              {syncStatusMsg && (
                <p className="text-xs font-semibold text-emerald-900 bg-emerald-50 px-3.5 py-2.5 rounded-lg border border-emerald-300 animate-in fade-in flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 text-emerald-600 flex-shrink-0" />
                  <span>{syncStatusMsg}</span>
                </p>
              )}
            </div>

            {/* Instant Copy-Paste Alternative Card */}
            <div className="p-4 bg-indigo-50/80 border border-indigo-200 rounded-xl flex items-center justify-between flex-wrap gap-3">
              <div className="space-y-1">
                <p className="text-xs font-bold text-indigo-950 flex items-center gap-2">
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" />
                  Solusi Instan: Salin Seluruh Data Laporan ({reports.length} Laporan)
                </p>
                <p className="text-[11px] text-indigo-800">
                  Salin semua baris data laporan ke clipboard, lalu Buka Google Spreadsheet & Paste (Ctrl+V) di sel A1.
                </p>
              </div>
              <button
                onClick={handleCopyTsv}
                className="px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center gap-2 shadow-sm flex-shrink-0"
              >
                {copiedTsv ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-300" />
                    <span>Tersalin! Siap Paste di Sheet (Ctrl+V)</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Salin {reports.length} Data Laporan</span>
                  </>
                )}
              </button>
            </div>

            {/* Cloud Database & Quota Status Card */}
            <div className="p-5 bg-gradient-to-br from-amber-50 to-orange-50/50 border border-amber-200 rounded-2xl space-y-3">
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-amber-100 flex items-center justify-center text-amber-700 flex-shrink-0 mt-0.5">
                    <Database className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                      <span>Status Basis Data Cloud (Google Firebase Firestore)</span>
                      {isQuotaExceeded ? (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-red-100 text-red-700 rounded-full border border-red-200">
                          Kuota Harian Tercapai
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 text-[10px] font-bold bg-emerald-100 text-emerald-700 rounded-full border border-emerald-200">
                          Aktif (Online)
                        </span>
                      )}
                    </h3>
                    <p className="text-xs text-neutral-600 mt-1 leading-relaxed">
                      Sistem menggunakan Firebase Spark Plan (Gratis) dengan limit <strong>50.000 baca dokumen per hari</strong>. Jika kuota gratis tersebut tercapai pada hari tertentu, database cloud terkunci sementara hingga reset pukul 07:00 WITA keesokan harinya, dan sistem otomatis menjaga data tetap aman di perangkat lokal Anda.
                    </p>
                  </div>
                </div>
                <a
                  href={upgradeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl transition-all shadow-sm flex items-center gap-1.5 flex-shrink-0"
                >
                  <span>Buka Firebase Console (Upgrade)</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
              <div className="p-3 bg-white/80 rounded-xl border border-amber-200/80 text-[11px] text-amber-900 leading-normal flex items-start gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  <strong>Solusi Kuota Tak Terbatas (Tanpa Reset Harian):</strong> Klik tombol di atas untuk membuka Firebase Console proyek ini dan aktifkan <em>Blaze Plan (Pay-as-you-go)</em>. Biaya operasional sangat hemat dan efisien, serta menjamin 792+ laporan dapat ditarik nonstop setiap detik tanpa limit harian.
                </span>
              </div>
            </div>

            {/* Full JSON Backup & Restore Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                    <Download className="w-4 h-4 text-indigo-600" />
                    Cadangan Lengkap (JSON)
                  </p>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Unduh salinan berkas JSON lengkap mencakup seluruh riwayat, foto, log penanganan teknisi, dan status ({reports.length} laporan).
                  </p>
                </div>
                <button
                  onClick={handleBackupJson}
                  disabled={isBackingUpJson || reports.length === 0}
                  className="mt-4 px-4 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm"
                >
                  <Download className="w-4 h-4" />
                  <span>Unduh Cadangan JSON</span>
                </button>
              </div>

              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200 flex flex-col justify-between">
                <div>
                  <p className="text-sm font-bold text-neutral-900 flex items-center gap-2">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    Pulihkan dari Cadangan (JSON)
                  </p>
                  <p className="text-xs text-neutral-500 mt-1 leading-relaxed">
                    Unggah file cadangan JSON yang pernah diunduh untuk mengembalikan seluruh laporan secara instan ke dalam sistem.
                  </p>
                </div>
                <div className="mt-4">
                  <label className="px-4 py-2.5 text-xs font-bold text-emerald-800 bg-emerald-100 hover:bg-emerald-200 rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer shadow-sm border border-emerald-300">
                    <Upload className="w-4 h-4 text-emerald-700" />
                    <span>{isRestoring ? 'Memulihkan Laporan...' : 'Pilih Berkas JSON Cadangan'}</span>
                    <input
                      type="file"
                      accept=".json"
                      onChange={handleRestoreJson}
                      disabled={isRestoring}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-neutral-50 rounded-xl border border-neutral-200">
              <div>
                <p className="text-sm font-medium text-neutral-900">Unduh Salinan Tabel Manual (CSV)</p>
                <p className="text-xs text-neutral-500 mt-1">Unduh berkas CSV dari seluruh laporan untuk dibuka di Microsoft Excel.</p>
              </div>
              <button 
                onClick={handleBackup}
                disabled={isBackingUp || backupSuccess}
                className="px-4 py-2 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-xl hover:bg-neutral-100 transition-colors flex items-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed shadow-sm"
              >
                {isBackingUp ? (
                  <span className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-neutral-600 border-t-transparent rounded-full animate-spin" />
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

        {/* Modal Code Apps Script */}
        {showCodeModal && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in">
            <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden border border-neutral-200">
              <div className="p-5 bg-neutral-900 text-white flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Code2 className="w-5 h-5 text-emerald-400" />
                  <h3 className="font-bold text-base">Kode Google Apps Script (Code.gs)</h3>
                </div>
                <button 
                  onClick={() => setShowCodeModal(false)}
                  className="text-neutral-400 hover:text-white p-1 rounded-lg hover:bg-neutral-800 transition-colors"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-4 text-sm text-neutral-700">
                <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 text-xs space-y-1">
                  <p className="font-bold">Langkah Pemasangan di Google Spreadsheet:</p>
                  <ol className="list-decimal list-inside space-y-1 text-amber-800">
                    <li>Buka Spreadsheet target: <a href={TARGET_SPREADSHEET_URL} target="_blank" rel="noreferrer" className="underline font-bold text-amber-900">Buka Google Sheet</a></li>
                    <li>Klik menu <strong>Ekstensi (Extensions)</strong> &rarr; <strong>Apps Script</strong>.</li>
                    <li>Hapus seluruh isi file <code>Code.gs</code>, lalu tempelkan kode di bawah ini.</li>
                    <li>Klik <strong>Simpan (💾)</strong> &rarr; <strong>Terapkan (Deploy)</strong> &rarr; <strong>Penerapan baru (New deployment)</strong>.</li>
                    <li>Pilih jenis <strong>Aplikasi Web (Web App)</strong>, atur akses <strong>Siapa saja (Anyone)</strong>, lalu klik <strong>Terapkan</strong>.</li>
                    <li>Salin URL Web App (berakhiran <code>/exec</code>) dan masukkan ke kolom URL Web App di atas.</li>
                  </ol>
                </div>

                <div className="relative">
                  <div className="flex items-center justify-between px-4 py-2 bg-neutral-800 text-neutral-300 text-xs font-mono rounded-t-xl">
                    <span>Code.gs</span>
                    <button
                      onClick={handleCopyCode}
                      className="flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-sans font-semibold rounded-md transition-all text-xs"
                    >
                      {copiedCode ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          Tersalin!
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          Salin Seluruh Kode
                        </>
                      )}
                    </button>
                  </div>
                  <pre className="p-4 bg-neutral-900 text-emerald-300 font-mono text-xs overflow-x-auto rounded-b-xl max-h-72 leading-relaxed">
                    {APPS_SCRIPT_CODE_GS}
                  </pre>
                </div>
              </div>

              <div className="p-4 bg-neutral-50 border-t border-neutral-200 flex justify-end">
                <button
                  onClick={() => setShowCodeModal(false)}
                  className="px-5 py-2 text-xs font-bold text-neutral-700 bg-neutral-200 hover:bg-neutral-300 rounded-xl transition-all"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        )}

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
