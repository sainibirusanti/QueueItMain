import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { QRModal } from '../components/QRModal.jsx';
import { RatingModal } from '../components/RatingModal.jsx';
import {
  Clock,
  Users,
  QrCode,
  AlertTriangle,
  Sparkles,
  ArrowLeft,
  XCircle,
  RotateCcw,
  Star,
  CheckCircle2,
  Bell,
  Volume2,
  VolumeX,
  ShieldCheck
} from 'lucide-react';
import confetti from 'canvas-confetti';

export const LiveTicketPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, activeTicket, setActiveTicket } = useAuth();
  const { socket, joinQueueRoom } = useSocket();

  const [queueData, setQueueData] = useState(null);
  const [ticket, setTicket] = useState(activeTicket);
  const [loading, setLoading] = useState(true);
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [ratingModalOpen, setRatingModalOpen] = useState(false);
  const [delaying, setDelaying] = useState(false);
  const [leaving, setLeaving] = useState(false);

  useEffect(() => {
    fetchLiveStatus();
    joinQueueRoom(id);

    if (socket) {
      socket.on('queue:updated', (payload) => {
        if (payload.queueId === id) {
          fetchLiveStatus();
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('queue:updated');
      }
    };
  }, [id, joinQueueRoom, socket]);

  const fetchLiveStatus = async () => {
    try {
      const res = await axios.get(`/api/queues/${id}/status`, {
        params: {
          ticketId: ticket?._id,
          tokenNumber: ticket?.tokenNumber
        }
      });

      if (res.data.success) {
        setQueueData(res.data.queue);
        if (res.data.userTicket) {
          const updated = {
            ...res.data.userTicket,
            queueId: id,
            queueName: res.data.queue.name
          };
          setTicket(updated);
          setActiveTicket(updated);

          // If turn just arrived
          if (updated.status === 'serving' && ticket?.status === 'waiting') {
            confetti({ particleCount: 150, spread: 90, origin: { y: 0.5 } });
          }
        }
      }
    } catch (err) {
      console.error('Failed to fetch ticket status:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleImLate = async () => {
    if (!ticket) return;
    setDelaying(true);
    try {
      const res = await axios.post(`/api/queues/${id}/im-late`, {
        ticketId: ticket._id,
        bumpPositions: 3
      });
      if (res.data.success) {
        fetchLiveStatus();
      }
    } catch (err) {
      console.error('Error delaying turn:', err);
    } finally {
      setDelaying(false);
    }
  };

  const handleLeaveQueue = async () => {
    if (!ticket) return;
    if (!window.confirm('Are you sure you want to leave this queue? You will lose your spot.')) return;

    setLeaving(true);
    try {
      await axios.delete(`/api/queues/${id}/leave`, {
        data: { ticketId: ticket._id, tokenNumber: ticket.tokenNumber }
      });
      setActiveTicket(null);
      navigate(`/venue/${queueData?.venue?._id || ''}`);
    } catch (err) {
      console.error('Error leaving queue:', err);
    } finally {
      setLeaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-md mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm text-slate-400">Connecting to real-time live queue...</p>
      </div>
    );
  }

  const isServing = ticket?.status === 'serving';
  const isServed = ticket?.status === 'served';
  const isTopThree = ticket?.position && ticket.position <= 3 && ticket.position > 0;
  const estMinutes = ticket ? Math.round((ticket.estimatedWaitSeconds || 0) / 60) : 0;

  return (
    <div className="max-w-xl mx-auto px-4 sm:px-6 py-8">
      
      {/* Back Link */}
      <Link
        to={queueData?.venue?._id ? `/venue/${queueData.venue._id}` : '/'}
        className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-6 transition"
      >
        <ArrowLeft size={16} /> Back to Venue
      </Link>

      {/* Dynamic Status Alert Banner */}
      {isServing && (
        <div className="p-4 bg-emerald-950/90 border border-emerald-500/50 rounded-2xl mb-6 shadow-xl shadow-emerald-500/20 text-emerald-100 flex items-center gap-3 animate-pulse">
          <Sparkles className="text-emerald-400 shrink-0" size={24} />
          <div>
            <div className="font-extrabold text-sm uppercase tracking-wider">It's Your Turn Now!</div>
            <div className="text-xs text-emerald-200">Please proceed directly to the counter with your token.</div>
          </div>
        </div>
      )}

      {isTopThree && !isServing && (
        <div className="p-4 bg-amber-950/90 border border-amber-500/50 rounded-2xl mb-6 shadow-xl shadow-amber-500/20 text-amber-100 flex items-center gap-3 animate-pulse">
          <Bell className="text-amber-400 shrink-0" size={24} />
          <div>
            <div className="font-extrabold text-sm uppercase tracking-wider">Almost Your Turn!</div>
            <div className="text-xs text-amber-200">You are #{ticket.position} in line. Please get near the service counter.</div>
          </div>
        </div>
      )}

      {/* Main Digital Ticket Card */}
      <div className="ticket-card p-6 sm:p-8 text-center">
        <div className="ticket-notch-left"></div>
        <div className="ticket-notch-right"></div>

        {/* Counter Info */}
        <div className="flex items-center justify-between text-xs text-indigo-300 font-semibold mb-2">
          <span>{queueData?.venue?.name || 'Campus Venue'}</span>
          <span className="flex items-center gap-1.5 text-emerald-400">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></span> Live Line
          </span>
        </div>

        <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
          {queueData?.name || 'Service Counter'}
        </h2>

        <div className="my-6">
          <div className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-1">
            Your Token Number
          </div>
          <div className="text-5xl sm:text-6xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-300 via-white to-purple-300 tracking-wider">
            {ticket?.displayToken || 'V-0'}
          </div>
          <div className="text-xs font-semibold text-slate-300 mt-2">
            Issued to <span className="text-indigo-400">{ticket?.userName || user?.name || 'Guest'}</span>
          </div>
        </div>

        {/* Perforated Ticket Divider */}
        <div className="ticket-divider"></div>

        {/* Live Metrics Grid */}
        <div className="grid grid-cols-3 gap-3 my-6">
          <div className="p-3 bg-white/5 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-400 uppercase font-bold">Now Serving</div>
            <div className="text-xl font-black text-emerald-400 mt-0.5">
              {queueData?.nowServingDisplay || 'None'}
            </div>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-400 uppercase font-bold">Your Position</div>
            <div className="text-xl font-black text-indigo-300 mt-0.5">
              {isServing ? 'Now!' : (ticket?.position ? `#${ticket.position}` : '-')}
            </div>
          </div>

          <div className="p-3 bg-white/5 rounded-xl border border-white/5">
            <div className="text-[10px] text-slate-400 uppercase font-bold">Est. Wait</div>
            <div className="text-xl font-black text-amber-400 mt-0.5">
              {isServing ? '0m' : (estMinutes === 0 ? '< 1m' : `~${estMinutes}m`)}
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="space-y-2.5">
          <button
            onClick={() => setQrModalOpen(true)}
            className="w-full btn-primary py-3 text-xs font-bold flex items-center justify-center gap-2"
          >
            <QrCode size={18} />
            <span>Show QR Ticket for Counter Scan</span>
          </button>

          {!isServing && !isServed && (
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={handleImLate}
                disabled={delaying}
                className="btn-secondary py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
                title="Move back 3 spots in line if you are running late"
              >
                <RotateCcw size={14} />
                <span>{delaying ? 'Pushing...' : "I'm Late (+3 spots)"}</span>
              </button>

              <button
                onClick={handleLeaveQueue}
                disabled={leaving}
                className="btn-danger py-2.5 text-xs font-semibold flex items-center justify-center gap-1.5"
              >
                <XCircle size={14} />
                <span>{leaving ? 'Leaving...' : 'Leave Queue'}</span>
              </button>
            </div>
          )}

          {isServed && (
            <button
              onClick={() => setRatingModalOpen(true)}
              className="w-full btn-success py-3 text-xs font-bold flex items-center justify-center gap-2"
            >
              <Star size={16} />
              <span>Rate Your Counter Experience</span>
            </button>
          )}
        </div>
      </div>

      {/* Helpful Live Info Box */}
      <div className="mt-6 glass-panel p-4 text-xs text-slate-400 space-y-2">
        <div className="flex items-center gap-2 font-semibold text-slate-300">
          <ShieldCheck size={16} className="text-indigo-400" />
          <span>Real-Time WebSockets Active</span>
        </div>
        <p>
          You don't need to refresh this page. Audio chimes and voice announcements will automatically trigger when your turn arrives.
        </p>
      </div>

      {/* QR Ticket Modal */}
      <QRModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        ticket={ticket}
        queueName={queueData?.name}
      />

      {/* Post-Service Rating Modal */}
      <RatingModal
        isOpen={ratingModalOpen}
        onClose={() => setRatingModalOpen(false)}
        queueId={id}
        queueName={queueData?.name}
        tokenNumber={ticket?.tokenNumber}
        onRated={() => {
          setActiveTicket(null);
          navigate('/history');
        }}
      />
    </div>
  );
};

export default LiveTicketPage;
