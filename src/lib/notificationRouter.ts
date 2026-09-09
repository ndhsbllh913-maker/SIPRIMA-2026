import { ASRAMA_LIST } from '../types';
import { SystemSettings } from '../store';

export interface NotificationRecipient {
  id: string;
  roleLabel: string;
  roleCategory: 'KOORDINATOR' | 'PENANGGUNG_JAWAB' | 'PJ_ASRAMA';
  name: string;
  phone: string;
  cleanPhone: string;
  unit: string;
  whatsappUrl: string;
}

export function cleanWhatsAppPhone(phone: string): string {
  let cleaned = (phone || '').replace(/\D/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('0')) {
    cleaned = '62' + cleaned.substring(1);
  } else if (!cleaned.startsWith('62') && cleaned.length >= 9) {
    cleaned = '62' + cleaned;
  }
  return cleaned;
}

export interface ReportNotificationPayload {
  id: string;
  namaPelapor: string;
  noWaPelapor?: string;
  asrama?: string;
  kamar?: string;
  kategori: string;
  jenisKerusakan: string;
  deskripsi: string;
  fotoUrl?: string | null;
  tipeLaporan?: string;
  tanggalLapor?: string;
}

export function generateReportWhatsAppMessage(
  report: ReportNotificationPayload,
  recipientLabel?: string
): string {
  const tanggal = new Date().toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  const jam = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  const lokasi = `${report.asrama && report.asrama !== '-' ? report.asrama : 'Area Kampus'} ${
    report.kamar && report.kamar !== '-' ? `(Kamar/Ruang: ${report.kamar})` : ''
  }`.trim();

  // Web viewer link for the photo and report card
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const photoViewerLink = `${origin}/foto-laporan?id=${encodeURIComponent(report.id)}`;

  const headerTitle =
    report.tipeLaporan === 'HARIAN'
      ? '*LAPORAN HARIAN BARU - SI-PRIMA*'
      : '*LAPORAN MASUK BARU - SI-PRIMA STIBA*';

  let msg = `${headerTitle}\n`;
  msg += `_Assalamu’alaikum warahmatullahi wabarakatuh_\n\n`;
  if (recipientLabel) {
    msg += `Yth. *${recipientLabel}*,\n`;
  }
  msg += `Telah masuk laporan sarana & prasarana dari sivitas dengan rincian berikut:\n\n`;
  msg += `📋 *ID Laporan:* ${report.id}\n`;
  msg += `🎯 *Perihal:* ${report.jenisKerusakan || 'Laporan Sarpras'}\n`;
  msg += `🏷️ *Unit/Kategori:* ${report.kategori}\n`;
  msg += `📍 *Lokasi:* ${lokasi}\n`;
  msg += `👤 *Pelapor:* ${report.namaPelapor} (WA: ${report.noWaPelapor || '-'})\n`;
  msg += `📅 *Waktu Lapor:* ${tanggal}, pukul ${jam} WITA\n\n`;

  if (report.fotoUrl) {
    msg += `📷 *Tautan Foto Bukti Pelapor:*\n${photoViewerLink}\n\n`;
  } else {
    msg += `📷 *Foto:* (Tidak ada foto lampiran)\n`;
    msg += `🔗 *Tautan Detail Laporan:*\n${photoViewerLink}\n\n`;
  }

  if (report.deskripsi && report.deskripsi.trim()) {
    const rawDesk = report.deskripsi.trim();
    const snippet = rawDesk.length > 250 ? rawDesk.substring(0, 250) + '...' : rawDesk;
    msg += `📝 *Deskripsi / Keterangan:*\n"${snippet}"\n\n`;
  }

  msg += `⚡ *Status Laporan:* MENUNGGU PENANGANAN\n\n`;
  msg += `Mohon segera ditindaklanjuti atau didelegasikan kepada petugas unit terkait.\n`;
  msg += `_Wassalamu’alaikum warahmatullahi wabarakatuh_\n`;
  msg += `_Sistem Informasi Pemeliharaan Sarana (SI-PRIMA STIBA Makassar)_`;

  return msg;
}

export function determineReportRecipients(
  report: ReportNotificationPayload,
  settings: SystemSettings
): NotificationRecipient[] {
  // Hanya kirim notifikasi ke Kordinator & Penanggung Jawab untuk laporan kendala/masalah/kerusakan sivitas.
  // Laporan harian petugas lapangan tidak dikirim/ditampilkan ke kordinator / penanggung jawab lapangan.
  if (report.tipeLaporan === 'HARIAN') {
    return [];
  }

  const recipients: NotificationRecipient[] = [];
  const addedNumbers = new Set<string>();

  const addRecipient = (
    id: string,
    roleLabel: string,
    roleCategory: 'KOORDINATOR' | 'PENANGGUNG_JAWAB' | 'PJ_ASRAMA',
    name: string,
    phone: string,
    unit: string
  ) => {
    const cleanPhone = cleanWhatsAppPhone(phone);
    if (!cleanPhone || addedNumbers.has(cleanPhone)) return;
    addedNumbers.add(cleanPhone);

    const message = generateReportWhatsAppMessage(report, `${roleLabel} (${name})`);
    const whatsappUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;

    recipients.push({
      id,
      roleLabel,
      roleCategory,
      name: name.trim() || 'Petugas',
      phone,
      cleanPhone,
      unit,
      whatsappUrl,
    });
  };

  const catUpper = (report.kategori || '').toUpperCase();
  const finalAsrama = report.asrama || '';

  // 1. UNIT TEKNIS (Listrik, Plumbing, Bangunan, Berat, Ringan, IT, Elektronik, AC, etc.)
  const isTeknis =
    ['BANGUNAN', 'LISTRIK', 'PLUMBING', 'BERAT', 'RINGAN', 'ELEKTRONIK', 'IT', 'TEKNISI', 'AC'].includes(
      catUpper
    ) ||
    (!['KEAMANAN', 'KEBERSIHAN', 'LAYANAN'].includes(catUpper) && report.tipeLaporan !== 'HARIAN');

  if (isTeknis) {
    // Koordinator Teknis
    addRecipient(
      'coord-teknis',
      'Kordinator Unit Teknis',
      'KOORDINATOR',
      settings.nameTek1 || 'Tajuddin dg Tarru (Kordinator Teknisi)',
      settings.waTek1 || '6285255237905',
      'Unit Teknis'
    );

    // Penanggung Jawab Teknis Kantor / Kabag Umum
    addRecipient(
      'pj-teknis',
      'Penanggung Jawab (PJ) Teknis',
      'PENANGGUNG_JAWAB',
      settings.pjUmumName ? `${settings.pjUmumName} (Kabag Umum)` : 'PJ Teknisi Kantor',
      settings.pjTeknisiKantor || settings.pjPengelola || '6281341393738',
      'Unit Teknis'
    );
  }

  // 2. UNIT KEAMANAN
  if (catUpper === 'KEAMANAN') {
    // Koordinator Keamanan
    addRecipient(
      'coord-keamanan',
      'Kordinator Keamanan',
      'KOORDINATOR',
      settings.nameKeamanan1 || 'Ary Rosary (Kordinator Keamanan)',
      settings.waKeamanan1 || '6281199998888',
      'Unit Keamanan'
    );

    // Penanggung Jawab Keamanan
    addRecipient(
      'pj-keamanan',
      'Penanggung Jawab (PJ) Keamanan',
      'PENANGGUNG_JAWAB',
      'PJ Keamanan Kampus',
      settings.pjKeamanan || settings.pjPengelola || '6289658129471',
      'Unit Keamanan'
    );
  }

  // 3. UNIT KEBERSIHAN
  if (catUpper === 'KEBERSIHAN') {
    // Koordinator Kebersihan
    addRecipient(
      'coord-kebersihan',
      'Kordinator Kebersihan',
      'KOORDINATOR',
      settings.nameKebersihan1 || 'Hamka Haeruddin (Kordinator Kebersihan)',
      settings.waKebersihan1 || '6281177776666',
      'Unit Kebersihan'
    );

    // Penanggung Jawab Kebersihan & Layanan
    addRecipient(
      'pj-kebersihan',
      'Penanggung Jawab (PJ) Kebersihan',
      'PENANGGUNG_JAWAB',
      'PJ Kebersihan & Layanan',
      settings.pjKebersihanLayanan || settings.pjPengelola || '6285255043860',
      'Unit Kebersihan'
    );
  }

  // 4. UNIT LAYANAN
  if (catUpper === 'LAYANAN') {
    // Koordinator Layanan
    addRecipient(
      'coord-layanan',
      'Kordinator Layanan',
      'KOORDINATOR',
      settings.nameLayanan1 || 'Anwar Nasir (Kordinator Layanan)',
      settings.waLayanan1 || settings.waKebersihan1 || '6281155554444',
      'Unit Layanan'
    );

    // Penanggung Jawab Layanan
    addRecipient(
      'pj-layanan',
      'Penanggung Jawab (PJ) Layanan',
      'PENANGGUNG_JAWAB',
      'PJ Layanan Umum & Kebersihan',
      settings.pjKebersihanLayanan || settings.pjPengelola || '6285255043860',
      'Unit Layanan'
    );
  }

  // 5. ASRAMA (Jika lokasi berada di salah satu gedung asrama)
  if (finalAsrama && finalAsrama !== '-') {
    const matched = ASRAMA_LIST.find(
      (item) => item.label.toLowerCase() === finalAsrama.toLowerCase()
    );

    if (matched) {
      const dormPjName = (settings as any)[`asramaPjName_${matched.id}`] || matched.defaultName;
      const dormPjWa = (settings as any)[`asramaPjWa_${matched.id}`] || matched.defaultWa;

      if (dormPjWa) {
        addRecipient(
          `asrama-${matched.id}`,
          `PJ Gedung ${matched.label}`,
          'PJ_ASRAMA',
          dormPjName || `Musyrif ${matched.label}`,
          dormPjWa,
          `Asrama (${matched.label})`
        );
      }
    }

    // Jika belum ada pengelola asrama utama, tambahkan Kabag Umum / Pengelola Asrama
    addRecipient(
      'pj-pengelola-asrama',
      'Pengelola Asrama & Sarpras',
      'PENANGGUNG_JAWAB',
      settings.pjUmumName || 'Kepala Bagian Umum',
      settings.pjPengelola || '6281341393738',
      'Pengelola Asrama'
    );
  }

  // Fallback if somehow no recipient matched (safety check)
  if (recipients.length === 0) {
    addRecipient(
      'pj-fallback',
      'Kepala Bagian Umum (Pusat)',
      'PENANGGUNG_JAWAB',
      settings.pjUmumName || 'Kabag Umum',
      settings.pjPengelola || '6281341393738',
      'Bagian Umum'
    );
  }

  return recipients;
}
