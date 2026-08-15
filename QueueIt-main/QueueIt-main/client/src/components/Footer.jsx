import React from 'react';
import { Radio, Heart, Sparkles } from 'lucide-react';

export const Footer = () => {
  return (
    <footer className="mt-20 border-t border-white/10 bg-slate-950/60 backdrop-blur-md py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-indigo-600/30 flex items-center justify-center text-indigo-400">
            <Radio size={14} />
          </div>
          <span className="font-bold text-slate-200">QueueIt</span> — Virtual Queue Management System
        </div>

        <div className="flex items-center gap-4 text-slate-400">
          <span>Real-Time WebSockets</span>
          <span>•</span>
          <span>Dynamic ETA</span>
          <span>•</span>
          <span>Voice Alerts</span>
          <span>•</span>
          <span>QR Verification</span>
        </div>

        <div className="flex items-center gap-1 text-slate-400">
          Built with MERN Stack
        </div>
      </div>
    </footer>
  );
};

export default Footer;
