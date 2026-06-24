import React, { useState } from 'react';
import { Printer, Filter } from 'lucide-react';
import { useAppContext } from '../store';
import { format } from 'date-fns';
import { renderMarkdownToHtml } from '../utils';

export default function CetakLaporan() {
  const { reports, settings, users, currentUser } = useAppContext();
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [kategoriFilter, setKategoriFilter] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [petugasFilter, setPetugasFilter] = useState('');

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

  const filteredReports = [...reports].filter(r => {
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

  const handlePrint = () => {
    window.print();
  };

  return (
    <>
      {/* UI Bawaan (Disembunyikan saat di-print) */}
      <div className="space-y-6 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Cetak Laporan</h1>
          <p className="text-neutral-500 mt-1">Cetak rekap laporan berdasarkan periode, kategori, pengirim, petugas lapangan, dan status penanganan.</p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Tanggal Mulai</label>
              <input 
                type="date" 
                value={startDate}
                onChange={e => setStartDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Tanggal Akhir</label>
              <input 
                type="date" 
                value={endDate}
                onChange={e => setEndDate(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-neutral-700 mb-1">Kategori</label>
              <select 
                value={kategoriFilter}
                onChange={e => setKategoriFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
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
              <label className="block text-sm font-medium text-neutral-700 mb-1">Pengirim / Pelapor</label>
              <select 
                value={roleFilter}
                onChange={e => setRoleFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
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
              <label className="block text-sm font-medium text-neutral-700 mb-1">Unit / Petugas</label>
              <select 
                value={petugasFilter}
                onChange={e => setPetugasFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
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
              <label className="block text-sm font-medium text-neutral-700 mb-1">Status</label>
              <select 
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none bg-white text-sm"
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

          <div className="flex items-center justify-between border-t border-neutral-100 pt-6">
            <div className="text-sm font-medium text-neutral-600">
              Total Data Disaring: <span className="font-bold text-neutral-900">{filteredReports.length}</span> laporan
            </div>
            <button 
              onClick={handlePrint}
              disabled={filteredReports.length === 0}
              className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all shadow-sm"
            >
              <Printer className="w-4 h-4" />
              Cetak Rekap
            </button>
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
          <div className="border-b-[3px] border-b-black border-double pb-2.5 mb-5 text-center">
            <img className="max-w-full max-h-[150px] block mx-auto" src="https://lh3.googleusercontent.com/d/1_B2rx87p3WzRSSX-OMtqmmGfG684ZvTd" alt="KOP STIBA" />
          </div>

          <div className="text-center mb-5">
            <h2 className="underline mb-1 text-xl font-bold uppercase">REKAPITULASI LAPORAN</h2>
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
                  <td className="border border-black p-2">
                    {report.tanggalLapor ? format(new Date(report.tanggalLapor), 'dd/MM/yyyy') : '-'}
                  </td>
                  <td className="border border-black p-2">
                    <span className="font-semibold">{report.tipeLaporan === 'HARIAN' ? 'Harian' : 'Kerusakan'}</span>
                    <br/>
                    <span className="text-xs text-neutral-700">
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
                    <span className="text-xs text-neutral-700">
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
                          <span className="text-xs text-neutral-600">Lantai/Kamar: {report.kamar}</span>
                        )}
                      </>
                    )}
                  </td>
                  <td className="border border-black p-2">
                    <span className="font-bold">{report.jenisKerusakan}</span>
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
                  <td className="border border-black p-2 text-center font-medium">
                    {report.status === 'SELESAI' ? 'Selesai' :
                     report.status === 'DIPROSES' ? 'Sedang Diproses' :
                     report.status === 'MENUNGGU' ? 'Menunggu' :
                     report.status === 'BUTUH_SPAREPART' ? 'Butuh Sparepart' :
                     report.status === 'PENDING' ? 'Ditunda (Pending)' :
                     report.status}
                  </td>
                </tr>
              ))}
              {filteredReports.length === 0 && (
                <tr><td colSpan={8} className="text-center border border-black p-2">Tidak ada data laporan.</td></tr>
              )}
            </tbody>
          </table>

          <div className="mt-10 text-right text-[11pt] signature-block">
            <p className="m-0.5">Makassar, {format(new Date(), 'dd MMMM yyyy')}</p>
            <p className="m-0.5">Kabag Umum,</p>
            <div className="h-[70px]"></div>
            <span className="font-bold underline mt-14 inline-block">{settings.pjUmumName || '.......................'}</span>
            <p>NIY. {settings.pjUmumNiy || '.......................'}</p>
          </div>
        </div>
      </div>
    </>
  );
}
