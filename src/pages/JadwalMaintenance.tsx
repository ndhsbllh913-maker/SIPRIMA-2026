import React, { useState, useEffect } from 'react';
import { CalendarClock, Plus, Search, Edit3, Trash2, CheckCircle, Shield, Wrench, Trash2 as BroomIcon, Filter, Layers, Clock, CheckCheck, HelpCircle, X, ChevronRight, Printer, MessageCircle, Bell } from 'lucide-react';
import { format } from 'date-fns';
import { useAppContext } from '../store';

interface Maintenance {
  id: string;
  namaPekerjaan: string;
  targetLokasi: string;
  tanggalPelaksanaan: string;
  status: 'TERJADWAL' | 'SELESAI';
  petugas: string;
  unit: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN';
  deskripsi?: string;
}

const DEFAULT_SCHEDULES: Maintenance[] = [
  // Teknisi
  { id: 'MNT-001', namaPekerjaan: 'Pembersihan Filter AC Berkala', targetLokasi: 'Seluruh Ruang Kelas Gedung A', tanggalPelaksanaan: '2026-06-15', status: 'TERJADWAL', petugas: 'Tajuddin dg Tarru', unit: 'TEKNISI', deskripsi: 'Pembersihan unit filter indoor AC dan inspeksi kelistrikan outdoor' },
  { id: 'MNT-002', namaPekerjaan: 'Pengecekan Jalur Listrik Utama', targetLokasi: 'Asrama Putra - Gedung Ibrahim', tanggalPelaksanaan: '2026-07-01', status: 'TERJADWAL', petugas: 'Safar', unit: 'TEKNISI', deskripsi: 'Uji beban panel MCB dan perbaikan stop kontak kendor' },
  { id: 'MNT-003', namaPekerjaan: 'Inspeksi & Perawatan Pompa Air', targetLokasi: 'Toren Utama Belakang Masjid', tanggalPelaksanaan: '2026-06-09', status: 'SELESAI', petugas: 'Abdurrahman', unit: 'TEKNISI', deskripsi: 'Pelumasan dinamo pompa dan pembersihan endapan tumpukan lumut tore' },
  // Keamanan
  { id: 'MNT-004', namaPekerjaan: 'Pengecekan CCTV & Sistem Kabel', targetLokasi: 'Gedung Rektorat & Gerbang Luar', tanggalPelaksanaan: '2026-06-12', status: 'TERJADWAL', petugas: 'Ary Rosary', unit: 'KEAMANAN', deskripsi: 'Pembersihan lensa kamera, cek power supply central, dan kabel feeder' },
  { id: 'MNT-005', namaPekerjaan: 'Uji Kelayakan APAR & Pemadam Api', targetLokasi: 'Seluruh Koridor Lantai 1-3', tanggalPelaksanaan: '2026-06-10', status: 'TERJADWAL', petugas: 'Hidayat Usman', unit: 'KEAMANAN', deskripsi: 'Pengecekan tekanan tabung gas APAR dan masa kedaluwarsa isi serbuk' },
  { id: 'MNT-006', namaPekerjaan: 'Pelumasan Pagar & Kunci Gerbang', targetLokasi: 'Gerbang Utama & Samping', tanggalPelaksanaan: '2026-06-08', status: 'SELESAI', petugas: 'Hasan dg Se\'re', unit: 'KEAMANAN', deskripsi: 'Pemberian solar/grease anti-karat pada roda geser pagar besi gerbang' },
  // Kebersihan
  { id: 'MNT-007', namaPekerjaan: 'Pembersihan Saluran Air & Selokan', targetLokasi: 'Keliling Gedung B & Dapur', tanggalPelaksanaan: '2026-06-14', status: 'TERJADWAL', petugas: 'Hamka Haeruddin', unit: 'KEBERSIHAN', deskripsi: 'Pengangkatan timbunan pasir, endapan daun kering, dan botol plastik agar tidak tersumbat' },
  { id: 'MNT-008', namaPekerjaan: 'Fogging Nyamuk & Pest Control', targetLokasi: 'Gedung Asrama & Kantin Dalam', tanggalPelaksanaan: '2026-06-18', status: 'TERJADWAL', petugas: 'Diaro Hasibuan', unit: 'KEBERSIHAN', deskripsi: 'Penyemprotan pembasmi jentik nyamuk demam berdarah di lingkungan kampus' },
  { id: 'MNT-009', namaPekerjaan: 'Pembersihan Kaca Ketinggian', targetLokasi: 'Masjid Kampus Lt 2', tanggalPelaksanaan: '2026-06-05', status: 'SELESAI', petugas: 'Abd.Rahman', unit: 'KEBERSIHAN', deskripsi: 'Pembersihan jamur kaca luar masjid menggunakan tangga jerapah/scaffolding' }
];

export default function JadwalMaintenance() {
  const { users, settings } = useAppContext();
  const [items, setItems] = useState<Maintenance[]>(() => {
    const saved = localStorage.getItem('stiba_maintenance_scheds_v1');
    return saved ? JSON.parse(saved) : DEFAULT_SCHEDULES;
  });

  const [activeTab, setActiveTab] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN'>('TEKNISI');
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'TERJADWAL' | 'SELESAI'>('ALL');

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  // Alarm / Notify Toast state
  const [notifyToast, setNotifyToast] = useState<{ show: boolean, item: Maintenance | null }>({ show: false, item: null });

  // Form Field State
  const [formPekerjaan, setFormPekerjaan] = useState('');
  const [formTargetLokasi, setFormTargetLokasi] = useState('');
  const [formTanggal, setFormTanggal] = useState('');
  const [formPetugas, setFormPetugas] = useState('');
  const [formManualPetugas, setFormManualPetugas] = useState('');
  const [formUnit, setFormUnit] = useState<'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN'>('TEKNISI');
  const [formDeskripsi, setFormDeskripsi] = useState('');

  // 1-Click WhatsApp coordinator dispatcher
  const handleNotifyCoordinator = (item: Maintenance) => {
    let rawPhone = '';
    let coordName = '';
    
    if (item.unit === 'KEAMANAN') {
      rawPhone = settings?.pjKeamananNo || settings?.waKeamanan1 || '6289658129471';
      coordName = 'Koordinator Keamanan';
    } else if (item.unit === 'KEBERSIHAN') {
      rawPhone = settings?.pjKebersihanNo || settings?.waKebersihan1 || '6281341393738';
      coordName = 'Koordinator Kebersihan & Layanan';
    } else {
      rawPhone = settings?.waTek1 || settings?.noDarurat3 || '6285255237905'; // Kordinator Teknisi (Teknisi 1)
      coordName = settings?.nameTek1 || 'Koordinator Teknisi';
    }

    const cleanPhone = rawPhone.replace(/[^0-9]/g, '');
    
    const textMsg = `Assalamu'alaikum Warahmatullahi Wabarakatuh.
Yth. ${coordName}, diinfokan bahwa terdapat pekerjaan maintenance UNIT ${item.unit} baru yang telah dijadwalkan:

📌 ID Agenda: ${item.id}
🛠️ Pekerjaan: ${item.namaPekerjaan}
📍 Target Lokasi: ${item.targetLokasi}
🗓️ Tanggal Eksekusi: ${format(new Date(item.tanggalPelaksanaan), 'dd MMMM yyyy')}
👤 Petugas Pelaksana: ${item.petugas}
📝 Deskripsi Tugas: ${item.deskripsi || '-'}

Harap dikoordinasikan dengan petugas lapangan terkait agar dapat ditangani tepat waktu. Terima kasih banyak.

*Sistem Pemeliharaan Terpadu IAI STIBA Makassar*`;

    const encodedText = encodeURIComponent(textMsg);
    const waUrl = `https://wa.me/${cleanPhone}?text=${encodedText}`;
    window.open(waUrl, '_blank');
  };

  // PDF generator for Work Commands / "Perintah Kerja"
  const handlePrintMaintenance = (item: Maintenance) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      alert('Gagal membuka jendela cetak. Pastikan pop-up diizinkan.');
      return;
    }

    const pjName = settings?.pjUmumName || 'Andi Hasbullah';
    const pjNiy = settings?.pjUmumNiy || '27101984102014318';

    const getIndoDateString = () => {
      const months = [
        "Januari", "Februari", "Maret", "April", "Mei", "Juni",
        "Juli", "Agustus", "September", "Oktober", "November", "Desember"
      ];
      const today = new Date();
      return today.getDate() + " " + months[today.getMonth()] + " " + today.getFullYear();
    };

    const printContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>SURAT PERINTAH TUGAS - ${item.id}</title>
        <style>
          body { 
            font-family: 'Times New Roman', Times, serif; 
            margin: 0; 
            padding: 40px; 
            color: #000; 
            background-color: #fff;
            line-height: 1.5;
          }
          .container { 
            max-width: 800px; 
            margin: auto; 
            padding: 20px; 
            border: 1px solid #000; 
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
            margin-bottom: 30px; 
          }
          .header h2 { 
            margin: 0; 
            font-size: 14pt; 
            font-weight: bold; 
            text-decoration: underline;
            text-transform: uppercase;
          }
          .header p { 
            margin: 5px 0 0 0; 
            font-size: 11pt; 
          }
          .content-table {
            width: 100%;
            border-collapse: collapse;
            margin: 25px 0;
          }
          .content-table td {
            padding: 8px 4px;
            vertical-align: top;
            font-size: 11pt;
          }
          .content-table td:first-child {
            width: 30%;
            font-weight: bold;
          }
          .content-table td:nth-child(2) {
            width: 3%;
          }
          .notes {
            margin-top: 30px;
            border: 1px dashed #000;
            padding: 15px;
            font-size: 10.5pt;
          }
          .signature-container { 
            display: flex; 
            justify-content: space-between; 
            margin-top: 60px; 
            page-break-inside: avoid; 
          }
          .signature-box { 
            text-align: center; 
            width: 45%; 
            font-size: 11pt; 
          }
          .signature-space { 
            height: 80px; 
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
            <h2>SURAT PERINTAH TUGAS / KERJA MAINTENANCE</h2>
            <p>Nomor Ref: SPT/MNT/${item.id.replace('MNT-', '')}/${format(new Date(item.tanggalPelaksanaan), 'yyyyMMdd')}</p>
          </div>

          <p>Kepala Bagian Umum IAI STIBA Makassar dengan ini memberikan perintah tugas / kerja pemeliharaan kepada:</p>

          <table class="content-table">
            <tr>
              <td>Nama Petugas Lapangan</td>
              <td>:</td>
              <td><strong>${item.petugas}</strong></td>
            </tr>
            <tr>
              <td>Unit Kerja / Pelaksana</td>
              <td>:</td>
              <td>UNIT ${item.unit}</td>
            </tr>
            <tr>
              <td>Jenis Pekerjaan</td>
              <td>:</td>
              <td><strong>${item.namaPekerjaan}</strong></td>
            </tr>
            <tr>
              <td>Target Lokasi</td>
              <td>:</td>
              <td>${item.targetLokasi}</td>
            </tr>
            <tr>
              <td>Tanggal Pelaksanaan</td>
              <td>:</td>
              <td>${format(new Date(item.tanggalPelaksanaan), 'dd MMMM yyyy')}</td>
            </tr>
            <tr>
              <td>Status Penugasan</td>
              <td>:</td>
              <td><span style="font-weight: bold; color: ${item.status === 'SELESAI' ? 'green' : 'orange'}; text-decoration: underline;">${item.status}</span></td>
            </tr>
            <tr>
              <td>Uraian Tugas / Instruksi</td>
              <td>:</td>
              <td>${item.deskripsi || 'Melakukan pengecekan rutin dan pemeliharaan berkala sesuai standar operasional.'}</td>
            </tr>
          </table>

          <div class="notes">
            <strong>Instruksi Tambahan Petugas:</strong>
            <ol style="margin-top: 5px; padding-left: 20px;">
              <li>Lakukan koordinasi dengan penanggung jawab lokasi sebelum melakukan pekerjaan.</li>
              <li>Utamakan Keselamatan & Kesehatan Kerja (K3) selama durasi pengerjaan.</li>
              <li>Setelah penanganan selesai, harap bersihkan area kerja dan laporkan hasil akhir melalui form penugasan harian di aplikasi.</li>
            </ol>
          </div>

          <div class="signature-container">
            <div class="signature-box">
              <p>Makassar, ${getIndoDateString()}</p>
              <p>Pemberi Perintah,</p>
              <p>Kepala Bagian Umum</p>
              <div class="signature-space"></div>
              <p class="signature-name">${pjName}</p>
              <p>NIY. ${pjNiy}</p>
            </div>
            <div class="signature-box">
              <p>&nbsp;</p>
              <p>Penerima Tugas,</p>
              <p>Petugas Pelaksana</p>
              <div class="signature-space"></div>
              <p class="signature-name">${item.petugas}</p>
              <p>Sektor Unit ${item.unit}</p>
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

  // Persist State
  useEffect(() => {
    localStorage.setItem('stiba_maintenance_scheds_v1', JSON.stringify(items));
    // Dispatch storage event to trigger other components to reload if needed
    window.dispatchEvent(new Event('storage'));
  }, [items]);

  const handleDelete = (id: string) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus jadwal perawatan ini?')) {
      setItems(items.filter(item => item.id !== id));
    }
  };

  const markComplete = (id: string) => {
    setItems(items.map(item => item.id === id ? { ...item, status: 'SELESAI' } : item));
  };

  const openAddModal = () => {
    setEditingId(null);
    setFormPekerjaan('');
    setFormTargetLokasi('');
    setFormTanggal(format(new Date(), 'yyyy-MM-dd'));
    setFormUnit(activeTab); // Match current active tab by default
    setFormPetugas('');
    setFormManualPetugas('');
    setFormDeskripsi('');
    setIsModalOpen(true);
  };

  const openEditModal = (item: Maintenance) => {
    setEditingId(item.id);
    setFormPekerjaan(item.namaPekerjaan);
    setFormTargetLokasi(item.targetLokasi);
    setFormTanggal(item.tanggalPelaksanaan);
    setFormUnit(item.unit);
    
    // Check if employee is in selection or needs manual
    const isKnownStaff = sortedStaffForUnit(item.unit).some(s => s.name === item.petugas);
    if (isKnownStaff) {
      setFormPetugas(item.petugas);
      setFormManualPetugas('');
    } else {
      setFormPetugas('MANUAL');
      setFormManualPetugas(item.petugas);
    }
    
    setFormDeskripsi(item.deskripsi || '');
    setIsModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formPekerjaan.trim() || !formTargetLokasi.trim() || !formTanggal) {
      alert('Mohon isi kolom Nama Pekerjaan, Target Lokasi, dan Tanggal.');
      return;
    }

    const finalPetugas = formPetugas === 'MANUAL' ? formManualPetugas.trim() : formPetugas;
    if (!finalPetugas) {
      alert('Mohon tentukan petugas pelaksana.');
      return;
    }

    if (editingId) {
      // Edit
      setItems(items.map(item => item.id === editingId ? {
        ...item,
        namaPekerjaan: formPekerjaan.trim(),
        targetLokasi: formTargetLokasi.trim(),
        tanggalPelaksanaan: formTanggal,
        petugas: finalPetugas,
        unit: formUnit,
        deskripsi: formDeskripsi.trim()
      } : item));
    } else {
      // Add
      const nextNum = items.length > 0 
        ? Math.max(...items.map(i => parseInt(i.id.replace('MNT-', '')))) + 1 
        : 1;
      const newId = `MNT-${String(nextNum).padStart(3, '0')}`;
      const newItem: Maintenance = {
        id: newId,
        namaPekerjaan: formPekerjaan.trim(),
        targetLokasi: formTargetLokasi.trim(),
        tanggalPelaksanaan: formTanggal,
        status: 'TERJADWAL',
        petugas: finalPetugas,
        unit: formUnit,
        deskripsi: formDeskripsi.trim()
      };
      setItems([newItem, ...items]);

      // Play high-tech notification chime/alarm sound
      try {
        const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
        const osc = audioCtx.createOscillator();
        const gain = audioCtx.createGain();
        osc.connect(gain);
        gain.connect(audioCtx.destination);
        osc.type = 'sine';
        osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
        osc.frequency.setValueAtTime(880, audioCtx.currentTime + 0.15); // A5
        gain.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.45);
      } catch (audioErr) {
        console.log('Chime sound could not play:', audioErr);
      }

      // Display native floating alarm toast/notification dispatch bar
      setNotifyToast({ show: true, item: newItem });
    }

    setIsModalOpen(false);
  };

  // Helper: Get list of staff users based on Unit selection for the dropdown
  const sortedStaffForUnit = (unit: 'TEKNISI' | 'KEAMANAN' | 'KEBERSIHAN') => {
    if (!users) return [];
    if (unit === 'TEKNISI') {
      return users.filter(u => u.role === 'TEKNISI_KANTOR' || u.role === 'PETUGAS_ASRAMA' || u.role === 'PJ_TEKNISI');
    }
    return users.filter(u => u.role === unit);
  };

  const filteredItems = items.filter(item => {
    const matchesTab = item.unit === activeTab;
    const matchesSearch = item.namaPekerjaan.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          item.targetLokasi.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          item.petugas.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || item.status === statusFilter;
    return matchesTab && matchesSearch && matchesStatus;
  });

  // Calculate real-time metrics for current active tab
  const tabSchedules = items.filter(i => i.unit === activeTab);
  const totalAgenda = tabSchedules.length;
  const pendingAgenda = tabSchedules.filter(i => i.status === 'TERJADWAL').length;
  const completedAgenda = tabSchedules.filter(i => i.status === 'SELESAI').length;

  return (
    <div className="space-y-6 animate-in fade-in duration-300">
      
      {/* Floating Alarm / Notification Dispatch Banner */}
      {notifyToast.show && notifyToast.item && (
        <div className="bg-gradient-to-r from-indigo-600 to-indigo-800 text-white p-4.5 rounded-2xl shadow-xl flex flex-col md:flex-row items-center justify-between gap-4 border border-indigo-500 animate-in slide-in-from-top-6 duration-500">
          <div className="flex items-center gap-3.5">
            <div className="w-10 h-10 rounded-full bg-white/15 flex items-center justify-center animate-bounce text-xl flex-shrink-0">
              🚨
            </div>
            <div>
              <p className="font-bold text-sm">NOTIFIKASI ALARM: Pekerjaan Baru Berhasil Dijadwalkan!</p>
              <p className="text-xs text-indigo-100 mt-0.5">Tugas untuk <strong>{notifyToast.item.petugas}</strong> ({notifyToast.item.namaPekerjaan}) telah ditambahkan ke Agenda!</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto justify-end">
            <button 
              onClick={() => {
                handleNotifyCoordinator(notifyToast.item!);
                setNotifyToast({ show: false, item: null });
              }}
              className="px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-bold rounded-xl transition-all shadow-md flex items-center gap-1.5 cursor-pointer border-0"
            >
              <MessageCircle className="w-3.5 h-3.5" />
              <span>📱 Kirim WA Koordinator</span>
            </button>
            <button 
              onClick={() => setNotifyToast({ show: false, item: null })}
              className="px-3 py-2 bg-white/10 hover:bg-white/20 text-white text-xs font-semibold rounded-xl transition-all cursor-pointer border-0"
            >
              Sembunyikan
            </button>
          </div>
        </div>
      )}

      {/* Top Title Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-neutral-200 pb-5">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight flex items-center gap-2.5">
            <CalendarClock className="w-7 h-7 text-indigo-600" />
            Agenda & Jadwal Maintenance
          </h1>
          <p className="text-neutral-500 mt-1">Penjadwalan, kontrol berkala, & inspeksi sarana prasarana unit kerja IAI STIBA Makassar.</p>
        </div>
        <button 
          onClick={openAddModal}
          className="inline-flex items-center gap-2 bg-indigo-600 text-white px-4 py-2.5 rounded-xl text-sm font-bold hover:bg-indigo-700 transition-all shadow-sm transform active:scale-95 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          Buat Jadwal Baru
        </button>
      </div>

      {/* Visual Unit Selector Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1.5 bg-neutral-100 rounded-xl border border-neutral-200">
        <button
          onClick={() => { setActiveTab('TEKNISI'); setStatusFilter('ALL'); }}
          className={`flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'TEKNISI' 
              ? 'bg-white text-indigo-700 shadow-sm' 
              : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
          }`}
        >
          <Wrench className={`w-4 h-4 ${activeTab === 'TEKNISI' ? 'text-indigo-600' : ''}`} />
          <span>UNIT TEKNISI</span>
        </button>
        <button
          onClick={() => { setActiveTab('KEAMANAN'); setStatusFilter('ALL'); }}
          className={`flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'KEAMANAN' 
              ? 'bg-white text-blue-700 shadow-sm' 
              : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
          }`}
        >
          <Shield className={`w-4 h-4 ${activeTab === 'KEAMANAN' ? 'text-blue-600' : ''}`} />
          <span>UNIT KEAMANAN</span>
        </button>
        <button
          onClick={() => { setActiveTab('KEBERSIHAN'); setStatusFilter('ALL'); }}
          className={`flex items-center justify-center gap-2 py-3 rounded-lg text-xs font-bold transition-all ${
            activeTab === 'KEBERSIHAN' 
              ? 'bg-white text-emerald-700 shadow-sm' 
              : 'text-neutral-500 hover:text-neutral-900 hover:bg-white/50'
          }`}
        >
          <BroomIcon className={`w-4 h-4 ${activeTab === 'KEBERSIHAN' ? 'text-emerald-600' : ''}`} />
          <span>UNIT KEBERSIHAN</span>
        </button>
      </div>

      {/* Real-time Metrics Widgets Container */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white p-4 rounded-xl border border-neutral-200 flex items-center justify-between shadow-sm">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">TOTAL AGENDA</span>
            <span className="text-2xl font-black text-neutral-900 mt-1 block">{totalAgenda} Pekerjaan</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-neutral-100 flex items-center justify-center text-neutral-600 flex-shrink-0">
            <Layers className="w-5 h-5" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200 flex items-center justify-between shadow-sm border-l-4 border-l-orange-500">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">TERJADWAL / AKAN DATANG</span>
            <span className="text-2xl font-black text-orange-600 mt-1 block">{pendingAgenda} Pekerjaan</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-orange-50 flex items-center justify-center text-orange-600 flex-shrink-0">
            <Clock className="w-5 h-5 animate-pulse" />
          </div>
        </div>

        <div className="bg-white p-4 rounded-xl border border-neutral-200 flex items-center justify-between shadow-sm border-l-4 border-l-emerald-500">
          <div className="min-w-0">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest block">SELESAI DITANGANI</span>
            <span className="text-2xl font-black text-emerald-600 mt-1 block">{completedAgenda} Pekerjaan</span>
          </div>
          <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600 flex-shrink-0">
            <CheckCheck className="w-5 h-5" />
          </div>
        </div>
      </div>

      {/* Main Agenda list Table wrapper with built-in search and dropdowns */}
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden flex flex-col">
        
        {/* Navigation & Toolbar filters */}
        <div className="p-4 border-b border-neutral-100 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-neutral-50/40">
          
          {/* Search box block */}
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
            <input 
              type="text" 
              placeholder="Cari pekerjaan, lokasi, petugas..." 
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-4 py-2 rounded-xl border border-neutral-200 focus:ring-1 focus:ring-indigo-500 outline-none text-xs transition-all"
            />
          </div>

          {/* Sorter and Status Filter dropdown */}
          <div className="flex items-center gap-2">
            <span className="text-xs text-neutral-400 font-bold uppercase whitespace-nowrap"><Filter className="w-3.5 h-3.5 inline mr-1" /> Status:</span>
            <div className="flex gap-1.5 p-1 bg-neutral-100 rounded-lg border border-neutral-200">
              <button 
                onClick={() => setStatusFilter('ALL')}
                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'ALL' ? 'bg-white text-neutral-800 shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
              >
                Semua
              </button>
              <button 
                onClick={() => setStatusFilter('TERJADWAL')}
                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'TERJADWAL' ? 'bg-orange-500 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
              >
                Terjadwal
              </button>
              <button 
                onClick={() => setStatusFilter('SELESAI')}
                className={`px-3 py-1 text-[10px] font-bold rounded-md transition-all ${statusFilter === 'SELESAI' ? 'bg-emerald-600 text-white shadow-xs' : 'text-neutral-500 hover:text-neutral-800'}`}
              >
                Selesai
              </button>
            </div>
          </div>
        </div>

        {/* Responsive Table / Card Lists */}
        <div className="overflow-x-auto">
          {filteredItems.length > 0 ? (
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead className="text-[10px] text-neutral-400 uppercase bg-neutral-50 border-b border-neutral-100 font-bold tracking-wider">
                <tr>
                  <th className="px-6 py-3.5 w-24">ID Agenda</th>
                  <th className="px-6 py-3.5">Pekerjaan & Uraian</th>
                  <th className="px-6 py-3.5">Target Lokasi</th>
                  <th className="px-6 py-3.5 w-40">Tanggal Eksekusi</th>
                  <th className="px-6 py-3.5 w-44">Petugas PJ</th>
                  <th className="px-6 py-3.5 w-28">Status</th>
                  <th className="px-6 py-3.5 text-right w-48">Aksi & Cetak</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {filteredItems.map(item => (
                  <tr key={item.id} className="hover:bg-neutral-50/50 transition-colors">
                    <td className="px-6 py-5 font-mono text-xs font-bold text-indigo-600">
                      {item.id}
                    </td>
                    <td className="px-6 py-5">
                      <p className="text-xs font-bold text-neutral-800 leading-snug">{item.namaPekerjaan}</p>
                      {item.deskripsi && (
                        <p className="text-[10px] text-neutral-500 mt-1 font-medium leading-relaxed max-w-sm line-clamp-1" title={item.deskripsi}>
                          {item.deskripsi}
                        </p>
                      )}
                    </td>
                    <td className="px-6 py-5">
                      <span className="inline-flex items-center gap-1.5 text-neutral-700 font-semibold text-xs bg-neutral-100 px-2 py-1 rounded-md border border-neutral-200">
                        {item.targetLokasi}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-xs text-neutral-600 font-bold">
                        {format(new Date(item.tanggalPelaksanaan), 'dd MMMM yyyy')}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className="text-xs font-semibold text-neutral-800 block truncate max-w-[150px]" title={item.petugas}>
                        👤 {item.petugas}
                      </span>
                    </td>
                    <td className="px-6 py-5">
                      <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold ${
                        item.status === 'SELESAI' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-orange-50 text-orange-700 border border-orange-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${item.status === 'SELESAI' ? 'bg-emerald-600' : 'bg-orange-500 animate-pulse'}`}></span>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-5 text-right flex justify-end gap-1.5 items-center">
                      <button 
                        onClick={() => handlePrintMaintenance(item)}
                        className="p-1 px-2 text-[10px] font-bold bg-indigo-50 text-indigo-700 rounded-lg hover:bg-indigo-100 border border-indigo-100 transition-colors flex items-center gap-1 cursor-pointer" 
                        title="Cetak Surat Tugas Maintenance"
                      >
                        <Printer className="w-3 h-3" /> Cetak
                      </button>
                      <button 
                        onClick={() => handleNotifyCoordinator(item)}
                        className="p-1 px-2 text-[10px] font-bold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 border border-emerald-100 transition-colors flex items-center gap-1 cursor-pointer" 
                        title="Kirim WA ke Koordinator"
                      >
                        <MessageCircle className="w-3 h-3 text-emerald-600" /> WA
                      </button>
                      {item.status !== 'SELESAI' && (
                        <button 
                          onClick={() => markComplete(item.id)} 
                          className="p-1 px-2 text-[10px] font-bold bg-emerald-50 text-emerald-700 rounded-lg hover:bg-emerald-100 border border-emerald-100 transition-colors flex items-center gap-1 cursor-pointer" 
                          title="Tandai Selesai"
                        >
                          <CheckCircle className="w-3 h-3" /> Sukses
                        </button>
                      )}
                      <button 
                        onClick={() => openEditModal(item)}
                        className="p-1.5 text-neutral-400 hover:text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors cursor-pointer" 
                        title="Ubah Detail"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                      <button 
                        onClick={() => handleDelete(item.id)} 
                        className="p-1.5 text-neutral-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer" 
                        title="Hapus Agenda"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <div className="py-16 text-center">
              <div className="inline-flex items-center justify-center w-14 h-14 rounded-full bg-neutral-100 mb-4 border border-dashed border-neutral-300">
                <CalendarClock className="w-6 h-6 text-neutral-400" />
              </div>
              <h3 className="text-sm font-bold text-neutral-800 mb-1">Agenda tidak ditemukan</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto">Tidak ada jadwal maintenance yang cocok untuk Unit {activeTab} dengan kata kunci pencarian Anda.</p>
            </div>
          )}
        </div>
      </div>

      {/* Beautiful Informative Footer Box */}
      <div className="bg-indigo-50/30 border border-indigo-100 p-4 rounded-xl flex items-start gap-3">
        <HelpCircle className="w-5 h-5 text-indigo-500 flex-shrink-0 mt-0.5" />
        <div className="text-xs text-indigo-950 leading-relaxed">
          <p className="font-bold">Pedoman Tata Tertib Pemeliharaan Mandiri / Maintenance:</p>
          <ul className="list-disc list-inside mt-1 leading-relaxed text-indigo-900 space-y-0.5">
            <li>Sistem akan menyinkronkan data secara otomatis ke penyimpanan penyimpanan web lokal agar data selalu aman diakses secara offline.</li>
            <li>Unit Teknisi, Unit Keamanan, dan Unit Kebersihan masing-masing memiliki buku catatan agenda perawatan berkala yang dikoordinir langsung oleh Bagian Umum STIBA.</li>
            <li>Status pekerjaan yang diubah menjadi <strong>SELESAI</strong> akan dicatat dan diarsipkan sebagai kinerja operasional.</li>
          </ul>
        </div>
      </div>

      {/* Create / Edit Modal Container */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-neutral-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl w-full max-w-lg overflow-hidden animate-in zoom-in-95 duration-150">
            
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-neutral-100 bg-neutral-50 flex items-center justify-between">
              <h3 className="text-sm font-black text-neutral-800 uppercase tracking-widest flex items-center gap-2">
                <CalendarClock className="w-4.5 h-4.5 text-indigo-500" />
                {editingId ? 'Ubah Agenda Perawatan' : 'Tambah Jadwal Perawatan Baru'}
              </h3>
              <button 
                onClick={() => setIsModalOpen(false)}
                className="p-1 rounded-lg hover:bg-neutral-200 text-neutral-500 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleSave} className="p-6 space-y-4">
              
              {/* Unit selector */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1.5">Unit Terkait</label>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    onClick={() => { setFormUnit('TEKNISI'); setFormPetugas(''); }}
                    className={`px-3 py-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'TEKNISI' 
                        ? 'bg-indigo-50 border-indigo-300 text-indigo-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Teknisi
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('KEAMANAN'); setFormPetugas(''); }}
                    className={`px-3 py-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'KEAMANAN' 
                        ? 'bg-blue-50 border-blue-300 text-blue-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Keamanan
                  </button>
                  <button
                    type="button"
                    onClick={() => { setFormUnit('KEBERSIHAN'); setFormPetugas(''); }}
                    className={`px-3 py-2 text-xs font-bold rounded-lg border text-center transition-all cursor-pointer ${
                      formUnit === 'KEBERSIHAN' 
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-700' 
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50'
                    }`}
                  >
                    Kebersihan
                  </button>
                </div>
              </div>

              {/* Task Name */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Nama Pekerjaan Perawatan</label>
                <input 
                  type="text" 
                  value={formPekerjaan}
                  onChange={(e) => setFormPekerjaan(e.target.value)}
                  placeholder="Misal: Pembersihan Filter AC, Cek Oli Genset..."
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                />
              </div>

              {/* Location and Target Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Target Lokasi</label>
                  <input 
                    type="text" 
                    value={formTargetLokasi}
                    onChange={(e) => setFormTargetLokasi(e.target.value)}
                    placeholder="Misal: Masjid Utama, Aula Gedung C..."
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                    required
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Tanggal Pelaksanaan</label>
                  <input 
                    type="date" 
                    value={formTanggal}
                    onChange={(e) => setFormTanggal(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                    required
                  />
                </div>
              </div>

              {/* Petugas Selection Box */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Pilih Petugas Penanggung Jawab</label>
                <select
                  value={formPetugas}
                  onChange={(e) => setFormPetugas(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                  required
                >
                  <option value="">-- Pilih Anggota Tim ({formUnit}) --</option>
                  {sortedStaffForUnit(formUnit).map(s => (
                    <option key={s.id} value={s.name}>{s.name} ({s.role.replace('_', ' ')})</option>
                  ))}
                  <option value="MANUAL">--- Ketik Manual Nama Lain ---</option>
                </select>
              </div>

              {/* Manual input if they select manual */}
              {formPetugas === 'MANUAL' && (
                <div className="animate-in fade-in slide-in-from-top-1 duration-100">
                  <label className="block text-[10px] font-bold text-indigo-500 uppercase tracking-wider mb-1">Masukkan Nama Manual</label>
                  <input 
                    type="text" 
                    value={formManualPetugas}
                    onChange={(e) => setFormManualPetugas(e.target.value)}
                    placeholder="Nama lengkap penanggung jawab baru..."
                    className="w-full px-3 py-2 text-xs bg-indigo-50/20 border border-indigo-200 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800 font-medium"
                    required
                  />
                </div>
              )}

              {/* Description / Instruction */}
              <div>
                <label className="block text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-1">Catatan / Uraian Detail Pekerjaan</label>
                <textarea 
                  value={formDeskripsi}
                  onChange={(e) => setFormDeskripsi(e.target.value)}
                  placeholder="Instruksi tambahan, instruksi pengerjaan, atau alat yang harus dipersiapkan..."
                  rows={3}
                  className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-xl focus:ring-1 focus:ring-indigo-500 outline-none text-neutral-800"
                />
              </div>

              {/* Form Footer Buttons */}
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
                  className="px-5 py-2 text-xs font-heavy bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl shadow-sm hover:shadow-md transition-all cursor-pointer"
                >
                  {editingId ? 'Simpan Perubahan' : 'Terbitkan Jadwal'}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}
