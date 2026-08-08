import React, { useRef, useState, useEffect } from 'react';
import { X, Eraser, Check } from 'lucide-react';

interface SignaturePadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (dataUrl: string) => void;
  title: string;
}

export default function SignaturePadModal({ isOpen, onClose, onSave, title }: SignaturePadModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);

  // Initialize Canvas
  useEffect(() => {
    if (isOpen) {
      // Small timeout to ensure the DOM is painted and clientWidth/clientHeight are accurate
      const timer = setTimeout(() => {
        const canvas = canvasRef.current;
        if (canvas) {
          const rect = canvas.getBoundingClientRect();
          // Set actual canvas drawing size to match the displayed size multiplied by devicePixelRatio for crisp lines
          const dpr = window.devicePixelRatio || 1;
          canvas.width = rect.width * dpr;
          canvas.height = rect.height * dpr;

          const ctx = canvas.getContext('2d');
          if (ctx) {
            ctx.scale(dpr, dpr);
            ctx.strokeStyle = '#000000'; // Dark elegant signature ink
            ctx.lineWidth = 2.5;
            ctx.lineCap = 'round';
            ctx.lineJoin = 'round';
            
            // Fill background white
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(0, 0, rect.width, rect.height);
          }
        }
        setHasSigned(false);
      }, 50);

      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  // Track the mouse/pointer coordinate relative to the canvas bounding rect
  const getCoordinates = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    canvas.setPointerCapture(e.pointerId);
    const coords = getCoordinates(e);
    ctx.beginPath();
    ctx.moveTo(coords.x, coords.y);
    setIsDrawing(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const coords = getCoordinates(e);
    ctx.lineTo(coords.x, coords.y);
    ctx.stroke();
    setHasSigned(true);
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    if (canvas) {
      canvas.releasePointerCapture(e.pointerId);
    }
    setIsDrawing(false);
  };

  const handleClear = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const rect = canvas.getBoundingClientRect();
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, rect.width, rect.height);
    }
    setHasSigned(false);
  };

  const handleSave = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasSigned) return;

    // We can export directly as a Data URL
    // To make sure signature images have transparent/white backgrounds cropped, we can export directly
    const dataUrl = canvas.toDataURL('image/png');
    onSave(dataUrl);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[110] overflow-y-auto bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in">
      <div className="bg-white rounded-2xl border border-neutral-200 shadow-2xl max-w-md w-full overflow-hidden flex flex-col animate-in zoom-in-95 duration-150">
        
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between bg-neutral-50">
          <div>
            <h3 className="font-bold text-neutral-900 text-sm leading-tight">{title}</h3>
            <p className="text-[11px] text-neutral-500 mt-0.5">Bubuhkan tanda tangan secara digital</p>
          </div>
          <button 
            onClick={onClose}
            className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600 hover:bg-neutral-100 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Canvas Area */}
        <div className="p-6 space-y-4">
          <div className="relative border-2 border-dashed border-neutral-300 rounded-xl bg-white overflow-hidden shadow-inner group">
            <canvas
              ref={canvasRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              className="w-full h-[220px] touch-none cursor-crosshair block"
            />
            
            {/* Ambient Help Indicator */}
            {!hasSigned && (
              <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-center text-neutral-400/80 gap-1 select-none">
                <span className="text-xs font-medium">Gunakan mouse, pen, atau sentuhan jari</span>
                <span className="text-[10px] opacity-75">Tanda tangan di dalam kotak ini</span>
              </div>
            )}

            {/* Simulated Signature Baseline */}
            <div className="absolute inset-x-6 bottom-12 border-t border-neutral-200 border-dashed pointer-events-none" />
          </div>

          {/* Action Buttons */}
          <div className="flex justify-between items-center pt-2">
            <button
              type="button"
              onClick={handleClear}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-red-600 hover:bg-red-50 rounded-xl border border-red-200 transition-all"
            >
              <Eraser className="w-3.5 h-3.5" />
              Bersihkan
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-neutral-600 hover:bg-neutral-100 rounded-xl transition"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSave}
                disabled={!hasSigned}
                className={`flex items-center gap-1 px-5 py-2 text-xs font-bold text-white rounded-xl transition shadow-sm ${
                  hasSigned 
                    ? 'bg-indigo-600 hover:bg-indigo-700' 
                    : 'bg-neutral-300 cursor-not-allowed shadow-none'
                }`}
              >
                <Check className="w-3.5 h-3.5" />
                Simpan Ttd
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
