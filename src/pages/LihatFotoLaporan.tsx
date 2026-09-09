import React, { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import { Report, Status } from '../types';
import { getCachedReports } from '../lib/offlineDb';
import {
  Image as ImageIcon,
  Calendar,
  MapPin,
  User as UserIcon,
  Phone,
  CheckCircle2,
  Clock,
  Wrench,
  AlertCircle,
  Download,
  Share2,
  ExternalLink,
  ChevronLeft,
  ZoomIn,
  ShieldAlert,
  ArrowRight,
} from 'lucide-react';

export default function LihatFotoLaporan() {
  const [searchParams] = useSearchParams();
  const reportId = searchParams.get('id') || '';

  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isZoomed, setIsZoomed] = useState(false);
  const [activePhoto, setActivePhoto] = useState<'pelapor' | 'perbaikan'>('pelapor');
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (!reportId) {
      setError('ID Laporan tidak ditemukan pada tautan.');
      setLoading(false);
      return;
    }

    let isMounted = true;

    async function fetchReportData() {
      try {
        setLoading(true);

        // 1. Try local cache first for instant load
        const cached = await getCachedReports();
        const foundLocal = cached.find((r) => r.id === reportId);
        if (foundLocal && isMounted) {
          setReport(foundLocal);
          setLoading(false);
        }

        // 2. Fetch fresh document directly from Firestore
        const docRef = doc(db, 'reports', reportId);
        const snap = await getDoc(docRef);

        if (snap.exists() && isMounted) {
          setReport(snap.data() as Report);
          setError(null);
        } else if (!foundLocal && isMounted) {
          setError(`Laporan dengan ID "${reportId}" tidak ditemukan.`);
        }
      } catch (err: any) {
        console.error('Error fetching report:', err);
        if (!report && isMounted) {
          setError('Gagal memuat data laporan dari server. Mohon periksa koneksi internet Anda.');
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    }

    fetchReportData();

    return () => {
      isMounted = false;
    };
  }, [reportId]);

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Laporan Sarpras ${report?.id || ''}`,
          text: `Detail Laporan Sarpras: ${report?.jenisKerusakan || ''} di ${report?.asrama || ''}`,
          url,
        });
      } catch {
        // Fallback to copy
      }
    } else {
      navigator.clipboard.writeText(url);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    }
  };

  const handleDownload = (photoDataUrl: string, filename: string) => {
    const link = document.createElement('a');
    link.href = photoDataUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
  };

  const getStatusBadge = (status: Status) => {
    switch (status) {
      case 'SELESAI':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
            <CheckCircle2 className="w-3.5 h-3.5" />
            SELESAI
          </span>
        );
      case 'DIPROSES':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-300">
            <Wrench className="w-3.5 h-3.5" />
            SEDANG DIPROSES
          </span>
        );
      case 'BUTUH_SPAREPART':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-300">
            <AlertCircle className="w-3.5 h-3.5" />
            BUTUH SPAREPART
          </span>
        );
      case 'PENDING':
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-rose-100 text-rose-800 border border-rose-300">
            <AlertCircle className="w-3.5 h-3.5" />
            TERTUNDA (PENDING)
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-300">
            <Clock className="w-3.5 h-3.5" />
            MENUNGGU PENANGANAN
          </span>
        );
    }
  };

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900 pb-16">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-200 px-4 py-3 shadow-sm">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              to="/"
              className="p-1.5 -ml-1 text-neutral-600 hover:text-neutral-900 hover:bg-neutral-100 rounded-lg transition-colors"
              title="Kembali ke Dashboard"
            >
              <ChevronLeft className="w-5 h-5" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold text-sm tracking-tight text-neutral-900">
                  SI-PRIMA STIBA
                </span>
                <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Foto Bukti
                </span>
              </div>
              <p className="text-[11px] text-neutral-500 hidden sm:block">
                Sistem Informasi Pemeliharaan Sarana & Prasarana
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleShare}
              className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-neutral-100 hover:bg-neutral-200 text-neutral-700 transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5" />
              <span>{copiedLink ? 'Tersalin!' : 'Bagikan'}</span>
            </button>
            <Link
              to="/login"
              className="px-3 py-1.5 text-xs font-bold rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white transition-colors flex items-center gap-1 shadow-sm"
            >
              <span>Masuk Sistem</span>
              <ExternalLink className="w-3 h-3" />
            </Link>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        {loading ? (
          <div className="p-12 text-center bg-white rounded-2xl border border-neutral-200 shadow-sm space-y-3">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-medium text-neutral-600">Memuat berkas foto dan detail laporan...</p>
          </div>
        ) : error ? (
          <div className="p-8 text-center bg-white rounded-2xl border border-rose-200 shadow-sm space-y-4">
            <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto" />
            <h2 className="text-base font-bold text-neutral-900">Laporan Tidak Ditemukan</h2>
            <p className="text-sm text-neutral-600 max-w-md mx-auto">{error}</p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-sm"
            >
              <span>Buka Halaman Utama</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        ) : report ? (
          <>
            {/* Header Card */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-neutral-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-mono text-xs font-bold text-indigo-600 bg-indigo-50 px-2.5 py-1 rounded-lg border border-indigo-200">
                      {report.id}
                    </span>
                    <span className="text-xs font-bold text-neutral-700 uppercase bg-neutral-100 px-2.5 py-1 rounded-lg border border-neutral-200">
                      {report.kategori}
                    </span>
                    {getStatusBadge(report.status)}
                  </div>
                  <h1 className="text-lg sm:text-xl font-bold text-neutral-900 mt-2 tracking-tight">
                    {report.jenisKerusakan || 'Laporan Kerusakan Sarpras'}
                  </h1>
                </div>

                <div className="text-xs text-neutral-500 space-y-1">
                  <div className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                    <span>
                      {report.tanggalLapor
                        ? new Date(report.tanggalLapor).toLocaleDateString('id-ID', {
                            weekday: 'long',
                            day: 'numeric',
                            month: 'long',
                            year: 'numeric',
                          })
                        : '-'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-neutral-400" />
                    <span>
                      {report.tanggalLapor
                        ? new Date(report.tanggalLapor).toLocaleTimeString('id-ID', {
                            hour: '2-digit',
                            minute: '2-digit',
                          }) + ' WITA'
                        : '-'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Quick Info Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 text-xs">
                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex items-start gap-3">
                  <MapPin className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-neutral-500 block text-[10px] uppercase">
                      Lokasi Kerusakan
                    </span>
                    <span className="font-bold text-neutral-900 text-xs">
                      {report.asrama || 'Kampus STIBA'}
                      {report.kamar && report.kamar !== '-' ? ` — Kamar/Ruang: ${report.kamar}` : ''}
                    </span>
                  </div>
                </div>

                <div className="p-3 bg-neutral-50 rounded-xl border border-neutral-200/80 flex items-start justify-between gap-2">
                  <div className="flex items-start gap-3">
                    <UserIcon className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                    <div>
                      <span className="font-semibold text-neutral-500 block text-[10px] uppercase">
                        Data Pelapor
                      </span>
                      <span className="font-bold text-neutral-900 text-xs">{report.namaPelapor}</span>
                      {report.noWaPelapor && (
                        <span className="block text-neutral-500 text-[11px]">
                          WA: {report.noWaPelapor}
                        </span>
                      )}
                    </div>
                  </div>

                  {report.noWaPelapor && (
                    <a
                      href={`https://wa.me/${report.noWaPelapor.replace(/\D/g, '')}?text=${encodeURIComponent(
                        `Assalamu’alaikum, menindaklanjuti laporan Anda [${report.id} - ${report.jenisKerusakan}] di SI-PRIMA...`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] flex items-center gap-1 shrink-0 transition-colors shadow-sm"
                    >
                      <Phone className="w-3 h-3" />
                      <span>Chat WA</span>
                    </a>
                  )}
                </div>
              </div>
            </div>

            {/* Photo Section */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 shadow-sm space-y-4">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <div className="flex items-center gap-2">
                  <ImageIcon className="w-5 h-5 text-indigo-600" />
                  <h2 className="text-base font-bold text-neutral-900">Lampiran Foto Dokumentasi</h2>
                </div>

                {report.fotoPerbaikanUrl && (
                  <div className="flex p-1 bg-neutral-100 rounded-xl">
                    <button
                      onClick={() => setActivePhoto('pelapor')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        activePhoto === 'pelapor'
                          ? 'bg-white text-indigo-700 shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      Foto Bukti Pelapor
                    </button>
                    <button
                      onClick={() => setActivePhoto('perbaikan')}
                      className={`px-3 py-1 text-xs font-bold rounded-lg transition-all ${
                        activePhoto === 'perbaikan'
                          ? 'bg-white text-emerald-700 shadow-sm'
                          : 'text-neutral-600 hover:text-neutral-900'
                      }`}
                    >
                      Foto Hasil Perbaikan (Teknisi)
                    </button>
                  </div>
                )}
              </div>

              {/* Photo Display Card */}
              {activePhoto === 'pelapor' ? (
                report.fotoUrl ? (
                  <div className="space-y-3">
                    <div className="relative bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-200 flex items-center justify-center min-h-[320px] max-h-[600px] group">
                      <img
                        src={report.fotoUrl}
                        alt="Foto Bukti Pelapor"
                        className={`w-full h-auto max-h-[580px] object-contain transition-transform duration-300 ${
                          isZoomed ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'
                        }`}
                        onClick={() => setIsZoomed(!isZoomed)}
                      />

                      <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/60 backdrop-blur-sm p-1.5 rounded-xl text-white">
                        <button
                          onClick={() => setIsZoomed(!isZoomed)}
                          className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                          title={isZoomed ? 'Perkecil Foto' : 'Perbesar Foto'}
                        >
                          <ZoomIn className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() =>
                            handleDownload(
                              report.fotoUrl!,
                              `Foto_Bukti_${report.id}_${report.kategori}.jpg`
                            )
                          }
                          className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                          title="Unduh Foto Bukti"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                      </div>

                      <div className="absolute bottom-3 left-3 bg-black/60 backdrop-blur-sm px-3 py-1.5 rounded-xl text-white text-[11px] font-medium">
                        Foto Bukti dari Pelapor ({report.namaPelapor})
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-xs text-neutral-500 pt-1">
                      <span>💡 Klik pada gambar untuk memperbesar (zoom).</span>
                      <button
                        onClick={() =>
                          handleDownload(
                            report.fotoUrl!,
                            `Foto_Bukti_${report.id}_${report.kategori}.jpg`
                          )
                        }
                        className="font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1 cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Unduh Berkas Gambar Asli</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="p-12 text-center bg-neutral-50 rounded-2xl border border-dashed border-neutral-300 text-neutral-400 space-y-2">
                    <ImageIcon className="w-12 h-12 mx-auto text-neutral-300" />
                    <p className="text-sm font-semibold text-neutral-700">Tidak Ada Foto Lampiran</p>
                    <p className="text-xs text-neutral-500 max-w-sm mx-auto">
                      Pelapor tidak menyertakan foto saat mengirimkan laporan ini.
                    </p>
                  </div>
                )
              ) : report.fotoPerbaikanUrl ? (
                <div className="space-y-3">
                  <div className="relative bg-neutral-900 rounded-2xl overflow-hidden border border-neutral-200 flex items-center justify-center min-h-[320px] max-h-[600px]">
                    <img
                      src={report.fotoPerbaikanUrl}
                      alt="Foto Hasil Perbaikan"
                      className={`w-full h-auto max-h-[580px] object-contain transition-transform duration-300 ${
                        isZoomed ? 'scale-125 cursor-zoom-out' : 'cursor-zoom-in'
                      }`}
                      onClick={() => setIsZoomed(!isZoomed)}
                    />

                    <div className="absolute top-3 right-3 flex items-center gap-2 bg-black/60 backdrop-blur-sm p-1.5 rounded-xl text-white">
                      <button
                        onClick={() =>
                          handleDownload(
                            report.fotoPerbaikanUrl!,
                            `Foto_Perbaikan_${report.id}.jpg`
                          )
                        }
                        className="p-1.5 hover:bg-white/20 rounded-lg transition-colors"
                        title="Unduh Foto Perbaikan"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="absolute bottom-3 left-3 bg-emerald-900/80 backdrop-blur-sm px-3 py-1.5 rounded-xl text-emerald-100 text-[11px] font-bold">
                      Dokumentasi Hasil Perbaikan Selesai
                    </div>
                  </div>
                </div>
              ) : null}
            </div>

            {/* Description & Detail */}
            <div className="bg-white rounded-2xl border border-neutral-200 p-5 sm:p-6 shadow-sm space-y-4">
              <h3 className="text-sm font-bold text-neutral-900 uppercase tracking-wider">
                Deskripsi / Rincian Laporan
              </h3>
              <div className="p-4 bg-neutral-50 rounded-xl border border-neutral-200/80 text-sm text-neutral-800 whitespace-pre-wrap leading-relaxed">
                {report.deskripsi || 'Tidak ada deskripsi rinci.'}
              </div>

              {/* Technician In Charge */}
              {report.namaTeknisi && (
                <div className="p-4 bg-indigo-50/50 rounded-xl border border-indigo-100 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                      <Wrench className="w-4 h-4" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold text-indigo-800 uppercase tracking-wider block">
                        Petugas / Teknisi Ditugaskan
                      </span>
                      <span className="font-bold text-neutral-900 text-sm">{report.namaTeknisi}</span>
                    </div>
                  </div>
                  {report.tanggalSelesai && (
                    <span className="text-xs font-semibold text-emerald-700 bg-emerald-100 px-3 py-1 rounded-full border border-emerald-200">
                      Selesai:{' '}
                      {new Date(report.tanggalSelesai).toLocaleDateString('id-ID', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* Bottom Footer Navigation */}
            <div className="text-center pt-2">
              <Link
                to="/login"
                className="inline-flex items-center gap-2 px-6 py-3 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl transition-all shadow-md active:scale-95"
              >
                <span>Buka Seluruh Laporan di Dashboard SI-PRIMA</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </>
        ) : null}
      </main>
    </div>
  );
}
