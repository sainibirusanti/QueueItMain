import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import {
  QrCode,
  Sparkles,
  ArrowLeft,
  Clock,
  Users,
  CheckCircle,
  AlertCircle,
  ShieldCheck,
  Building,
  PlusCircle
} from 'lucide-react';

export const QRJoinPage = () => {
  const { queueId } = useParams();
  const navigate = useNavigate();
  const { user, setActiveTicket } = useAuth();
  const { joinQueueRoom, socket } = useSocket();

  const [queue, setQueue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [userName, setUserName] = useState(user ? user.name : '');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    fetchQueueStatus();
    joinQueueRoom(queueId);

    if (socket) {
      socket.on('queue:updated', (payload) => {
        if (payload.queueId === queueId) {
          fetchQueueStatus();
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('queue:updated');
      }
    };
  }, [queueId, joinQueueRoom, socket]);

  const fetchQueueStatus = async () => {
    try {
      const res = await axios.get(`/api/queues/${queueId}/status`);
      if (res.data.success) {
        setQueue(res.data.queue);
        if (res.data.userTicket) {
          setActiveTicket({
            ...res.data.userTicket,
            queueId,
            queueName: res.data.queue.name
          });
        }
      }
    } catch (err) {
      console.error('Failed to load queue status for QR join:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e) => {
    e.preventDefault();
    if (!userName.trim()) {
      setErrorMsg('Please enter your name or nickname to receive your digital ticket.');
      return;
    }

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await axios.post(`/api/queues/${queueId}/join`, {
        userName: userName.trim(),
        notes: notes.trim() || undefined
      });

      if (res.data.success) {
        setActiveTicket(res.data.ticket);
        navigate(`/ticket/${queueId}`);
      }
    } catch (err) {
      if (err.response?.data?.ticket) {
        setActiveTicket(err.response.data.ticket);
        navigate(`/ticket/${queueId}`);
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to join line. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm text-slate-400">Connecting to counter line...</p>
      </div>
    );
  }

  if (!queue) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <AlertCircle size={48} className="text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Counter Not Found</h2>
        <p className="text-xs text-slate-400 mt-1 mb-6">
          This service counter is either inactive or the QR link has expired.
        </p>
        <Link to="/" className="btn-secondary inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Explore Venues
        </Link>
      </div>
    );
  }

  const estMinutes = Math.round((queue.totalEstimatedWaitSeconds || 0) / 60);

  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-8">
      
      {/* Back button */}
      <Link
        to={queue.venue?._id ? `/venue/${queue.venue._id}` : '/'}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-6 transition"
      >
        <ArrowLeft size={16} /> View All {queue.venue?.name || 'Venue'} Counters
      </Link>

      <div className="glass-panel p-6 sm:p-8 border-indigo-500/30 text-center shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none"></div>

        {/* QR Scan Welcome Badge */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 text-xs font-bold uppercase tracking-wider mb-3">
          <QrCode size={14} className="text-emerald-400" />
          <span>QR Check-In Verified</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
          {queue.name}
        </h1>

        <p className="text-xs sm:text-sm text-indigo-300 font-medium mt-1 mb-4">
          📍 {queue.venue?.name} • {queue.venue?.location}
        </p>

        {queue.description && (
          <p className="text-xs text-slate-300 bg-slate-900/60 p-3 rounded-xl border border-white/5 mb-6 leading-relaxed">
            {queue.description}
          </p>
        )}

        {/* Live Wait Stats */}
        <div className="grid grid-cols-3 gap-2 bg-slate-950/70 p-3.5 rounded-2xl border border-white/10 mb-6 text-center">
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold">Now Serving</div>
            <div className="text-xl font-black text-emerald-400 tracking-wider mt-0.5">
              {queue.nowServingDisplay || 'None'}
            </div>
          </div>
          <div className="border-x border-white/10">
            <div className="text-[10px] text-slate-400 uppercase font-bold">In Line</div>
            <div className="text-xl font-black text-white mt-0.5">
              {queue.waitingCount}
            </div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400 uppercase font-bold">Est. Wait</div>
            <div className="text-xl font-black text-amber-400 mt-0.5">
              {estMinutes === 0 ? '< 1m' : `~${estMinutes}m`}
            </div>
          </div>
        </div>

        {/* Paused Alert */}
        {queue.isPaused ? (
          <div className="p-4 bg-amber-950/60 border border-amber-500/40 rounded-2xl text-amber-200 text-xs flex items-center gap-2 text-left mb-4">
            <AlertCircle size={20} className="text-amber-400 shrink-0" />
            <div>
              <div className="font-bold">Queue is Temporarily Paused</div>
              <div>Staff are currently attending to existing line. Please wait a moment.</div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleJoin} className="space-y-4 text-left">
            {errorMsg && (
              <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Your Full Name / Nickname <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={userName}
                onChange={(e) => setUserName(e.target.value)}
                placeholder="e.g. Alex Chen"
                className="w-full px-3.5 py-3 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Special Request / Notes (Optional)
              </label>
              <input
                type="text"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g. Takeaway parcel, quick query, urgent"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full btn-primary py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-xl shadow-indigo-500/25 mt-2"
            >
              <PlusCircle size={18} />
              <span>{submitting ? 'Issuing Digital Token...' : 'Get Live Token & Join Line'}</span>
            </button>
          </form>
        )}

        <div className="mt-6 pt-4 border-t border-white/5 flex items-center justify-center gap-2 text-[11px] text-slate-400">
          <ShieldCheck size={14} className="text-indigo-400" />
          <span>Real-time voice & chime notifications when called</span>
        </div>
      </div>
    </div>
  );
};

export default QRJoinPage;
