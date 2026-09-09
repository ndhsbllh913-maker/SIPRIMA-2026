import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAppContext } from '../store';
import { Category, ReportType, Status, ASRAMA_LIST } from '../types';
import { Upload, AlertCircle, CheckCircle, X, ChevronDown, ChevronUp } from 'lucide-react';
import { cn, compressImage, generateUniqueId } from '../utils';
import { determineReportRecipients, NotificationRecipient, ReportNotificationPayload } from '../lib/notificationRouter';
import NotificationDispatchModal from '../components/NotificationDispatchModal';

export default function InputLaporan() {
  const { currentUser, addReport, settings } = useAppContext();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const isPengelolaOrDosen = ['PENGELOLA', 'DOSEN', 'ADMIN', 'PIMPINAN'].includes(currentUser?.role || '');
  const isUmum = currentUser?.role === 'UMUM';
  const isMahasiswa = currentUser?.role === 'MAHASISWA';
  const skipDeskripsi = isUmum || isPengelolaOrDosen || isMahasiswa;

  const [expandedSections, setExpandedSections] = useState<Record<string, boolean>>({});

  const toggleSection = (title: string) => {
    setExpandedSections(prev => ({
      ...prev,
      [title]: !prev[title]
    }));
  };

  const [formData, setFormData] = useState({
    asrama: currentUser?.asrama || '',
    manualAsrama: '',
    kamar: currentUser?.kamar || '',
    noWa: currentUser?.noWa || '',
    namaPelapor: currentUser?.name || '',
    tipeLaporan: (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'TEKNISI_KANTOR', 'PETUGAS_ASRAMA'].includes(currentUser?.role || '') ? 'HARIAN' : 'KERUSAKAN') as ReportType,
    kategori: (['KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'TEKNISI_KANTOR', 'PETUGAS_ASRAMA'].includes(currentUser?.role || '') 
      ? (currentUser?.role === 'TEKNISI_KANTOR' ? 'LISTRIK' : currentUser?.role as any) 
      : (currentUser?.role === 'UMUM' ? '' : 'RINGAN')
    ) as Category,
    manualKategori: '',
    jenisKerusakan: '',
    deskripsi: '',
    // Harian fields
    shift: '',
    areaPenugasan: '',
    inventaris: '',
    kondisiLingkungan: '',
    logistikHabis: '',
    jenisLayanan: '',
  });

  useEffect(() => {
    const asramaParam = searchParams.get('asrama');
    const kamarParam = searchParams.get('kamar');
    
    if (asramaParam || kamarParam) {
      const predefinedAsramas = [
        "Muadz bin Jabal", "Abdullah bin Abbas", "Jabir bin Abdullah", 
        "Abdullah bin Masud", "Ummu Salamah", "Abu Hurairah", 
        "Zaid bin Tsabit", "Ibnu Umar", "Khadijah", "Aisyah Lantai 1",
        "Tamam Mart Ikhwan", "Tamam Mart Akhwat", "Food Court Ikhwan",
        "Foodcourt Akhwat", "Tamam Coffe", "Booth Kontainer"
      ];

      setFormData(prev => {
        let asramaValue = asramaParam || prev.asrama;
        let manualAsramaValue = prev.manualAsrama;

        if (asramaParam && !predefinedAsramas.includes(asramaParam)) {
          asramaValue = 'MANUAL';
          manualAsramaValue = asramaParam;
        }

        return {
          ...prev,
          asrama: asramaValue,
          manualAsrama: manualAsramaValue,
          kamar: kamarParam || prev.kamar
        };
      });
    }
  }, [searchParams]);

  const maintenanceTechs = ["Safar", "Abdurrahman", "Baso Hamka", "Tajuddin", "Teknisi"];
  const repairTechs = ["Ibrahim", "Amin", "Muh. Amin", "Saypul", "Saipul", "Akhwat"];
  const coordinatorNames = [
    settings?.nameTek1 || '',
    settings?.nameKeamanan1 || '',
    settings?.nameKebersihan1 || '',
    settings?.nameLayanan1 || '',
    "Kordinator"
  ].filter(Boolean);

  const isStaffPetugas = ['KEAMANAN', 'KEBERSIHAN', 'LAYANAN', 'TEKNISI_KANTOR', 'PETUGAS_ASRAMA'].includes(currentUser?.role || '');
  const isTeknisi = currentUser?.role === 'TEKNISI_KANTOR';
  const isCleaningStaff = currentUser?.role === 'KEBERSIHAN';
  const isSecurityStaff = currentUser?.role === 'KEAMANAN';
  const isPetugasAsrama = currentUser?.role === 'PETUGAS_ASRAMA';
  const isMaintenanceTech = isTeknisi && formData.tipeLaporan === 'HARIAN';
  const isRepairTech = isTeknisi && formData.tipeLaporan === 'KERUSAKAN';
  const isCoordinator = coordinatorNames.some(name => currentUser?.name?.includes(name));
  const canInputHarian = isStaffPetugas;

  const hideLocationInput = 
    (isSecurityStaff && formData.tipeLaporan === 'HARIAN') || 
    (isTeknisi && formData.tipeLaporan === 'HARIAN') ||
    ((isCoordinator && (isSecurityStaff || isCleaningStaff || currentUser?.role === 'LAYANAN' || currentUser?.role === 'TEKNISI_KANTOR')) && formData.tipeLaporan === 'HARIAN');

  const hideKategoriInput = 
    (isSecurityStaff && formData.tipeLaporan === 'HARIAN') || 
    isTeknisi || 
    (isCoordinator && formData.tipeLaporan === 'HARIAN');

  const hideJenisKerusakanInput = 
    (isSecurityStaff && formData.tipeLaporan === 'HARIAN') || 
    (isCleaningStaff && formData.tipeLaporan === 'HARIAN') || 
    isTeknisi || 
    (isCoordinator && formData.tipeLaporan === 'HARIAN');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [waLink, setWaLink] = useState<string | null>(null);
  const [fotoPreview, setFotoPreview] = useState<string | null>(null);
  const [formErrors, setFormErrors] = useState<string[]>([]);
  const [submittedReportData, setSubmittedReportData] = useState<ReportNotificationPayload | null>(null);
  const [notificationRecipients, setNotificationRecipients] = useState<NotificationRecipient[]>([]);
  const [showDispatchModal, setShowDispatchModal] = useState(false);

  const [techChecklist, setTechChecklist] = useState<Record<string, { kondisi: string, tindakan: string, keterangan: string, status?: string, material?: string, jumlah?: string }>>({});
  const [customChecklistItems, setCustomChecklistItems] = useState<Record<string, string[]>>({});
  const [newCustomItemName, setNewCustomItemName] = useState<Record<string, string>>({});
  const [activeSectors, setActiveSectors] = useState<Record<string, boolean>>({
    "1. Checklist Kelistrikan": true
  });
  const [activeRepairSectors, setActiveRepairSectors] = useState<Record<string, boolean>>({
    "Kelistrikan": true,
    "3. Checklist Tindakan Perbaikan": true,
    "4. Material yang Digunakan": true,
    "5. Checklist Hasil Pekerjaan": true,
    "6. Checklist Keselamatan Kerja": true
  });
  const [activeCoordinatorSectors, setActiveCoordinatorSectors] = useState<Record<string, boolean>>({
    "Laporan Harian": true,
    "TUGAS TAMBAHAN SELURUH KOORDINATOR": true
  });

  const handleAddCustomItem = (key: string, type?: string) => {
    const itemName = newCustomItemName[key] || '';
    if (!itemName.trim()) return;
    const trimmed = itemName.trim();

    // Check if duplicate of default or custom items
    const existingCustom = customChecklistItems[key] || [];
    if (existingCustom.includes(trimmed)) {
      alert('Item sudah terdaftar.');
      return;
    }

    setCustomChecklistItems(prev => ({
      ...prev,
      [key]: [...(prev[key] || []), trimmed]
    }));

    // Initialize item in checklist state
    setTechChecklist(prev => ({
      ...prev,
      [trimmed]: type === 'material' ? {
        kondisi: '✓',
        tindakan: '-',
        keterangan: '',
        material: trimmed,
        jumlah: '1',
        status: 'Selesai',
        checked: 'true'
      } : type === 'maintenance' ? {
        kondisi: 'Baik',
        tindakan: '-',
        keterangan: 'Normal',
        checked: 'true'
      } : {
        kondisi: 'Baik',
        tindakan: 'Perbaikan',
        keterangan: '',
        status: 'Selesai',
        checked: 'true'
      }
    }));

    // Clear the input field for this key
    setNewCustomItemName(prev => ({
      ...prev,
      [key]: ''
    }));
  };

  const handleTechChecklistChange = (item: string, field: string, value: string) => {
    setTechChecklist(prev => ({
      ...prev,
      [item]: {
        ...(prev[item] || { kondisi: 'Baik', tindakan: '-', keterangan: 'Normal', status: 'Selesai', material: '-', jumlah: '-' }),
        [field]: value
      }
    }));
  };

  const selectAllItems = (items: string[], defaultType?: string) => {
    setTechChecklist(prev => {
      const copy = { ...prev };
      items.forEach(item => {
        const defaultKondisi = defaultType === 'supervision' ? 'Aman' : (defaultType === 'coordinator' ? '✓' : 'Ya');
        copy[item] = {
          ...(copy[item] || { kondisi: defaultKondisi, tindakan: '-', keterangan: '', status: 'Selesai', material: '-', jumlah: '-' }),
          checked: 'true'
        };
      });
      return copy;
    });
  };

  const deselectAllItems = (items: string[]) => {
    setTechChecklist(prev => {
      const copy = { ...prev };
      items.forEach(item => {
        copy[item] = {
          ...(copy[item] || { kondisi: 'Ya', tindakan: '-', keterangan: '', status: 'Selesai', material: '-', jumlah: '-' }),
          checked: 'false'
        };
      });
      return copy;
    });
  };

  const MAINTENANCE_SCHEMA = [
    {
      title: "1. Checklist Kelistrikan",
      items: ["Panel listrik", "MCB", "Kabel", "Lampu area utama", "Lampu darurat", "Stop kontak", "Genset"]
    },
    {
      title: "2. Checklist Air & Sanitasi",
      items: ["Pompa air", "Tandon", "Pipa", "Keran", "Tekanan air", "Saluran air", "Toilet"]
    },
    {
      title: "3. Checklist Area Gedung",
      items: ["Pintu", "Engsel", "Jendela", "Plafon", "Lantai", "Tangga", "Rambu/fasilitas umum"]
    },
    {
      title: "4. Checklist Area Luar",
      items: ["Lampu halaman", "Drainase", "Genangan", "Area bahaya", "Gerbang", "Lingkungan"]
    },
    {
      title: "5. Checklist Peralatan Teknis",
      items: ["Alat kerja", "Tool box", "Tangga", "Mesin/peralatan", "Material"]
    },
    {
      title: "6. Checklist Keamanan Sarpras",
      items: ["Ruang panel", "Gudang teknisi", "Bau terbakar", "Suara abnormal", "Area rawan"]
    },
    {
      title: "7. Checklist Shift Pagi",
      items: ["Pompa air", "Tandon", "Toilet pagi", "Lampu utama", "Panel listrik"]
    },
    {
      title: "8. Checklist Shift Malam",
      items: ["Lampu area umum", "Stabilitas listrik", "Kontrol keamanan fasilitas", "Monitoring gangguan malam", "Standby darurat"]
    }
  ];

  const REPAIR_SCHEMA = [
    {
      title: "2. Lokasi Kerusakan & Pemeriksaan",
      type: "inspection",
      sections: [
        { label: "Kelistrikan", items: ["Lampu mati", "Saklar rusak", "Stop kontak rusak", "MCB trip", "Kabel rusak", "Panel bermasalah"] },
        { label: "Air & Sanitasi", items: ["Keran bocor", "Saluran mampet", "Toilet rusak", "Pompa bermasalah", "Pipa bocor"] },
        { label: "Bangunan/Furniture", items: ["Pintu rusak", "Engsel lepas", "Kunci rusak", "Plafon rusak", "Kursi/meja rusak"] }
      ]
    },
    {
      title: "3. Checklist Tindakan Perbaikan",
      type: "action",
      items: ["Lampu mati", "Keran bocor", "Engsel rusak"]
    },
    {
      title: "4. Material yang Digunakan",
      type: "material",
      items: ["Lampu LED", "Kabel", "Seal keran"]
    },
    {
      title: "5. Checklist Hasil Pekerjaan",
      type: "final",
      items: ["Perbaikan selesai", "Fungsi kembali normal", "Area kerja bersih", "Tidak ada sisa material", "Peralatan kembali lengkap", "Pengguna sudah konfirmasi"]
    },
    {
      title: "6. Checklist Keselamatan Kerja",
      type: "safety",
      items: ["Menggunakan APD", "Aliran listrik aman", "Tangga aman", "Area kerja aman", "Tidak membahayakan pengguna lain"]
    }
  ];

  const REPAIR_SECTORS = [
    { id: "Kelistrikan", title: "Kelistrikan", emoji: "⚡" },
    { id: "Air & Sanitasi", title: "Air & Sanitasi", emoji: "💧" },
    { id: "Bangunan/Furniture", title: "Bangunan / Mebel", emoji: "🏢" },
    { id: "3. Checklist Tindakan Perbaikan", title: "Tindakan Perbaikan", emoji: "🛠️" },
    { id: "4. Material yang Digunakan", title: "Material Digunakan", emoji: "📦" },
    { id: "5. Checklist Hasil Pekerjaan", title: "Hasil Perbaikan", emoji: "✅" },
    { id: "6. Checklist Keselamatan Kerja", title: "Keselamatan Kerja", emoji: "🛡️" }
  ];

  const CLEANING_SCHEMA = [
    {
      title: "A. Area Perkantoran & Perkuliahan",
      items: [
        "Menyapu ruang kantor", "Mengepel ruang kantor", "Menyapu ruang kelas", "Mengepel ruang kelas",
        "Membersihkan meja & kursi", "Membersihkan papan tulis", "Membersihkan lorong & tangga",
        "Mengosongkan tempat sampah", "Membersihkan kaca/pintu", "Area tamu bersih & rapi",
        "Tidak ada sampah berserakan", "Alat kebersihan tersimpan rapi", "Kontrol kebersihan siang hari",
        "Pembersihan akhir sebelum pulang", "Mengisi laporan/checklist harian"
      ]
    },
    {
      title: "B. Area Toilet Asrama & Lingkungan",
      items: [
        "Membersihkan lantai toilet", "Membersihkan kloset", "Membersihkan wastafel", "Membersihkan dinding toilet",
        "Toilet tidak berbau", "Saluran air lancar", "Tempat sampah toilet dikosongkan", "Toilet dicek pagi",
        "Toilet dicek siang", "Toilet dicek sore", "Menyapu halaman", "Membersihkan daun/sampah luar",
        "Area taman/lingkungan rapi", "Drainase ringan dibersihkan", "Alat kebersihan tertata rapi"
      ]
    }
  ];
  
  const SECURITY_SCHEMA = [
    {
      title: "A. CEKLIS KEHADIRAN & KESIAPAN",
      type: "checklist",
      items: ["Hadir tepat waktu", "Menggunakan seragam lengkap", "Membawa alat komunikasi (HT/HP)", "Membawa buku mutasi", "Pos keamanan bersih and rapi"]
    },
    {
      title: "B. CEKLIS PENGAWASAN AREA",
      type: "supervision",
      items: ["Gerbang utama", "Area parkir", "Gedung perkantoran/perkuliahan", "Asrama", "Gudang", "Area umum/halaman", "Pagar dan akses masuk", "Lampu penerangan", "Instalasi listrik terlihat aman", "Area rawan terpantau"]
    },
    {
      title: "C. CEKLIS PATROLI",
      type: "patrol",
      items: ["08.00", "10.00", "12.00", "14.00", "16.00", "18.00", "20.00", "22.00", "00.00", "02.00", "04.00", "06.00"]
    },
    {
      title: "D. CEKLIS KENDARAAN & TAMU",
      type: "vehicle",
      items: ["Kendaraan keluar masuk tercatat", "Tamu melapor ke pos keamanan", "Barang masuk/keluar diperiksa", "Parkir tertata rapi"]
    }
  ];

  const COORDINATOR_ROLE_SCHEMA = {
    TEKNISI_KANTOR: [
      {
        title: "Laporan Harian Kordinator Teknisi",
        items: [
          "Absensi teknisi lengkap", "Pembagian tugas teknisi dilakukan", "Pemeriksaan laporan kerusakan masuk",
          "Pekerjaan prioritas ditangani", "Kondisi listrik aman", "Distribursi air normal",
          "Peralatan kerja lengkap", "Gudang teknisi rapi", "Dokumentasi pekerjaan tersedia", "Laporan harian dibuat"
        ]
      }
    ],
    KEAMANAN: [
      {
        title: "Laporan Harian Kordinator Keamanan",
        items: [
          "Absensi petugas lengkap", "Pergantian shift berjalan baik", "Pos keamanan bersih dan aktif",
          "CCTV berfungsi normal", "Patroli dilaksanakan", "Gerbang dan akses aman",
          "Buku tamu terisi", "Tidak ada gangguan keamanan", "Laporan kejadian dibuat", "Koordinasi antar shift berjalan"
        ]
      }
    ],
    KEBERSIHAN: [
      {
        title: "Laporan Harian Kordinator Kebersihan dan layanan",
        items: [
          "Absensi petugas lengkap", "Area kelas bersih", "Area kantor bersih",
          "Toilet bersih dan wangi", "Tempat sampah dikosongkan", "Halaman tersapu bersih",
          "Drainase tidak tersumbat", "Taman tertata rapi", "Peralatan kebersihan lengkap", "Laporan harian dibuat"
        ]
      }
    ],
    LAYANAN: [
      {
        title: "Laporan Harian Kordinator Kebersihan dan layanan",
        items: [
          "Absensi petugas lengkap", "Area kelas bersih", "Area kantor bersih",
          "Toilet bersih dan wangi", "Tempat sampah dikosongkan", "Halaman tersapu bersih",
          "Drainase tidak tersumbat", "Taman tertata rapi", "Peralatan kebersihan lengkap", "Laporan harian dibuat"
        ]
      }
    ]
  };

  const COORDINATOR_SHARED_TASKS = {
    title: "TUGAS TAMBAHAN SELURUH KOORDINATOR",
    items: [
      "Menghadiri briefing bagian umum", "Menyampaikan evaluasi harian staf", "Menjaga komunikasi antar bagian",
      "Membantu penanganan keadaan darurat", "Menjaga disiplin dan etika kerja staf", "Menjadi penanggung jawab area masing-masing"
    ]
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64 = reader.result as string;
        const compressed = await compressImage(base64);
        setFotoPreview(compressed);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    // Clear error when user types
    if (formErrors.includes(name)) {
      setFormErrors(prev => prev.filter(err => err !== name));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;

    // Validation
    const errors: string[] = [];
    if (!formData.noWa.trim()) errors.push('noWa');
    if (!formData.namaPelapor.trim()) errors.push('namaPelapor');
    
    // Bypass location validation for coordinator/staff harian report only (excluding technicians)
    const isDailyCoordinator = isCoordinator && formData.tipeLaporan === 'HARIAN';
    const skipLocation = hideLocationInput;
    
    if (!skipLocation) {
      if (!formData.asrama.trim()) errors.push('asrama');
      if (formData.asrama === 'MANUAL' && !formData.manualAsrama.trim()) errors.push('manualAsrama');
      if (!isUmum && !formData.kamar.trim()) errors.push('kamar');
    }

    if (!isDailyCoordinator) {
      if (!hideKategoriInput) {
        if (!formData.kategori.trim()) errors.push('kategori');
        if (formData.kategori === 'MANUAL' && !formData.manualKategori.trim()) errors.push('manualKategori');
      }
      if (!hideJenisKerusakanInput && !formData.jenisKerusakan.trim()) errors.push('jenisKerusakan');
    }
    
    // Bypass description validation for technician daily reports, staff harian reports, and specific roles
    const isHarianReport = formData.tipeLaporan === 'HARIAN';
    const isStaffOrTechOrCoordHarian = (isTeknisi || isCleaningStaff || isSecurityStaff || isCoordinator) && isHarianReport;
    const bypassDescription = isStaffOrTechOrCoordHarian || skipDeskripsi;

    if (!skipLocation && !formData.deskripsi.trim() && !bypassDescription) errors.push('deskripsi');

    if (errors.length > 0) {
      setFormErrors(errors);
      return;
    }

    setIsSubmitting(true);
    
    // Resolve building name
    const finalAsrama = skipLocation ? "-" : (formData.asrama === 'MANUAL' ? formData.manualAsrama : formData.asrama);
    const finalKamar = skipLocation ? "-" : formData.kamar;

    // Pre-generate ID to keep it consistent between system and WhatsApp notification
    const reportId = generateUniqueId('REP');
    
    // Determine initial status based on report type
    const initialStatus: Status = formData.tipeLaporan === 'HARIAN' ? 'SELESAI' : 'MENUNGGU';
    const now = new Date().toISOString();

    let finalDeskripsi = formData.deskripsi;
    if (formData.tipeLaporan === 'HARIAN') {
      if (isTeknisi) {
        if (isRepairTech) {
          let checklistMd = "### CHECKLIST PERBAIKAN SARANA & PRASARANA\n\n";
          checklistMd += "| Data Dasar Pekerjaan | Keterangan |\n|---|---|\n";
          checklistMd += `| Tanggal | ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} |\n`;
          checklistMd += `| Nama Teknisi | ${formData.namaPelapor} |\n`;
          checklistMd += `| Lokasi | ${formData.areaPenugasan || '-'} |\n`;
          checklistMd += `| Unit Pelapor | ${formData.kategori} |\n`;
          checklistMd += `| Jam Laporan | ${formData.shift || '-'} |\n`;
          checklistMd += `| Jam Penanganan | ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })} |\n`;
          checklistMd += `| Status | Selesai |\n\n`;

          checklistMd += "#### HASIL PEMERIKSAAN & PERBAIKAN\n";
          checklistMd += "| No | Item Pemeriksaan | Kondisi | Tindakan | Status |\n|---|---|---|---|---|\n";
          let count = 1;
          REPAIR_SCHEMA.forEach(section => {
            if (section.type === 'action' || section.type === 'inspection') {
              if (section.type === 'action' && !activeRepairSectors["3. Checklist Tindakan Perbaikan"]) return;

              const items = section.sections 
                ? section.sections.flatMap(s => {
                    if (!activeRepairSectors[s.label]) return [];
                    return [...s.items, ...(customChecklistItems[s.label] || [])];
                  }) 
                : [...(section.items || []), ...(customChecklistItems[section.title] || [])];

              items.forEach(item => {
                const data = techChecklist[item];
                if (data) {
                  checklistMd += `| ${count++} | ${item} | ${data.kondisi || 'Baik'} | ${data.tindakan || '-'} | ${data.status || 'Selesai'} |\n`;
                }
              });
            }
          });

          if (activeRepairSectors["4. Material yang Digunakan"]) {
            checklistMd += "\n#### MATERIAL DIGUNAKAN\n";
            checklistMd += "| No | Material | Jumlah |\n|---|---|---|\n";
            let mCount = 1;
            const defaultMaterials = REPAIR_SCHEMA.find(s => s.type === 'material')?.items || [];
            const customMaterials = customChecklistItems["4. Material yang Digunakan"] || [];
            const allMaterials = [...defaultMaterials, ...customMaterials];
            
            allMaterials.forEach(item => {
              const data = techChecklist[item];
              if (data && data.material && data.material !== '-') {
                checklistMd += `| ${mCount++} | ${item} | ${data.jumlah || '1'} |\n`;
              }
            });
          }

          if (activeRepairSectors["5. Checklist Hasil Pekerjaan"]) {
            checklistMd += "\n#### HASIL PEKERJAAN\n";
            const items = [...(REPAIR_SCHEMA.find(s => s.type === 'final')?.items || []), ...(customChecklistItems["5. Checklist Hasil Pekerjaan"] || [])];
            items.forEach(item => {
              const data = techChecklist[item];
              const statusKondisi = data ? data.kondisi : 'Ya';
              checklistMd += `- ${item}: **${statusKondisi}**\n`;
            });
          }

          if (activeRepairSectors["6. Checklist Keselamatan Kerja"]) {
            checklistMd += "\n#### KESELAMATAN KERJA\n";
            const items = [...(REPAIR_SCHEMA.find(s => s.type === 'safety')?.items || []), ...(customChecklistItems["6. Checklist Keselamatan Kerja"] || [])];
            items.forEach(item => {
              const data = techChecklist[item];
              const statusKondisi = data ? data.kondisi : 'Ya';
              checklistMd += `- ${item}: **${statusKondisi}**\n`;
            });
          }
          
          finalDeskripsi = checklistMd + "\n---\n**Catatan Akhir:**\n" + (finalDeskripsi || "Pekerjaan selesai, area bersih, fungsi kembali normal.");
        } else {
          let checklistMd = "LAPORAN CHECKLIST TEKNIS (PEMELIHARAAN)\n\n";
          checklistMd += `Nama Teknisi: ${formData.namaPelapor}\n`;
          checklistMd += `Shift: ${formData.shift || '-'}\n`;
          checklistMd += `Tanggal: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n`;
          checklistMd += `Jam Pemeriksaan: ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}\n\n`;
          
          checklistMd += "DAFTAR PEKERJAAN / CEKLIS:\n";
          
          let hasAnySelected = false;
          MAINTENANCE_SCHEMA.forEach(section => {
            // Only search and compile if the sector is currently selected/active
            if (!activeSectors[section.title]) return;

            let sectionHeaderAdded = false;
            const allItems = [...section.items, ...(customChecklistItems[section.title] || [])];
            allItems.forEach(item => {
              const data = techChecklist[item];
              // Only include if explicitly checked
              if (data && data.checked === 'true') {
                hasAnySelected = true;
                if (!sectionHeaderAdded) {
                  checklistMd += `\n**${section.title}**:\n`;
                  sectionHeaderAdded = true;
                }
                checklistMd += `- ${item} [Kondisi: ${data.kondisi || 'Baik'} | Tindakan: ${data.tindakan || '-'} | Keterangan: ${data.keterangan || 'Normal'}]\n`;
              }
            });
          });

          if (!hasAnySelected) {
            checklistMd += "\n- Tidak ada item pemeriksaan pemeliharaan khusus yang dipilih.\n";
          }
          
          finalDeskripsi = checklistMd + "\n---\nCatatan Tambahan:\n" + (finalDeskripsi || "Tidak ada catatan tambahan.");
        }
      } else if (isCleaningStaff) {
        let checklistMd = "LAPORAN HARIAN CLEANING SERVICE\n\n";
        checklistMd += `Petugas: ${formData.namaPelapor}\n`;
        checklistMd += `Area: ${formData.areaPenugasan || '-'}\n`;
        checklistMd += `Tanggal: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n\n`;

        checklistMd += "DAFTAR PEKERJAAN / CEKLIS:\n";

        let cleaningCount = 0;
        CLEANING_SCHEMA.forEach(section => {
          let sectionHasItems = false;
          let sectionText = `${section.title}:\n`;
          section.items.forEach((item, idx) => {
            const data = techChecklist[item];
            // Only include if explicitly checked
            if (data && data.checked === 'true') {
              cleaningCount++;
              if (data.kondisi === 'Ya' || data.kondisi === 'Baik' || data.kondisi === 'Dibersihkan') {
                sectionText += `- ${item}${data.keterangan ? ' | Ket: ' + data.keterangan : ''}\n`;
                sectionHasItems = true;
              } else {
                sectionText += `- ${item} (${data.kondisi})${data.keterangan ? ' [Ket: ' + data.keterangan + ']' : ''}\n`;
                sectionHasItems = true;
              }
            }
          });
          if (sectionHasItems) checklistMd += sectionText + "\n";
        });

        if (cleaningCount === 0) {
          checklistMd += "- Tidak ada pekerjaan harian yang dipilih.\n";
        }
        
        finalDeskripsi = checklistMd + "\n---\nCatatan Tambahan:\n" + (finalDeskripsi || "Pekerjaan selesai, area bersih.");
      } else if (isSecurityStaff) {
        let checklistMd = "CEKLIS HARIAN PETUGAS KEAMANAN\n\n";
        checklistMd += `Tanggal: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n`;
        checklistMd += `Shift: ${formData.shift || '-'}\n`;
        checklistMd += `Nama Petugas: ${formData.namaPelapor}\n`;
        checklistMd += `Jam Bertugas: ${new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}\n\n`;

        checklistMd += "DAFTAR PEKERJAAN / CEKLIS:\n";

        let securityCount = 0;
        SECURITY_SCHEMA.forEach(section => {
          const title = section.title;
          let sectionText = `${title}:\n`;
          let sectionHasItems = false;
          section.items.forEach((item, idx) => {
            const data = techChecklist[item];
            // Only include if explicitly checked
            if (data && data.checked === 'true') {
              securityCount++;
              if (section.type === 'patrol') {
                sectionText += `- Pukul ${item}: ${data.tindakan || '-'}${data.keterangan ? ' (Paraf: ' + data.keterangan + ')' : ''}\n`;
                sectionHasItems = true;
              } else {
                if (data.kondisi === 'Ya' || data.kondisi === 'Aman' || data.kondisi === 'Baik') {
                  sectionText += `- ${item}${data.keterangan ? ' | Ket: ' + data.keterangan : ''}\n`;
                  sectionHasItems = true;
                } else {
                  sectionText += `- ${item} (Status: ${data.kondisi || 'Tidak'})${data.keterangan ? ' [Ket: ' + data.keterangan + ']' : ''}\n`;
                  sectionHasItems = true;
                }
              }
            }
          });
          if (sectionHasItems) checklistMd += sectionText + "\n";
        });

        if (securityCount === 0) {
          checklistMd += "- Tidak ada tugas harian yang dipilih.\n";
        }

        checklistMd += "E. KEJADIAN KHUSUS:\n";
        checklistMd += "- Tidak ada kejadian menonjol.\n\n";

        checklistMd += "F. SERAH TERIMA SHIFT:\n";
        checklistMd += "- Kondisi Umum: Aman\n";

        finalDeskripsi = checklistMd + "\n---\nCatatan Akhir:\n" + (formData.deskripsi || "Situasi terpantau aman dan terkendali.");
      } else if (isCoordinator) {
        const role = currentUser?.role || '';
        const schema = COORDINATOR_ROLE_SCHEMA[role as keyof typeof COORDINATOR_ROLE_SCHEMA] || [];
        const shared = COORDINATOR_SHARED_TASKS;

        let checklistMd = `LAPORAN HARIAN KOORDINATOR ${role.replace('_', ' ')}\n\n`;
        checklistMd += `Koordinator: ${formData.namaPelapor}\n`;
        checklistMd += `Tanggal: ${new Date().toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}\n\n`;

        checklistMd += "DAFTAR PEKERJAAN / CEKLIS:\n";

        let coordCount = 0;
        if (activeCoordinatorSectors["Laporan Harian"]) {
          schema.forEach((section: any) => {
            let sectionHasItems = false;
            let sectionText = `${section.title}:\n`;
            const allItems = [...section.items, ...(customChecklistItems[section.title] || [])];
            allItems.forEach((item: string) => {
              const data = techChecklist[item];
              // Only include if explicitly checked
              if (data && data.checked === 'true') {
                coordCount++;
                sectionText += `- ${item} [Status: ${data.kondisi || '✓'}${data.keterangan ? ' | Ket: ' + data.keterangan : ''}]\n`;
                sectionHasItems = true;
              }
            });
            if (sectionHasItems) checklistMd += sectionText + "\n";
          });
        }

        if (activeCoordinatorSectors["TUGAS TAMBAHAN SELURUH KOORDINATOR"]) {
          let extraHasItems = false;
          let extraText = `${shared.title}:\n`;
          const allSharedItems = [...shared.items, ...(customChecklistItems[shared.title] || [])];
          allSharedItems.forEach((item: string) => {
            const data = techChecklist[item];
            // Only include if explicitly checked
            if (data && data.checked === 'true') {
              coordCount++;
              extraText += `- ${item} [Status: ${data.kondisi || '✓'}${data.keterangan ? ' | Ket: ' + data.keterangan : ''}]\n`;
              extraHasItems = true;
            }
          });
          if (extraHasItems) checklistMd += extraText + "\n";
        }

        if (coordCount === 0) {
          checklistMd += "- Tidak ada tugas harian koordinator yang dipilih.\n";
        }

        finalDeskripsi = checklistMd + "\n---\nCatatan Tambahan:\n" + (formData.deskripsi || "Koordinasi harian berjalan lancar.");
      }
    }

    // Check if there is an Asrama PJ configured for automatic routing (Category LISTRIK or PLUMBING in Asrama)
    let autoNamaTeknisi: string | null = null;
    let autoTeknisiId: string | null = null;
    let autoPjWa: string | null = null;

    if (formData.tipeLaporan !== 'HARIAN' && formData.kategori === 'RINGAN') {
      const matchedAsrama = ASRAMA_LIST.find(item => item.label === finalAsrama);
      if (matchedAsrama) {
        const targetPjName = (settings as any)[`asramaPjName_${matchedAsrama.id}`] || matchedAsrama.defaultName;
        const targetPjWa = (settings as any)[`asramaPjWa_${matchedAsrama.id}`] || matchedAsrama.defaultWa;
        if (targetPjName) {
          autoNamaTeknisi = targetPjName;
          autoTeknisiId = `asramaPj_${matchedAsrama.id}`;
        }
        if (targetPjWa) {
          autoPjWa = targetPjWa;
        }
      }
    }

    const savedKategori = formData.kategori === 'MANUAL' ? formData.manualKategori.trim() : formData.kategori;

    let savedJenisKerusakan = formData.jenisKerusakan;
    if (hideJenisKerusakanInput) {
      if (isSecurityStaff && formData.tipeLaporan === 'HARIAN') {
        savedJenisKerusakan = "Patroli Keamanan";
      } else if (isCleaningStaff && formData.tipeLaporan === 'HARIAN') {
        savedJenisKerusakan = "Pemeliharaan Kebersihan";
      } else if (isTeknisi && formData.tipeLaporan === 'HARIAN') {
        savedJenisKerusakan = "Pemeliharaan Rutin";
      } else if (isTeknisi && formData.tipeLaporan === 'KERUSAKAN') {
        savedJenisKerusakan = "Perbaikan Sarpras";
      } else {
        savedJenisKerusakan = "Laporan Kerja";
      }
    }

    try {
      await addReport({
        id: reportId,
        pelaporId: currentUser.id,
        namaPelapor: formData.namaPelapor,
        noWaPelapor: formData.noWa,
        rolePelapor: currentUser.role,
        tipeLaporan: formData.tipeLaporan,
        nim: currentUser.nim || '-',
        asrama: finalAsrama,
        kamar: finalKamar,
        kategori: savedKategori,
        jenisKerusakan: savedJenisKerusakan,
        deskripsi: finalDeskripsi,
        fotoUrl: fotoPreview || null,
        shift: formData.tipeLaporan === 'HARIAN' ? formData.shift : null,
        areaPenugasan: formData.tipeLaporan === 'HARIAN' ? formData.areaPenugasan : null,
        inventaris: formData.tipeLaporan === 'HARIAN' ? formData.inventaris : null,
        kondisiLingkungan: formData.tipeLaporan === 'HARIAN' ? formData.kondisiLingkungan : null,
        logistikHabis: formData.tipeLaporan === 'HARIAN' ? formData.logistikHabis : null,
        jenisLayanan: formData.tipeLaporan === 'HARIAN' ? formData.jenisLayanan : null,
        tanggalLapor: now,
        status: initialStatus,
        tanggalSelesai: formData.tipeLaporan === 'HARIAN' ? now : null,
        namaTeknisi: formData.tipeLaporan === 'HARIAN' ? formData.namaPelapor : autoNamaTeknisi,
        teknisiId: formData.tipeLaporan === 'HARIAN' ? currentUser.id : autoTeknisiId,
      });

      setIsSubmitting(false);

      const isLaporanHarian = formData.tipeLaporan === 'HARIAN';

      if (!isLaporanHarian) {
        // Hanya laporan kendala / masalah sivitas yang dikirim ke Kordinator & Penanggung Jawab
        const reportPayload: ReportNotificationPayload = {
          id: reportId,
          namaPelapor: formData.namaPelapor,
          noWaPelapor: formData.noWa,
          asrama: finalAsrama,
          kamar: finalKamar,
          kategori: savedKategori,
          jenisKerusakan: savedJenisKerusakan,
          deskripsi: finalDeskripsi,
          fotoUrl: fotoPreview || null,
          tipeLaporan: formData.tipeLaporan,
          tanggalLapor: now,
        };

        const recipientsList = determineReportRecipients(reportPayload, settings);
        setNotificationRecipients(recipientsList);
        setSubmittedReportData(reportPayload);
        setShowDispatchModal(true);
        setShowSuccess(true);

        // Otomatis buka WhatsApp penerima pertama (Kordinator) jika didukung browser
        if (recipientsList.length > 0) {
          setWaLink(recipientsList[0].whatsappUrl);
          try {
            window.open(recipientsList[0].whatsappUrl, '_blank');
          } catch {
            // Popup diblokir browser, pengguna tetap bisa klik di modal
          }
        }
      } else {
        // Laporan harian petugas lapangan: tidak perlu ditampilkan/dikirim ke kordinator/PJ, langsung tercatat di sistem
        setShowDispatchModal(false);
        setSubmittedReportData(null);
        setNotificationRecipients([]);
        setWaLink(null);
        setShowSuccess(true);
        setTimeout(() => {
          setShowSuccess(false);
          navigate('/laporan');
        }, 1800);
      }

      // Reset form
      setFormData({
        asrama: currentUser?.asrama || '',
        manualAsrama: '',
        kamar: currentUser?.kamar || '',
        noWa: currentUser?.noWa || '',
        namaPelapor: currentUser?.name || '',
        kategori: isStaffPetugas ? (currentUser?.role === 'TEKNISI_KANTOR' ? 'LISTRIK' : currentUser?.role as any) : (currentUser?.role === 'UMUM' ? '' : 'RINGAN'),
        manualKategori: '',
        jenisKerusakan: '',
        deskripsi: '',
        shift: '',
        areaPenugasan: '',
        inventaris: '',
        kondisiLingkungan: '',
        logistikHabis: '',
        jenisLayanan: '',
      });
      setFotoPreview(null);
    } catch (error: any) {
      setIsSubmitting(false);
      alert('Gagal mengirim laporan: ' + (error.message || 'Terjadi kesalahan sistem.'));
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 relative">
      {/* Modal Pengiriman Otomatis WhatsApp ke Kordinator & PJ */}
      <NotificationDispatchModal
        isOpen={showDispatchModal}
        onClose={() => setShowDispatchModal(false)}
        report={submittedReportData}
        recipients={notificationRecipients}
        onNavigateToReports={() => {
          setShowDispatchModal(false);
          navigate('/laporan');
        }}
      />

      {/* Toast Notification */}
      {showSuccess && !showDispatchModal && (
        <div className="fixed top-24 right-4 md:right-8 z-50 animate-in slide-in-from-top-5 fade-in duration-300">
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 p-4 rounded-xl shadow-lg flex flex-col max-w-md">
            <div className="flex items-start gap-3">
              <CheckCircle className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold text-emerald-900">Laporan Berhasil Disimpan!</h3>
                <p className="text-sm mt-1">Laporan tersimpan di sistem.</p>
              </div>
              <button onClick={() => { setShowSuccess(false); setWaLink(null); }} className="text-emerald-600 hover:text-emerald-800 transition-colors ml-2">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            {waLink && (
              <div className="mt-4 border-t border-emerald-200 pt-3">
                <p className="text-xs text-emerald-700 mb-2">Penting: Lengkapi proses pelaporan dengan mengirimkan notif WA.</p>
                <a 
                  href={waLink} 
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => { 
                    setTimeout(() => {
                      setShowSuccess(false); 
                      setWaLink(null); 
                      navigate('/laporan');
                    }, 300);
                  }}
                  className="w-full inline-flex justify-center items-center gap-2 bg-emerald-600 text-white px-4 py-2.5 rounded-lg text-sm font-medium hover:bg-emerald-700 transition-colors"
                >
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51a12.8 12.8 0 0 0-.57-.01c-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 0 1-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 0 1-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 0 1 2.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0 0 12.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 0 0 5.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 0 0-3.48-8.413Z"/></svg>
                  Kirim Notifikasi WhatsApp
                </a>
              </div>
            )}
          </div>
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">Input Laporan</h1>
        <p className="text-neutral-500 mt-1">Silakan isi form di bawah ini dengan detail laporan Anda.</p>
      </div>

      {canInputHarian && !isStaffPetugas && (
        <div className="flex p-1 bg-neutral-100 rounded-xl max-w-sm">
          <button
            onClick={() => setFormData(prev => ({ ...prev, tipeLaporan: 'KERUSAKAN', kategori: 'RINGAN' }))}
            className={cn(
              "flex-1 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              formData.tipeLaporan !== 'HARIAN' ? "bg-white text-indigo-600 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
            )}
          >
            LAPORAN MASALAH
          </button>
          <button
            onClick={() => setFormData(prev => ({ ...prev, tipeLaporan: 'HARIAN', kategori: isStaffPetugas ? (currentUser?.role as any) : 'KEAMANAN' }))}
            className={cn(
              "flex-1 px-4 py-2 text-xs font-bold rounded-lg transition-all",
              formData.tipeLaporan === 'HARIAN' ? "bg-white text-indigo-600 shadow-sm" : "text-neutral-500 hover:text-neutral-700"
            )}
          >
            LAPORAN HARIAN
          </button>
        </div>
      )}

      {isStaffPetugas && (
        <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-amber-50 rounded-full border border-amber-200 text-amber-700">
          <div className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
          <span className="text-[10px] font-bold uppercase tracking-wider">Input Laporan Harian Unit {currentUser?.role}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-neutral-200 shadow-sm overflow-hidden">
        <div className="p-6 space-y-6">
          
          {/* Info Pelapor (Editable Name & WA) */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 bg-neutral-50 rounded-xl border border-neutral-100">
            <div>
              <label htmlFor="namaPelapor" className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">Nama Asli Pelapor <span className="text-red-500">*</span></label>
              <input
                type="text"
                id="namaPelapor"
                name="namaPelapor"
                required
                value={formData.namaPelapor}
                onChange={handleChange}
                className={cn(
                  "w-full px-3 py-1.5 text-sm rounded-lg border focus:ring-2 outline-none transition-all bg-white font-medium",
                  formErrors.includes('namaPelapor') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                )}
                placeholder="Masukkan Nama Lengkap..."
              />
              {formErrors.includes('namaPelapor') && <p className="text-xs text-red-500 mt-1">Nama pelapor wajib diisi</p>}
            </div>
            <div>
              <label htmlFor="noWa" className="block text-xs font-medium text-neutral-500 uppercase tracking-wider mb-1">No WhatsApp <span className="text-red-500">*</span></label>
              <input
                type="tel"
                id="noWa"
                name="noWa"
                required
                value={formData.noWa}
                onChange={handleChange}
                className={cn(
                  "w-full px-3 py-1.5 text-sm rounded-lg border focus:ring-2 outline-none transition-all bg-white",
                  formErrors.includes('noWa') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                )}
                placeholder="Contoh: 0812..."
              />
              {formErrors.includes('noWa') && <p className="text-xs text-red-500 mt-1">Nomor WhatsApp wajib diisi</p>}
            </div>
            {/* Removed NIM / ID display as requested */}
          </div>

          {/* Lokasi - Hidden only for daily coordinator/staff reports, always shown for technicians */}
          {!hideLocationInput && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <label htmlFor="asrama" className="block text-sm font-medium text-neutral-700 mb-1">{isUmum ? 'Area' : (isPengelolaOrDosen ? 'Gedung' : 'Asrama / Gedung')} <span className="text-red-500">*</span></label>
                {isCleaningStaff && formData.tipeLaporan === 'HARIAN' ? (
                  <select
                    id="asrama"
                    name="asrama"
                    required
                    value={formData.asrama}
                    onChange={handleChange}
                    className={cn(
                      "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                      formErrors.includes('asrama') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                    )}
                  >
                    <option value="" disabled>Pilih Asrama / Gedung</option>
                    <option value="Abdullah bin Mas'ud">Abdullah bin Mas'ud</option>
                    <option value="Abdullah bin Abbas">Abdullah bin Abbas</option>
                    <option value="Muadz bin Jabal">Muadz bin Jabal</option>
                    <option value="Jabir bin Abdullah">Jabir bin Abdullah</option>
                    <option value="Zaid bin Tsabit">Zaid bin Tsabit</option>
                    <option value="Abu Hurairah">Abu Hurairah</option>
                    <option value="Ibnu Umar">Ibnu Umar</option>
                    <option value="Aisyah">Aisyah</option>
                    <option value="Ummu Salamah">Ummu Salamah</option>
                    <option value="Khadijah">Khadijah</option>
                    <option value="MANUAL">Input Manual</option>
                  </select>
                ) : isPengelolaOrDosen ? (
                  <select
                    id="asrama"
                    name="asrama"
                    required
                    value={formData.asrama}
                    onChange={handleChange}
                    className={cn(
                      "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                      formErrors.includes('asrama') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                    )}
                  >
                    <option value="" disabled>Pilih Gedung</option>
                    <option value="Muadz bin Jabal">Muadz bin Jabal</option>
                    <option value="Abdullah bin Abbas">Abdullah bin Abbas</option>
                    <option value="Jabir bin Abdullah">Jabir bin Abdullah</option>
                    <option value="Abdullah bin Masud">Abdullah bin Masud</option>
                    <option value="Ummu Salamah">Ummu Salamah</option>
                    <option value="MANUAL">Input Manual</option>
                  </select>
                ) : (
                  <select
                    id="asrama"
                    name="asrama"
                    required
                    value={formData.asrama}
                    onChange={handleChange}
                    className={cn(
                      "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                      formErrors.includes('asrama') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                    )}
                  >
                    <option value="" disabled>{isUmum ? 'Pilih Area' : 'Pilih Asrama / Gedung'}</option>
                    {isUmum ? (
                      <>
                        <option value="Tamam Mart Putra">Tamam Mart Putra</option>
                        <option value="Tamam Mart Putri">Tamam Mart Putri</option>
                        <option value="Foodcourt Putra">Foodcourt Putra</option>
                        <option value="Foodcourt Putri">Foodcourt Putri</option>
                        <option value="Dapur STIBA">Dapur STIBA</option>
                        <option value="Koperasi Putra">Koperasi Putra</option>
                        <option value="Koperasi Putri">Koperasi Putri</option>
                        <option value="Taman Corner">Taman Corner</option>
                        <option value="Booth Kontainer Putra">Booth Kontainer Putra</option>
                      </>
                    ) : (
                      <>
                        {ASRAMA_LIST.map(item => (
                          <option key={item.id} value={item.label}>{item.label}</option>
                        ))}
                      </>
                    )}
                    <option value="MANUAL">{isUmum ? 'Lainnya (Input Manual)' : 'Input Manual'}</option>
                  </select>
                )}
                {formErrors.includes('asrama') && (
                  <p className="text-xs text-red-500 mt-1">
                    {isCleaningStaff && formData.tipeLaporan === 'HARIAN' ? "Asrama / Gedung wajib diisi" : "Lokasi wajib dipilih"}
                  </p>
                )}
                
                {formData.asrama === 'MANUAL' && (
                  <div className="animate-in fade-in slide-in-from-top-2 duration-300">
                    <input
                      type="text"
                      name="manualAsrama"
                      required
                      value={formData.manualAsrama}
                      onChange={handleChange}
                      className={cn(
                        "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                        formErrors.includes('manualAsrama') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                      )}
                      placeholder={isUmum ? "Masukkan nama Area manual..." : "Masukkan nama Gedung/Asrama manual..."}
                    />
                    {formErrors.includes('manualAsrama') && <p className="text-xs text-red-500 mt-1">Bagian ini wajib diisi</p>}
                  </div>
                )}
              </div>
              {!isUmum && (
                <div>
                  <label htmlFor="kamar" className="block text-sm font-medium text-neutral-700 mb-1">Lantai / {currentUser?.role === 'MAHASISWA' ? 'Kamar' : 'Ruang'} <span className="text-red-500">*</span></label>
                  <input
                    type="text"
                    id="kamar"
                    name="kamar"
                    required
                    value={formData.kamar}
                    onChange={handleChange}
                    className={cn(
                      "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                      formErrors.includes('kamar') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                    )}
                    placeholder={isPengelolaOrDosen ? "Contoh: Ruang Dosen Lantai 2" : (currentUser?.role === 'MAHASISWA' ? "Contoh: Kamar 101 Lantai 1" : "Contoh: Kamar 12 Lantai 1, WC Lantai 2")}
                  />
                  {formErrors.includes('kamar') && <p className="text-xs text-red-500 mt-1">Lantai / Ruang wajib diisi</p>}
                </div>
              )}
            </div>
          )}

          {/* Kategori & Jenis - Hidden for coordinator daily reports */}
          {!isUmum && !(isCoordinator && formData.tipeLaporan === 'HARIAN') && (!hideKategoriInput || !hideJenisKerusakanInput) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {!hideKategoriInput && (
                <div>
                  <label htmlFor="kategori" className="block text-sm font-medium text-neutral-700 mb-1">Kategori / Unit <span className="text-red-500">*</span></label>
                  <select
                    id="kategori"
                    name="kategori"
                    required
                    value={formData.kategori}
                    onChange={handleChange}
                    className={cn(
                      "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                      formErrors.includes('kategori') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                    )}
                  >
                    {formData.tipeLaporan === 'HARIAN' ? (
                      <>
                        {(currentUser?.role === 'KEAMANAN' || !isStaffPetugas) && <option value="KEAMANAN">Unit Keamanan</option>}
                        {(currentUser?.role === 'KEBERSIHAN' || !isStaffPetugas) && <option value="KEBERSIHAN">Kebersihan (Basic cleaning)</option>}
                        {(currentUser?.role === 'LAYANAN' || !isStaffPetugas) && <option value="LAYANAN">Layanan (Tamu, Pegawai, Dosen, dll)</option>}
                        {(currentUser?.role === 'TEKNISI_KANTOR' || !isStaffPetugas) && (
                          <>
                            <option value="BANGUNAN">Unit Bangunan</option>
                            <option value="LISTRIK">Unit Listrik</option>
                            <option value="PLUMBING">Unit Plumbing</option>
                          </>
                        )}
                      </>
                    ) : (
                      <>
                        <option value="" disabled>Pilih Kategori</option>
                        <optgroup label="🏢 Infrastruktur & Utilitas Gedung">
                          <option value="BANGUNAN">Sektor Bangunan</option>
                          <option value="LISTRIK">Sektor Kelistrikan</option>
                          <option value="PLUMBING">Sektor Plumbing</option>
                          <option value="RINGAN">Kerusakan Ringan</option>
                          <option value="BERAT">Kerusakan Berat</option>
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
                        <option value="MANUAL">Lainnya (Input Manual)</option>
                      </>
                    )}
                  </select>
                  {formErrors.includes('kategori') && <p className="text-xs text-red-500 mt-1">Kategori wajib dipilih</p>}

                  {formData.kategori === 'MANUAL' && (
                    <div className="mt-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                      <input
                        type="text"
                        name="manualKategori"
                        required
                        value={formData.manualKategori}
                        onChange={handleChange}
                        className={cn(
                          "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                          formErrors.includes('manualKategori') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                        )}
                        placeholder="Masukkan Kategori / Unit manual..."
                      />
                      {formErrors.includes('manualKategori') && <p className="text-xs text-red-500 mt-1">Kategori manual wajib diisi</p>}
                    </div>
                  )}
                </div>
              )}
              {!hideJenisKerusakanInput && (
                <div>
                  <label htmlFor="jenisKerusakan" className="block text-sm font-medium text-neutral-700 mb-1">
                    {formData.tipeLaporan === 'HARIAN' && isMaintenanceTech ? 'Jenis kegiatan /patroli (pemeliharaan)' : 
                     formData.tipeLaporan === 'HARIAN' && isRepairTech ? 'Jenis kegiatan /patroli (Perbaikan)' :
                     formData.tipeLaporan === 'HARIAN' ? 'Jenis Kegiatan / Patroli' : 
                     formData.kategori === 'KEAMANAN' ? 'Jenis Laporan / Masalah' : 
                     formData.kategori === 'KEBERSIHAN' ? 'Jenis Laporan / Masalah' :
                     formData.kategori === 'LAYANAN' ? 'Jenis Laporan / Masalah' :
                     'Jenis Kerusakan'} <span className="text-red-500">*</span>
                  </label>
                  {formData.tipeLaporan === 'INCIDENT' && formData.kategori === 'LAYANAN' ? (
                    <select
                      id="jenisKerusakan"
                      name="jenisKerusakan"
                      value={formData.jenisKerusakan}
                      onChange={handleChange}
                      className={cn(
                        "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                        formErrors.includes('jenisKerusakan') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                      )}
                    >
                      <option value="">Pilih Jenis Laporan / Masalah</option>
                      <option value="Layanan Tamu Khusus">Layanan Tamu Khusus</option>
                      <option value="Permintaan ATK">Permintaan ATK</option>
                      <option value="Persiapan Konsumsi">Persiapan Konsumsi</option>
                      <option value="Persiapan Ruangan">Persiapan Ruangan</option>
                      <option value="Lainnya">Lainnya</option>
                    </select>
                  ) : (
                    <input
                      type="text"
                      id="jenisKerusakan"
                      name="jenisKerusakan"
                      required
                      value={formData.jenisKerusakan}
                      onChange={handleChange}
                      className={cn(
                        "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                        formErrors.includes('jenisKerusakan') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                      )}
                      placeholder={
                        formData.tipeLaporan === 'HARIAN' ? "Contoh: Patroli Malam, Pembersihan Taman" :
                        formData.kategori === 'KEAMANAN' ? "Contoh: Helm Hilang, Orang Mencurigakan" :
                        formData.kategori === 'KEBERSIHAN' ? "Contoh: Sampah Meluap, WC Bau" :
                        formData.kategori === 'LAYANAN' ? "Contoh: Konsumsi Belum Datang, Laundry Belum Selesai" :
                        "Contoh: Lampu Putus, Keran Bocor"
                      }
                    />
                  )}
                  {formErrors.includes('jenisKerusakan') && <p className="text-xs text-red-500 mt-1">Bagian ini wajib diisi</p>}
                </div>
              )}
            </div>
          )}

          {/* Auto-routing information info block */}
          {(() => {
            if (!isUmum && isMahasiswa && formData.kategori === 'RINGAN') {
              const matchedAsrama = ASRAMA_LIST.find(item => item.label === formData.asrama);
              if (matchedAsrama) {
                const targetPjName = (settings as any)[`asramaPjName_${matchedAsrama.id}`] || matchedAsrama.defaultName;
                const targetPjWa = (settings as any)[`asramaPjWa_${matchedAsrama.id}`] || matchedAsrama.defaultWa;
                if (targetPjWa) {
                  return (
                    <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/70 text-indigo-900 flex items-start gap-4 animate-in fade-in slide-in-from-top-2 duration-300">
                      <AlertCircle className="w-5 h-5 text-indigo-600 flex-shrink-0 mt-0.5" />
                      <div className="flex-1 text-xs">
                        <p className="font-bold text-sm text-indigo-950 mb-0.5">Rujukan Otomatis Petugas Asrama</p>
                        <p className="opacity-90 leading-relaxed">
                          Karena Anda memilih asrama <strong className="font-bold">{formData.asrama}</strong> dengan kategori <strong className="font-bold">Kerusakan Ringan</strong>, laporan ini otomatis akan dirujuk langsung ke penanggung jawab asrama tersebut:
                        </p>
                        <div className="mt-2.5 grid grid-cols-2 gap-3 bg-white/80 p-2.5 rounded-lg border border-indigo-100/50 max-w-md">
                          <div>
                            <span className="block text-[10px] text-indigo-600 font-bold uppercase tracking-wider">Nama Petugas</span>
                            <span className="text-xs font-semibold text-neutral-800">{targetPjName || '(Belum diatur)'}</span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-indigo-600 font-bold uppercase tracking-wider">No. WA Petugas</span>
                            <span className="text-xs font-mono font-semibold text-neutral-800">{targetPjWa || '(Belum diatur)'}</span>
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                }
              }
            }
            return null;
          })()}

          {isUmum && (
            <div className="grid grid-cols-1 gap-6">
              <div>
                <label htmlFor="kategori" className="block text-sm font-medium text-neutral-700 mb-1">
                  Kategori <span className="text-red-500">*</span>
                </label>
                <select
                  id="kategori"
                  name="kategori"
                  required
                  value={formData.kategori}
                  onChange={handleChange}
                  className={cn(
                    "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all bg-white",
                    formErrors.includes('kategori') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                  )}
                >
                  <option value="" disabled>Pilih Kategori</option>
                  <optgroup label="🏢 Infrastruktur & Utilitas Gedung">
                    <option value="BANGUNAN">Sektor Bangunan</option>
                    <option value="LISTRIK">Listrik (Lampu, Saklar, Kabel)</option>
                    <option value="PLUMBING">Plambing (Keran Air)</option>
                    <option value="RINGAN">Kerusakan Ringan</option>
                    <option value="BERAT">Kerusakan Berat</option>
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
                  <option value="MANUAL">Lainnya (Input Manual)</option>
                </select>
                {formErrors.includes('kategori') && <p className="text-xs text-red-500 mt-1">Kategori wajib dipilih</p>}

                {formData.kategori === 'MANUAL' && (
                  <div className="mt-2.5 animate-in fade-in slide-in-from-top-2 duration-300">
                    <input
                      type="text"
                      name="manualKategori"
                      required
                      value={formData.manualKategori}
                      onChange={handleChange}
                      className={cn(
                        "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                        formErrors.includes('manualKategori') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                      )}
                      placeholder="Masukkan Kategori / Unit manual..."
                    />
                    {formErrors.includes('manualKategori') && <p className="text-xs text-red-500 mt-1">Kategori manual wajib diisi</p>}
                  </div>
                )}
              </div>

              <div>
                <label htmlFor="jenisKerusakan" className="block text-sm font-medium text-neutral-700 mb-1">
                  Jenis Kerusakan <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  id="jenisKerusakan"
                  name="jenisKerusakan"
                  required
                  value={formData.jenisKerusakan}
                  onChange={handleChange}
                  className={cn(
                    "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all",
                    formErrors.includes('jenisKerusakan') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                  )}
                  placeholder="Jelaskan jenis laporan atau masalah Anda..."
                />
                {formErrors.includes('jenisKerusakan') && <p className="text-xs text-red-500 mt-1">Bagian ini wajib diisi</p>}
              </div>
            </div>
          )}

          {/* Additional Fields for Daily Reports */}
          {formData.tipeLaporan === 'HARIAN' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-4 bg-neutral-50 rounded-xl border border-neutral-200 animate-in fade-in duration-300">
              {(formData.kategori === 'KEAMANAN' || isTeknisi) && !isCoordinator && (
                <>
                  <div>
                    <label htmlFor="shift" className="block text-xs font-bold text-neutral-500 uppercase mb-1">
                      {isRepairTech ? 'Jam Laporan' : 'Shift'}
                    </label>
                    {isRepairTech ? (
                      <input
                        type="time"
                        id="shift"
                        name="shift"
                        value={formData.shift}
                        onChange={handleChange}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
                      />
                    ) : (
                      <select
                        id="shift"
                        name="shift"
                        value={formData.shift}
                        onChange={handleChange}
                        className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
                      >
                        <option value="">Pilih Shift</option>
                        <option value="Pagi">Pagi</option>
                        <option value="Sore">Sore</option>
                        <option value="Malam">Malam</option>
                      </select>
                    )}
                  </div>
                  <div>
                    <label htmlFor="areaPenugasan" className="block text-xs font-bold text-neutral-500 uppercase mb-1">
                      {isRepairTech ? 'Lokasi / Tempat Kerusakan' : (isCleaningStaff || isSecurityStaff) ? 'Area / Ruangan' : 'Area Penugasan'}
                    </label>
                    <input
                      type="text"
                      id="areaPenugasan"
                      name="areaPenugasan"
                      value={formData.areaPenugasan}
                      onChange={handleChange}
                      className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                      placeholder={isRepairTech ? "Ruang Kelas, WC, dsb" : (isCleaningStaff || isSecurityStaff) ? "Semua Area, Pos 1, dsb" : (isTeknisi ? "Gedung Kantor, Ruang Panel, dsb" : "Gedung A, Gate 1, dsb")}
                    />
                  </div>
                  {formData.kategori === 'KEAMANAN' && (
                    <>
                      <div>
                        <label htmlFor="inventaris" className="block text-xs font-bold text-neutral-500 uppercase mb-1">Inventaris</label>
                        <input
                          type="text"
                          id="inventaris"
                          name="inventaris"
                          value={formData.inventaris}
                          onChange={handleChange}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          placeholder="Kelengkapan alat tugas"
                        />
                      </div>
                      <div>
                        <label htmlFor="kondisiLingkungan" className="block text-xs font-bold text-neutral-500 uppercase mb-1">Kondisi Lingkungan</label>
                        <input
                          type="text"
                          id="kondisiLingkungan"
                          name="kondisiLingkungan"
                          value={formData.kondisiLingkungan}
                          onChange={handleChange}
                          className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                          placeholder="Aman, Hujan, dsb"
                        />
                      </div>
                    </>
                  )}
                </>
              )}

              {formData.kategori === 'KEBERSIHAN' && !isCoordinator && (
                <div className="md:col-span-2">
                  <label htmlFor="logistikHabis" className="block text-xs font-bold text-neutral-500 uppercase mb-1">Logistik yang Habis</label>
                  <input
                    type="text"
                    id="logistikHabis"
                    name="logistikHabis"
                    value={formData.logistikHabis}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
                    placeholder="Contoh: Sabun Pel, Tissue, Kantong Sampah"
                  />
                </div>
              )}

              {formData.kategori === 'LAYANAN' && !isCoordinator && (
                <div className="md:col-span-2">
                  <label htmlFor="jenisLayanan" className="block text-xs font-bold text-neutral-500 uppercase mb-1">Jenis Layanan</label>
                  <select
                    id="jenisLayanan"
                    name="jenisLayanan"
                    value={formData.jenisLayanan}
                    onChange={handleChange}
                    className="w-full px-3 py-2 text-sm rounded-lg border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
                  >
                    <option value="">Pilih Jenis Layanan</option>
                    <option value="TAMU">Layanan Tamu</option>
                    <option value="PEGAWAI">Layanan Pegawai / Dosen</option>
                    <option value="MAHASISWA">Layanan Mahasiswa</option>
                    <option value="UMUM">Layanan Umum</option>
                  </select>
                </div>
              )}

              {isCoordinator && (
                <div className="md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-200">
                    <CheckCircle className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-bold text-neutral-800">Checklist Harian Koordinator</h3>
                  </div>
 
                  <div className="space-y-4">
                    {/* Selector Sektor Koordinator */}
                    <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                      <span className="block text-xs font-bold text-neutral-600 uppercase mb-2 tracking-wider">
                        Pilih Sektor Laporan Koordinator:
                      </span>
                      <div className="grid grid-cols-2 gap-2">
                        {[
                          { id: "Laporan Harian", title: `Laporan Utama (${currentUser?.role?.replace('_', ' ') || 'Koordinator'})`, emoji: "📋" },
                          { id: "TUGAS TAMBAHAN SELURUH KOORDINATOR", title: "Tugas Tambahan Bersama", emoji: "🤝" }
                        ].map((sec) => {
                          const isActive = !!activeCoordinatorSectors[sec.id];
                          return (
                            <button
                              key={sec.id}
                              type="button"
                              onClick={() => {
                                setActiveCoordinatorSectors(prev => ({
                                  ...prev,
                                  [sec.id]: !prev[sec.id]
                                }));
                              }}
                              className={cn(
                                "flex flex-col items-center justify-center p-3 rounded-lg border text-center transition-all cursor-pointer select-none",
                                isActive
                                  ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                                  : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100 hover:border-neutral-300"
                              )}
                            >
                              <span className="text-xl mb-1">{sec.emoji}</span>
                              <span className="text-[11px] font-bold leading-tight">{sec.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    </div>
 
                    {/* Role Specific Schema (Laporan Utama) */}
                    {activeCoordinatorSectors["Laporan Harian"] && (COORDINATOR_ROLE_SCHEMA[currentUser?.role as keyof typeof COORDINATOR_ROLE_SCHEMA] || []).map((section: any, sIdx: number) => (
                      <div key={sIdx} className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="flex items-center justify-between bg-indigo-50 px-3 py-2 border-b border-indigo-100 flex-wrap gap-2">
                          <span className="text-xs font-bold text-indigo-800 uppercase tracking-tight">{section.title}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => selectAllItems([...section.items, ...(customChecklistItems[section.title] || [])], 'coordinator')}
                              className="text-[10px] font-bold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={() => deselectAllItems([...section.items, ...(customChecklistItems[section.title] || [])])}
                              className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✕ Reset
                            </button>
                            <span className="text-[10px] text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full font-semibold">Aktif</span>
                          </div>
                        </div>
                        
                        <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                          <table className="w-full text-left text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-neutral-100 border-b border-neutral-200">
                                <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                <th className="p-2 border border-neutral-200">Item Pemeriksaan</th>
                                <th className="p-2 border border-neutral-200 w-28">Status</th>
                                <th className="p-2 border border-neutral-200">Keterangan</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[...section.items, ...(customChecklistItems[section.title] || [])].map((item: string, iIdx: number) => (
                                <tr key={item} className="hover:bg-neutral-50 transition-colors">
                                  <td className="p-2 border border-neutral-200 text-center">
                                    <input 
                                      type="checkbox" 
                                      checked={techChecklist[item]?.checked === 'true'} 
                                      onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                      className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                    />
                                  </td>
                                  <td className="p-2 border border-neutral-200 font-medium">
                                    <div className="flex items-center justify-between">
                                      <span>{item}</span>
                                      {customChecklistItems[section.title]?.includes(item) && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setCustomChecklistItems(prev => ({
                                              ...prev,
                                              [section.title]: prev[section.title].filter(i => i !== item)
                                            }));
                                            setTechChecklist(prev => {
                                              const copy = { ...prev };
                                              delete copy[item];
                                              return copy;
                                            });
                                          }}
                                          className="text-[10px] text-red-500 hover:text-red-700 ml-2 font-bold cursor-pointer"
                                          title="Hapus"
                                        >
                                          ✕ Hapus
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-2 border border-neutral-200 text-center">
                                    <select 
                                      value={techChecklist[item]?.kondisi || '✓'} 
                                      onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                      className="w-full p-1 rounded border border-neutral-200 bg-white"
                                    >
                                      <option value="✓">✓</option>
                                      <option value="✕">✕</option>
                                    </select>
                                  </td>
                                  <td className="p-2 border border-neutral-200">
                                    <input 
                                      type="text" 
                                      value={techChecklist[item]?.keterangan || ''} 
                                      onChange={(e) => handleTechChecklistChange(item, 'keterangan', e.target.value)}
                                      className="w-full p-1 rounded border border-neutral-200 bg-white"
                                      placeholder="-"
                                    />
                                  </td>
                                </tr>
                              ))}
                              {/* Row for adding custom item */}
                              <tr className="bg-white hover:bg-neutral-50/50 transition-colors">
                                <td colSpan={4} className="p-2 border border-neutral-200">
                                  <div className="flex gap-2 items-center justify-between">
                                    <input
                                      type="text"
                                      value={newCustomItemName[section.title] || ''}
                                      onChange={(e) => setNewCustomItemName(prev => ({ ...prev, [section.title]: e.target.value }))}
                                      placeholder={`Tambah pekerjaan luar checklist di Laporan Harian...`}
                                      className="flex-1 p-1 text-[11px] rounded border border-neutral-300 bg-white placeholder-neutral-400"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddCustomItem(section.title)}
                                      className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] rounded transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      + Tambah Input Manual
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    ))}
 
                    {/* Shared Tasks (Tugas Tambahan) */}
                    {activeCoordinatorSectors["TUGAS TAMBAHAN SELURUH KOORDINATOR"] && (
                      <div className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden shadow-sm">
                        <div className="flex items-center justify-between bg-indigo-50 px-3 py-2 border-b border-indigo-100 flex-wrap gap-2">
                          <span className="text-xs font-bold text-indigo-800 uppercase tracking-tight">{COORDINATOR_SHARED_TASKS.title}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => selectAllItems([...COORDINATOR_SHARED_TASKS.items, ...(customChecklistItems[COORDINATOR_SHARED_TASKS.title] || [])], 'coordinator')}
                              className="text-[10px] font-bold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={() => deselectAllItems([...COORDINATOR_SHARED_TASKS.items, ...(customChecklistItems[COORDINATOR_SHARED_TASKS.title] || [])])}
                              className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✕ Reset
                            </button>
                            <span className="text-[10px] text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full font-semibold">Aktif</span>
                          </div>
                        </div>
                        
                        <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                          <table className="w-full text-left text-[11px] border-collapse">
                            <thead>
                              <tr className="bg-neutral-100 border-b border-neutral-200">
                                <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                <th className="p-2 border border-neutral-200">Tugas Tambahan</th>
                                <th className="p-2 border border-neutral-200 w-28">Status</th>
                                <th className="p-2 border border-neutral-200">Keterangan</th>
                              </tr>
                            </thead>
                            <tbody>
                              {[...COORDINATOR_SHARED_TASKS.items, ...(customChecklistItems[COORDINATOR_SHARED_TASKS.title] || [])].map((item: string, iIdx: number) => (
                                <tr key={item} className="hover:bg-neutral-50 transition-colors">
                                  <td className="p-2 border border-neutral-200 text-center">
                                    <input 
                                      type="checkbox" 
                                      checked={techChecklist[item]?.checked === 'true'} 
                                      onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                      className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                    />
                                  </td>
                                  <td className="p-2 border border-neutral-200 font-medium">
                                    <div className="flex items-center justify-between">
                                      <span>{item}</span>
                                      {customChecklistItems[COORDINATOR_SHARED_TASKS.title]?.includes(item) && (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setCustomChecklistItems(prev => ({
                                              ...prev,
                                              [COORDINATOR_SHARED_TASKS.title]: prev[COORDINATOR_SHARED_TASKS.title].filter(i => i !== item)
                                            }));
                                            setTechChecklist(prev => {
                                              const copy = { ...prev };
                                              delete copy[item];
                                              return copy;
                                            });
                                          }}
                                          className="text-[10px] text-red-500 hover:text-red-700 ml-2 font-bold cursor-pointer"
                                          title="Hapus"
                                        >
                                          ✕ Hapus
                                        </button>
                                      )}
                                    </div>
                                  </td>
                                  <td className="p-2 border border-neutral-200 text-center">
                                    <select 
                                      value={techChecklist[item]?.kondisi || '✓'} 
                                      onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                      className="w-full p-1 rounded border border-neutral-200 bg-white"
                                    >
                                      <option value="✓">✓</option>
                                      <option value="✕">✕</option>
                                    </select>
                                  </td>
                                  <td className="p-2 border border-neutral-200">
                                    <input 
                                      type="text" 
                                      value={techChecklist[item]?.keterangan || ''} 
                                      onChange={(e) => handleTechChecklistChange(item, 'keterangan', e.target.value)}
                                      className="w-full p-1 rounded border border-neutral-200 bg-white"
                                      placeholder="-"
                                    />
                                  </td>
                                </tr>
                              ))}
                              {/* Row for adding custom item */}
                              <tr className="bg-white hover:bg-neutral-50/50 transition-colors">
                                <td colSpan={4} className="p-2 border border-neutral-200">
                                  <div className="flex gap-2 items-center justify-between">
                                    <input
                                      type="text"
                                      value={newCustomItemName[COORDINATOR_SHARED_TASKS.title] || ''}
                                      onChange={(e) => setNewCustomItemName(prev => ({ ...prev, [COORDINATOR_SHARED_TASKS.title]: e.target.value }))}
                                      placeholder={`Tambah tugas tambahan luar checklist...`}
                                      className="flex-1 p-1 text-[11px] rounded border border-neutral-300 bg-white placeholder-neutral-400"
                                    />
                                    <button
                                      type="button"
                                      onClick={() => handleAddCustomItem(COORDINATOR_SHARED_TASKS.title)}
                                      className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] rounded transition-colors whitespace-nowrap cursor-pointer"
                                    >
                                      + Tambah Input Manual
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
 
                    {!activeCoordinatorSectors["Laporan Harian"] && !activeCoordinatorSectors["TUGAS TAMBAHAN SELURUH KOORDINATOR"] && (
                      <div className="p-8 border border-dashed border-neutral-200 rounded-xl text-center bg-white">
                        <span className="text-xl block mb-2">💡</span>
                        <p className="text-xs text-neutral-500 font-medium">
                          Belum ada sektor laporan yang dipilih. Klik salah satu sektor di atas untuk memunculkan checklist pekerjaan koordinator.
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {isCleaningStaff && !isCoordinator && (
                <div className="md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-200">
                    <CheckCircle className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-bold text-neutral-800">Checklist Harian Kebersihan</h3>
                  </div>

                  <div className="space-y-4">
                    {CLEANING_SCHEMA.map((section, sIdx) => (
                      <div key={sIdx} className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden">
                        <div 
                          onClick={() => toggleSection(section.title)}
                          className="flex items-center justify-between w-full text-[11px] font-bold text-indigo-700 bg-indigo-50 px-3 py-2.5 hover:bg-indigo-100 transition-colors uppercase tracking-tight flex-wrap gap-2 cursor-pointer"
                        >
                          <span>{section.title}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectAllItems(section.items, 'cleaning');
                              }}
                              className="text-[9px] font-bold text-green-700 bg-green-100 hover:bg-green-200 border border-green-300 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deselectAllItems(section.items);
                              }}
                              className="text-[9px] font-bold text-red-700 bg-red-100 hover:bg-red-200 border border-red-300 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✕ Reset
                            </button>
                            {expandedSections[section.title] ? <ChevronUp className="w-4 h-4 text-indigo-600" /> : <ChevronDown className="w-4 h-4 text-indigo-600" />}
                          </div>
                        </div>
                        
                        {expandedSections[section.title] && (
                          <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                            <table className="w-full text-left text-[11px] border-collapse">
                              <thead>
                                <tr className="bg-neutral-100 border-b border-neutral-200">
                                  <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                  <th className="p-2 border border-neutral-200">Item Pemeriksaan</th>
                                  <th className="p-2 border border-neutral-200 w-24">Ya / Tidak</th>
                                  <th className="p-2 border border-neutral-200">Keterangan</th>
                                </tr>
                              </thead>
                              <tbody>
                                {section.items.map((item, iIdx) => (
                                  <tr key={iIdx} className="hover:bg-neutral-50 transition-colors">
                                    <td className="p-2 border border-neutral-200 text-center">
                                      <input 
                                        type="checkbox" 
                                        checked={techChecklist[item]?.checked === 'true'} 
                                        onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                        className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                      />
                                    </td>
                                    <td className="p-2 border border-neutral-200 font-medium">{item}</td>
                                    <td className="p-2 border border-neutral-200 text-center">
                                      <select 
                                        value={techChecklist[item]?.kondisi || 'Ya'} 
                                        onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                        className="w-full p-1 rounded border border-neutral-200 bg-white"
                                      >
                                        <option value="Ya">Ya</option>
                                        <option value="Tidak">Tidak</option>
                                      </select>
                                    </td>
                                    <td className="p-2 border border-neutral-200">
                                      <input 
                                        type="text" 
                                        value={techChecklist[item]?.keterangan || ''} 
                                        onChange={(e) => handleTechChecklistChange(item, 'keterangan', e.target.value)}
                                        className="w-full p-1 rounded border border-neutral-200 bg-white"
                                        placeholder="-"
                                      />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isSecurityStaff && !isCoordinator && (
                <div className="md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-200">
                    <CheckCircle className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-bold text-neutral-800">Checklist Harian Keamanan</h3>
                  </div>

                  <div className="space-y-4">
                    {SECURITY_SCHEMA.map((section, sIdx) => (
                      <div key={sIdx} className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden">
                        <div 
                          onClick={() => toggleSection(section.title)}
                          className="flex items-center justify-between w-full text-[11px] font-bold text-indigo-700 bg-indigo-50 px-3 py-2.5 hover:bg-indigo-100 transition-colors uppercase tracking-tight flex-wrap gap-2 cursor-pointer"
                        >
                          <span>{section.title}</span>
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                selectAllItems(section.items, section.type);
                              }}
                              className="text-[9px] font-bold text-green-700 bg-green-100 hover:bg-green-200 border border-green-300 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                deselectAllItems(section.items);
                              }}
                              className="text-[9px] font-bold text-red-700 bg-red-100 hover:bg-red-200 border border-red-300 px-2 py-0.5 rounded cursor-pointer transition-colors"
                            >
                              ✕ Reset
                            </button>
                            {expandedSections[section.title] ? <ChevronUp className="w-4 h-4 text-indigo-600" /> : <ChevronDown className="w-4 h-4 text-indigo-600" />}
                          </div>
                        </div>
                        
                        {expandedSections[section.title] && (
                          <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                            <table className="w-full text-left text-[11px] border-collapse">
                              <thead>
                                <tr className="bg-neutral-100 border-b border-neutral-200">
                                  <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                  <th className="p-2 border border-neutral-200">
                                    {section.type === 'patrol' ? 'Waktu Patroli' : 'Item Pemeriksaan'}
                                  </th>
                                  <th className="p-2 border border-neutral-200 w-24">
                                    {section.type === 'supervision' ? 'Aman / Tidak' : 
                                     section.type === 'patrol' ? 'Area Patroli' : 'Ya / Tidak'}
                                  </th>
                                  <th className="p-2 border border-neutral-200">
                                    {section.type === 'patrol' ? 'Paraf' : 'Keterangan'}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {section.items.map((item, iIdx) => (
                                  <tr key={iIdx} className="hover:bg-neutral-50 transition-colors">
                                    <td className="p-2 border border-neutral-200 text-center">
                                      <input 
                                        type="checkbox" 
                                        checked={techChecklist[item]?.checked === 'true'} 
                                        onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                        className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                      />
                                    </td>
                                    <td className="p-2 border border-neutral-200 font-medium">{item}</td>
                                    <td className="p-2 border border-neutral-200">
                                      {section.type === 'patrol' ? (
                                        <input 
                                          type="text"
                                          value={techChecklist[item]?.tindakan || ''}
                                          onChange={(e) => handleTechChecklistChange(item, 'tindakan', e.target.value)}
                                          className="w-full p-1 rounded border border-neutral-200 bg-white"
                                          placeholder="Area..."
                                        />
                                      ) : (
                                        <select 
                                          value={techChecklist[item]?.kondisi || (section.type === 'supervision' ? 'Aman' : 'Ya')} 
                                          onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                          className="w-full p-1 rounded border border-neutral-200 bg-white"
                                        >
                                          {section.type === 'supervision' ? (
                                            <>
                                              <option value="Aman">Aman</option>
                                              <option value="Tidak">Tidak</option>
                                            </>
                                          ) : (
                                            <>
                                              <option value="Ya">Ya</option>
                                              <option value="Tidak">Tidak</option>
                                            </>
                                          )}
                                        </select>
                                      )}
                                    </td>
                                    <td className="p-2 border border-neutral-200">
                                      <input 
                                        type="text" 
                                        value={techChecklist[item]?.keterangan || (section.type === 'patrol' ? '✓' : '')} 
                                        onChange={(e) => handleTechChecklistChange(item, 'keterangan', e.target.value)}
                                        className="w-full p-1 rounded border border-neutral-200 bg-white"
                                        placeholder="-"
                                      />
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {isTeknisi && !isCoordinator && (
                <div className="md:col-span-2 space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-200">
                    <CheckCircle className="w-4 h-4 text-indigo-600" />
                    <h3 className="text-sm font-bold text-neutral-800">
                      {isRepairTech ? 'Checklist Perbaikan' : 'Checklist Harian (Pemeliharaan)'}
                    </h3>
                  </div>
                  
                  <div className="space-y-4">
                    {isRepairTech ? (
                      <div className="space-y-4">
                        {/* Selector Sektor Perbaikan */}
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                          <span className="block text-xs font-bold text-neutral-600 uppercase mb-2 tracking-wider">
                            Pilih Sektor Laporan Perbaikan (Klik untuk Membuka Ceklis):
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {REPAIR_SECTORS.map((sec) => {
                              const isActive = !!activeRepairSectors[sec.id];
                              return (
                                <button
                                  key={sec.id}
                                  type="button"
                                  onClick={() => {
                                    setActiveRepairSectors(prev => {
                                      const updated = { ...prev, [sec.id]: !prev[sec.id] };
                                      const activeList = Object.keys(updated).filter(k => updated[k]);
                                      if (activeList.length > 0) {
                                        const combinedSectors = activeList.join(", ");
                                        setFormData(f => ({
                                          ...f,
                                          jenisKerusakan: `Perbaikan ${combinedSectors}`
                                        }));
                                      } else {
                                        setFormData(f => ({ ...f, jenisKerusakan: "" }));
                                      }
                                      return updated;
                                    });
                                  }}
                                  className={cn(
                                    "flex flex-col items-center justify-center p-2.5 rounded-lg border text-center transition-all cursor-pointer select-none",
                                    isActive
                                      ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100 hover:border-neutral-300"
                                  )}
                                >
                                  <span className="text-lg mb-1">{sec.emoji}</span>
                                  <span className="text-[10px] font-bold leading-tight line-clamp-2">{sec.title}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-2 mt-2.5 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const allActive: Record<string, boolean> = {};
                                REPAIR_SECTORS.forEach(sec => {
                                  allActive[sec.id] = true;
                                });
                                setActiveRepairSectors(allActive);
                                setFormData(f => ({ ...f, jenisKerusakan: "Perbaikan Lengkap (Semua Sektor)" }));
                              }}
                              className="px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors cursor-pointer"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveRepairSectors({});
                                setFormData(f => ({ ...f, jenisKerusakan: "" }));
                              }}
                              className="px-2 py-1 text-[10px] font-semibold text-neutral-700 bg-white hover:bg-neutral-50 rounded border border-neutral-200 transition-colors cursor-pointer"
                            >
                              ✕ Kosongkan Pilihan
                            </button>
                          </div>
                        </div>

                        {/* Active Repair Checklists */}
                        {REPAIR_SCHEMA.map((section, sIdx) => {
                          const isSectionActive = () => {
                            if (section.sections) {
                              return section.sections.some(s => activeRepairSectors[s.label]);
                            }
                            return !!activeRepairSectors[section.title];
                          };

                          if (!isSectionActive()) return null;

                          return (
                            <div key={sIdx} className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden shadow-sm">
                              <div className="flex items-center justify-between bg-indigo-50 px-3 py-2 border-b border-indigo-100 flex-wrap gap-2">
                                <span className="text-xs font-bold text-indigo-800 uppercase tracking-tight">{section.title}</span>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const itemsToSelect = section.sections 
                                        ? section.sections.filter(s => activeRepairSectors[s.label]).flatMap(s => [...s.items, ...(customChecklistItems[s.label] || [])])
                                        : [...(section.items || []), ...(customChecklistItems[section.title] || [])];
                                      selectAllItems(itemsToSelect, section.type);
                                    }}
                                    className="text-[10px] font-bold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                  >
                                    ✓ Pilih Semua
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const itemsToDeselect = section.sections 
                                        ? section.sections.filter(s => activeRepairSectors[s.label]).flatMap(s => [...s.items, ...(customChecklistItems[s.label] || [])])
                                        : [...(section.items || []), ...(customChecklistItems[section.title] || [])];
                                      deselectAllItems(itemsToDeselect);
                                    }}
                                    className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                  >
                                    ✕ Reset
                                  </button>
                                  <span className="text-[10px] text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full font-semibold">Aktif</span>
                                </div>
                              </div>
                              
                              <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                                <table className="w-full text-left text-[11px] border-collapse">
                                  <thead>
                                    <tr className="bg-neutral-100 border-b border-neutral-200">
                                      <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                      <th className="p-2 border border-neutral-200">Item</th>
                                      {section.type === 'material' ? (
                                        <>
                                          <th className="p-2 border border-neutral-200 w-24">Material</th>
                                          <th className="p-2 border border-neutral-200 w-24">Jumlah</th>
                                        </>
                                      ) : (
                                        <>
                                          <th className="p-2 border border-neutral-200 w-24">Kondisi/Hasil</th>
                                          <th className="p-2 border border-neutral-200">Tindakan</th>
                                          <th className="p-2 border border-neutral-200 w-20">Status</th>
                                        </>
                                      )}
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {section.sections ? section.sections.filter(s => activeRepairSectors[s.label]).map(subSection => (
                                      <React.Fragment key={subSection.label}>
                                        <tr className="bg-neutral-50 text-[10px] text-neutral-500 font-bold uppercase tracking-wider">
                                          <td colSpan={section.type === 'material' ? 4 : 5} className="p-1 px-2 border border-neutral-200">{subSection.label}</td>
                                        </tr>
                                        {[...subSection.items, ...(customChecklistItems[subSection.label] || [])].map(item => (
                                          <tr key={item} className="hover:bg-neutral-50 transition-colors">
                                            <td className="p-2 border border-neutral-200 text-center">
                                              <input 
                                                type="checkbox" 
                                                checked={techChecklist[item]?.checked === 'true'} 
                                                onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                                className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                              />
                                            </td>
                                            <td className="p-2 border border-neutral-200 font-medium">
                                              <div className="flex items-center justify-between">
                                                <span>{item}</span>
                                                {customChecklistItems[subSection.label]?.includes(item) && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setCustomChecklistItems(prev => ({
                                                        ...prev,
                                                        [subSection.label]: prev[subSection.label].filter(i => i !== item)
                                                      }));
                                                      setTechChecklist(prev => {
                                                        const copy = { ...prev };
                                                        delete copy[item];
                                                        return copy;
                                                      });
                                                    }}
                                                    className="text-[10px] text-red-500 hover:text-red-700 ml-2 font-bold cursor-pointer"
                                                    title="Hapus"
                                                  >
                                                    ✕ Hapus
                                                  </button>
                                                )}
                                              </div>
                                            </td>
                                            <td className="p-2 border border-neutral-200">
                                              <select 
                                                value={techChecklist[item]?.kondisi || 'Baik'} 
                                                onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                                className="w-full p-1 rounded border border-neutral-200 bg-white"
                                              >
                                                <option value="Baik">Baik</option>
                                                <option value="Rusak">Rusak</option>
                                                <option value="Bocor">Bocor</option>
                                                <option value="Mati">Mati</option>
                                              </select>
                                            </td>
                                            <td className="p-2 border border-neutral-200">
                                              <input 
                                                type="text" 
                                                value={techChecklist[item]?.tindakan || '-'} 
                                                onChange={(e) => handleTechChecklistChange(item, 'tindakan', e.target.value)}
                                                className="w-full p-1 rounded border border-neutral-200 bg-white"
                                              />
                                            </td>
                                            <td className="p-2 border border-neutral-200">
                                              <select 
                                                value={techChecklist[item]?.status || 'Selesai'} 
                                                onChange={(e) => handleTechChecklistChange(item, 'status', e.target.value)}
                                                className="w-full p-1 rounded border border-neutral-200 bg-white"
                                              >
                                                <option value="Selesai">Selesai</option>
                                                <option value="Proses">Proses</option>
                                              </select>
                                            </td>
                                          </tr>
                                        ))}
                                        <tr className="bg-white hover:bg-neutral-50/50 transition-colors">
                                          <td colSpan={section.type === 'material' ? 4 : 5} className="p-2 border border-neutral-200">
                                            <div className="flex gap-2 items-center justify-between">
                                              <input
                                                type="text"
                                                value={newCustomItemName[subSection.label] || ''}
                                                onChange={(e) => setNewCustomItemName(prev => ({ ...prev, [subSection.label]: e.target.value }))}
                                                placeholder={`Tambah item manual di ${subSection.label}...`}
                                                className="flex-1 p-1 text-[11px] rounded border border-neutral-300 bg-white"
                                              />
                                              <button
                                                type="button"
                                                onClick={() => handleAddCustomItem(subSection.label)}
                                                className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] rounded transition-colors whitespace-nowrap cursor-pointer"
                                              >
                                                + Tambah Pekerjaan
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      </React.Fragment>
                                    )) : (
                                      <>
                                        {[...(section.items || []), ...(customChecklistItems[section.title] || [])].map(item => (
                                          <tr key={item} className="hover:bg-neutral-50 transition-colors">
                                            <td className="p-2 border border-neutral-200 text-center">
                                              <input 
                                                type="checkbox" 
                                                checked={techChecklist[item]?.checked === 'true'} 
                                                onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                                className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                              />
                                            </td>
                                            <td className="p-2 border border-neutral-200 font-medium">
                                              <div className="flex items-center justify-between">
                                                <span>{item}</span>
                                                {customChecklistItems[section.title]?.includes(item) && (
                                                  <button
                                                    type="button"
                                                    onClick={() => {
                                                      setCustomChecklistItems(prev => ({
                                                        ...prev,
                                                        [section.title]: prev[section.title].filter(i => i !== item)
                                                      }));
                                                      setTechChecklist(prev => {
                                                        const copy = { ...prev };
                                                        delete copy[item];
                                                        return copy;
                                                      });
                                                    }}
                                                    className="text-[10px] text-red-500 hover:text-red-700 ml-2 font-bold cursor-pointer"
                                                    title="Hapus"
                                                  >
                                                    ✕ Hapus
                                                  </button>
                                                )}
                                              </div>
                                            </td>
                                            {section.type === 'material' ? (
                                              <>
                                                <td className="p-2 border border-neutral-200">
                                                  <input 
                                                    type="text" 
                                                    value={techChecklist[item]?.material || '-'} 
                                                    onChange={(e) => handleTechChecklistChange(item, 'material', e.target.value)}
                                                    className="w-full p-1 rounded border border-neutral-200 bg-white"
                                                    placeholder="Nama material"
                                                  />
                                                </td>
                                                <td className="p-2 border border-neutral-200">
                                                  <input 
                                                    type="text" 
                                                    value={techChecklist[item]?.jumlah || '-'} 
                                                    onChange={(e) => handleTechChecklistChange(item, 'jumlah', e.target.value)}
                                                    className="w-full p-1 rounded border border-neutral-200 bg-white"
                                                    placeholder="pcs/m"
                                                  />
                                                </td>
                                              </>
                                            ) : (
                                              <>
                                                <td className="p-2 border border-neutral-200">
                                                  <select 
                                                    value={techChecklist[item]?.kondisi || (section.type === 'safety' || section.type === 'final' ? 'Ya' : 'Baik')} 
                                                    onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                                    className="w-full p-1 rounded border border-neutral-200 bg-white"
                                                  >
                                                    {(section.type === 'safety' || section.type === 'final') ? (
                                                      <>
                                                        <option value="Ya">Ya</option>
                                                        <option value="Tidak">Tidak</option>
                                                      </>
                                                    ) : (
                                                      <>
                                                        <option value="Baik">Baik</option>
                                                        <option value="Rusak">Rusak</option>
                                                        <option value="Bocor">Bocor</option>
                                                      </>
                                                    )}
                                                  </select>
                                                </td>
                                                <td className="p-2 border border-neutral-200">
                                                  <input 
                                                    type="text" 
                                                    value={techChecklist[item]?.tindakan || '-'} 
                                                    onChange={(e) => handleTechChecklistChange(item, 'tindakan', e.target.value)}
                                                    className="w-full p-1 rounded border border-neutral-200 bg-white"
                                                  />
                                                </td>
                                                <td className="p-2 border border-neutral-200">
                                                  <select 
                                                    value={techChecklist[item]?.status || 'Selesai'} 
                                                    onChange={(e) => handleTechChecklistChange(item, 'status', e.target.value)}
                                                    className="w-full p-1 rounded border border-neutral-200 bg-white"
                                                  >
                                                    <option value="Selesai">Selesai</option>
                                                    <option value="Proses">Proses</option>
                                                  </select>
                                                </td>
                                              </>
                                            )}
                                          </tr>
                                        ))}
                                        {/* Row for adding custom item manually */}
                                        <tr className="bg-white hover:bg-neutral-50/50 transition-colors">
                                          <td colSpan={section.type === 'material' ? 4 : 5} className="p-2 border border-neutral-200">
                                            <div className="flex gap-2 items-center justify-between">
                                              <input
                                                type="text"
                                                value={newCustomItemName[section.title] || ''}
                                                onChange={(e) => setNewCustomItemName(prev => ({ ...prev, [section.title]: e.target.value }))}
                                                placeholder={`Tambah manual di ${section.title}...`}
                                                className="flex-1 p-1 text-[11px] rounded border border-neutral-300 bg-white placeholder-neutral-400"
                                              />
                                              <button
                                                type="button"
                                                onClick={() => handleAddCustomItem(section.title, section.type)}
                                                className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] rounded transition-colors whitespace-nowrap cursor-pointer"
                                              >
                                                + Tambah Pekerjaan
                                              </button>
                                            </div>
                                          </td>
                                        </tr>
                                      </>
                                    )}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          );
                        })}

                        {Object.keys(activeRepairSectors).filter(k => activeRepairSectors[k]).length === 0 && (
                          <div className="p-8 border border-dashed border-neutral-200 rounded-xl text-center bg-white">
                            <span className="text-xl block mb-2">💡</span>
                            <p className="text-xs text-neutral-500 font-medium">
                              Belum ada sektor perbaikan yang dipilih. Klik sektor di atas agar format ceklis bermunculan secara adaptif.
                            </p>
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-4">
                        {/* Selector Sektor Pemeliharaan */}
                        <div className="bg-neutral-50 p-3 rounded-xl border border-neutral-200">
                          <span className="block text-xs font-bold text-neutral-600 uppercase mb-2 tracking-wider">
                            Pilih Sektor Pekerjaan Pemeliharaan (Klik untuk Membuka Ceklis):
                          </span>
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                            {MAINTENANCE_SCHEMA.map((sec) => {
                              const titleWithoutNum = sec.title.replace(/^\d+\.\s*/, "");
                              const emoji = ({
                                "1. Checklist Kelistrikan": "⚡",
                                "2. Checklist Air & Sanitasi": "💧",
                                "3. Checklist Area Gedung": "🏢",
                                "4. Checklist Area Luar": "🌳",
                                "5. Checklist Peralatan Teknis": "🛠️",
                                "6. Checklist Keamanan Sarpras": "🔒",
                                "7. Checklist Shift Pagi": "🌅",
                                "8. Checklist Shift Malam": "🌃"
                              } as Record<string, string>)[sec.title] || "📋";
                              
                              const isActive = !!activeSectors[sec.title];
                              
                              return (
                                <button
                                  key={sec.title}
                                  type="button"
                                  onClick={() => {
                                    setActiveSectors(prev => {
                                      const updated = { ...prev, [sec.title]: !prev[sec.title] };
                                      const activeList = Object.keys(updated).filter(k => updated[k]);
                                      if (activeList.length > 0) {
                                        const combinedSectors = activeList.map(item => item.replace(/^\d+\.\s*Checklist\s*/, "")).join(", ");
                                        setFormData(f => ({
                                          ...f,
                                          jenisKerusakan: `Pemeliharaan ${combinedSectors}`
                                        }));
                                      } else {
                                        setFormData(f => ({ ...f, jenisKerusakan: "" }));
                                      }
                                      return updated;
                                    });
                                  }}
                                  className={cn(
                                    "flex flex-col items-center justify-center p-2.5 rounded-lg border text-center transition-all cursor-pointer select-none",
                                    isActive
                                      ? "bg-indigo-600 text-white border-indigo-700 shadow-sm"
                                      : "bg-white text-neutral-700 border-neutral-200 hover:bg-neutral-100 hover:border-neutral-300"
                                  )}
                                >
                                  <span className="text-lg mb-1">{emoji}</span>
                                  <span className="text-[10px] font-bold leading-tight line-clamp-2">{titleWithoutNum}</span>
                                </button>
                              );
                            })}
                          </div>
                          <div className="flex gap-2 mt-2.5 justify-end">
                            <button
                              type="button"
                              onClick={() => {
                                const allActive: Record<string, boolean> = {};
                                MAINTENANCE_SCHEMA.forEach(sec => {
                                  allActive[sec.title] = true;
                                });
                                setActiveSectors(allActive);
                                setFormData(f => ({ ...f, jenisKerusakan: "Pemeliharaan Lengkap (Semua Sektor)" }));
                              }}
                              className="px-2 py-1 text-[10px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded border border-indigo-200 transition-colors cursor-pointer"
                            >
                              ✓ Pilih Semua
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setActiveSectors({});
                                setFormData(f => ({ ...f, jenisKerusakan: "" }));
                              }}
                              className="px-2 py-1 text-[10px] font-semibold text-neutral-700 bg-white hover:bg-neutral-50 rounded border border-neutral-200 transition-colors cursor-pointer"
                            >
                              ✕ Kosongkan Pilihan
                            </button>
                          </div>
                        </div>

                        {/* Checklist-checklist yang Aktif */}
                        {MAINTENANCE_SCHEMA.filter(section => activeSectors[section.title]).map((section, sIdx) => (
                          <div key={sIdx} className="space-y-3 border border-neutral-100 rounded-xl overflow-hidden shadow-sm">
                            <div className="flex items-center justify-between bg-indigo-50 px-3 py-2 border-b border-indigo-100 flex-wrap gap-2">
                              <span className="text-xs font-bold text-indigo-800 uppercase tracking-tight">{section.title}</span>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => selectAllItems([...section.items, ...(customChecklistItems[section.title] || [])], 'maintenance')}
                                  className="text-[10px] font-bold text-green-700 bg-green-50 hover:bg-green-100 border border-green-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                >
                                  ✓ Pilih Semua
                                </button>
                                <button
                                  type="button"
                                  onClick={() => deselectAllItems([...section.items, ...(customChecklistItems[section.title] || [])])}
                                  className="text-[10px] font-bold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 px-2 py-0.5 rounded cursor-pointer transition-colors"
                                >
                                  ✕ Reset
                                </button>
                                <span className="text-[10px] text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full font-semibold">Aktif</span>
                              </div>
                            </div>
                            
                            <div className="p-3 pt-0 overflow-x-auto animate-in fade-in slide-in-from-top-1 duration-200">
                              <table className="w-full text-left text-[11px] border-collapse">
                                <thead>
                                  <tr className="bg-neutral-100 border-b border-neutral-200">
                                    <th className="p-2 border border-neutral-200 w-12 text-center">Pilih</th>
                                    <th className="p-2 border border-neutral-200">Item Pekerjaan</th>
                                    <th className="p-2 border border-neutral-200 w-28">Kondisi</th>
                                    <th className="p-2 border border-neutral-200">Tindakan</th>
                                    <th className="p-2 border border-neutral-200">Keterangan</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {[...section.items, ...(customChecklistItems[section.title] || [])].map((item, iIdx) => (
                                    <tr key={item} className="hover:bg-neutral-50 transition-colors">
                                      <td className="p-2 border border-neutral-200 text-center">
                                        <input 
                                          type="checkbox" 
                                          checked={techChecklist[item]?.checked === 'true'} 
                                          onChange={(e) => handleTechChecklistChange(item, 'checked', e.target.checked ? 'true' : 'false')}
                                          className="w-4 h-4 text-indigo-600 border-neutral-300 rounded focus:ring-indigo-500 cursor-pointer animate-none"
                                        />
                                      </td>
                                      <td className="p-2 border border-neutral-200 font-medium">
                                        <div className="flex items-center justify-between">
                                          <span>{item}</span>
                                          {customChecklistItems[section.title]?.includes(item) && (
                                            <button
                                              type="button"
                                              onClick={() => {
                                                setCustomChecklistItems(prev => ({
                                                  ...prev,
                                                  [section.title]: prev[section.title].filter(i => i !== item)
                                                }));
                                                setTechChecklist(prev => {
                                                  const copy = { ...prev };
                                                  delete copy[item];
                                                  return copy;
                                                });
                                              }}
                                              className="text-[10px] text-red-500 hover:text-red-700 ml-2 font-bold cursor-pointer"
                                              title="Hapus"
                                            >
                                              ✕ Hapus
                                            </button>
                                          )}
                                        </div>
                                      </td>
                                      <td className="p-2 border border-neutral-200">
                                        <select 
                                          value={techChecklist[item]?.kondisi || 'Baik'} 
                                          onChange={(e) => handleTechChecklistChange(item, 'kondisi', e.target.value)}
                                          className="w-full p-1 rounded border border-neutral-200 bg-white"
                                        >
                                          <option value="Baik">Baik</option>
                                          <option value="Perlu Perbaikan">Perlu Perbaikan</option>
                                          <option value="Rusak">Rusak</option>
                                        </select>
                                      </td>
                                      <td className="p-2 border border-neutral-200">
                                        <input 
                                          type="text" 
                                          value={techChecklist[item]?.tindakan || '-'} 
                                          onChange={(e) => handleTechChecklistChange(item, 'tindakan', e.target.value)}
                                          className="w-full p-1 rounded border border-neutral-200 bg-white"
                                          placeholder="-"
                                        />
                                      </td>
                                      <td className="p-2 border border-neutral-200">
                                        <input 
                                          type="text" 
                                          value={techChecklist[item]?.keterangan || 'Normal'} 
                                          onChange={(e) => handleTechChecklistChange(item, 'keterangan', e.target.value)}
                                          className="w-full p-1 rounded border border-neutral-200 bg-white"
                                          placeholder="Normal"
                                        />
                                      </td>
                                    </tr>
                                  ))}
                                  {/* Row for adding custom item manually inside this section */}
                                  <tr className="bg-white hover:bg-neutral-50/50 transition-colors">
                                    <td colSpan={5} className="p-2 border border-neutral-200">
                                      <div className="flex gap-2 items-center justify-between">
                                        <input
                                          type="text"
                                          value={newCustomItemName[section.title] || ''}
                                          onChange={(e) => setNewCustomItemName(prev => ({ ...prev, [section.title]: e.target.value }))}
                                          placeholder={`Tambah pekerjaan luar checklist di ${section.title.replace(/^\d+\.\s*Checklist\s*/, "")}...`}
                                          className="flex-1 p-1 text-[11px] rounded border border-neutral-300 bg-white placeholder-neutral-400"
                                        />
                                        <button
                                          type="button"
                                          onClick={() => handleAddCustomItem(section.title, 'maintenance')}
                                          className="px-3 py-1 bg-green-600 hover:bg-green-700 text-white font-bold text-[10px] rounded transition-colors whitespace-nowrap cursor-pointer"
                                        >
                                          + Tambah Input Manual
                                        </button>
                                      </div>
                                    </td>
                                  </tr>
                                </tbody>
                              </table>
                            </div>
                          </div>
                        ))}

                        {MAINTENANCE_SCHEMA.filter(section => activeSectors[section.title]).length === 0 && (
                          <div className="p-8 border border-dashed border-neutral-200 rounded-xl text-center bg-white">
                            <span className="text-xl block mb-2">💡</span>
                            <p className="text-xs text-neutral-500 font-medium">
                              Belum ada sektor pekerjaan yang dipilih. Klik salah satu sektor di atas untuk memunculkan checklist pekerjaan pemeliharaan.
                            </p>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="p-3 bg-amber-50 rounded-lg border border-amber-200">
                    <p className="text-[10px] text-amber-800 leading-relaxed font-medium">
                      <strong>Standar Pengisian:</strong><br />
                      {isRepairTech ? (
                        <>✅ Ditulis setiap pekerjaan selesai | ✅ Ditulis jelas dan singkat | ✅ Wajib melampirkan kerusakan berat kordinator lapangan</>
                      ) : (
                        <>✅ Diisi setiap shift | ✅ Ditulis jelas dan singkat | ✅ Kerusakan terlapor ke kordinator lapangan</>
                      )}
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Deskripsi - Hidden for field staff daily reports and specific roles */}
          {!( (isTeknisi || isCleaningStaff || isSecurityStaff || isCoordinator) && formData.tipeLaporan === 'HARIAN') && !skipDeskripsi && (
            <div>
              <label htmlFor="deskripsi" className="block text-sm font-medium text-neutral-700 mb-1">
                {formData.tipeLaporan === 'HARIAN' ? 'Detail Kegiatan / Laporan' : 'Deskripsi'} <span className="text-red-500">*</span>
              </label>
              <textarea
                id="deskripsi"
                name="deskripsi"
                required
                rows={4}
                value={formData.deskripsi}
                onChange={handleChange}
                className={cn(
                  "w-full px-4 py-2 rounded-xl border focus:ring-2 outline-none transition-all resize-none",
                  formErrors.includes('deskripsi') ? "border-red-500 focus:ring-red-500 focus:border-red-500" : "border-neutral-300 focus:ring-indigo-500 focus:border-indigo-500"
                )}
                placeholder={formData.tipeLaporan === 'HARIAN' ? "Tuliskan rincian kegiatan atau temuan hari ini..." : "Jelaskan detail laporan Anda secara lengkap..."}
              />
              {formErrors.includes('deskripsi') && <p className="text-xs text-red-500 mt-1">Deskripsi wajib diisi</p>}
            </div>
          )}

          {/* Foto Upload */}
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-1">Upload Foto Bukti</label>
            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-neutral-300 border-dashed rounded-xl hover:border-indigo-500 transition-colors cursor-pointer bg-neutral-50 relative overflow-hidden">
              {fotoPreview ? (
                <div className="relative w-full h-48">
                  <img src={fotoPreview} alt="Preview" className="w-full h-full object-contain" />
                  <button 
                    type="button" 
                    onClick={() => setFotoPreview(null)}
                    className="absolute top-2 right-2 p-1 bg-white rounded-full shadow-md text-red-500 hover:bg-red-50"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="space-y-1 text-center">
                  <Upload className="mx-auto h-12 w-12 text-neutral-400" />
                  <div className="flex text-sm text-neutral-600 justify-center">
                    <label htmlFor="file-upload" className="relative cursor-pointer bg-transparent rounded-md font-medium text-indigo-600 hover:text-indigo-500 focus-within:outline-none focus-within:ring-2 focus-within:ring-offset-2 focus-within:ring-indigo-500">
                      <span>Upload a file</span>
                      <input id="file-upload" name="file-upload" type="file" accept="image/*" className="sr-only" onChange={handleFileChange} />
                    </label>
                    <p className="pl-1">or drag and drop</p>
                  </div>
                  <p className="text-xs text-neutral-500">Maksimal 5MB (akan dikompres otomatis)</p>
                </div>
              )}
            </div>
          </div>

          {/* Notif Info */}
          {formData.tipeLaporan !== 'HARIAN' ? (
            <div className="flex items-start gap-3 p-4 bg-blue-50 text-blue-800 rounded-xl">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <p className="text-sm">
                Laporan kendala/masalah Anda akan otomatis diteruskan ke Kordinator & Penanggung Jawab terkait melalui notifikasi WhatsApp.
              </p>
            </div>
          ) : (
            <div className="flex items-start gap-3 p-4 bg-emerald-50 text-emerald-850 rounded-xl border border-emerald-200">
              <CheckCircle className="w-5 h-5 shrink-0 mt-0.5 text-emerald-600" />
              <p className="text-sm text-emerald-800">
                Laporan harian tugas rutin langsung tersimpan ke sistem rekapitulasi tanpa perlu diteruskan ke Kordinator/PJ lapangan.
              </p>
            </div>
          )}

        </div>
        <div className="px-6 py-4 bg-neutral-50 border-t border-neutral-200 flex flex-col sm:flex-row items-center justify-between gap-4">
          {formErrors.length > 0 ? (
            <div className="flex items-center gap-2 text-red-600 text-sm font-medium">
              <AlertCircle className="w-4 h-4" />
              Mohon lengkapi semua field yang wajib diisi (*)
            </div>
          ) : (
            <div />
          )}
          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full sm:w-auto px-6 py-2.5 bg-indigo-600 text-white font-medium rounded-xl hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition-all disabled:opacity-70 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Mengirim...' : 'Kirim Laporan'}
          </button>
        </div>
      </form>
    </div>
  );
}
