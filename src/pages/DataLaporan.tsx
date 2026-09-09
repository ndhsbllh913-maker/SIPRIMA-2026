import React, { useState } from 'react';
import { useAppContext } from '../store';
import { format, startOfDay, endOfDay } from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { Search, Filter, MoreVertical, Eye, CheckCircle, Wrench, AlertCircle, Clock, Trash2, X, MessageCircle, Download, Calendar, ChevronLeft, ChevronRight, UserPlus, Edit, Printer, Camera, ExternalLink } from 'lucide-react';
import { cn, compressImage, cleanOfficerName, renderMarkdownToHtml } from '../utils';
import { Status, Report, ASRAMA_LIST } from '../types';
import ReportDetailRenderer from '../components/ReportDetailRenderer';
import { determineReportRecipients } from '../lib/notificationRouter';
import * as XLSX from 'xlsx';

export default function DataLaporan() {
  const { reports, users, currentUser, settings, updateReportStatus, updateReport, deleteReport, assignReport } = useAppContext();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tipeFilter, setTipeFilter] = useState<string>('ALL');
  const [kategoriFilter, setKategoriFilter] = useState<string>('ALL');
  const [dateFilter, setDateFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [showMyTasks, setShowMyTasks] = useState(false);
  const [viewScope, setViewScope] = useState<'ALL' | 'MINE'>('ALL');
  const itemsPerPage = 10;
  
  const [showSuccess, setShowSuccess] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [waLink, setWaLink] = useState<string | null>(null);

  // Lintas Bagian Recommendation state
  const [isRekomendasiModalOpen, setIsRekomendasiModalOpen] = useState(false);
  const [reportForRekomendasi, setReportForRekomendasi] = useState<Report | null>(null);
  const [rekomendasiTargetDept, setRekomendasiTargetDept] = useState<string>('');
  const [rekomendasiAlasan, setRekomendasiAlasan] = useState<string>('');
  
  // Modal states
  const [selectedReport, setSelectedReport] = useState<Report | null>(null);
  const [reportToDelete, setReportToDelete] = useState<string | null>(null);
  const [reportToAssign, setReportToAssign] = useState<Report | null>(null);
  const [reportToEdit, setReportToEdit] = useState<Report | null>(null);
  const [reportToFinish, setReportToFinish] = useState<Report | null>(null);
  const [reportToProcess, setReportToProcess] = useState<Report | null>(null);
  const [estimasiSelesaiInput, setEstimasiSelesaiInput] = useState<string>('');
  const [selectedTechnician, setSelectedTechnician] = useState<string>('');
  const [selectedTechnicians, setSelectedTechnicians] = useState<string[]>([]);
  const [waNotifications, setWaNotifications] = useState<{ name: string; phone: string; link: string }[]>([]);
  const [repairPhotoUrl, setRepairPhotoUrl] = useState('');
  
  // Edit form state
  const [editFormData, setEditFormData] = useState<Partial<Report>>({});

  const userRole = (currentUser?.role || '').trim().toUpperCase();
  const isPelapor = ['MAHASISWA', 'DOSEN', 'UMUM', 'PENGELOLA'].includes(userRole);
  const isAdmin = userRole === 'ADMIN';
  const isTeknisi = userRole.startsWith('TEKNISI');
  const isKeamanan = userRole === 'KEAMANAN';
  const isKebersihan = userRole === 'KEBERSIHAN';
  const isLayanan = userRole === 'LAYANAN';
  const isPjTeknisi = userRole === 'PJ_TEKNISI';
  const isPetugasAsrama = userRole === 'PETUGAS_ASRAMA';
  const isPimpinan = userRole === 'PIMPINAN';
  const isStaff = isTeknisi || isKeamanan || isKebersihan || isLayanan || isPetugasAsrama || isPjTeknisi;
  const isManagement = isAdmin || isPjTeknisi || isPimpinan;

  const myReportsCount = React.useMemo(() => {
    if (!currentUser) return 0;
    return reports.filter(r => r.pelaporId === currentUser.id || r.teknisiId === currentUser.id).length;
  }, [reports, currentUser]);

  const filteredReports = React.useMemo(() => {
    let result = [...reports].sort((a, b) => {
      const dateA = new Date(a.tanggalLapor || a.createdAt || 0).getTime();
      const dateB = new Date(b.tanggalLapor || b.createdAt || 0).getTime();
      return dateB - dateA; // Descending (newest first)
    });
    
    // Role based filtering (Only applied when user explicitly toggles 'MINE' mode)
    if (viewScope === 'MINE' && currentUser) {
      if (isPelapor) {
        result = result.filter(r => r.pelaporId === currentUser?.id);
      } else if (isStaff) {
        result = result.filter(r => r.teknisiId === currentUser?.id || r.pelaporId === currentUser?.id);
      }
    }

    // Search filter
    if (searchTerm && searchTerm.trim()) {
      const lowerSearch = searchTerm.toLowerCase().trim();
      result = result.filter(r => 
        (r.id && r.id.toLowerCase().includes(lowerSearch)) ||
        (r.namaPelapor && r.namaPelapor.toLowerCase().includes(lowerSearch)) ||
        (r.jenisKerusakan && r.jenisKerusakan.toLowerCase().includes(lowerSearch)) ||
        (r.asrama && r.asrama.toLowerCase().includes(lowerSearch)) ||
        (r.kamar && r.kamar.toLowerCase().includes(lowerSearch)) ||
        (r.kategori && r.kategori.toLowerCase().includes(lowerSearch))
      );
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      result = result.filter(r => r.status === statusFilter);
    }

    // Tipe filter
    if (tipeFilter !== 'ALL') {
      result = result.filter(r => r.tipeLaporan === tipeFilter);
    }

    // Kategori filter
    if (kategoriFilter !== 'ALL') {
      result = result.filter(r => r.kategori === kategoriFilter);
    }

    // My Tasks filter (for field staff)
    if (showMyTasks && currentUser) {
      result = result.filter(r => r.teknisiId === currentUser.id);
    }

    // Date filter
    if (dateFilter === 'TODAY') {
      const todayStr = format(new Date(), 'yyyy-MM-dd');
      result = result.filter(r => {
        const rDateStr = format(new Date(r.tanggalLapor || r.createdAt || Date.now()), 'yyyy-MM-dd');
        return rDateStr === todayStr;
      });
    } else if (dateFilter === 'THIS_WEEK') {
      const now = new Date();
      const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      result = result.filter(r => {
        const t = new Date(r.tanggalLapor || r.createdAt || Date.now()).getTime();
        return t >= oneWeekAgo.getTime();
      });
    } else if (dateFilter === 'THIS_MONTH') {
      const now = new Date();
      const currentMonth = now.getMonth();
      const currentYear = now.getFullYear();
      result = result.filter(r => {
        const d = new Date(r.tanggalLapor || r.createdAt || Date.now());
        return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
      });
    } else if (dateFilter === 'FROM_JUNE_1') {
      const limitDate = new Date('2026-06-01T00:00:00.000Z');
      result = result.filter(r => {
        const d = new Date(r.tanggalLapor || r.createdAt || Date.now());
        return d.getTime() >= limitDate.getTime();
      });
    }

    return result;
  }, [reports, currentUser, isPelapor, isStaff, isManagement, viewScope, searchTerm, statusFilter, tipeFilter, kategoriFilter, showMyTasks, dateFilter]);

  // Pagination logic
  const totalPages = Math.ceil(filteredReports.length / itemsPerPage);
  const paginatedReports = filteredReports.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // Reset page when filters change
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, statusFilter, tipeFilter, kategoriFilter, showMyTasks, dateFilter]);

  const handleStatusChange = async (id: string, newStatus: Status) => {
    if (!currentUser) return;
    
    if (newStatus === 'SELESAI') {
      const report = reports.find(r => r.id === id);
      if (report) {
        setReportToFinish(report);
        setRepairPhotoUrl(report.fotoPerbaikanUrl || '');
        return;
      }
    }

    if (newStatus === 'DIPROSES') {
      const report = reports.find(r => r.id === id);
      if (report) {
        setReportToProcess(report);
        setEstimasiSelesaiInput(report.estimasiSelesai || '');
        return;
      }
    }

    try {
      await updateReportStatus(id, newStatus, currentUser.id, currentUser.name);
      setSuccessMessage(`Status laporan berhasil diubah menjadi ${newStatus.replace('_', ' ')}`);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (error: any) {
      alert('Gagal mengubah status: ' + (error.message || 'Terjadi kesalahan sistem.'));
    }
  };

  const handleProcessConfirm = async () => {
    if (!reportToProcess || !currentUser) return;
    try {
      await updateReportStatus(
        reportToProcess.id,
        'DIPROSES',
        currentUser.id,
        currentUser.name,
        reportToProcess.fotoPerbaikanUrl || null,
        estimasiSelesaiInput
      );
      setReportToProcess(null);
      setEstimasiSelesaiInput('');
      setSuccessMessage('Status laporan berhasil diubah menjadi Diproses dengan estimasi selesai.');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      alert('Gagal memproses laporan: ' + (err.message || 'Terjadi kesalahan sistem.'));
    }
  };

  const handleUpdateEstimasi = async (id: string, newEstimasi: string) => {
    if (!currentUser) return;
    try {
      await updateReport(id, { estimasiSelesai: newEstimasi });
      // Update selectedReport if it's currently open
      if (selectedReport && selectedReport.id === id) {
        setSelectedReport(prev => prev ? { ...prev, estimasiSelesai: newEstimasi } : null);
      }
      setSuccessMessage('Estimasi waktu selesai berhasil diperbarui.');
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 3000);
    } catch (err: any) {
      alert('Gagal mengubah estimasi: ' + (err.message || 'Terjadi kesalahan sistem.'));
    }
  };

  const handleFinishConfirm = async () => {
    if (!reportToFinish || !currentUser) return;

    try {
      await updateReportStatus(
        reportToFinish.id, 
        'SELESAI', 
        currentUser.id, 
        currentUser.name, 
        repairPhotoUrl || null
      );

      setReportToFinish(null);
      setRepairPhotoUrl('');
      
      if (reportToFinish.noWaPelapor) {
        const photoLink = `${window.location.origin}/foto-laporan?id=${encodeURIComponent(reportToFinish.id)}`;
        const waMessage = `Assalamu’alaikum warahmatullahi wabarakatuh.\n\nYth. ${reportToFinish.namaPelapor},\n\nLaporan Anda dengan detail:\n📋 ID: ${reportToFinish.id}\n🎯 Hal: ${reportToFinish.jenisKerusakan}\n📍 Lokasi: ${reportToFinish.asrama} - ${reportToFinish.kamar}\n\nTelah *SELESAI* ditangani oleh petugas/teknisi kami.\n\n🔗 Lihat Rincian & Dokumentasi:\n${photoLink}\n\nTerima kasih atas kerja samanya.\nWassalamu’alaikum warahmatullahi wabarakatuh.`;
        
        let phone = (reportToFinish.noWaPelapor || '').replace(/\D/g, '');
        if (phone.startsWith('0')) {
          phone = '62' + phone.substring(1);
        }
        
        const waLinkUrl = `https://wa.me/${phone}?text=${encodeURIComponent(waMessage)}`;
        setWaLink(waLinkUrl);
        setSuccessMessage('Status diubah menjadi Selesai. Silakan kirim notifikasi WA ke pelapor.');
        setShowSuccess(true);
      } else {
        setSuccessMessage('Laporan berhasil diselesaikan.');
        setShowSuccess(true);
        setTimeout(() => setShowSuccess(false), 3000);
      }
    } catch (err: any) {
      alert('Gagal merekam penyelesaian: ' + (err.message || 'Terjadi kesalahan sistem.'));
    }
  };

  const handleDeleteConfirm = () => {
    if (reportToDelete) {
      deleteReport(reportToDelete);
      setSuccessMessage('Laporan berhasil dihapus.');
      setShowSuccess(true);
      setReportToDelete(null);
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const getStatusBadge = (status: Status, isOfflineQueued?: boolean) => {
    if (isOfflineQueued) {
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-amber-50 border border-amber-200 text-amber-700 animate-pulse">
          <Clock className="w-3.5 h-3.5 text-amber-500" /> Antrean Offline
        </span>
      );
    }
    switch (status) {
      case 'SELESAI': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-emerald-50 border border-emerald-200 text-emerald-700"><CheckCircle className="w-3.5 h-3.5" /> Selesai</span>;
      case 'DIPROSES': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-amber-50 border border-amber-200 text-amber-700"><Wrench className="w-3.5 h-3.5" /> Diproses</span>;
      case 'MENUNGGU': return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-neutral-100 border border-neutral-200 text-neutral-700"><Clock className="w-3.5 h-3.5" /> Menunggu</span>;
      default: return <span className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-full bg-red-50 border border-red-200 text-red-700"><AlertCircle className="w-3.5 h-3.5" /> {status.replace('_', ' ')}</span>;
    }
  };

  const handleAssignConfirm = async () => {
    if (reportToAssign && selectedTechnicians.length > 0) {
      const selectedUsers = users.filter(u => selectedTechnicians.includes(u.id));
      if (selectedUsers.length > 0) {
        try {
          const techIds = selectedUsers.map(u => u.id);
          const techNames = selectedUsers.map(u => u.name);
          const displayTechName = techNames.join(', ');

          await assignReport(reportToAssign.id, techIds, techNames);

          const currentReport = reportToAssign; // Closure safety

          const origin = typeof window !== 'undefined' ? window.location.origin : '';
          const photoViewerLink = `${origin}/foto-laporan?id=${encodeURIComponent(currentReport.id)}`;

          // Map WA notification details for all assigned technicians
          const notifications = selectedUsers.map(tech => {
            let targetPhone = tech.noWa || (tech.role === 'PJ_TEKNISI' ? settings.pjTeknisi : settings.pjPengelola);
            
            if (tech.role === 'KEAMANAN') {
              targetPhone = tech.noWa || settings.pjKeamanan;
            } else if (tech.role === 'KEBERSIHAN' || tech.role === 'LAYANAN' || tech.role === 'PETUGAS_ASRAMA') {
              targetPhone = tech.noWa || settings.pjKebersihanLayanan;
            } else if (tech.role === 'TEKNISI_KANTOR' && !tech.noWa) {
              targetPhone = settings.pjTeknisiKantor;
            }

            const partnerNames = selectedUsers.filter(u => u.id !== tech.id).map(u => u.name);
            const partnerText = partnerNames.length > 0 ? ` bersama dengan ${partnerNames.join(', ')}` : '';

            let waMessage = "*PENUGASAN LAPORAN BARU*\n" +
              "Assalamu’alaikum warahmatullahi wabarakatuh.\n\n" +
              "Halo " + tech.name + ",\n" +
              `Anda${partnerText} telah ditugaskan untuk menangani laporan berikut:\n\n` +
              "ID: " + currentReport.id + "\n" +
              "Hal: " + currentReport.jenisKerusakan + "\n" +
              "Lokasi: " + currentReport.asrama + " - " + currentReport.kamar + "\n" +
              "Kategori: " + currentReport.kategori + "\n" +
              "Pelapor: " + currentReport.namaPelapor + " (" + (currentReport.noWaPelapor || '-') + ")\n" +
              "Deskripsi: " + (currentReport.deskripsi || '-') + "\n\n";

            if (currentReport.fotoUrl) {
              waMessage += "📷 *Tautan Foto Bukti Pelapor:*\n" + photoViewerLink + "\n\n";
            } else {
              waMessage += "🔗 *Tautan Detail Laporan:*\n" + photoViewerLink + "\n\n";
            }

            waMessage += "Mohon segera diproses bersama dan update status di sistem jika sudah selesai.\n" +
              "Terima kasih.\n" +
              "Wassalamu’alaikum warahmatullahi wabarakatuh.";

            let phone = (targetPhone || '').replace(/\D/g, '');
            if (phone.startsWith('0')) {
              phone = '62' + phone.substring(1);
            }
            return {
              name: tech.name,
              phone: phone,
              link: `https://wa.me/${phone}?text=${encodeURIComponent(waMessage)}`
            };
          });

          // Also set the single legacy waLink to the first technician's WhatsApp link
          if (notifications.length > 0) {
            setWaLink(notifications[0].link);
          }
          setWaNotifications(notifications);
          setSuccessMessage(`Berhasil ditugaskan ke: ${displayTechName}. Silakan kirim notifikasi WhatsApp.`);
          setShowSuccess(true);

          setReportToAssign(null);
          setSelectedTechnicians([]);
          setSelectedTechnician('');
        } catch (error: any) {
          alert('Gagal memberikan penugasan: ' + (error.message || 'Terjadi kesalahan sistem.'));
        }
      }
    }
  };

  const handleEditClick = (report: Report) => {
    setReportToEdit(report);
    setEditFormData({
      asrama: report.asrama,
      kamar: report.kamar,
      kategori: report.kategori,
      jenisKerusakan: report.jenisKerusakan,
      deskripsi: report.deskripsi,
      fotoPerbaikanUrl: report.fotoPerbaikanUrl || ''
    });
  };

  const handleEditConfirm = () => {
    if (reportToEdit && editFormData) {
      updateReport(reportToEdit.id, editFormData);
      setSuccessMessage('Laporan berhasil disesuaikan.');
      setShowSuccess(true);
      setReportToEdit(null);
      setEditFormData({});
      setTimeout(() => setShowSuccess(false), 3000);
    }
  };

  const handleRepairImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64);
        setRepairPhotoUrl(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleEditImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64);
        setEditFormData({...editFormData, fotoPerbaikanUrl: compressed});
      };
      reader.readAsDataURL(file);
    }
  };

  const handleExportCSV = () => {
    if (filteredReports.length === 0) {
      alert('Tidak ada data untuk diekspor');
      return;
    }

    // Define headers
    const headers = [
      'ID Laporan',
      'Tanggal',
      'Pelapor',
      'Role Pelapor',
      'WA Pelapor',
      'Kategori',
      'Asrama/Lokasi',
      'Kamar/Detail',
      'Jenis Kerusakan',
      'Status',
      'Teknisi',
      'Tanggal Selesai'
    ];

    // Map data to rows
    const rows = filteredReports.map(report => [
      `"${report.id}"`,
      `"${format(new Date(report.tanggalLapor || Date.now()), 'yyyy-MM-dd HH:mm', { locale: idLocale })}"`,
      `"${report.namaPelapor}"`,
      `"${report.rolePelapor}"`,
      `"${report.noWaPelapor}"`,
      `"${report.kategori}"`,
      `"${report.asrama}"`,
      `"${report.kamar}"`,
      `"${(report.jenisKerusakan || '').replace(/"/g, '""')}"`,
      `"${report.status}"`,
      `"${report.namaTeknisi || '-'}"`,
      report.tanggalSelesai ? `"${format(new Date(report.tanggalSelesai), 'yyyy-MM-dd HH:mm', { locale: idLocale })}"` : '"-"'
    ]);

    // Combine headers and rows
    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.join(','))
    ].join('\n');

    // Create download link
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Laporan_Sarpras_${format(new Date(), 'yyyyMMdd_HHmm')}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportExcel = () => {
    if (filteredReports.length === 0) {
      alert('Tidak ada data untuk diekspor');
      return;
    }

    try {
      const dataToExport = filteredReports.map((report, index) => ({
        'No': index + 1,
        'ID Laporan': report.id,
        'Tanggal Lapor': format(new Date(report.tanggalLapor || Date.now()), 'yyyy-MM-dd HH:mm', { locale: idLocale }),
        'Nama Pelapor': cleanOfficerName(report.namaPelapor),
        'Role Pelapor': report.rolePelapor,
        'No. WA Pelapor': report.noWaPelapor || '-',
        'Kategori / Unit': report.kategori,
        'Asrama / Lokasi': report.asrama,
        'Kamar / Detail Ruang': report.kamar,
        'Tipe Laporan': report.tipeLaporan === 'HARIAN' ? 'Laporan Harian (Rutin)' : 'Laporan / Masalah',
        'Jenis Kerusakan / Kegiatan': report.jenisKerusakan,
        'Deskripsi / Detail': report.deskripsi || '-',
        'Petugas Lapangan / PJ': report.namaTeknisi ? cleanOfficerName(report.namaTeknisi) : 'Belum ditentukan',
        'Status Laporan': report.status,
        'Estimasi Selesai': report.estimasiSelesai || '-',
        'Tanggal Selesai': report.tanggalSelesai ? format(new Date(report.tanggalSelesai), 'yyyy-MM-dd HH:mm', { locale: idLocale }) : '-',
      }));

      const worksheet = XLSX.utils.json_to_sheet(dataToExport);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, 'Data Laporan');
      XLSX.writeFile(workbook, `Laporan_Sarpras_${format(new Date(), 'yyyyMMdd_HHmm')}.xlsx`);
    } catch (error: any) {
      alert('Gagal mengekspor ke Excel: ' + (error.message || error));
    }
  };

  const handlePrint = (report: Report) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const isHarian = report.tipeLaporan === 'HARIAN';

    // Helper parser for checklist reports
    const parseHarianDescriptionToHtml = (deskripsi: string): string => {
      interface ParsedChecklistItem {
        itemText: string;
        status: string;
        tindakan: string;
        keterangan: string;
      }

      interface SectionData {
        sectionTitle: string;
        items: ParsedChecklistItem[];
      }

      const parseLine = (lineText: string): ParsedChecklistItem => {
        let itemText = lineText.replace(/^[-*]\s+/, '').trim();
        let status = 'Selesai';
        let tindakan = '-';
        let keterangan = '-';

        // 1. Check for bracket formats like [Kondisi: Baik | Tindakan: - | Keterangan: Normal] or [Status: ✓ | Ket: Lengkap]
        if (itemText.includes('[') && itemText.includes(']')) {
          const bracketMatch = itemText.match(/(.*?)\s*\[(.*?)\]/);
          if (bracketMatch) {
            itemText = bracketMatch[1].trim();
            const bracketContent = bracketMatch[2];
            
            const parts = bracketContent.split('|');
            parts.forEach(part => {
              const subparts = part.split(':');
              if (subparts.length >= 2) {
                const key = subparts[0].trim().toLowerCase();
                const val = subparts.slice(1).join(':').trim();
                if (key === 'kondisi' || key === 'status') {
                  status = val;
                } else if (key === 'tindakan') {
                  tindakan = val;
                } else if (key === 'keterangan' || key === 'ket') {
                  keterangan = val;
                }
              } else {
                const val = part.trim();
                if (val === '✓' || val === 'Baik' || val === 'Aman') {
                  status = val;
                } else {
                  keterangan = val;
                }
              }
            });
          }
        }
        
        // 2. Check for Pukul format: "Pukul 22:00: Patroli Area Masjid (Paraf: Ahmad)"
        else if (itemText.startsWith('Pukul ')) {
          const timeMatch = itemText.match(/^Pukul\s+(\d{2}:\d{2}):\s*(.*?)(?:\s*\((.*?)\))?$/);
          if (timeMatch) {
            itemText = `Patroli Pukul ${timeMatch[1]}`;
            tindakan = timeMatch[2] || '-';
            status = 'Aman';
            const rawParaf = timeMatch[3] || '';
            keterangan = rawParaf ? (rawParaf.toLowerCase().startsWith('paraf:') ? rawParaf : `Paraf: ${rawParaf}`) : '-';
          }
        }

        // 3. Check for pipe format: "Menyapu halaman masjid | Ket: Bersih"
        else if (itemText.includes('|')) {
          const pipeParts = itemText.split('|');
          itemText = pipeParts[0].trim();
          pipeParts.slice(1).forEach(part => {
            const subparts = part.split(':');
            if (subparts.length >= 2) {
              const key = subparts[0].trim().toLowerCase();
              const val = subparts.slice(1).join(':').trim();
              if (key === 'ket' || key === 'keterangan') {
                keterangan = val;
              } else {
                status = val;
              }
            } else {
              keterangan = part.trim();
            }
          });
        }

        // 4. Check for parentheses format: "Menyapu halaman masjid (Status: Tidak)"
        else if (itemText.includes('(')) {
          const parenMatch = itemText.match(/(.*?)\s*\((.*?)\)/);
          if (parenMatch) {
            itemText = parenMatch[1].trim();
            const parenContent = parenMatch[2];
            if (parenContent.includes(':')) {
              const sub = parenContent.split(':');
              status = sub[1].trim();
            } else {
              status = parenContent.trim();
            }
          }
        }

        return { itemText, status, tindakan, keterangan };
      };

      const lines = deskripsi.split('\n');
      const sections: SectionData[] = [];
      let currentSection: SectionData | null = null;
      const extraNotes: string[] = [];
      let parsingExtraNotes = false;

      for (let line of lines) {
        line = line.trim();
        if (!line) continue;

        // Check if we hit the divider for extra notes
        if (line === '---' || line.toLowerCase().startsWith('catatan tambahan:') || line.toLowerCase().startsWith('catatan akhir:')) {
          parsingExtraNotes = true;
          continue;
        }

        if (parsingExtraNotes) {
          extraNotes.push(line);
          continue;
        }

        // Skip header lines or metadata lines to prevent them from becoming section titles or items
        const lowerLine = line.toLowerCase();
        if (lowerLine.includes('daftar pekerjaan') || 
            lowerLine.includes('ceklis harian') || 
            lowerLine.includes('laporan harian') || 
            lowerLine.includes('checklist teknis') || 
            lowerLine.includes('check list') ||
            lowerLine.includes('hasil pemeriksaan') ||
            lowerLine.includes('petugas:') ||
            lowerLine.includes('area:') ||
            lowerLine.includes('tanggal:') ||
            lowerLine.includes('shift:') ||
            lowerLine.includes('jam bertugas:') ||
            lowerLine.includes('koordinator:') ||
            lowerLine.startsWith('laporan harian koordinator') ||
            lowerLine.startsWith('laporan checklist teknis') ||
            lowerLine.startsWith('ceklis harian petugas') ||
            lowerLine.startsWith('laporan harian cleaning')) {
          continue;
        }

        // Identify Section Headers
        if ((line.endsWith(':') || (line.startsWith('**') && line.endsWith('**:'))) && !line.startsWith('-')) {
          let title = line.replace(/^\*\*|\*\*$/g, '').replace(/:$/, '').trim();
          if (title.toUpperCase() === 'E. KEJADIAN KHUSUS' || title.toUpperCase() === 'F. SERAH TERIMA SHIFT') {
            continue;
          }
          currentSection = { sectionTitle: title, items: [] };
          sections.push(currentSection);
          continue;
        }

        // Identify List Items
        if (line.startsWith('- ') || line.startsWith('* ')) {
          const parsedItem = parseLine(line);
          if (currentSection) {
            currentSection.items.push(parsedItem);
          } else {
            currentSection = { sectionTitle: 'Kegiatan Umum', items: [parsedItem] };
            sections.push(currentSection);
          }
        } else {
          if (!line.includes(': ')) {
            extraNotes.push(line);
          }
        }
      }

      // Render parsed sections as elegant tables
      let html = '';
      sections.forEach(sec => {
        if (sec.items.length === 0) return;

        html += `
          <h3 style="font-size: 11pt; font-weight: bold; margin-top: 15px; margin-bottom: 5px; text-transform: uppercase; color: #1e293b; border-bottom: 1px solid #cbd5e1; padding-bottom: 3px;">
            ${sec.sectionTitle}
          </h3>
          <table class="rab-table">
            <thead>
              <tr>
                <th style="width: 5%; text-align: center;">No</th>
                <th style="width: 50%;">Item Kegiatan / Pemeriksaan</th>
                <th style="width: 15%; text-align: center;">Status</th>
                <th style="width: 30%;">Keterangan / Tindakan</th>
              </tr>
            </thead>
            <tbody>
        `;

        sec.items.forEach((item, index) => {
          const displayStatus = item.status === '✓' ? '<span style="color: green; font-weight: bold;">✓</span>' : item.status;
          let detail = '';
          if (item.tindakan && item.tindakan !== '-') {
            detail += `<strong>Tindakan:</strong> ${item.tindakan}`;
          }
          if (item.keterangan && item.keterangan !== '-') {
            if (detail) detail += '<br/>';
            detail += `<strong>Ket:</strong> ${item.keterangan}`;
          }
          if (!detail) {
            detail = '-';
          }

          html += `
            <tr>
              <td style="text-align: center;">${index + 1}</td>
              <td>${item.itemText}</td>
              <td style="text-align: center; font-weight: 500;">${displayStatus}</td>
              <td>${detail}</td>
            </tr>
          `;
        });

        html += `
            </tbody>
          </table>
        `;
      });

      // Render extra notes at the end
      if (extraNotes.length > 0) {
        const cleanNotes = extraNotes
          .filter(n => !n.toLowerCase().includes('tidak ada catatan') && !n.toLowerCase().includes('pekerjaan selesai'))
          .join('<br/>');
        if (cleanNotes.trim()) {
          html += `
            <div style="margin-top: 15px; padding: 10px; border: 1px solid #cbd5e1; background-color: #f8fafc; border-radius: 4px;">
              <strong style="font-size: 10pt; display: block; margin-bottom: 5px;">Catatan Tambahan:</strong>
              <p style="margin: 0; font-size: 9.5pt; line-height: 1.4;">${cleanNotes}</p>
            </div>
          `;
        }
      }

      return html;
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>${isHarian ? 'Log Aktivitas Harian' : 'Laporan Masuk'} - ${report.id}</title>
        <style>
          body { font-family: 'Times New Roman', serif; padding: 30px; color: black; line-height: 1.4; background: white; }
          .container { max-width: 800px; margin: 0 auto; border: 1px solid #eee; padding: 20px; }
          
          /* KOP SURAT STYLES */
          .kop-container { border-bottom: 3px double #000; padding-bottom: 10px; margin-bottom: 20px; text-align: center; }
          .kop-logo { max-width: 100%; max-height: 150px; display: block; margin: 0 auto; }
          
          .header { text-align: center; margin-bottom: 20px; }
          .header h2 { text-decoration: underline; margin-bottom: 5px; font-size: 16pt; text-transform: uppercase; }
          
          .content table { width: 100%; border-collapse: collapse; margin-top: 15px; }
          .content table td { padding: 5px 0; vertical-align: top; font-size: 11pt; }
          .content table td:first-child { width: 160px; font-weight: bold; }
          
          /* TABLE CHEKLIS HARIAN STYLES */
          .rab-table { 
            width: 100%; 
            border-collapse: collapse; 
            margin-top: 10px; 
            margin-bottom: 15px; 
            page-break-inside: avoid;
          }
          .rab-table th { 
            border: 1px solid black; 
            padding: 6px 8px; 
            background-color: #f5f5f5; 
            font-weight: bold; 
            text-align: center; 
            font-size: 10pt; 
          }
          .rab-table td { 
            border: 1px solid black; 
            padding: 6px 8px; 
            font-size: 9.5pt; 
            vertical-align: top; 
          }

          .photo-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 15px; margin-top: 25px; page-break-inside: avoid; page-break-before: always; break-before: page; }
          .photo-box { border: 1px solid #ddd; padding: 10px; border-radius: 4px; text-align: center; }
          .photo-box p { margin: 0 0 10px 0; font-weight: bold; font-size: 10pt; border-bottom: 1px solid #eee; padding-bottom: 5px; }
          .photo-box img { max-width: 100%; height: auto; max-height: 280px; display: block; margin: 0 auto; object-fit: contain; }
          
          /* Single photo adjustment */
          .photo-grid.single { grid-template-columns: 1fr; max-width: 500px; margin-left: auto; margin-right: auto; }
          
          .footer { margin-top: 40px; text-align: right; page-break-inside: avoid; break-inside: avoid; }
          .footer p { margin: 2px 0; font-size: 11pt; }
          .signature-space { height: 70px; }
          .kabag-name { font-weight: bold; text-decoration: underline; margin-top: 60px; display: inline-block; }
          
          .tembusan { margin-top: 30px; font-size: 9pt; border-top: 1px solid #eee; padding-top: 10px; page-break-inside: avoid; break-inside: avoid; }
          .tembusan p { margin: 2px 0; font-weight: bold; }
          .tembusan ul { margin: 2px 0; padding-left: 20px; list-style-type: decimal; }
          
          @media print {
            body { padding: 0; }
            .container { border: none; padding: 0; }
            tr { page-break-inside: avoid !important; break-inside: avoid !important; }
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="kop-container">
            <img class="kop-logo" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          <div class="header" style="margin-top: 30px;">
            <h2>${isHarian ? 'LOG AKTIVITAS & CEKLIS HARIAN' : 'LAPORAN MASUK'}</h2>
          </div>
          
          <div class="content">
            <p>${isHarian ? 'Kepala Bagian Umum IAI STIBA MAKASSAR telah menerima laporan aktivitas harian dari petugas berikut :' : 'Kepala Bagian Umum IAI STIBA MAKASSAR telah menerima laporan tersebut dibawah ini dari :'}</p>
            <table>
              <tr><td>${isHarian ? 'Nama Petugas' : 'Nama Pelapor'}</td><td>: ${cleanOfficerName(report.namaPelapor)}</td></tr>
              <tr><td>No. WhatsApp</td><td>: ${report.noWaPelapor}</td></tr>
              <tr><td>${isHarian && report.kategori === 'KEAMANAN' ? 'Area Penugasan' : 'Asrama / Gedung'}</td><td>: ${isHarian && report.kategori === 'KEAMANAN' ? (report.areaPenugasan || report.asrama) : report.asrama}</td></tr>
              <tr><td>Lantai / ${report.rolePelapor === 'MAHASISWA' ? 'Kamar' : 'Ruang'}</td><td>: ${report.kamar}</td></tr>
              ${isHarian && report.shift ? `<tr><td>Shift</td><td>: ${report.shift}</td></tr>` : ''}
              ${isHarian && report.inventaris ? `<tr><td>Inventaris</td><td>: ${report.inventaris}</td></tr>` : ''}
              ${isHarian && report.kondisiLingkungan ? `<tr><td>Kondisi Lingkungan</td><td>: ${report.kondisiLingkungan}</td></tr>` : ''}
              ${isHarian && report.logistikHabis ? `<tr><td>Logistik Habis</td><td>: ${report.logistikHabis}</td></tr>` : ''}
              ${isHarian && report.jenisLayanan ? `<tr><td>Jenis Layanan</td><td>: ${report.jenisLayanan}</td></tr>` : ''}
              <tr><td>Kategori / Unit</td><td>: ${report.kategori}</td></tr>
              <tr><td>${isHarian ? 'Jenis Kegiatan' : (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(report.kategori) ? 'Jenis Laporan / Masalah' : 'Jenis Kerusakan')}</td><td>: ${report.jenisKerusakan}</td></tr>
              ${!isHarian ? `<tr><td>Deskripsi</td><td>: ${renderMarkdownToHtml(report.deskripsi || '-')}</td></tr>` : ''}
              ${isHarian ? `<tr><td>Waktu Laporan</td><td>: ${format(new Date(report.tanggalLapor), 'HH:mm')} WITA</td></tr>` : ''}
              ${!isHarian ? `<tr><td>Petugas Lapangan / PJ</td><td>: ${report.namaTeknisi ? cleanOfficerName(report.namaTeknisi) : 'Belum ditentukan'}</td></tr>` : ''}
            </table>

            ${isHarian ? `
            <div style="margin-top: 30px;">
              <h2 style="font-size: 12pt; font-weight: bold; text-align: center; margin-bottom: 15px; border-bottom: 2px solid #000; padding-bottom: 5px; text-transform: uppercase;">DAFTAR PENGERJAAN & CEKLIS HARIAN PETUGAS</h2>
              ${parseHarianDescriptionToHtml(report.deskripsi || '-')}
            </div>
            ` : ''}
            
            ${(report.fotoUrl || report.fotoPerbaikanUrl) ? `
            <div class="photo-grid ${(!report.fotoUrl || !report.fotoPerbaikanUrl) ? 'single' : ''}">
              ${report.fotoUrl ? `
              <div class="photo-box">
                <p>${isHarian ? 'DOKUMENTASI KEGIATAN' : (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(report.kategori) ? 'DOKUMENTASI AWAL' : 'FOTO SEBELUM (KERUSAKAN)')}</p>
                <img src="${report.fotoUrl}" alt="Dokumentasi" />
              </div>
              ` : ''}
              ${report.fotoPerbaikanUrl ? `
              <div class="photo-box">
                <p>${isHarian ? 'DOKUMENTASI TAMBAHAN' : (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(report.kategori) ? 'DOKUMENTASI AKHIR' : 'FOTO SESUDAH (PERBAIKAN)')}</p>
                <img src="${report.fotoPerbaikanUrl}" alt="Hasil Perbaikan" />
              </div>
              ` : ''}
            </div>
            ` : ''}
            
            <p style="margin-top: 30px;">${isHarian ? 'Demikian laporan harian ini dibuat untuk digunakan sebagaimana mestinya.' : 'Akan ditindaklanjuti oleh petugas yang terkait'}</p>
          </div>
          
          <div class="footer">
            <p>Makassar, ${format(new Date(report.tanggalSelesai || report.tanggalLapor), 'dd MMMM yyyy', { locale: idLocale })}</p>
            <p>Kepala Bagian Umum,</p>
            <div class="signature-space"></div>
            <p class="kabag-name">${settings.pjUmumName}</p>
            <p>NIY. ${settings.pjUmumNiy}</p>
          </div>

          <div class="tembusan">
            <p>Tembusan:</p>
            <ul>
              <li>Arsip Unit ${report.kategori === 'KEBERSIHAN' ? 'Kebersihan (Basic cleaning)' : report.kategori === 'LAYANAN' ? 'Layanan (Tamu, Pegawai, Dosen, dll)' : report.kategori}</li>
            </ul>
          </div>
        </div>
        <script>
          window.onload = function() {
            const images = document.getElementsByTagName('img');
            let loadedCount = 0;
            const totalImages = images.length;

            function checkAllLoaded() {
              loadedCount++;
              if (loadedCount >= totalImages) {
                setTimeout(() => {
                  window.print();
                }, 500);
              }
            }

            if (totalImages === 0) {
              window.print();
            } else {
              for (let i = 0; i < totalImages; i++) {
                if (images[i].complete) {
                  checkAllLoaded();
                } else {
                  images[i].addEventListener('load', checkAllLoaded);
                  images[i].addEventListener('error', checkAllLoaded);
                }
              }
            }
          };
        </script>
      </body>
      </html>
    `;

    printWindow.document.write(printContent);
    printWindow.document.close();
  };

  return (
    <div className="space-y-6 relative">
      {/* Toast Notification */}
      {showSuccess && (
        <div className="fixed top-24 right-4 md:right-8 z-50 animate-in slide-in-from-top-5 fade-in duration-300">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl shadow-lg flex flex-col max-w-md">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-emerald-900">Berhasil!</h3>
                <p className="text-sm mt-1">{successMessage}</p>
              </div>
              <button onClick={() => { setShowSuccess(false); setWaLink(null); }} className="text-emerald-600 hover:text-emerald-800 transition-colors ml-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            {waNotifications.length > 0 ? (
              <div className="mt-4 border-t border-emerald-200 pt-3 space-y-2">
                <p className="text-xs font-semibold text-emerald-900 mb-1">Kirim Notifikasi WA per Petugas:</p>
                {waNotifications.map((notif, index) => (
                  <a 
                    key={index}
                    href={notif.link} 
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full inline-flex justify-between items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
                  >
                    <span className="flex items-center gap-1.5">
                      <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                      <span>Kirim ke {notif.name}</span>
                    </span>
                    <span className="text-[10px] bg-emerald-700/50 px-1.5 py-0.5 rounded font-mono">
                      {notif.phone}
                    </span>
                  </a>
                ))}
              </div>
            ) : waLink ? (
              <div className="mt-4 border-t border-emerald-200 pt-3">
                <a 
                  href={waLink} 
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => { 
                    setTimeout(() => {
                      setShowSuccess(false); 
                      setWaLink(null); 
                    }, 300);
                  }}
                  className="w-full inline-flex justify-center items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                  Kirim Notifikasi WhatsApp
                </a>
              </div>
            ) : null}
          </div>
        </div>
      )}

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Data Laporan</h1>
          <p className="text-neutral-500 mt-1">Daftar semua laporan sarana & prasarana.</p>
        </div>
        
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input 
              type="text" 
              placeholder="Cari ID, Asrama..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all w-full sm:w-48"
            />
          </div>
          
          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <select 
              value={kategoriFilter}
              onChange={(e) => setKategoriFilter(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none bg-white font-medium"
            >
              <option value="ALL">Semua Bidang / Divisi</option>
              <option value="KEAMANAN">Divisi Keamanan</option>
              <option value="KEBERSIHAN">Divisi Kebersihan</option>
              <option value="LAYANAN">Divisi Layanan</option>
              <option value="PJ_SARPRAS">Bidang Sarpras</option>
              <option value="TEKNISI_KANTOR">Divisi Teknisi Kantor</option>
              <option value="BANGUNAN">Kategori Bangunan</option>
              <option value="LISTRIK">Kategori Listrik</option>
              <option value="PLUMBING">Kategori Plumbing</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <select 
              value={tipeFilter}
              onChange={(e) => setTipeFilter(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none bg-white font-medium"
            >
              <option value="ALL">Semua Jenis Laporan</option>
              <option value="KERUSAKAN">Laporan / Masalah</option>
              <option value="HARIAN">Laporan Harian (Rutin)</option>
            </select>
          </div>

          <div className="relative">
            <Filter className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none bg-white font-medium"
            >
              <option value="ALL">Semua Status</option>
              <option value="MENUNGGU">Menunggu</option>
              <option value="DIPROSES">Diproses</option>
              <option value="SELESAI">Selesai</option>
              <option value="PENDING">Pending</option>
              <option value="BUTUH_SPAREPART">Butuh Sparepart</option>
            </select>
          </div>

          <div className="relative">
            <Calendar className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <select 
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="pl-9 pr-8 py-2 text-sm rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none transition-all appearance-none bg-white font-medium shadow-sm cursor-pointer hover:bg-neutral-50"
            >
              <option value="ALL">Semua Tanggal</option>
              <option value="FROM_JUNE_1">Mulai 1 Juni 2026</option>
              <option value="TODAY">Hari Ini (Today)</option>
              <option value="THIS_WEEK">7 Hari Terakhir</option>
              <option value="THIS_MONTH">Bulan Ini</option>
            </select>
          </div>

          {(isAdmin || isPjTeknisi) && (
            <div className="flex flex-wrap gap-2 items-center">
              <button 
                onClick={handleExportExcel}
                className="flex items-center gap-2 px-4 py-2 bg-emerald-600 text-white text-sm font-semibold rounded-xl hover:bg-emerald-700 transition-all shadow-md shadow-emerald-100 cursor-pointer"
              >
                <Download className="w-4 h-4" />
                <span>Ekspor Excel (.xlsx)</span>
              </button>
              <button 
                onClick={handleExportCSV}
                className="flex items-center gap-2 px-4 py-2 bg-neutral-100 text-neutral-700 border border-neutral-300 text-sm font-medium rounded-xl hover:bg-neutral-200 transition-all cursor-pointer"
              >
                <Download className="w-4 h-4 text-neutral-500" />
                <span>Spreadsheet (CSV)</span>
              </button>
            </div>
          )}

          {(isTeknisi || isKeamanan || isKebersihan || isLayanan || isPetugasAsrama) && (
            <button 
              onClick={() => setShowMyTasks(!showMyTasks)}
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border",
                showMyTasks 
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm" 
                  : "bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50"
              )}
            >
              <CheckCircle className={cn("w-4 h-4", showMyTasks ? "text-white" : "text-neutral-400")} />
              Tugas Saya
            </button>
          )}
        </div>
      </div>

      {/* Scope Switcher & Real-time Indicator */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-neutral-50 border border-neutral-200 p-3 rounded-2xl">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={() => setViewScope('ALL')}
            className={cn(
              "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
              viewScope === 'ALL'
                ? "bg-indigo-600 text-white shadow-sm"
                : "bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-100"
            )}
          >
            <span>Semua Laporan Kampus</span>
            <span className={cn(
              "px-2 py-0.5 rounded-full text-[10px] font-bold",
              viewScope === 'ALL' ? "bg-indigo-700 text-white" : "bg-neutral-100 text-neutral-700"
            )}>
              {reports.length}
            </span>
          </button>
          
          {currentUser && (
            <button
              onClick={() => setViewScope('MINE')}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                viewScope === 'MINE'
                  ? "bg-indigo-600 text-white shadow-sm"
                  : "bg-white text-neutral-600 border border-neutral-200 hover:bg-neutral-100"
              )}
            >
              <span>Laporan Saya</span>
              <span className={cn(
                "px-2 py-0.5 rounded-full text-[10px] font-bold",
                viewScope === 'MINE' ? "bg-indigo-700 text-white" : "bg-neutral-100 text-neutral-700"
              )}>
                {myReportsCount}
              </span>
            </button>
          )}
        </div>

        <div className="text-xs text-neutral-500 flex items-center gap-2">
          <span className="inline-block w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span>Real-Time Cloud Sync • Menampilkan <strong>{filteredReports.length}</strong> laporan</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm whitespace-nowrap">
            <thead className="bg-neutral-50 border-b border-neutral-200 text-neutral-500 uppercase tracking-wider text-xs font-semibold">
              <tr>
                <th className="px-6 py-4">ID & Tanggal</th>
                <th className="px-6 py-4">Pelapor</th>
                <th className="px-6 py-4">Lokasi</th>
                <th className="px-6 py-4">Jenis / Hal</th>
                <th className="px-6 py-4">Status</th>
                <th className="px-6 py-4">Teknisi</th>
                <th className="px-6 py-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {paginatedReports.length > 0 ? (
                paginatedReports.map((report) => (
                  <tr key={report.id} className="hover:bg-neutral-50 transition-colors group">
                    <td className="px-6 py-4">
                      <div className="font-medium text-neutral-900">{report.id}</div>
                      <div className="text-neutral-500 text-xs mt-0.5">{format(new Date(report.tanggalLapor), 'dd MMM yyyy')}</div>
                      <span className={cn(
                        "mt-1 inline-block px-1.5 py-0.5 text-[9px] font-bold rounded border",
                        report.tipeLaporan === 'HARIAN' ? "bg-amber-50 text-amber-600 border-amber-200" : 
                        (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(report.kategori) ? "bg-indigo-50 text-indigo-600 border-indigo-200" : "bg-neutral-50 text-neutral-500 border-neutral-200")
                      )}>
                        {report.tipeLaporan === 'HARIAN' ? 'HARIAN' : (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(report.kategori) ? 'LAPORAN' : 'KERUSAKAN')}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-900 font-medium">{cleanOfficerName(report.namaPelapor)}</div>
                      <div className="text-neutral-500 text-xs mt-0.5">{report.noWaPelapor}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-900">{report.asrama}</div>
                      <div className="text-neutral-500 text-xs mt-0.5">{report.kamar}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-900">{report.jenisKerusakan}</div>
                      <div className="flex items-center gap-2 mt-1">
                        <span className={cn(
                          "px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider",
                          report.kategori === 'RINGAN' ? "bg-blue-100 text-blue-700" : 
                          report.kategori === 'BANGUNAN' ? "bg-stone-100 text-stone-700" : 
                          report.kategori === 'LISTRIK' ? "bg-yellow-100 text-yellow-700" : 
                          report.kategori === 'PLUMBING' ? "bg-indigo-100 text-indigo-700" : 
                          report.kategori === 'BERAT' ? "bg-orange-100 text-orange-700" : 
                          report.kategori === 'KEAMANAN' ? "bg-purple-100 text-purple-700" : 
                          report.kategori === 'KEBERSIHAN' ? "bg-emerald-100 text-emerald-700" :
                          "bg-pink-100 text-pink-700"
                        )}>
                          {report.kategori === 'BERAT' ? 'Kerusakan Berat' : 
                           report.kategori === 'RINGAN' ? 'Kerusakan Ringan' : 
                           report.kategori === 'KEBERSIHAN' ? 'Kebersihan (Basic cleaning)' : 
                           report.kategori === 'LAYANAN' ? 'Layanan (Tamu, Pegawai, Dosen, dll)' : 
                           report.kategori.replace('_', ' ')}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(report.status, report.isOfflineQueued)}
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-neutral-900 font-medium">{report.namaTeknisi ? cleanOfficerName(report.namaTeknisi) : '-'}</div>
                      {report.teknisiId && (
                        <div className="text-neutral-500 text-[10px] mt-0.5 italic">
                          {users.find(u => u.id === report.teknisiId)?.role.replace('_', ' ')}
                        </div>
                      )}
                      {report.status === 'DIPROSES' && report.estimasiSelesai && (
                        <div className="mt-1 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-1.5 py-0.5 rounded-md inline-block font-semibold">
                          Estimasi: {report.estimasiSelesai}
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        { (isStaff || isManagement) && !isPimpinan && (
                          <select
                            onChange={(e) => handleStatusChange(report.id, e.target.value as Status)}
                            value={report.status}
                            className="text-xs rounded-lg border border-neutral-300 py-1.5 px-2 bg-white focus:ring-2 focus:ring-indigo-500 outline-none"
                          >
                            <option value="MENUNGGU">Menunggu</option>
                            <option value="DIPROSES">Proses</option>
                            <option value="SELESAI">Selesai</option>
                            <option value="PENDING">Pending</option>
                            <option value="BUTUH_SPAREPART">Butuh Sparepart</option>
                          </select>
                        )}
                        {isManagement && !isPimpinan && (
                          <>
                            <button 
                              onClick={() => handleEditClick(report)}
                              className="p-1.5 text-neutral-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors" 
                              title="Sesuaikan Laporan"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                            <button 
                              onClick={() => {
                                setReportToAssign(report);
                                if (report.teknisiIds && report.teknisiIds.length > 0) {
                                  setSelectedTechnicians(report.teknisiIds);
                                } else if (report.teknisiId) {
                                  setSelectedTechnicians(report.teknisiId.split(',').map(id => id.trim()).filter(Boolean));
                                } else {
                                  setSelectedTechnicians([]);
                                }
                              }}
                              className="p-1.5 text-neutral-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors" 
                              title="Tugaskan Teknisi"
                            >
                              <UserPlus className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        <button 
                          onClick={() => setSelectedReport(report)}
                          className="p-1.5 text-neutral-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors" 
                          title="Lihat Detail"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {(isStaff || isManagement) && (
                          <a 
                            href={report.noWaPelapor ? `https://wa.me/${report.noWaPelapor.replace(/\D/g, '').startsWith('0') ? '62' + report.noWaPelapor.replace(/\D/g, '').substring(1) : report.noWaPelapor.replace(/\D/g, '')}?text=${encodeURIComponent(`Assalamu’alaikum warahmatullahi wabarakatuh.\n\nYth. ${report.namaPelapor},\n\nTerkait laporan Anda:\nHal: ${report.jenisKerusakan}\nLokasi: ${report.asrama} - ${report.kamar}\n\n`)}` : '#'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-neutral-400 hover:text-emerald-600 hover:bg-emerald-50 rounded-lg transition-colors inline-flex items-center justify-center" 
                            title="Hubungi Pelapor via WhatsApp"
                          >
                            <MessageCircle className="w-4 h-4" />
                          </a>
                        )}
                        {(isManagement || currentUser?.id === report.pelaporId) && !isPimpinan && (
                          <button 
                            onClick={() => setReportToDelete(report.id)}
                            className="p-1.5 text-neutral-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" 
                            title="Hapus Laporan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="px-6 py-12 text-center text-neutral-500">
                    Tidak ada data laporan yang ditemukan.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Pagination Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-neutral-200 shadow-sm">
          <p className="text-sm text-neutral-500">
            Menampilkan <span className="font-medium text-neutral-900">{(currentPage - 1) * itemsPerPage + 1}</span> hingga <span className="font-medium text-neutral-900">{Math.min(currentPage * itemsPerPage, filteredReports.length)}</span> dari <span className="font-medium text-neutral-900">{filteredReports.length}</span> laporan
          </p>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="p-2 rounded-lg border border-neutral-300 text-neutral-600 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                <button
                  key={page}
                  onClick={() => setCurrentPage(page)}
                  className={cn(
                    "w-8 h-8 rounded-lg text-sm font-medium transition-colors",
                    currentPage === page 
                      ? "bg-indigo-600 text-white" 
                      : "text-neutral-600 hover:bg-neutral-100"
                  )}
                >
                  {page}
                </button>
              ))}
            </div>
            <button
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="p-2 rounded-lg border border-neutral-300 text-neutral-600 hover:bg-neutral-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedReport && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-lg font-bold text-neutral-900">Detail Laporan {selectedReport.id}</h2>
              <button 
                onClick={() => setSelectedReport(null)}
                className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 overflow-y-auto space-y-6">
              <div className="flex items-center justify-between">
                {getStatusBadge(selectedReport.status, selectedReport.isOfflineQueued)}
                <span className="text-sm text-neutral-500">{format(new Date(selectedReport.tanggalLapor), 'dd MMMM yyyy, HH:mm')}</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Informasi Pelapor</h3>
                    <p className="text-sm font-medium text-neutral-900">{cleanOfficerName(selectedReport.namaPelapor)}</p>
                    {selectedReport.rolePelapor !== 'MAHASISWA' && (
                      <p className="text-sm text-neutral-600">ID: {selectedReport.nim || '-'}</p>
                    )}
                    <p className="text-sm text-neutral-600">WA: {selectedReport.noWaPelapor}</p>
                  </div>
                  
                  <div>
                    <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Lokasi</h3>
                    <p className="text-sm font-medium text-neutral-900">{selectedReport.asrama}</p>
                    <p className="text-sm text-neutral-600">Lantai / {selectedReport.rolePelapor === 'MAHASISWA' ? 'Kamar' : 'Ruang'}: {selectedReport.kamar}</p>
                  </div>

                  {selectedReport.teknisiId && (
                    <div className="pt-2 border-t border-neutral-100">
                      <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Ditangani Oleh</h3>
                      <p className="text-sm font-medium text-neutral-900">{cleanOfficerName(selectedReport.namaTeknisi)}</p>
                      
                      {selectedReport.estimasiSelesai && (
                        <div className="mt-2 p-2.5 bg-amber-50 rounded-lg border border-amber-200">
                          <span className="text-[10px] block font-bold text-amber-800 uppercase tracking-wider mb-0.5">Estimasi Selesai</span>
                          <span className="text-xs font-semibold text-neutral-900">
                            {selectedReport.estimasiSelesai}
                          </span>
                          {(isStaff || isManagement) && !isPimpinan && selectedReport.status === 'DIPROSES' && (
                            <button
                              onClick={() => {
                                const val = prompt('Masukkan estimasi selesai (contoh: 2 jam, s/d jam 15.00):', selectedReport.estimasiSelesai || '');
                                if (val !== null) {
                                  handleUpdateEstimasi(selectedReport.id, val);
                                }
                              }}
                              className="ml-3 text-[10px] text-indigo-600 hover:text-indigo-800 font-bold hover:underline"
                            >
                              Ubah
                            </button>
                          )}
                        </div>
                      )}
                      
                      {!selectedReport.estimasiSelesai && selectedReport.status === 'DIPROSES' && (isStaff || isManagement) && !isPimpinan && (
                        <div className="mt-2">
                          <button
                            onClick={() => {
                              const val = prompt('Tentukan estimasi selesai (contoh: 2 jam, s/d jam 15.00):', '');
                              if (val) {
                                handleUpdateEstimasi(selectedReport.id, val);
                              }
                            }}
                            className="text-left py-1.5 px-3 bg-indigo-50 hover:bg-indigo-110 text-indigo-600 rounded-lg text-[10px] font-bold tracking-wider transition-colors"
                          >
                            + ATUR ESTIMASI SELESAI
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div>
                    <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">
                      {['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(selectedReport.kategori) || selectedReport.tipeLaporan === 'HARIAN' ? 'Jenis Laporan / Kegiatan' : 'Jenis Kerusakan'}
                    </h3>
                    <div className="flex items-center gap-2 mb-1">
                      <span className={cn(
                        "px-2 py-0.5 text-[10px] font-bold rounded uppercase tracking-wider",
                        selectedReport.kategori === 'RINGAN' ? "bg-blue-100 text-blue-700" : 
                        selectedReport.kategori === 'BERAT' ? "bg-orange-100 text-orange-700" : 
                        selectedReport.kategori === 'KEAMANAN' ? "bg-purple-100 text-purple-700" : 
                        selectedReport.kategori === 'KEBERSIHAN' ? "bg-emerald-100 text-emerald-700" :
                        "bg-pink-100 text-pink-700"
                      )}>
                        {selectedReport.kategori === 'BERAT' ? 'Kerusakan Berat' : 
                         selectedReport.kategori === 'RINGAN' ? 'Kerusakan Ringan' : 
                         selectedReport.kategori === 'KEBERSIHAN' ? 'Kebersihan (Basic cleaning)' : 
                         selectedReport.kategori === 'LAYANAN' ? 'Layanan (Tamu, Pegawai, Dosen, dll)' : 
                         selectedReport.kategori.replace('_', ' ')}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-neutral-900">{selectedReport.jenisKerusakan}</p>
                    
                    {selectedReport.tipeLaporan === 'HARIAN' && (
                      <div className="grid grid-cols-2 gap-3 mt-3 p-3 bg-amber-50 rounded-lg border border-amber-100">
                        {selectedReport.shift && (
                          <div>
                            <span className="text-[10px] block font-bold text-amber-600 uppercase">Shift</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.shift}</span>
                          </div>
                        )}
                        {selectedReport.areaPenugasan && (
                          <div>
                            <span className="text-[10px] block font-bold text-amber-600 uppercase text-ellipsis overflow-hidden whitespace-nowrap">Area</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.areaPenugasan}</span>
                          </div>
                        )}
                        {selectedReport.inventaris && (
                          <div className="col-span-2">
                            <span className="text-[10px] block font-bold text-amber-600 uppercase">Inventaris</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.inventaris}</span>
                          </div>
                        )}
                        {selectedReport.kondisiLingkungan && (
                          <div className="col-span-2">
                            <span className="text-[10px] block font-bold text-amber-600 uppercase">Kondisi Lingkungan</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.kondisiLingkungan}</span>
                          </div>
                        )}
                        {selectedReport.logistikHabis && (
                          <div className="col-span-2">
                            <span className="text-[10px] block font-bold text-amber-600 uppercase">Logistik Habis</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.logistikHabis}</span>
                          </div>
                        )}
                        {selectedReport.jenisLayanan && (
                          <div className="col-span-2">
                            <span className="text-[10px] block font-bold text-amber-600 uppercase text-ellipsis overflow-hidden whitespace-nowrap">Keterangan Layanan</span>
                            <span className="text-xs font-medium text-neutral-900">{selectedReport.jenisLayanan}</span>
                          </div>
                        )}
                      </div>
                    )}

                    <div className="text-sm text-neutral-600 mt-2 bg-neutral-50 p-4 rounded-xl border border-neutral-200">
                      <ReportDetailRenderer description={selectedReport.deskripsi} />
                    </div>
                  </div>

                  {selectedReport.logs && selectedReport.logs.length > 0 ? (
                    <div>
                      <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-3">Riwayat Penanganan</h3>
                      <div className="space-y-4 relative before:absolute before:inset-0 before:ml-[9px] before:-translate-x-px before:h-full before:w-0.5 before:bg-neutral-200">
                        {selectedReport.logs.map((log, idx) => (
                          <div key={idx} className="relative flex items-start gap-4">
                            <div className="flex items-center justify-center w-5 h-5 rounded-full border-2 border-white bg-indigo-500 shrink-0 z-10 mt-1"></div>
                            <div className="flex-1 bg-white p-3 rounded-xl border border-neutral-100 shadow-sm">
                              <div className="flex items-center justify-between mb-1">
                                <span className={cn(
                                  "text-[10px] font-bold uppercase tracking-wider",
                                  log.status === 'SELESAI' ? "text-emerald-600" :
                                  log.status === 'DIPROSES' ? "text-amber-600" :
                                  log.status === 'MENUNGGU' ? "text-neutral-600" :
                                  "text-red-600"
                                )}>
                                  {log.status.replace('_', ' ')}
                                </span>
                                <span className="text-[10px] text-neutral-400">{format(new Date(log.timestamp), 'dd MMM, HH:mm')}</span>
                              </div>
                              <p className="text-xs text-neutral-600">Oleh: <span className="font-medium text-neutral-900">{log.by}</span></p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : selectedReport.teknisiId ? (
                    <div>
                      <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Ditangani Oleh</h3>
                      <p className="text-sm font-medium text-neutral-900">{cleanOfficerName(selectedReport.namaTeknisi)}</p>
                      {selectedReport.tanggalSelesai && (
                        <p className="text-sm text-neutral-600">Selesai: {format(new Date(selectedReport.tanggalSelesai), 'dd MMM yyyy, HH:mm')}</p>
                      )}
                    </div>
                  ) : null}
                </div>
              </div>

              {(() => {
                if (selectedReport.tipeLaporan === 'HARIAN') return null;

                const recipients = determineReportRecipients(selectedReport as any, settings);
                const photoViewerLink = `${window.location.origin}/foto-laporan?id=${encodeURIComponent(selectedReport.id)}`;

                const assignedUserIds = selectedReport.teknisiIds && selectedReport.teknisiIds.length > 0 
                  ? selectedReport.teknisiIds 
                  : (selectedReport.teknisiId ? selectedReport.teknisiId.split(',').map(s => s.trim()) : []);
                
                const assignedTechUsers = users.filter(u => assignedUserIds.includes(u.id));

                if ((!recipients || recipients.length === 0) && assignedTechUsers.length === 0) return null;

                return (
                  <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-3">
                    <div className="flex items-center justify-between flex-wrap gap-2">
                      <div className="flex items-center gap-2 text-emerald-800">
                        <MessageCircle className="w-5 h-5 text-emerald-600" />
                        <span className="text-xs font-bold uppercase tracking-wider">
                          Notifikasi WhatsApp Petugas, Kordinator & PJ
                        </span>
                      </div>
                      <a
                        href={photoViewerLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] font-bold text-indigo-700 bg-white border border-indigo-200 px-2.5 py-1 rounded-lg hover:bg-indigo-50 transition-colors inline-flex items-center gap-1 shadow-xs"
                      >
                        <span>Lihat Link Foto</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>

                    {assignedTechUsers.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider block">
                          Petugas / Teknisi yang Ditugaskan:
                        </span>
                        {assignedTechUsers.map((tech) => {
                          let targetPhone = tech.noWa || (tech.role === 'PJ_TEKNISI' ? settings.pjTeknisi : settings.pjPengelola);
                          if (tech.role === 'KEAMANAN') targetPhone = tech.noWa || settings.pjKeamanan;
                          else if (tech.role === 'KEBERSIHAN' || tech.role === 'LAYANAN' || tech.role === 'PETUGAS_ASRAMA') targetPhone = tech.noWa || settings.pjKebersihanLayanan;
                          else if (tech.role === 'TEKNISI_KANTOR' && !tech.noWa) targetPhone = settings.pjTeknisiKantor;

                          let cleanPhone = (targetPhone || '').replace(/\D/g, '');
                          if (cleanPhone.startsWith('0')) cleanPhone = '62' + cleanPhone.substring(1);

                          let waMsg = "*PENUGASAN LAPORAN BARU*\n" +
                            "Assalamu’alaikum warahmatullahi wabarakatuh.\n\n" +
                            "Halo " + tech.name + ",\n" +
                            "Anda telah ditugaskan untuk menangani laporan berikut:\n\n" +
                            "ID: " + selectedReport.id + "\n" +
                            "Hal: " + selectedReport.jenisKerusakan + "\n" +
                            "Lokasi: " + selectedReport.asrama + " - " + selectedReport.kamar + "\n" +
                            "Kategori: " + selectedReport.kategori + "\n" +
                            "Pelapor: " + selectedReport.namaPelapor + " (" + (selectedReport.noWaPelapor || '-') + ")\n" +
                            "Deskripsi: " + (selectedReport.deskripsi || '-') + "\n\n";

                          if (selectedReport.fotoUrl) {
                            waMsg += "📷 *Tautan Foto Bukti Pelapor:*\n" + photoViewerLink + "\n\n";
                          } else {
                            waMsg += "🔗 *Tautan Detail Laporan:*\n" + photoViewerLink + "\n\n";
                          }

                          waMsg += "Mohon segera diproses bersama dan update status di sistem jika sudah selesai.\n" +
                            "Terima kasih.\n" +
                            "Wassalamu’alaikum warahmatullahi wabarakatuh.";

                          const waUrl = cleanPhone ? `https://wa.me/${cleanPhone}?text=${encodeURIComponent(waMsg)}` : '#';

                          return (
                            <div
                              key={tech.id}
                              className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 bg-white rounded-lg border border-indigo-200 gap-2 shadow-xs"
                            >
                              <div className="text-xs">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-extrabold text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 text-indigo-800 border border-indigo-200">
                                    PETUGAS
                                  </span>
                                  <span className="font-bold text-neutral-900">{tech.name}</span>
                                </div>
                                <span className="text-neutral-500 font-mono text-[11px]">{targetPhone || '-'}</span>
                              </div>

                              {cleanPhone ? (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center justify-center gap-1.5 bg-indigo-600 hover:bg-indigo-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-xs"
                                >
                                  <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                    <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                                  </svg>
                                  <span>Kirim Penugasan WA</span>
                                </a>
                              ) : null}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {recipients.length > 0 && (
                      <div className="space-y-2">
                        <span className="text-[10px] font-bold uppercase text-neutral-500 tracking-wider block">
                          Kordinator & Penanggung Jawab Terkait:
                        </span>
                        {recipients.map((rec) => (
                          <div
                            key={rec.id}
                            className="flex flex-col sm:flex-row sm:items-center justify-between p-2.5 bg-white rounded-lg border border-neutral-200 gap-2 shadow-xs"
                          >
                            <div className="text-xs">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-[10px] px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-700 border border-neutral-200">
                                  {rec.roleLabel}
                                </span>
                                <span className="font-bold text-neutral-900">{rec.name}</span>
                              </div>
                              <span className="text-neutral-500 font-mono text-[11px]">{rec.phone}</span>
                            </div>

                            <a
                              href={rec.whatsappUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center justify-center gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1.5 rounded-lg text-xs font-bold transition-colors shadow-xs"
                            >
                              <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/>
                              </svg>
                              <span>Kirim / Buka WA</span>
                            </a>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })()}

              {selectedReport.fotoUrl && (
                <div>
                  <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">
                    {['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(selectedReport.kategori) || selectedReport.tipeLaporan === 'HARIAN' ? 'Foto Dokumentasi' : 'Foto Bukti Kerusakan'}
                  </h3>
                  <img 
                    src={selectedReport.fotoUrl} 
                    alt="Foto Laporan" 
                    className="w-full max-w-sm rounded-xl border border-neutral-200 shadow-sm"
                  />
                </div>
              )}

              {selectedReport.fotoPerbaikanUrl && (
                <div>
                  <h3 className="text-xs font-medium text-neutral-500 uppercase tracking-wider mb-2">
                    {['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(selectedReport.kategori) || selectedReport.tipeLaporan === 'HARIAN' ? 'Foto Dokumentasi Akhir / Hasil' : 'Foto Hasil Perbaikan'}
                  </h3>
                  <img 
                    src={selectedReport.fotoPerbaikanUrl} 
                    alt="Foto Perbaikan" 
                    className="w-full max-w-sm rounded-xl border border-emerald-200 shadow-sm"
                  />
                </div>
              )}
            </div>
            
            <div className="px-6 py-4 border-t border-neutral-100 bg-neutral-50 flex justify-between items-center">
              <div className="flex gap-2">
                <button 
                  onClick={() => handlePrint(selectedReport)}
                  className="flex items-center gap-2 px-4 py-2 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm cursor-pointer border-0"
                >
                  <Printer className="w-4 h-4" />
                  Cetak Laporan
                </button>
                
                {currentUser && selectedReport.status !== 'SELESAI' && (
                  <button 
                    onClick={() => {
                      setReportForRekomendasi(selectedReport);
                      setRekomendasiTargetDept(selectedReport.kategori);
                      setRekomendasiAlasan('');
                      setIsRekomendasiModalOpen(true);
                    }}
                    className="flex items-center gap-1.5 px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl text-sm font-medium transition-colors cursor-pointer"
                  >
                    <AlertCircle className="w-4 h-4 text-amber-600" />
                    Rekomendasi Lintas Bagian
                  </button>
                )}
              </div>
              <button 
                onClick={() => setSelectedReport(null)}
                className="px-4 py-2 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rekomendasi Lintas Bagian Modal */}
      {isRekomendasiModalOpen && reportForRekomendasi && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-150">
            <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50/50 flex justify-between items-center">
              <h2 className="text-sm font-black text-neutral-800 uppercase tracking-wider flex items-center gap-2">
                <AlertCircle className="w-5 h-5 text-amber-500 animate-pulse" />
                Rekomendasi Lintas Sektor / Bagian
              </h2>
              <button 
                onClick={() => {
                  setIsRekomendasiModalOpen(false);
                  setReportForRekomendasi(null);
                }}
                className="p-1 cursor-pointer rounded-lg hover:bg-neutral-200 text-neutral-500 transition-colors border-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 text-left">
              <div className="bg-amber-50 border border-amber-200 text-amber-950 p-3 rounded-xl text-xs leading-relaxed space-y-1">
                <p className="font-bold">Informasi Pengalihan Sektor Tugas:</p>
                <p>Gunakan fitur ini apabila tugas yang tertera ternyata tidak sesuai keahlian unit Anda, dan harus direferensikan ke unit kerja lintas bagian lain yang lebih kompeten.</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-400 uppercase tracking-widest mb-1">ID TUGAS LAPORAN</label>
                <p className="font-mono font-bold text-indigo-600 text-sm">{reportForRekomendasi.id}</p>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wider mb-1.5">REKOMENDASI UNIT/BAGIAN BARU</label>
                <select
                  value={rekomendasiTargetDept}
                  onChange={(e) => setRekomendasiTargetDept(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:ring-1 focus:ring-indigo-500 outline-none font-semibold text-neutral-700 transition-all font-sans bg-white"
                >
                  <optgroup label="🏢 Infrastruktur & Utilitas Gedung">
                    <option value="BANGUNAN">Sektor Bangunan</option>
                    <option value="LISTRIK">Sektor Kelistrikan</option>
                    <option value="PLUMBING">Sektor Plumbing</option>
                  </optgroup>
                  <optgroup label="💻 Sistem Informasi & Perangkat">
                    <option value="ELEKTRONIK">Sektor Elektronik</option>
                    <option value="IT">Sektor IT (Service)</option>
                  </optgroup>
                  <optgroup label="🧹 Lingkungan & Keamanan">
                    <option value="KEBERSIHAN">Sektor Kebersihan / Penataan Lingkungan</option>
                    <option value="KEAMANAN">Sektor Keamanan / Ketertiban</option>
                  </optgroup>
                  <optgroup label="🛎️ Pelayanan Langsung">
                    <option value="LAYANAN">Sektor Layanan, Tamu, dan Operasional Service</option>
                  </optgroup>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-neutral-500 uppercase tracking-wider mb-1.5">ALASAN PENGALIHAN / DETIL KENDALA</label>
                <textarea
                  rows={3}
                  value={rekomendasiAlasan}
                  onChange={(e) => setRekomendasiAlasan(e.target.value)}
                  placeholder="Sebutkan kendala di lapangan dan alasan mengapa penugasan ini harus diserahkan ke bagian lain..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-neutral-300 focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800 transition-all font-sans"
                />
              </div>
            </div>
            
            <div className="px-6 py-4.5 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-2">
              <button 
                onClick={() => {
                  setIsRekomendasiModalOpen(false);
                  setReportForRekomendasi(null);
                }}
                className="px-4 py-2 bg-white hover:bg-neutral-100 text-neutral-700 text-xs font-bold rounded-xl transition-all border border-neutral-200 cursor-pointer"
              >
                Kembali
              </button>
              <button 
                onClick={async () => {
                  if (!rekomendasiAlasan.trim()) {
                    alert('Mohon isi Alasan Pengalihan / Detil Kendala.');
                    return;
                  }
                  try {
                    const targetName = 
                      rekomendasiTargetDept === 'BANGUNAN' ? 'Sektor Bangunan' : 
                      rekomendasiTargetDept === 'LISTRIK' ? 'Sektor Kelistrikan' : 
                      rekomendasiTargetDept === 'PLUMBING' ? 'Sektor Plumbing' : 
                      rekomendasiTargetDept === 'ELEKTRONIK' ? 'Sektor Elektronik' : 
                      rekomendasiTargetDept === 'IT' ? 'Sektor IT (Service)' : 
                      rekomendasiTargetDept === 'KEBERSIHAN' ? 'Sektor Kebersihan / Penataan Lingkungan' : 
                      rekomendasiTargetDept === 'KEAMANAN' ? 'Sektor Keamanan / Ketertiban' : 
                      rekomendasiTargetDept === 'LAYANAN' ? 'Sektor Layanan' : 
                      rekomendasiTargetDept === 'RINGAN' ? 'Teknisi Ringan' : 
                      rekomendasiTargetDept === 'BERAT' ? 'Teknisi Berat' : 
                      rekomendasiTargetDept;
                    
                    const logByCustom = `Rekomendasi Lintas Bagian ke unit ${targetName} oleh ${currentUser?.name || 'Petugas'} (Alasan: ${rekomendasiAlasan})`;
                    
                    await updateReport(reportForRekomendasi.id, {
                      kategori: rekomendasiTargetDept as any,
                      teknisiId: '', // Unassign so coordinator can assign again
                      namaTeknisi: '' // Unassign
                    }, logByCustom);

                    setSuccessMessage('Tugas berhasil dialihkan lintassektor!');
                    setShowSuccess(true);
                    setIsRekomendasiModalOpen(false);
                    setReportForRekomendasi(null);
                    setSelectedReport(null); // close detail modal to refresh
                    setTimeout(() => setShowSuccess(false), 3000);
                  } catch (e: any) {
                    alert('Gagal merekomendasikan penugasan: ' + e.message);
                  }
                }}
                className="px-4 py-2 bg-amber-500 hover:bg-amber-600 text-white text-xs font-bold rounded-xl transition-all shadow-md cursor-pointer border-0"
              >
                Kirim Pengalihan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit/Adjust Report Modal */}
      {reportToEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-lg font-bold text-neutral-900">Sesuaikan Laporan</h2>
              <button 
                onClick={() => setReportToEdit(null)}
                className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">ID LAPORAN</label>
                  <p className="text-sm font-bold text-neutral-900">{reportToEdit.id}</p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Kategori</label>
                  <select
                    value={editFormData.kategori}
                    onChange={(e) => setEditFormData({...editFormData, kategori: e.target.value as any})}
                    className="w-full px-3 py-1.5 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                  >
                    <option value="RINGAN">Ringan</option>
                    <option value="BERAT">Berat</option>
                    <option value="KEAMANAN">Keamanan</option>
                    <option value="KEBERSIHAN">Kebersihan</option>
                    <option value="LAYANAN">Layanan</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">
                  {['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(reportToEdit.kategori) || reportToEdit.tipeLaporan === 'HARIAN' ? 'Jenis Laporan / Kegiatan' : 'Jenis Kerusakan'}
                </label>
                <input
                  type="text"
                  value={editFormData.jenisKerusakan}
                  onChange={(e) => setEditFormData({...editFormData, jenisKerusakan: e.target.value})}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Lokasi (Gedung)</label>
                  <input
                    type="text"
                    value={editFormData.asrama}
                    onChange={(e) => setEditFormData({...editFormData, asrama: e.target.value})}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-neutral-700 mb-1">Ruang/Kamar</label>
                  <input
                    type="text"
                    value={editFormData.kamar}
                    onChange={(e) => setEditFormData({...editFormData, kamar: e.target.value})}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1">Deskripsi</label>
                <textarea
                  rows={3}
                  value={editFormData.deskripsi}
                  onChange={(e) => setEditFormData({...editFormData, deskripsi: e.target.value})}
                  className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-neutral-400" />
                  Foto Hasil Perbaikan (Upload)
                </label>
                <div className="relative group/edit-photo">
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleEditImageUpload}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                  />
                  <div className="w-full px-3 py-2 rounded-lg border-2 border-dashed border-neutral-300 group-hover/edit-photo:border-indigo-500 group-hover/edit-photo:bg-indigo-50 transition-all flex items-center justify-center gap-2 text-neutral-500">
                    <Camera className="w-4 h-4" />
                    <span className="text-xs">Ubah Foto Perbaikan</span>
                  </div>
                </div>
                {editFormData.fotoPerbaikanUrl && (
                  <div className="mt-2 rounded-lg border border-neutral-200 overflow-hidden bg-neutral-50 aspect-video flex items-center justify-center">
                    <img 
                      src={editFormData.fotoPerbaikanUrl} 
                      alt="Preview Edit" 
                      className="max-w-full max-h-full object-contain text-[10px]"
                    />
                  </div>
                )}
              </div>
            </div>
            
            <div className="px-6 py-4 border-t border-neutral-100 bg-neutral-50 flex justify-end gap-3">
              <button 
                onClick={() => setReportToEdit(null)}
                className="px-4 py-2 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleEditConfirm}
                className="px-4 py-2 bg-amber-600 text-white rounded-xl text-sm font-medium hover:bg-amber-700 transition-colors shadow-sm"
              >
                Simpan Perubahan
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {reportToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-sm overflow-hidden">
            <div className="p-6 text-center">
              <div className="w-12 h-12 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto mb-4">
                <AlertCircle className="w-6 h-6" />
              </div>
              <h3 className="text-lg font-bold text-neutral-900 mb-2">Hapus Laporan?</h3>
              <p className="text-sm text-neutral-500">
                Apakah Anda yakin ingin menghapus laporan ini? Tindakan ini tidak dapat dibatalkan.
              </p>
            </div>
            <div className="p-4 bg-neutral-50 flex gap-3">
              <button 
                onClick={() => setReportToDelete(null)}
                className="flex-1 px-4 py-2.5 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleDeleteConfirm}
                className="flex-1 px-4 py-2.5 bg-red-600 text-white rounded-xl text-sm font-medium hover:bg-red-700 transition-colors shadow-sm"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Assign Technician Modal */}
      {reportToAssign && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-lg font-bold text-neutral-900">Tugaskan Teknisi</h2>
              <button 
                onClick={() => {
                  setReportToAssign(null);
                  setSelectedTechnicians([]);
                  setSelectedTechnician('');
                }}
                className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6">
              <p className="text-sm text-neutral-600 mb-4">
                Pilih petugas untuk menangani laporan <span className="font-semibold text-neutral-900">{reportToAssign.id}</span> ({reportToAssign.jenisKerusakan}).
              </p>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="block text-sm font-medium text-neutral-700">Pilih Petugas (Bisa Lebih dari Satu)</label>
                    <span className="text-xs bg-indigo-50 text-indigo-700 px-2.5 py-0.5 rounded-full font-bold">
                      {selectedTechnicians.length} Terpilih
                    </span>
                  </div>
                  
                  {/* List of Technicians with Checkboxes */}
                  <div className="border border-neutral-200 rounded-xl max-h-60 overflow-y-auto divide-y divide-neutral-100 bg-white shadow-inner">
                    {users
                      .filter(u => u.role.startsWith('TEKNISI') || u.role === 'PETUGAS_ASRAMA' || u.role === 'PJ_TEKNISI' || u.role === 'KEAMANAN' || u.role === 'KEBERSIHAN' || u.role === 'LAYANAN')
                      .map(tech => {
                        const isChecked = selectedTechnicians.includes(tech.id);
                        return (
                          <label 
                            key={tech.id} 
                            className={`flex items-start gap-3 px-4 py-3 cursor-pointer hover:bg-neutral-50 transition-colors select-none ${isChecked ? 'bg-indigo-50/40' : ''}`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              onChange={() => {
                                if (isChecked) {
                                  setSelectedTechnicians(prev => prev.filter(id => id !== tech.id));
                                } else {
                                  setSelectedTechnicians(prev => [...prev, tech.id]);
                                }
                              }}
                              className="rounded border-neutral-300 text-indigo-600 focus:ring-indigo-500 w-4 h-4 cursor-pointer mt-1"
                            />
                            <div className="flex-1">
                              <p className="text-sm font-bold text-neutral-800">{tech.name}</p>
                              <p className="text-xs text-neutral-500 font-medium">
                                {tech.role.replace('_', ' ')} {tech.noWa ? `• ${tech.noWa}` : ''}
                              </p>
                            </div>
                          </label>
                        );
                      })
                    }
                  </div>
                </div>

                {selectedTechnicians.length > 0 && (
                  <div className="p-3 bg-indigo-50 rounded-lg border border-indigo-100 space-y-2 animate-in fade-in">
                    <p className="text-xs text-indigo-700 flex items-center gap-2 font-bold">
                       <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                       Penerima Notifikasi WhatsApp:
                    </p>
                    <div className="space-y-1.5 pl-5">
                      {users.filter(u => selectedTechnicians.includes(u.id)).map(tech => {
                        let targetPhone = tech.noWa || (tech.role === 'PJ_TEKNISI' ? settings.pjTeknisi : settings.pjPengelola);
                        if (tech.role === 'KEAMANAN') targetPhone = tech.noWa || settings.pjKeamanan;
                        else if (tech.role === 'KEBERSIHAN' || tech.role === 'LAYANAN' || tech.role === 'PETUGAS_ASRAMA') targetPhone = tech.noWa || settings.pjKebersihanLayanan;
                        else if (tech.role === 'TEKNISI_KANTOR' && !tech.noWa) {
                          targetPhone = settings.pjTeknisiKantor;
                        }
                        return (
                          <div key={tech.id} className="text-xs font-bold text-indigo-900 flex justify-between items-center">
                            <span>• {tech.name}</span>
                            <span className="text-[10px] bg-indigo-100 px-1.5 py-0.5 rounded text-indigo-800 font-mono font-medium">
                              {targetPhone}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
            <div className="p-4 bg-neutral-50 flex justify-end gap-3 border-t border-neutral-100">
              <button 
                onClick={() => {
                  setReportToAssign(null);
                  setSelectedTechnicians([]);
                  setSelectedTechnician('');
                }}
                className="px-4 py-2.5 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleAssignConfirm}
                disabled={selectedTechnicians.length === 0}
                className="px-4 py-2.5 bg-indigo-600 text-white rounded-xl text-sm font-medium hover:bg-indigo-700 transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Tugaskan & Kirim WA
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Finish Report Modal */}
      {reportToFinish && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-lg font-bold text-neutral-900">Selesaikan Laporan</h2>
              <button 
                onClick={() => {
                  setReportToFinish(null);
                  setRepairPhotoUrl('');
                }}
                className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-100">
                <p className="text-sm text-emerald-800 font-medium">Anda akan menandai laporan ini sebagai SELESAI.</p>
                <p className="text-xs text-emerald-600 mt-1">Laporan {reportToFinish.id}: {reportToFinish.jenisKerusakan}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2 flex items-center gap-2">
                  <Camera className="w-4 h-4 text-neutral-400" />
                  Foto Hasil Perbaikan/Pengerjaan
                </label>
                <div className="relative group/photo">
                  <input 
                    type="file"
                    accept="image/*"
                    onChange={handleRepairImageUpload}
                    className="absolute inset-0 opacity-0 w-full h-full cursor-pointer z-10"
                  />
                  <div className="w-full px-4 py-3 rounded-xl border-2 border-dashed border-neutral-300 group-hover/photo:border-emerald-500 group-hover/photo:bg-emerald-50 transition-all flex flex-col items-center justify-center gap-2 text-neutral-500">
                    <Camera className="w-6 h-6" />
                    <span className="text-sm">Klik atau seret foto ke sini</span>
                    <span className="text-[10px] uppercase font-bold tracking-wider">Maksimal 2MB</span>
                  </div>
                </div>
                <p className="text-[10px] text-neutral-500 mt-1.5 leading-relaxed">
                  Pasang foto hasil pengerjaan/perbaikan yang telah dilakukan untuk dikirimkan ke pelapor.
                </p>
              </div>

              {repairPhotoUrl && (
                <div className="rounded-xl border border-neutral-200 overflow-hidden bg-neutral-50 aspect-video flex items-center justify-center">
                  <img 
                    src={repairPhotoUrl} 
                    alt="Preview Perbaikan" 
                    className="max-w-full max-h-full object-contain"
                    onError={(e) => (e.currentTarget.src = 'https://placehold.co/400x225?text=Link+Foto+Tidak+Valid')}
                  />
                </div>
              )}
            </div>
            <div className="p-4 bg-neutral-50 flex gap-3 border-t border-neutral-100">
              <button 
                onClick={() => {
                  setReportToFinish(null);
                  setRepairPhotoUrl('');
                }}
                className="flex-1 px-4 py-2.5 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleFinishConfirm}
                className="flex-1 px-4 py-2.5 bg-emerald-600 text-white rounded-xl text-sm font-medium hover:bg-emerald-700 transition-colors shadow-sm"
              >
                Selesaikan Laporan
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Process Report (Estimation) Modal */}
      {reportToProcess && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50/50">
              <h2 className="text-lg font-bold text-neutral-900">Mulai Proses Laporan</h2>
              <button 
                onClick={() => {
                  setReportToProcess(null);
                  setEstimasiSelesaiInput('');
                }}
                className="p-2 text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-4">
              <div className="p-3 bg-amber-50 rounded-xl border border-amber-100">
                <p className="text-sm text-amber-800 font-medium">Ubah status laporan menjadi DIPROSES.</p>
                <p className="text-xs text-amber-600 mt-1">Laporan {reportToProcess.id}: {reportToProcess.jenisKerusakan}</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-1 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-amber-500" />
                  Estimasi Penyelesaian
                </label>
                <p className="text-xs text-neutral-500 mb-2">
                  Tentukan estimasi waktu penyelesaian masalah ini agar dapat dilihat oleh pelapor dan administrator.
                </p>
                
                {/* Presets Grid */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[
                    '30 Menit', '1 Jam', '2 Jam', 
                    '4 Jam', 'Hari Ini', 'Besok', 
                    'Lusa', '1 Minggu', 'Segera'
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setEstimasiSelesaiInput(preset)}
                      className={cn(
                        "py-1.5 px-2 text-xs font-medium rounded-lg border transition-all text-center",
                        estimasiSelesaiInput === preset
                          ? "bg-amber-100 border-amber-400 text-amber-800 font-bold"
                          : "bg-neutral-50 hover:bg-neutral-100 border-neutral-200 text-neutral-700"
                      )}
                    >
                      {preset}
                    </button>
                  ))}
                </div>

                <div className="mt-3">
                  <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1">
                    Input Kustom / Edit Estimasi
                  </label>
                  <input
                    type="text"
                    value={estimasiSelesaiInput}
                    onChange={(e) => setEstimasiSelesaiInput(e.target.value)}
                    placeholder="Contoh: 3 Jam, s/d Jam 17:00, atau Besok Pagi"
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-amber-500 focus:border-amber-500 outline-none transition-all font-medium text-neutral-900"
                  />
                </div>
              </div>
            </div>

            <div className="p-4 bg-neutral-50 flex gap-3 border-t border-neutral-100">
              <button 
                onClick={() => {
                  setReportToProcess(null);
                  setEstimasiSelesaiInput('');
                }}
                className="flex-1 px-4 py-2.5 bg-white border border-neutral-300 text-neutral-700 rounded-xl text-sm font-medium hover:bg-neutral-50 transition-colors"
              >
                Batal
              </button>
              <button 
                onClick={handleProcessConfirm}
                className="flex-1 px-4 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 hover:text-white hover:bg-amber-700 transition-colors shadow-sm font-semibold"
              >
                Mulai Pengerjaan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
