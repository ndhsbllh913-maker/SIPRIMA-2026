import React, { useState, useRef } from 'react';
import { Navigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { Box, MapPin, Printer, Download, Plus, Trash2, LayoutGrid, List } from 'lucide-react';
import { cn } from '../utils';
import { useAppContext } from '../store';

interface QRItem {
  id: string;
  name: string;
  asrama: string;
  kamar: string;
}

export default function GenerateQR() {
  const { currentUser } = useAppContext();

  const [items, setItems] = useState<QRItem[]>([
    { id: '1', name: 'Kamar 101', asrama: 'Abu Hurairah', kamar: '101' },
    { id: '2', name: 'Kamar 102', asrama: 'Abu Hurairah', kamar: '102' },
    { id: '3', name: 'Dapur Umum', asrama: 'Abu Hurairah', kamar: 'Dapur Umum' },
  ]);

  const [newItem, setNewItem] = useState({
    name: '',
    asrama: '',
    kamar: ''
  });

  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const printRef = useRef<HTMLDivElement>(null);

  if (!currentUser || !['ADMIN', 'PJ_TEKNISI'].includes(currentUser.role)) {
    return <Navigate to="/" replace />;
  }

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newItem.name || !newItem.asrama || !newItem.kamar) return;

    setItems([...items, {
      id: Math.random().toString(36).substr(2, 9),
      ...newItem
    }]);
    setNewItem({ name: '', asrama: '', kamar: '' });
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const generateUrl = (item: QRItem) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/input?asrama=${encodeURIComponent(item.asrama)}&kamar=${encodeURIComponent(item.kamar)}`;
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 tracking-tight">QR Code Generator</h1>
          <p className="text-neutral-500 mt-1">Buat kode QR untuk setiap kamar dan fasilitas untuk pelaporan cepat.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-100 p-1 rounded-lg">
            <button 
              onClick={() => setViewMode('grid')}
              className={cn(
                "p-1.5 rounded-md transition-all",
                viewMode === 'grid' ? "bg-white shadow-sm text-indigo-600" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button 
              onClick={() => setViewMode('list')}
              className={cn(
                "p-1.5 rounded-md transition-all",
                viewMode === 'list' ? "bg-white shadow-sm text-indigo-600" : "text-neutral-500 hover:text-neutral-700"
              )}
            >
              <List className="w-4 h-4" />
            </button>
          </div>
          <button 
            onClick={handlePrint}
            className="flex items-center gap-2 bg-white border border-neutral-300 px-4 py-2 rounded-xl text-neutral-700 font-medium hover:bg-neutral-50 transition-colors"
          >
            <Printer className="w-4 h-4" />
            Cetak Semua
          </button>
        </div>
      </div>

      {/* Form Input */}
      <div className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm print:hidden">
        <h2 className="text-sm font-bold text-neutral-900 mb-4 flex items-center gap-2">
          <Plus className="w-4 h-4 text-indigo-600" />
          Tambah Lokasi Baru
        </h2>
        <form onSubmit={handleAddItem} className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div>
            <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">Nama Label</label>
            <input 
              type="text" 
              placeholder="Contoh: Kamar 101"
              value={newItem.name}
              onChange={(e) => setNewItem({...newItem, name: e.target.value})}
              className="w-full px-4 py-2 rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">Asrama / Gedung</label>
            <select 
              value={newItem.asrama}
              onChange={(e) => setNewItem({...newItem, asrama: e.target.value})}
              className="w-full px-4 py-2 rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all bg-white"
            >
              <option value="">Pilih Lokasi</option>
              <option value="Abu Hurairah">Abu Hurairah</option>
              <option value="Zaid bin Tsabit">Zaid bin Tsabit</option>
              <option value="Ibnu Umar">Ibnu Umar</option>
              <option value="Khadijah">Khadijah</option>
              <option value="Aisyah Lantai 1">Aisyah Lantai 1</option>
              <option value="Muadz bin Jabal">Muadz bin Jabal</option>
              <option value="Abdullah bin Abbas">Abdullah bin Abbas</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-neutral-500 uppercase tracking-wider mb-1.5">No Kamar / Unit</label>
            <input 
              type="text" 
              placeholder="Contoh: 101 atau Dapur"
              value={newItem.kamar}
              onChange={(e) => setNewItem({...newItem, kamar: e.target.value})}
              className="w-full px-4 py-2 rounded-xl border border-neutral-300 focus:ring-2 focus:ring-indigo-500 outline-none transition-all"
            />
          </div>
          <div className="flex items-end">
            <button 
              type="submit"
              className="w-full bg-indigo-600 text-white px-4 py-2 rounded-xl font-bold hover:bg-indigo-700 transition-colors shadow-sm shadow-indigo-200 flex items-center justify-center gap-2"
            >
              <Plus className="w-5 h-5" />
              Tambah
            </button>
          </div>
        </form>
      </div>

      {/* display items */}
      <div className={cn(
        "grid gap-6",
        viewMode === 'grid' ? "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3" : "grid-cols-1"
      )}>
        {items.map((item) => (
          <div key={item.id} className="bg-white p-6 rounded-2xl border border-neutral-200 shadow-sm hover:shadow-md transition-all group overflow-hidden relative">
            <div className="absolute top-0 right-0 p-4 opacity-0 group-hover:opacity-100 transition-opacity print:hidden">
              <button 
                onClick={() => handleRemoveItem(item.id)}
                className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
            
            <div className="flex flex-col items-center text-center gap-4">
              <div className="p-3 bg-neutral-50 rounded-2xl border border-neutral-100">
                <QRCodeSVG 
                  value={generateUrl(item)} 
                  size={160}
                  level="H"
                  includeMargin={true}
                />
              </div>
              
              <div className="space-y-1">
                <h3 className="font-bold text-neutral-900 text-lg">{item.name}</h3>
                <div className="flex items-center justify-center gap-1.5 text-sm text-neutral-500">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{item.asrama} • {item.kamar}</span>
                </div>
              </div>

              <div className="w-full pt-4 border-t border-neutral-100 flex items-center gap-2 print:hidden">
                <button className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-indigo-600 bg-indigo-50 rounded-lg hover:bg-indigo-100 transition-colors">
                  <Download className="w-3.5 h-3.5" />
                  Download
                </button>
                <button 
                  onClick={() => {
                   const win = window.open('', '_blank');
                   if (win) {
                     win.document.write(`
                       <html>
                         <head>
                           <title>Cetak QR - ${item.name}</title>
                           <style>
                             body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; }
                             .card { border: 2px solid #eee; padding: 40px; border-radius: 20px; text-align: center; }
                             h1 { margin-top: 20px; }
                             p { color: #666; }
                           </style>
                         </head>
                         <body>
                           <div class="card">
                             <img src="${(document.querySelector('svg') as any)?.outerHTML ? 'data:image/svg+xml;base64,' + btoa((document.querySelector(`[key="${item.id}"] svg`) as any)?.outerHTML || '') : ''}" width="300" />
                             <h1>SCAN UNTUK LAPOR KERUSAKAN</h1>
                             <p>${item.asrama} - ${item.kamar}</p>
                           </div>
                           <script>window.print();</script>
                         </body>
                       </html>
                     `);
                   }
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 text-xs font-bold text-neutral-600 bg-neutral-100 rounded-lg hover:bg-neutral-200 transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Cetak
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <style>{`
        @media print {
          header, aside, .print\\:hidden, nav, button {
            display: none !important;
          }
          main {
            padding: 0 !important;
            margin: 0 !important;
          }
          .grid {
            display: grid !important;
            grid-template-columns: repeat(2, 1fr) !important;
            gap: 20px !important;
          }
          .bg-white {
            border: 1px solid #ddd !important;
            box-shadow: none !important;
          }
        }
      `}</style>
    </div>
  );
}
