import React, { useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import {
  X,
  Download,
  Printer,
  Check,
  Copy,
  ShieldCheck,
  Sparkles,
  Ticket
} from 'lucide-react';

export const QRModal = ({ isOpen, onClose, ticket, queueName, venueName }) => {
  const [downloading, setDownloading] = useState(false);
  const [copied, setCopied] = useState(false);
  const svgRef = useRef(null);

  if (!isOpen || !ticket) return null;

  const qrData = JSON.stringify({
    ticketId: ticket._id,
    tokenNumber: ticket.tokenNumber,
    displayToken: ticket.displayToken,
    queueId: ticket.queueId,
    userName: ticket.userName,
    timestamp: ticket.joinedAt
  });

  const handleCopy = () => {
    navigator.clipboard.writeText(ticket.displayToken);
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
      const width = 600;
      const height = 820;
      canvas.width = width;
      canvas.height = height;

      // 1. Draw Pass Background
      const grad = ctx.createLinearGradient(0, 0, width, height);
      grad.addColorStop(0, '#090d16');
      grad.addColorStop(0.5, '#0f172a');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, width, height);

      // Border & Outer frame
      ctx.strokeStyle = '#6366f1';
      ctx.lineWidth = 4;
      ctx.strokeRect(16, 16, width - 32, height - 32);

      // Card Header
      ctx.fillStyle = '#818cf8';
      ctx.font = 'bold 20px Outfit, Inter, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('QUEUEIT DIGITAL TOKEN PASS', width / 2, 60);

      ctx.fillStyle = '#ffffff';
      ctx.font = '900 28px Outfit, Inter, sans-serif';
      ctx.fillText((queueName || ticket.queueName || 'Service Counter').toUpperCase(), width / 2, 100);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '16px Inter, sans-serif';
      ctx.fillText(venueName ? `📍 ${venueName}` : 'Virtual Campus Queue', width / 2, 128);

      // Big Token Identifier Box
      ctx.fillStyle = 'rgba(99, 102, 241, 0.15)';
      ctx.strokeStyle = '#4f46e5';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(80, 150, width - 160, 110, 16);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#a5b4fc';
      ctx.font = 'bold 15px Inter, sans-serif';
      ctx.fillText('TOKEN NUMBER', width / 2, 182);

      ctx.fillStyle = '#38bdf8';
      ctx.font = '900 52px Outfit, Inter, sans-serif';
      ctx.fillText(ticket.displayToken, width / 2, 240);

      // QR Code Render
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
            const qrSize = 250;
            const qrX = (width - qrSize) / 2;
            const qrY = 280;

            // White rounded box background for QR
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.roundRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36, 18);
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

      // Customer info & timestamp
      const infoY = 590;
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 20px Inter, sans-serif';
      ctx.fillText(`Customer: ${ticket.userName || 'Guest'}`, width / 2, infoY);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '14px Inter, sans-serif';
      ctx.fillText(`Issued: ${new Date(ticket.joinedAt || Date.now()).toLocaleString()}`, width / 2, infoY + 28);

      // Perforated line effect
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(40, infoY + 60);
      ctx.lineTo(width - 40, infoY + 60);
      ctx.stroke();
      ctx.setLineDash([]);

      // Footer instruction
      ctx.fillStyle = '#38bdf8';
      ctx.font = 'bold 15px Inter, sans-serif';
      ctx.fillText('⚡ Show this pass to counter staff when your token is called', width / 2, height - 70);

      ctx.fillStyle = '#64748b';
      ctx.font = '12px Inter, sans-serif';
      ctx.fillText(`Ticket Ref: ${ticket._id || ticket.tokenNumber}`, width / 2, height - 42);

      // Trigger Download
      const link = document.createElement('a');
      link.download = `queueit_token_${ticket.displayToken}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    } catch (err) {
      console.error('Error downloading ticket image:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in print:p-0 print:bg-white">
      <div className="relative w-full max-w-sm glass-panel p-6 border-indigo-500/30 text-center shadow-2xl overflow-y-auto max-h-[95vh] print:max-w-none print:shadow-none print:border-none print:p-4">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition print:hidden"
        >
          <X size={20} />
        </button>

        <div className="inline-flex p-3 rounded-2xl bg-indigo-500/15 text-indigo-300 mb-3 shadow-inner print:hidden">
          <ShieldCheck size={28} />
        </div>

        <h3 className="text-xl font-extrabold text-white print:text-black">Digital Token Ticket</h3>
        <p className="text-xs text-slate-400 mt-0.5 mb-4 print:text-black">
          Present this QR pass at the service counter when your token is called
        </p>

        {/* QR Code Presentation Box */}
        <div
          ref={svgRef}
          className="p-4 bg-white rounded-2xl inline-block shadow-2xl border-4 border-indigo-500/20 mb-4 print:border-black"
        >
          <QRCodeSVG
            value={qrData}
            size={195}
            level="H"
            includeMargin={false}
          />
        </div>

        {/* Token Details Pill */}
        <div className="bg-slate-900/90 rounded-2xl p-3.5 border border-white/10 mb-4 print:bg-slate-100 print:text-black print:border-black">
          <div className="text-[11px] text-indigo-400 font-bold tracking-wider uppercase print:text-black">
            Token Identifier
          </div>
          <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-purple-300 tracking-wider my-0.5 print:text-black">
            {ticket.displayToken}
          </div>
          <div className="text-xs font-semibold text-slate-200 print:text-black">
            {ticket.userName}
          </div>
          <div className="text-[11px] text-slate-400 print:text-black">
            {queueName || ticket.queueName} {venueName ? `• ${venueName}` : ''}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2 print:hidden">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handleDownloadPNG}
              disabled={downloading}
              className="btn-primary py-2.5 text-xs font-bold flex items-center justify-center gap-1.5 shadow-md shadow-indigo-500/20"
            >
              <Download size={15} />
              <span>{downloading ? 'Exporting...' : 'Save Pass (PNG)'}</span>
            </button>

            <button
              onClick={handlePrint}
              className="btn-secondary py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
            >
              <Printer size={15} />
              <span>Print Pass</span>
            </button>
          </div>

          <button
            onClick={handleCopy}
            className="w-full py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/10 text-xs font-semibold flex items-center justify-center gap-1.5 transition"
          >
            {copied ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
            <span>{copied ? 'Copied Token Code!' : 'Copy Token Code'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default QRModal;
