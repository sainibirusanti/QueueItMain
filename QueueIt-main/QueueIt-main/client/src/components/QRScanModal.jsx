import React, { useState, useEffect, useRef } from 'react';
import { Html5Qrcode, Html5QrcodeSupportedFormats } from 'html5-qrcode';
import {
  QrCode,
  X,
  CheckCircle,
  AlertTriangle,
  Search,
  Check,
  Camera,
  CameraOff,
  Upload,
  RefreshCw,
  Sparkles,
  Volume2,
  Users,
  Clock
} from 'lucide-react';
import axios from 'axios';

export const QRScanModal = ({ isOpen, onClose, queueId, queueName, onTicketValidated }) => {
  const [activeTab, setActiveTab] = useState('camera'); // 'camera' | 'file' | 'manual'
  const [tokenInput, setTokenInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  
  // Camera state
  const [cameraActive, setCameraActive] = useState(false);
  const [cameras, setCameras] = useState([]);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [cameraError, setCameraError] = useState('');
  const scannerRef = useRef(null);
  const fileInputRef = useRef(null);

  // Play audio chime on successful scan
  const playSuccessChime = () => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, audioCtx.currentTime); // D5
      osc.frequency.setValueAtTime(880.00, audioCtx.currentTime + 0.1); // A5
      gain.gain.setValueAtTime(0.2, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.35);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start();
      osc.stop(audioCtx.currentTime + 0.35);
    } catch (e) {
      // AudioContext unavailable
    }
  };

  // Initialize camera list
  useEffect(() => {
    if (isOpen && activeTab === 'camera') {
      startCameraScanner();
    } else {
      stopCameraScanner();
    }

    return () => {
      stopCameraScanner();
    };
  }, [isOpen, activeTab]);

  const startCameraScanner = async () => {
    setCameraError('');
    try {
      const devices = await Html5Qrcode.getCameras();
      if (devices && devices.length > 0) {
        setCameras(devices);
        const backCamera = devices.find(d => d.label.toLowerCase().includes('back') || d.label.toLowerCase().includes('environment'));
        const chosenId = backCamera ? backCamera.id : devices[0].id;
        setSelectedCameraId(chosenId);

        await initScannerWithDevice(chosenId);
      } else {
        setCameraError('No cameras detected on this device. You can still scan by uploading an image or entering the token.');
      }
    } catch (err) {
      console.warn('Camera permission or detection error:', err);
      setCameraError('Camera access was not permitted or is unavailable. Please check browser permissions or use image upload.');
    }
  };

  const initScannerWithDevice = async (deviceId) => {
    try {
      if (scannerRef.current) {
        await stopCameraScanner();
      }

      const html5QrCode = new Html5Qrcode('qr-camera-reader', {
        formatsToSupport: [Html5QrcodeSupportedFormats.QR_CODE],
        verbose: false
      });
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        deviceId,
        {
          fps: 10,
          qrbox: { width: 220, height: 220 },
          aspectRatio: 1.0
        },
        (decodedText) => {
          handleQRDecoded(decodedText);
        },
        (errorMessage) => {
          // ignore frame scan misses
        }
      );
      setCameraActive(true);
    } catch (err) {
      console.error('Failed to start camera:', err);
      setCameraError('Failed to start camera video feed. ' + (err.message || ''));
      setCameraActive(false);
    }
  };

  const stopCameraScanner = async () => {
    if (scannerRef.current && scannerRef.current.isScanning) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        // ignore cleanup error
      }
    }
    scannerRef.current = null;
    setCameraActive(false);
  };

  const handleCameraSwitch = async (newDeviceId) => {
    setSelectedCameraId(newDeviceId);
    await initScannerWithDevice(newDeviceId);
  };

  const handleQRDecoded = (decodedText) => {
    playSuccessChime();
    validateTokenPayload(decodedText);
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const html5QrCode = new Html5Qrcode('qr-file-reader-dummy', { verbose: false });
      const decodedText = await html5QrCode.scanFile(file, true);
      playSuccessChime();
      validateTokenPayload(decodedText);
    } catch (err) {
      setError('No QR code could be detected in the uploaded image. Please try a clearer screenshot.');
    } finally {
      setLoading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const validateTokenPayload = async (rawString) => {
    setLoading(true);
    setError('');
    setResult(null);

    try {
      let payload = { qrData: rawString.trim() };

      const res = await axios.post(`/api/admin/queues/${queueId}/validate-qr`, payload);

      if (res.data.success) {
        setResult(res.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || 'Token verification failed. Token was not found in this queue.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = (e) => {
    if (e) e.preventDefault();
    if (!tokenInput.trim()) return;
    validateTokenPayload(tokenInput.trim());
  };

  const handleQuickServe = async () => {
    try {
      await axios.patch(`/api/admin/queues/${queueId}/serve`);
      if (onTicketValidated) onTicketValidated(result?.ticket);
      onClose();
    } catch (err) {
      console.error('Error serving token:', err);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg glass-panel p-6 sm:p-7 border-indigo-500/30 text-left shadow-2xl overflow-y-auto max-h-[95vh]">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-4">
          <div className="p-3 rounded-2xl bg-emerald-500/15 text-emerald-400">
            <QrCode size={26} />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-white">Counter QR Ticket Validator</h3>
            <p className="text-xs text-slate-400">
              Verify customer token pass at <span className="text-indigo-300 font-semibold">{queueName}</span>
            </p>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="flex items-center gap-2 p-1 bg-slate-900/90 rounded-xl border border-white/10 mb-5">
          <button
            onClick={() => setActiveTab('camera')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'camera' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Camera size={15} />
            <span>Live Camera</span>
          </button>

          <button
            onClick={() => setActiveTab('file')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'file' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Upload size={15} />
            <span>Upload Image</span>
          </button>

          <button
            onClick={() => setActiveTab('manual')}
            className={`flex-1 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition ${
              activeTab === 'manual' ? 'bg-indigo-600 text-white shadow' : 'text-slate-400 hover:text-white'
            }`}
          >
            <Search size={15} />
            <span>Token Search</span>
          </button>
        </div>

        {/* TAB 1: Live Camera Scanner */}
        {activeTab === 'camera' && (
          <div className="space-y-3">
            <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-white/15 min-h-[260px] flex items-center justify-center">
              <div id="qr-camera-reader" className="w-full"></div>

              {cameraError && (
                <div className="p-4 text-center text-xs text-amber-300 max-w-sm">
                  <AlertTriangle size={24} className="mx-auto mb-2 text-amber-400" />
                  <p>{cameraError}</p>
                </div>
              )}
            </div>

            {/* Camera Switcher */}
            {cameras.length > 1 && (
              <div className="flex items-center justify-between text-xs bg-slate-900/80 px-3 py-2 rounded-xl border border-white/5">
                <span className="text-slate-400">Camera Source:</span>
                <select
                  value={selectedCameraId}
                  onChange={(e) => handleCameraSwitch(e.target.value)}
                  className="bg-transparent text-indigo-300 font-semibold focus:outline-none cursor-pointer"
                >
                  {cameras.map((c) => (
                    <option key={c.id} value={c.id} className="bg-slate-900 text-white">
                      {c.label || `Camera ${c.id}`}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: Upload File */}
        {activeTab === 'file' && (
          <div className="p-8 border-2 border-dashed border-white/15 rounded-2xl text-center bg-slate-900/40 hover:bg-slate-900/70 transition cursor-pointer"
            onClick={() => fileInputRef.current?.click()}
          >
            <div id="qr-file-reader-dummy" className="hidden"></div>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={handleFileUpload}
            />
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/15 text-indigo-300 flex items-center justify-center mx-auto mb-3">
              <Upload size={24} />
            </div>
            <div className="text-sm font-bold text-white mb-1">Click to Upload QR Screenshot / Photo</div>
            <div className="text-xs text-slate-400">Supports PNG, JPG, WEBP formats</div>
          </div>
        )}

        {/* TAB 3: Manual Input */}
        {activeTab === 'manual' && (
          <form onSubmit={handleManualSubmit} className="space-y-3">
            <div className="flex gap-2">
              <input
                type="text"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value)}
                placeholder="Enter token display (e.g. V-12 or 12)"
                autoFocus
                className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500"
              />
              <button
                type="submit"
                disabled={loading || !tokenInput.trim()}
                className="btn-primary px-4 py-2.5 text-xs font-bold"
              >
                {loading ? '...' : <Search size={16} />}
              </button>
            </div>
          </form>
        )}

        {/* Error Alert */}
        {error && (
          <div className="mt-4 p-3 bg-red-950/60 border border-red-500/40 rounded-xl flex items-center gap-2 text-xs text-red-200 animate-fade-in">
            <AlertTriangle size={18} className="text-red-400 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Verified Ticket Card Result */}
        {result && result.ticket && (
          <div className="mt-5 p-4 sm:p-5 bg-gradient-to-br from-slate-900 to-indigo-950/70 border border-emerald-500/50 rounded-2xl shadow-xl animate-scale-up">
            <div className="flex items-center justify-between mb-3">
              <span className="badge-status badge-serving text-xs font-bold">
                <CheckCircle size={14} /> Token Verified
              </span>
              <span className="text-[11px] text-slate-400">
                Status: <strong className="text-white uppercase">{result.ticket.status}</strong>
              </span>
            </div>

            <div className="flex items-baseline justify-between mb-2">
              <div className="text-3xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 to-cyan-300">
                {result.ticket.displayToken}
              </div>
              <div className="text-xs text-indigo-300 font-semibold">
                {result.ticket.position === 0
                  ? '⭐ Currently Serving'
                  : result.ticket.position > 0
                  ? `Position #${result.ticket.position} in line`
                  : 'Session Completed'}
              </div>
            </div>

            <div className="space-y-1 text-xs text-slate-300 border-t border-white/10 pt-2.5">
              <div className="flex justify-between">
                <span className="text-slate-400">Customer:</span>
                <strong className="text-white">{result.ticket.userName}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Check-In Time:</span>
                <span>{new Date(result.ticket.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
              </div>
              {result.ticket.notes && (
                <div className="mt-2 p-2 bg-amber-500/10 rounded-lg border border-amber-500/20 text-amber-200 text-[11px]">
                  <strong>Note:</strong> {result.ticket.notes}
                </div>
              )}
            </div>

            {/* Quick Serve Action Button */}
            <button
              onClick={handleQuickServe}
              className="w-full mt-4 btn-success py-3 text-xs font-extrabold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <Check size={18} />
              <span>Call & Serve This Customer Now</span>
            </button>
          </div>
        )}

        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="btn-secondary py-2 px-5 text-xs font-semibold"
          >
            Done / Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default QRScanModal;
