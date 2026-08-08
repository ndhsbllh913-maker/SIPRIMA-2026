import React, { useState } from 'react';
import { Printer, ClipboardList, FileText } from 'lucide-react';
import { useAppContext } from '../store';
import { format } from 'date-fns';
import { renderMarkdownToHtml } from '../utils';

export default function CetakLaporan() {
  const { reports, settings, users, currentUser, loans = [] } = useAppContext();
  const [activeTab, setActiveTab] = useState<'LAPORAN' | 'PEMINJAMAN'>('LAPORAN');

  // Reports Filter States
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [petugasFilter, setPetugasFilter] = useState('');

  // Loans Filter States
  const [loanStartDate, setLoanStartDate] = useState('');
  const [loanEndDate, setLoanEndDate] = useState('');
  const [loanUnitFilter, setLoanUnitFilter] = useState('');
  const [loanStatusFilter, setLoanStatusFilter] = useState('');

  const petugasList = React.useMemo(() => {
    const staffRoles = ['TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA', 'PJ_TEKNISI', 'ADMIN'];
    const staffFromUsers = (users || [])
      .filter(u => staffRoles.includes(u.role))
      .map(u => ({ id: u.id, name: u.name, role: u.role }));
    
    const registeredIds = new Set(staffFromUsers.map(s => s.id));
    const list = [...staffFromUsers];
    
    reports.forEach(r => {
      if (r.teknisiId && r.namaTeknisi && !registeredIds.has(r.teknisiId)) {
        registeredIds.add(r.teknisiId);
        list.push({ id: r.teknisiId, name: r.namaTeknisi, role: r.rolePelapor || '' });
      }
      if (r.pelaporId && r.namaPelapor && !registeredIds.has(r.pelaporId)) {
        const isStaffRole = ['TEKNISI_KANTOR', 'KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'PETUGAS_ASRAMA', 'PJ_TEKNISI', 'ADMIN'].includes(r.rolePelapor || '');
        if (isStaffRole) {
          registeredIds.add(r.pelaporId);
          list.push({ id: r.pelaporId, name: r.namaPelapor, role: r.rolePelapor || '' });
        }
      }
    });
    
    return list;
  }, [users, reports]);

  const filteredReports = React.useMemo(() => {
    return [...reports].filter(r => {
      let match = true;
      if (startDate && new Date(r.tanggalLapor) < new Date(startDate)) match = false;
      if (endDate && new Date(r.tanggalLapor) > new Date(endDate)) match = false;
      if (kategoriFilter && r.kategori !== kategoriFilter) match = false;
      if (roleFilter && r.rolePelapor !== roleFilter) match = false;
      if (statusFilter && r.status !== statusFilter) match = false;
      
      if (petugasFilter) {
        if (petugasFilter === 'MAHASISWA') {
          if (r.rolePelapor !== 'MAHASISWA') match = false;
        } else {
          const selectedPetugasObj = petugasList.find(p => p.id === petugasFilter);
          const isAssigned = r.teknisiId === petugasFilter;
          const isCreator = r.pelaporId === petugasFilter;
          const isReporter = selectedPetugasObj ? r.namaPelapor === selectedPetugasObj.name : false;
          if (!isAssigned && !isCreator && !isReporter) match = false;
        }
      }
      
      return match;
    }).sort((a, b) => new Date(b.tanggalLapor || 0).getTime() - new Date(a.tanggalLapor || 0).getTime());
  }, [reports, startDate, endDate, kategoriFilter, roleFilter, statusFilter, petugasFilter, petugasList]);

  const filteredLoans = React.useMemo(() => {
    return [...loans].filter(l => {
      let match = true;
      if (loanStartDate && new Date(l.tanggalPinjam) < new Date(loanStartDate)) match = false;
      if (loanEndDate && new Date(l.tanggalPinjam) > new Date(loanEndDate)) match = false;
      if (loanUnitFilter && l.peminjamUnit !== loanUnitFilter) match = false;
      if (loanStatusFilter && l.status !== loanStatusFilter) match = false;
      return match;
    }).sort((a, b) => new Date(b.tanggalPinjam || 0).getTime() - new Date(a.tanggalPinjam || 0).getTime());
  }, [loans, loanStartDate, loanEndDate, loanUnitFilter, loanStatusFilter]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* UI Bawaan (Disembunyikan saat di-print) */}
      <div className="space-y-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Cetak Rekap Laporan</h1>
          <p className="text-neutral-500 mt-1">Ekspor rekapitulasi data kerusakan harian maupun log peminjaman barang Inventaris IAI STIBA Makassar.</p>
        </div>

        {/* TABS SELECTION */}
        <div className="flex border-b border-neutral-200 bg-white px-4 pt-2 rounded-t-2xl border-x border-t">
          <button
            onClick={() => setActiveTab('LAPORAN')}
            className={`py-3 px-6 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'LAPORAN'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-neutral-400 hover:text-neutral-750 hover:border-neutral-300'
            }`}
          >
            <ClipboardList className="w-4.5 h-4.5" />
            Kerusakan & Kegiatan Harian
          </button>
          <button
            onClick={() => setActiveTab('PEMINJAMAN')}
            className={`py-3 px-6 font-bold text-xs uppercase tracking-wider border-b-2 transition-all flex items-center gap-2 ${
              activeTab === 'PEMINJAMAN'
                ? 'border-indigo-600 text-indigo-600'
                : 'border-transparent text-neutral-400 hover:text-neutral-750 hover:border-neutral-300'
            }`}
          >
            <FileText className="w-4.5 h-4.5" />
            Peminjaman Barang Inventaris
          </button>
        </div>

        {/* CONTROLS & FILTERING */}
        <div className="bg-white p-6 rounded-b-2xl border-x border-b border-neutral-200 shadow-xs space-y-6">
          {activeTab === 'LAPORAN' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Tanggal Mulai</label>
                <input 
                  type="date" 
                  value={startDate}
                  onChange={e => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-neutral-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Tanggal Akhir</label>
                <input 
                  type="date" 
                  value={endDate}
                  onChange={e => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-neutral-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Kategori</label>
                <select 
                  value={kategoriFilter}
                  onChange={e => setKategoriFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Kategori</option>
                  <option value="RINGAN">Kerusakan Ringan</option>
                  <option value="BERAT">Kerusakan Berat</option>
                  <option value="BANGUNAN">Bangunan</option>
                  <option value="LISTRIK">Listrik</option>
                  <option value="PLUMBING">Plumbing</option>
                  <option value="KEAMANAN">Keamanan</option>
                  <option value="KEBERSIHAN">Kebersihan</option>
                  <option value="LAYANAN">Layanan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Pelapor</label>
                <select 
                  value={roleFilter}
                  onChange={e => setRoleFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Pengirim</option>
                  <option value="MAHASISWA">Mahasiswa</option>
                  <option value="TEKNISI_KANTOR">Teknisi Kantor</option>
                  <option value="KEAMANAN">Keamanan</option>
                  <option value="KEBERSIHAN">Kebersihan</option>
                  <option value="LAYANAN">Layanan</option>
                  <option value="DOSEN">Dosen</option>
                  <option value="PENGELOLA">Pengelola</option>
                  <option value="PETUGAS_ASRAMA">Petugas Asrama</option>
                  <option value="PIMPINAN">Pimpinan</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Petugas / PJ</label>
                <select 
                  value={petugasFilter}
                  onChange={e => setPetugasFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Petugas</option>
                  {petugasList.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.name} {p.role ? `(${p.role === 'TEKNISI_KANTOR' ? 'Teknisi Kantor' : p.role === 'PETUGAS_ASRAMA' ? 'PJ Asrama' : p.role.charAt(0) + p.role.slice(1).toLowerCase().replace('_', ' ')})` : ''}
                    </option>
                  ))}
                  <option value="MAHASISWA">Laporan Mahasiswa</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Status</label>
                <select 
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Status</option>
                  <option value="MENUNGGU">Menunggu</option>
                  <option value="DIPROSES">Sedang Diproses</option>
                  <option value="BUTUH_SPAREPART">Butuh Sparepart</option>
                  <option value="SELESAI">Selesai</option>
                  <option value="PENDING">Ditunda (Pending)</option>
                </select>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Mulai Pinjam</label>
                <input 
                  type="date" 
                  value={loanStartDate}
                  onChange={e => setLoanStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-neutral-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Akhir Pinjam</label>
                <input 
                  type="date" 
                  value={loanEndDate}
                  onChange={e => setLoanEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-neutral-50"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Unit Peminjam</label>
                <select 
                  value={loanUnitFilter}
                  onChange={e => setLoanUnitFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Unit</option>
                  <option value="MAHASISWA">Mahasiswa</option>
                  <option value="DOSEN">Dosen / Ustadz</option>
                  <option value="PENGELOLA">Pengelola</option>
                  <option value="PIMPINAN">Pimpinan</option>
                  <option value="PETUGAS_ASRAMA">Petugas Asrama</option>
                  <option value="TEKNISI_KANTOR">Teknisi</option>
                  <option value="KEAMANAN">Keamanan</option>
                  <option value="KEBERSIHAN">Kebersihan</option>
                  <option value="LAYANAN">Layanan</option>
                  <option value="UMUM">Bagian Umum</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-600 uppercase tracking-wider mb-1">Status Peminjaman</label>
                <select 
                  value={loanStatusFilter}
                  onChange={e => setLoanStatusFilter(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-neutral-50 text-sm"
                >
                  <option value="">Semua Status</option>
                  <option value="MENUNGGU">Menunggu Persetujuan</option>
                  <option value="DISETUJUI">Disetujui (Belum Diambil)</option>
                  <option value="DIPINJAM">Sedang Dipinjam</option>
                  <option value="DIKEMBALIKAN">Sudah Dikembalikan</option>
                  <option value="DITOLAK">Ditolak</option>
                </select>
              </div>
            </div>
          )}

          {/* ACTION BUTTONS & PREVIEW HEADER */}
          <div className="flex items-center justify-between border-t border-neutral-100 pt-6">
            <div className="text-xs text-neutral-500 font-medium">
              Data tersaring:{' '}
              <span className="font-extrabold text-neutral-900 text-sm">
                {activeTab === 'LAPORAN' ? filteredReports.length : filteredLoans.length}
              </span>{' '}
              baris ditemukan
            </div>
            <button 
              onClick={handlePrint}
              disabled={activeTab === 'LAPORAN' ? filteredReports.length === 0 : filteredLoans.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-bold hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-md text-xs uppercase tracking-wider cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              Cetak Rekap
            </button>
          </div>
        </div>

        {/* ON-SCREEN PREVIEW TABLE (AESTHETIC ADDITION) */}
        <div className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-neutral-150 bg-neutral-50 flex items-center justify-between">
            <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-500">Preview Data yang akan Dicetak</h2>
            <span className="text-[10px] text-neutral-400 font-medium italic">Format resmi PDF / Cetak menggunakan Kop IAI STIBA Makassar</span>
          </div>

          <div className="overflow-x-auto max-h-[400px]">
            {activeTab === 'LAPORAN' ? (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-neutral-100 text-neutral-600 uppercase font-bold text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="py-3 px-4 border-b">No</th>
                    <th className="py-3 px-4 border-b">Tanggal</th>
                    <th className="py-3 px-4 border-b">Kategori</th>
                    <th className="py-3 px-4 border-b">Pelapor</th>
                    <th className="py-3 px-4 border-b">Lokasi</th>
                    <th className="py-3 px-4 border-b">Pekerjaan</th>
                    <th className="py-3 px-4 border-b">Petugas / PJ</th>
                    <th className="py-3 px-4 border-b text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-neutral-700">
                  {filteredReports.map((r, idx) => (
                    <tr key={r.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-neutral-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono">{r.tanggalLapor ? format(new Date(r.tanggalLapor), 'dd/MM/yyyy') : '-'}</td>
                      <td className="py-3 px-4 font-bold">{r.kategori || 'HARIAN'}</td>
                      <td className="py-3 px-4">{r.namaPelapor}</td>
                      <td className="py-3 px-4">{r.asrama || r.areaPenugasan || '-'}</td>
                      <td className="py-3 px-4 font-medium truncate max-w-[180px]" title={r.jenisKerusakan}>{r.jenisKerusakan}</td>
                      <td className="py-3 px-4">{r.namaTeknisi || '-'}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2 py-1 rounded-full text-[9px] font-extrabold ${
                          r.status === 'SELESAI' ? 'bg-emerald-50 text-emerald-700' :
                          r.status === 'DIPROSES' ? 'bg-amber-50 text-amber-700' :
                          'bg-neutral-100 text-neutral-600'
                        }`}>
                          {r.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredReports.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-neutral-400 font-medium italic">Tidak ada data untuk disaring.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            ) : (
              <table className="w-full text-left border-collapse text-xs">
                <thead className="bg-neutral-100 text-neutral-600 uppercase font-bold text-[10px] tracking-wider sticky top-0">
                  <tr>
                    <th className="py-3 px-4 border-b">No</th>
                    <th className="py-3 px-4 border-b">ID Pinjam</th>
                    <th className="py-3 px-4 border-b">Tgl Pinjam</th>
                    <th className="py-3 px-4 border-b">Peminjam</th>
                    <th className="py-3 px-4 border-b">Unit</th>
                    <th className="py-3 px-4 border-b">Nama Barang / Aset</th>
                    <th className="py-3 px-4 border-b">Jumlah</th>
                    <th className="py-3 px-4 border-b text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 text-neutral-700">
                  {filteredLoans.map((l, idx) => (
                    <tr key={l.id} className="hover:bg-neutral-50/50 transition-colors">
                      <td className="py-3 px-4 font-medium text-neutral-400">{idx + 1}</td>
                      <td className="py-3 px-4 font-mono font-bold text-neutral-600">{l.id}</td>
                      <td className="py-3 px-4 font-mono">{l.tanggalPinjam ? format(new Date(l.tanggalPinjam), 'dd/MM/yyyy') : '-'}</td>
                      <td className="py-3 px-4 font-bold text-neutral-900">{l.peminjamNama}</td>
                      <td className="py-3 px-4">{l.peminjamUnit}</td>
                      <td className="py-3 px-4 font-semibold text-indigo-700">{l.asetNama}</td>
                      <td className="py-3 px-4 font-bold text-neutral-800">{l.jumlah} unit</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`px-2.5 py-1 rounded-full text-[9px] font-extrabold ${
                          l.status === 'DIKEMBALIKAN' ? 'bg-emerald-50 text-emerald-700' :
                          l.status === 'DIPINJAM' ? 'bg-indigo-50 text-indigo-700' :
                          l.status === 'DISETUJUI' ? 'bg-blue-50 text-blue-700' :
                          l.status === 'MENUNGGU' ? 'bg-amber-50 text-amber-700' :
                          'bg-red-50 text-red-700'
                        }`}>
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  {filteredLoans.length === 0 && (
                    <tr>
                      <td colSpan={8} className="py-8 text-center text-neutral-400 font-medium italic">Tidak ada data peminjaman untuk disaring.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            )}
          </div>
        </div>
      </div>

      {/* Mode Cetak (Hanya Muncul saat window.print()) */}
      <div className="hidden print:block text-black bg-white m-0 p-6 font-serif w-full h-auto relative print:static print:overflow-visible">
        <style dangerouslySetInnerHTML={{ __html: `
          @media print {
            body {
              background: white !important;
              color: black !important;
            }
            thead {
              display: table-header-group !important;
            }
            tr {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
            }
            .signature-block {
              page-break-inside: avoid !important;
              break-inside: avoid !important;
              margin-top: 40px !important;
            }
          }
        `}} />
        
        <div className="max-w-[1000px] mx-auto p-2">
          {/* Kop Surat STIBA */}
          <div className="border-b-[3px] border-b-black border-double pb-2.5 mb-5 text-center">
            <img className="max-w-full max-h-[150px] block mx-auto" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          {activeTab === 'LAPORAN' ? (
            /* PRINT LAPORAN DAMAGE / HARIAN */
            <>
              <div className="text-center mb-5">
                <h2 className="underline mb-1 text-xl font-bold uppercase">REKAPITULASI LAPORAN PENANGANAN & KEGIATAN</h2>
                <div className="space-y-1 text-[11pt] m-1">
                  {(startDate || endDate) && <p className="inline-block mx-4">Periode: {startDate || 'Awal'} s.d. {endDate || 'Akhir'}</p>}
                  {petugasFilter && (
                    <p className="inline-block mx-4">
                      Unit/Petugas: <strong className="font-bold">
                        {petugasFilter === 'MAHASISWA' ? 'Laporan Mahasiswa' : 
                         (petugasList.find(p => p.id === petugasFilter)?.name || petugasFilter)}
                      </strong>
                    </p>
                  )}
                </div>
              </div>

              <table className="w-full border-collapse mt-[15px] text-[10pt]">
                <thead>
                  <tr>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '4%' }}>No</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '12%' }}>Tanggal</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '15%' }}>Tipe / Kategori</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '15%' }}>Pelapor</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '16%' }}>Lokasi / Area</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '22%' }}>Deskripsi / Pekerjaan</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '16%' }}>Petugas / PJ</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '10%' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredReports.map((report, i) => (
                    <tr key={report.id}>
                      <td className="border border-black p-2 text-center">{i + 1}</td>
                      <td className="border border-black p-2 text-center">
                        {report.tanggalLapor ? format(new Date(report.tanggalLapor), 'dd/MM/yyyy') : '-'}
                      </td>
                      <td className="border border-black p-2 text-center">
                        <span className="font-semibold">{report.tipeLaporan === 'HARIAN' ? 'Harian' : 'Kerusakan'}</span>
                        <br/>
                        <span className="text-[8pt] text-neutral-700 block">
                          {report.kategori ? (
                            report.kategori === 'RINGAN' ? 'Kerusakan Ringan' : 
                            report.kategori === 'BERAT' ? 'Kerusakan Berat' : 
                            report.kategori === 'KEBERSIHAN' ? 'Kebersihan' : 
                            report.kategori === 'LAYANAN' ? 'Layanan' : 
                            report.kategori.replace('_', ' ')
                          ) : '-'}
                        </span>
                      </td>
                      <td className="border border-black p-2">
                        <span className="font-semibold">{report.namaPelapor}</span>
                        <br/>
                        <span className="text-[8pt] text-neutral-700 block">
                          ({report.rolePelapor === 'MAHASISWA' ? 'Mahasiswa' :
                            report.rolePelapor === 'TEKNISI_KANTOR' ? 'Teknisi Kantor' :
                            report.rolePelapor === 'KEAMANAN' ? 'Keamanan' :
                            report.rolePelapor === 'KEBERSIHAN' ? 'Kebersihan' :
                            report.rolePelapor === 'LAYANAN' ? 'Layanan' :
                            report.rolePelapor === 'DOSEN' ? 'Dosen' :
                            report.rolePelapor === 'PENGELOLA' ? 'Pengelola' :
                            report.rolePelapor === 'PETUGAS_ASRAMA' ? 'Petugas Asrama' :
                            report.rolePelapor === 'PIMPINAN' ? 'Pimpinan' :
                            report.rolePelapor})
                        </span>
                      </td>
                      <td className="border border-black p-2">
                        {report.tipeLaporan === 'HARIAN' ? (
                          <span className="font-medium">{report.areaPenugasan || report.asrama || '-'}</span>
                        ) : (
                          <>
                            <span className="font-medium block">{report.asrama || '-'}</span>
                            {report.kamar && report.kamar !== '-' && (
                              <span className="text-xs text-neutral-600 block">Kamar: {report.kamar}</span>
                            )}
                          </>
                        )}
                      </td>
                      <td className="border border-black p-2">
                        <span className="font-bold block">{report.jenisKerusakan}</span>
                        {report.deskripsi && (
                          <div 
                            className="text-[9pt] mt-1 text-neutral-850 break-words max-w-[320px] pt-1 border-t border-dotted border-gray-300"
                            dangerouslySetInnerHTML={{ __html: renderMarkdownToHtml(report.deskripsi) }}
                          />
                        )}
                      </td>
                      <td className="border border-black p-2 text-center font-medium">
                        {report.namaTeknisi || <span className="text-neutral-400 font-serif font-normal italic">Belum ditentukan</span>}
                      </td>
                      <td className="border border-black p-2 text-center font-bold">
                        {report.status}
                      </td>
                    </tr>
                  ))}
                  {filteredReports.length === 0 && (
                    <tr><td colSpan={8} className="text-center border border-black p-2">Tidak ada data laporan.</td></tr>
                  )}
                </tbody>
              </table>
            </>
          ) : (
            /* PRINT REKAPITULASI PEMINJAMAN */
            <>
              <div className="text-center mb-5">
                <h2 className="underline mb-1 text-xl font-bold uppercase">REKAPITULASI PEMINJAMAN BARANG & ASET INVENTARIS</h2>
                <div className="space-y-1 text-[11pt] m-1">
                  {(loanStartDate || loanEndDate) && <p className="inline-block mx-4">Periode: {loanStartDate || 'Awal'} s.d. {loanEndDate || 'Akhir'}</p>}
                  {loanUnitFilter && <p className="inline-block mx-4">Unit Peminjam: <strong className="font-bold">{loanUnitFilter}</strong></p>}
                  {loanStatusFilter && <p className="inline-block mx-4">Status: <strong className="font-bold">{loanStatusFilter}</strong></p>}
                </div>
              </div>

              <table className="w-full border-collapse mt-[15px] text-[10pt]">
                <thead>
                  <tr>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '4%' }}>No</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '15%' }}>ID Pinjam</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '15%' }}>Tgl Pinjam</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '22%' }}>Nama Peminjam</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '12%' }}>Unit</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '22%' }}>Nama Barang / Aset</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '8%' }}>Jumlah</th>
                    <th className="border border-black p-2 bg-[#f5f5f5] font-bold text-center" style={{ width: '12%' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredLoans.map((loan, i) => (
                    <tr key={loan.id}>
                      <td className="border border-black p-2 text-center">{i + 1}</td>
                      <td className="border border-black p-2 text-center font-mono font-bold text-xs">{loan.id}</td>
                      <td className="border border-black p-2 text-center">
                        {loan.tanggalPinjam ? format(new Date(loan.tanggalPinjam), 'dd/MM/yyyy') : '-'}
                      </td>
                      <td className="border border-black p-2 font-bold">{loan.peminjamNama}</td>
                      <td className="border border-black p-2 text-center">{loan.peminjamUnit}</td>
                      <td className="border border-black p-2 font-medium">{loan.asetNama}</td>
                      <td className="border border-black p-2 text-center font-bold">{loan.jumlah} unit</td>
                      <td className="border border-black p-2 text-center font-bold text-xs">{loan.status}</td>
                    </tr>
                  ))}
                  {filteredLoans.length === 0 && (
                    <tr><td colSpan={8} className="text-center border border-black p-2">Tidak ada data peminjaman barang.</td></tr>
                  )}
                </tbody>
              </table>
            </>
          )}

          {/* Bagian Tanda Tangan */}
          <div className="mt-12 text-right text-[11pt] signature-block">
            <p className="m-0.5">Makassar, {format(new Date(), 'dd MMMM yyyy')}</p>
            <p className="m-0.5">Kabag Umum & Rumah Tangga,</p>
            <div className="h-[70px]"></div>
            <span className="font-bold underline mt-14 inline-block">{settings.pjUmumName || '.......................'}</span>
            <p className="m-0.5 text-xs text-neutral-500">NIY. {settings.pjUmumNiy || '.......................'}</p>
          </div>
        </div>
      </div>
    </>
  );
}
