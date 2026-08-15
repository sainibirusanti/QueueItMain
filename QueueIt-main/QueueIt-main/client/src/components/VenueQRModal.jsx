import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Download,
  Printer,
  Copy,
  Check,
  QrCode,
  Sparkles,
  Radio,
  Building,
  Layers,
  Share2
} from 'lucide-react';

export const VenueQRModal = ({ isOpen, onClose, venue, counter }) => {
  const [copied, setCopied] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [posterStyle, setPosterStyle] = useState('standee'); // 'standee' | 'table-tent' | 'badge'
  const svgRef = useRef(null);

  if (!isOpen || !venue) return null;

  const origin = window.location.origin;
  const targetUrl = counter
    ? `${origin}/qr/join/${counter._id}`
    : `${origin}/venue/${venue._id}`;

  const titleText = counter
    ? `${counter.name} — ${venue.name}`
    : venue.name;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPNG = async () => {
    try {
      setDownloading(true);
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      const width = 800;
      const height = posterStyle === 'table-tent' ? 900 : 1100;
      canvas.width = width;
      canvas.height = height;

      // 1. Draw Background Gradient
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.5, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Card border
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, width - 40, height - 40);

      // Subtle inner glow rect
      ctx.fillStyle = 'rgba(255, 255, 255, 0.03)';
      ctx.fillRect(40, 40, width - 80, height - 80);

      // 2. QueueIt Brand Header
      ctx.fillStyle = '#818cf8';
      ctx.font = 'bold 24px Outfit, Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QUEUEIT VIRTUAL QUEUE SYSTEM', width / 2, 85);

      // 3. Main Callout Title
      ctx.fillStyle = '#ffffff';
      ctx.font = '900 42px Outfit, Inter, sans-serif';
      ctx.fillText('SCAN TO JOIN THE LINE', width / 2, 145);

      // Category Pill
      ctx.fillStyle = '#4f46e5';
      const catText = (venue.category || 'CAMPUS VENUE').toUpperCase();
      ctx.font = 'bold 18px Inter, sans-serif';
      const pillWidth = ctx.measureText(catText).width + 36;
      ctx.beginPath();
      ctx.roundRect(width / 2 - pillWidth / 2, 175, pillWidth, 34, 17);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.fillText(catText, width / 2, 198);

      // 4. Venue / Counter Name
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 32px Outfit, Inter, sans-serif';
      const mainName = counter ? counter.name : venue.name;
      ctx.fillText(mainName, width / 2, 270);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '20px Inter, sans-serif';
      const subName = counter ? `📍 ${venue.name} • ${venue.location}` : `📍 ${venue.location}`;
      ctx.fillText(subName, width / 2, 305);

      // 5. Render QR Code SVG to Canvas Image
      const svgElement = svgRef.current?.querySelector('svg');
      if (svgElement) {
        const svgString = new XMLSerializer().serializeToString(svgElement);
        const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
        const URL = window.URL || window.webkitURL || window;
        const blobURL = URL.createObjectURL(svgBlob);

        const img = new Image();
        img.crossOrigin = 'anonymous';

        await new Promise((resolve, reject) => {
          img.onload = () => {
            const qrSize = 360;
            const qrX = (width - qrSize) / 2;
            const qrY = 350;

            // White rounded box background for QR
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(qrX - 25, qrY - 25, qrSize + 50, qrSize + 50, 24);
            ctx.fill();

            // Draw QR
            ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
            URL.revokeObjectURL(blobURL);
            resolve();
          };
          img.onerror = reject;
          img.src = blobURL;
        });
      }

      // 6. Instructions Box at bottom
      const boxY = height - 320;
      ctx.fillStyle = 'rgba(79, 70, 229, 0.15)';
      ctx.strokeStyle = 'rgba(99, 102, 241, 0.4)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(80, boxY, width - 160, 160, 18);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText('📱 HOW IT WORKS', width / 2, boxY + 40);

      ctx.fillStyle = '#e2e8f0';
      ctx.font = '17px Inter, sans-serif';
      ctx.fillText('1. Point your smartphone camera at the QR code', width / 2, boxY + 75);
      ctx.fillText('2. Tap link to get your digital queue token & live ETA', width / 2, boxY + 105);
      ctx.fillText('3. We will chime and voice alert you when your turn arrives', width / 2, boxY + 135);

      // 7. Footer
      ctx.fillStyle = '#64748b';
      ctx.font = '14px Inter, sans-serif';
      ctx.fillText(`Official Queue Portal: ${targetUrl}`, width / 2, height - 70);

      // Trigger Download
      const link = document.createElement('a');
      const filenameSafe = (counter ? `${venue.name}_${counter.name}` : venue.name).replace(/[^a-z0-9]/gi, '_').toLowerCase();
      link.download = `queueit_qr_poster_${filenameSafe}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Error generating QR poster:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in print:p-0 print:bg-white">
      <div className="relative w-full max-w-lg glass-panel p-6 sm:p-7 border-indigo-500/40 text-center shadow-2xl overflow-y-auto max-h-[90vh] print:max-w-none print:shadow-none print:border-none print:p-8">
        
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition print:hidden"
        >
          <X size={20} />
        </button>

        {/* Modal Header */}
        <div className="print:hidden">
          <div className="inline-flex p-3 rounded-2xl bg-indigo-500/15 text-indigo-300 mb-3 shadow-inner">
            <QrCode size={28} />
          </div>

          <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            {counter ? 'Service Counter QR Standee' : 'Venue QR Code Poster'}
          </h3>
          <p className="text-xs text-slate-400 mt-1 mb-5">
            Display this QR standee physically at the counter so guests can scan with their smartphone camera to join the queue.
          </p>

          {/* Style Selector */}
          <div className="flex items-center justify-center gap-2 mb-6">
            <button
              onClick={() => setPosterStyle('standee')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                posterStyle === 'standee'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              Standee Poster
            </button>
            <button
              onClick={() => setPosterStyle('table-tent')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                posterStyle === 'table-tent'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              Table Tent Card
            </button>
            <button
              onClick={() => setPosterStyle('badge')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                posterStyle === 'badge'
                  ? 'bg-indigo-600 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10'
              }`}
            >
              Minimal QR
            </button>
          </div>
        </div>

        {/* Poster Printable Card Preview */}
        <div
          id="qr-poster-preview"
          className="rounded-3xl p-6 sm:p-8 bg-gradient-to-b from-slate-900 via-slate-950 to-indigo-950 border border-indigo-500/30 text-center shadow-inner relative overflow-hidden print:border-2 print:border-black print:bg-white print:text-black"
        >
          <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-indigo-500/20 border border-indigo-500/30 text-indigo-300 text-[11px] font-bold uppercase tracking-wider mb-2 print:border-black print:text-black">
            <Sparkles size={12} className="text-indigo-400 print:hidden" />
            <span>{counter ? `${venue.name} Counter` : venue.category}</span>
          </div>

          <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight my-1 print:text-black">
            {counter ? counter.name : venue.name}
          </h4>

          <p className="text-xs text-indigo-300/80 mb-5 font-medium print:text-black">
            📍 {venue.location}
          </p>

          {/* QR Code Canvas Frame */}
          <div
            ref={svgRef}
            className="p-5 bg-white rounded-2xl inline-block shadow-2xl border-4 border-indigo-500/30 mb-5"
          >
            <QRCodeSVG
              value={targetUrl}
              size={210}
              level="H"
              includeMargin={false}
            />
          </div>

          <div className="text-xs font-bold text-slate-200 tracking-wide uppercase print:text-black">
            Point Camera to Scan & Queue
          </div>
          <div className="text-[11px] text-slate-400 mt-0.5 print:text-black">
            No app download required • Instant live token
          </div>

          {counter && (
            <div className="mt-4 pt-3 border-t border-white/10 grid grid-cols-2 gap-2 text-xs text-left bg-slate-900/60 p-2.5 rounded-xl">
              <div>
                <span className="text-slate-400 text-[10px] block">Prefix Code</span>
                <strong className="text-indigo-300 font-bold">[{counter.tokenPrefix}]</strong>
              </div>
              <div>
                <span className="text-slate-400 text-[10px] block">Avg Service</span>
                <strong className="text-slate-200">{counter.averageServiceTime}s</strong>
              </div>
            </div>
          )}
        </div>

        {/* Copy Target URL bar */}
        <div className="mt-5 flex items-center gap-2 bg-slate-900/90 border border-white/10 p-1.5 rounded-xl print:hidden">
          <input
            type="text"
            readOnly
            value={targetUrl}
            className="flex-1 bg-transparent px-2.5 text-xs text-slate-300 focus:outline-none truncate select-all"
          />
          <button
            onClick={handleCopyLink}
            className="px-3 py-1.5 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white transition flex items-center gap-1.5 shrink-0"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span>{copied ? 'Copied!' : 'Copy Link'}</span>
          </button>
        </div>

        {/* Actions */}
        <div className="mt-5 grid grid-cols-2 gap-3 print:hidden">
          <button
            onClick={handleDownloadPNG}
            disabled={downloading}
            className="btn-primary py-2.5 text-xs font-bold flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/25"
          >
            <Download size={16} />
            <span>{downloading ? 'Rendering...' : 'Download Standee (PNG)'}</span>
          </button>

          <button
            onClick={handlePrint}
            className="btn-secondary py-2.5 text-xs font-bold flex items-center justify-center gap-2"
          >
            <Printer size={16} />
            <span>Print Poster</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default VenueQRModal;
