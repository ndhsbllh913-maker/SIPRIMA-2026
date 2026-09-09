import React, { useState } from 'react';
import { NotificationRecipient, ReportNotificationPayload, generateReportWhatsAppMessage } from '../lib/notificationRouter';
import {
  CheckCircle2,
  X,
  Share2,
  ExternalLink,
  Copy,
  Check,
  Image as ImageIcon,
  Send,
  Building2,
  Phone,
  ShieldCheck,
  Sparkles,
  ArrowRight,
} from 'lucide-react';

interface NotificationDispatchModalProps {
  isOpen: boolean;
  onClose: () => void;
  report: ReportNotificationPayload | null;
  recipients: NotificationRecipient[];
  onNavigateToReports: () => void;
}

export default function NotificationDispatchModal({
  isOpen,
  onClose,
  report,
  recipients,
  onNavigateToReports,
}: NotificationDispatchModalProps) {
  const [clickedRecipients, setClickedRecipients] = useState<Record<string, boolean>>({});
  const [copiedMessage, setCopiedMessage] = useState(false);
  const [copiedPhotoLink, setCopiedPhotoLink] = useState(false);

  if (!isOpen || !report) return null;

  const photoUrlLink = `${window.location.origin}/foto-laporan?id=${encodeURIComponent(report.id)}`;

  const handleSendToRecipient = (recipient: NotificationRecipient) => {
    setClickedRecipients((prev) => ({ ...prev, [recipient.id]: true }));
    window.open(recipient.whatsappUrl, '_blank');
  };

  const handleCopyMessage = () => {
    const fullMsg = generateReportWhatsAppMessage(report);
    navigator.clipboard.writeText(fullMsg);
    setCopiedMessage(true);
    setTimeout(() => setCopiedMessage(false), 2500);
  };

  const handleCopyPhotoLink = () => {
    navigator.clipboard.writeText(photoUrlLink);
    setCopiedPhotoLink(true);
    setTimeout(() => setCopiedPhotoLink(false), 2500);
  };

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 sm:p-6 animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-neutral-200 overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200">
        {/* Header with Green Accent */}
        <div className="bg-emerald-600 text-white px-6 py-5 flex items-start justify-between relative overflow-hidden">
          <div className="absolute right-0 top-0 translate-x-4 -translate-y-4 w-28 h-28 bg-white/10 rounded-full blur-xl pointer-events-none" />
          <div className="flex items-start gap-3.5 relative z-10">
            <div className="w-11 h-11 rounded-2xl bg-white/20 border border-white/30 flex items-center justify-center shrink-0 shadow-inner">
              <CheckCircle2 className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-bold leading-tight">Laporan Berhasil Diterbitkan!</h2>
                <span className="bg-white/25 text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full tracking-wider">
                  Tersimpan
                </span>
              </div>
              <p className="text-xs text-emerald-100 mt-1">
                ID: <span className="font-mono font-bold text-white">{report.id}</span> &bull;{' '}
                {report.kategori}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white/80 hover:text-white hover:bg-white/20 p-1.5 rounded-xl transition-colors shrink-0"
            title="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="p-6 overflow-y-auto space-y-5 text-neutral-800">
          {/* Summary Box */}
          <div className="bg-neutral-50 rounded-xl border border-neutral-200/80 p-4 text-xs space-y-2">
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-2">
              <span className="text-neutral-500 font-medium">Perihal Kerusakan:</span>
              <span className="font-bold text-neutral-900 text-right">{report.jenisKerusakan}</span>
            </div>
            <div className="flex items-center justify-between gap-2 border-b border-neutral-200/70 pb-2">
              <span className="text-neutral-500 font-medium">Lokasi:</span>
              <span className="font-bold text-neutral-900 text-right">
                {report.asrama || 'Kampus'} {report.kamar && report.kamar !== '-' ? `(Ruang: ${report.kamar})` : ''}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500 font-medium">Pelapor:</span>
              <span className="font-bold text-neutral-900 text-right">
                {report.namaPelapor} {report.noWaPelapor ? `(${report.noWaPelapor})` : ''}
              </span>
            </div>
          </div>

          {/* Photo Link Preview Banner */}
          <div className="rounded-xl border border-indigo-200 bg-indigo-50/70 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <div className="p-1.5 bg-indigo-100 text-indigo-700 rounded-lg shrink-0">
                  <ImageIcon className="w-4 h-4" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-indigo-950">Tautan Foto Bukti Pelapor</h4>
                  <p className="text-[11px] text-indigo-700">
                    {report.fotoUrl
                      ? 'Tautan foto bukti telah otomatis dimasukkan ke pesan WhatsApp penerima.'
                      : 'Laporan ini tidak melampirkan foto. Tautan rincian tetap disertakan.'}
                  </p>
                </div>
              </div>

              {report.fotoUrl && (
                <div className="w-10 h-10 rounded-lg overflow-hidden border border-indigo-200 shrink-0 bg-neutral-900 shadow-sm">
                  <img src={report.fotoUrl} alt="Thumbnail" className="w-full h-full object-cover" />
                </div>
              )}
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={handleCopyPhotoLink}
                className="px-2.5 py-1 text-[11px] font-semibold bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-lg flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
              >
                {copiedPhotoLink ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                <span>{copiedPhotoLink ? 'Link Tersalin!' : 'Salin Link Foto'}</span>
              </button>

              <a
                href={photoUrlLink}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 text-[11px] font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg flex items-center gap-1.5 transition-colors shadow-xs"
              >
                <span>Buka Tautan Foto</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* Recipients Dispatch Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 flex items-center gap-1.5">
                  <Send className="w-4 h-4 text-emerald-600" />
                  <span>Kirim Notifikasi Otomatis ke Petugas Terkait</span>
                </h3>
                <p className="text-[11px] text-neutral-500 mt-0.5">
                  Klik tombol hijau untuk meneruskan detail laporan dan foto ke WhatsApp masing-masing:
                </p>
              </div>
            </div>

            <div className="space-y-2.5">
              {recipients.map((rec) => {
                const isSent = clickedRecipients[rec.id];

                return (
                  <div
                    key={rec.id}
                    className="p-3.5 rounded-xl border border-neutral-200 bg-white hover:border-emerald-300 transition-all shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md border ${
                            rec.roleCategory === 'KOORDINATOR'
                              ? 'bg-blue-50 text-blue-700 border-blue-200'
                              : rec.roleCategory === 'PJ_ASRAMA'
                              ? 'bg-purple-50 text-purple-700 border-purple-200'
                              : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          }`}
                        >
                          {rec.roleLabel}
                        </span>
                        <span className="text-[10px] text-neutral-400 font-medium">{rec.unit}</span>
                      </div>

                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-neutral-900">{rec.name}</span>
                        <span className="text-[11px] text-neutral-500 font-mono">({rec.phone})</span>
                      </div>
                    </div>

                    <button
                      onClick={() => handleSendToRecipient(rec)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0 shadow-sm ${
                        isSent
                          ? 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200 border border-neutral-300'
                          : 'bg-emerald-600 hover:bg-emerald-700 text-white active:scale-95'
                      }`}
                    >
                      {isSent ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Terkirim (Kirim Ulang)</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>Kirim via WA</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-3">
          <button
            onClick={handleCopyMessage}
            className="w-full sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-neutral-700 hover:text-neutral-900 hover:bg-neutral-200/80 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
          >
            {copiedMessage ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedMessage ? 'Format Pesan Tersalin!' : 'Salin Format Pesan'}</span>
          </button>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              onClick={onClose}
              className="w-1/2 sm:w-auto px-4 py-2 rounded-xl text-xs font-semibold text-neutral-600 hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              Tutup
            </button>
            <button
              onClick={() => {
                onClose();
                onNavigateToReports();
              }}
              className="w-1/2 sm:w-auto px-4 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white transition-all flex items-center justify-center gap-1.5 shadow-sm active:scale-95 cursor-pointer"
            >
              <span>Lihat di Data Laporan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
