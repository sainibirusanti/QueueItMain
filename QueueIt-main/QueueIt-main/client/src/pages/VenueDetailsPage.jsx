import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import {
  ArrowLeft,
  Clock,
  Users,
  Sparkles,
  CheckCircle,
  AlertCircle,
  PlayCircle,
  PauseCircle,
  PlusCircle,
  ChevronRight,
  ShieldCheck,
  UserCheck,
  QrCode
} from 'lucide-react';
import { VenueQRModal } from '../components/VenueQRModal.jsx';

export const VenueDetailsPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, setActiveTicket } = useAuth();
  const { joinVenueRoom, socket } = useSocket();

  const [venue, setVenue] = useState(null);
  const [loading, setLoading] = useState(true);
  const [selectedQueue, setSelectedQueue] = useState(null);
  const [joinModalOpen, setJoinModalOpen] = useState(false);
  const [guestName, setGuestName] = useState(user ? user.name : '');
  const [guestNotes, setGuestNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // QR Modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrCounter, setQrCounter] = useState(null);

  useEffect(() => {
    fetchVenue();
    joinVenueRoom(id);

    if (socket) {
      socket.on('venue:queue_updated', () => {
        fetchVenue();
      });
      socket.on('global:queue_updated', () => {
        fetchVenue();
      });
    }

    return () => {
      if (socket) {
        socket.off('venue:queue_updated');
        socket.off('global:queue_updated');
      }
    };
  }, [id, joinVenueRoom, socket]);

  const fetchVenue = async () => {
    try {
      const res = await axios.get(`/api/venues/${id}`);
      if (res.data.success) {
        setVenue(res.data.venue);
      }
    } catch (err) {
      console.error('Failed to load venue:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenJoinModal = (queue) => {
    setSelectedQueue(queue);
    setGuestName(user ? user.name : '');
    setGuestNotes('');
    setErrorMsg('');
    setJoinModalOpen(true);
  };

  const handleJoinQueue = async (e) => {
    e.preventDefault();
    if (!selectedQueue) return;

    setSubmitting(true);
    setErrorMsg('');

    try {
      const res = await axios.post(`/api/queues/${selectedQueue._id}/join`, {
        userName: guestName.trim() || undefined,
        notes: guestNotes.trim() || undefined
      });

      if (res.data.success) {
        setActiveTicket(res.data.ticket);
        setJoinModalOpen(false);
        navigate(`/ticket/${selectedQueue._id}`);
      }
    } catch (err) {
      if (err.response?.data?.ticket) {
        // User is already in queue
        setActiveTicket(err.response.data.ticket);
        setJoinModalOpen(false);
        navigate(`/ticket/${selectedQueue._id}`);
      } else {
        setErrorMsg(err.response?.data?.message || 'Failed to join queue. Please try again.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 text-center">
        <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
        <p className="text-sm text-slate-400">Loading venue counters...</p>
      </div>
    );
  }

  if (!venue) {
    return (
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <AlertCircle size={48} className="text-red-400 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white">Venue not found</h2>
        <Link to="/" className="btn-secondary mt-4 inline-flex items-center gap-2">
          <ArrowLeft size={16} /> Back to Venues
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Back button */}
      <Link to="/" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-400 hover:text-white mb-6 transition">
        <ArrowLeft size={16} /> Back to Venues Directory
      </Link>

      {/* Venue Header Banner */}
      <div className="glass-panel overflow-hidden border-indigo-500/20 mb-10">
        {venue.image && (
          <div className="h-56 sm:h-72 w-full relative overflow-hidden">
            <img src={venue.image} alt={venue.name} className="w-full h-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/50 to-transparent"></div>
            
            <div className="absolute bottom-6 left-6 right-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <span className="px-3 py-1 rounded-md text-xs font-bold uppercase tracking-wider bg-indigo-600 text-white shadow-lg mb-2 inline-block">
                  {venue.category}
                </span>
                <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
                  {venue.name}
                </h1>
                <p className="text-xs sm:text-sm text-indigo-300 font-medium mt-1">
                  📍 {venue.location}
                </p>
              </div>

              {/* Venue QR Standee Action */}
              <button
                onClick={() => {
                  setQrCounter(null);
                  setQrModalOpen(true);
                }}
                className="px-4 py-2.5 rounded-xl bg-slate-900/90 hover:bg-slate-900 text-cyan-300 border border-cyan-500/40 text-xs font-bold flex items-center gap-2 shadow-xl backdrop-blur-md transition self-start sm:self-auto hover:scale-105"
              >
                <QrCode size={16} className="text-cyan-400" />
                <span>Venue QR Standee</span>
              </button>
            </div>
          </div>
        )}

        <div className="p-6 sm:p-8 bg-slate-900/60 border-t border-white/10">
          <p className="text-sm text-slate-300 max-w-3xl leading-relaxed">
            {venue.description}
          </p>
        </div>
      </div>

      {/* Available Counters / Queues Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-white">Active Service Counters</h2>
          <p className="text-xs text-slate-400 mt-0.5">Select a counter below to join virtually or scan its QR standee</p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-white/5 border border-white/10 text-slate-300">
          {venue.queues?.length || 0} Counters Active
        </span>
      </div>

      {/* Queues List */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {venue.queues?.map((q) => {
          const estMinutes = Math.round((q.estimatedWaitSeconds || 0) / 60);

          return (
            <div
              key={q._id}
              className={`glass-panel p-6 border-white/10 flex flex-col justify-between relative overflow-hidden transition-all ${
                q.isPaused ? 'opacity-70 grayscale-[0.3]' : 'hover:border-indigo-500/40'
              }`}
            >
              {q.isPaused && (
                <div className="absolute top-3 right-3 bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
                  <PauseCircle size={12} /> Paused by Admin
                </div>
              )}

              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-400 mb-1">
                      <span className="w-2 h-2 rounded-full bg-indigo-400"></span>
                      Prefix [{q.tokenPrefix}]
                    </div>
                    <h3 className="text-lg font-bold text-white">{q.name}</h3>
                  </div>

                  <button
                    onClick={() => {
                      setQrCounter(q);
                      setQrModalOpen(true);
                    }}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-cyan-300 border border-white/10 transition"
                    title="View & Download Counter QR Standee"
                  >
                    <QrCode size={16} />
                  </button>
                </div>

                <p className="text-xs text-slate-300 line-clamp-2 mb-6">
                  {q.description || 'Standard service counter.'}
                </p>

                {/* Counter Live Statistics Grid */}
                <div className="grid grid-cols-3 gap-2 bg-slate-950/60 p-3 rounded-xl border border-white/5 mb-6 text-center">
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Now Serving</div>
                    <div className="text-lg font-extrabold text-emerald-400 tracking-wider">
                      {q.nowServingDisplay || 'None'}
                    </div>
                  </div>
                  <div className="border-x border-white/5">
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">In Line</div>
                    <div className="text-lg font-extrabold text-white">
                      {q.waitingCount}
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400 uppercase font-semibold">Est. Wait</div>
                    <div className="text-lg font-extrabold text-amber-400">
                      {estMinutes === 0 ? '< 1m' : `~${estMinutes}m`}
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="grid grid-cols-4 gap-2">
                <button
                  disabled={q.isPaused}
                  onClick={() => handleOpenJoinModal(q)}
                  className={`col-span-3 py-3 rounded-xl font-bold text-xs flex items-center justify-center gap-2 transition ${
                    q.isPaused
                      ? 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      : 'btn-primary shadow-lg shadow-indigo-500/20'
                  }`}
                >
                  <PlusCircle size={16} />
                  <span>Join {q.name} Line</span>
                </button>

                <button
                  onClick={() => {
                    setQrCounter(q);
                    setQrModalOpen(true);
                  }}
                  className="py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 hover:text-white flex items-center justify-center transition"
                  title="Generate Counter QR Standee"
                >
                  <QrCode size={18} />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Join Queue Modal */}
      {joinModalOpen && selectedQueue && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-md glass-panel p-6 border-indigo-500/30 text-left shadow-2xl">
            <h3 className="text-xl font-bold text-white">Join {selectedQueue.name}</h3>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              Confirm your details below to get an instant digital token ticket.
            </p>

            {errorMsg && (
              <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-400 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <form onSubmit={handleJoinQueue} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Your Full Name / Nickname
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder="e.g. Alex Chen"
                  className="w-full px-3.5 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Special Notes / Request (Optional)
                </label>
                <input
                  type="text"
                  value={guestNotes}
                  onChange={(e) => setGuestNotes(e.target.value)}
                  placeholder="e.g. Takeaway parcel, 2 guests, urgent inquiry"
                  className="w-full px-3.5 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
                />
              </div>

              <div className="p-3 bg-slate-950/80 rounded-xl border border-white/5 text-xs text-slate-400 space-y-1">
                <div className="flex justify-between">
                  <span>Current Queue Length:</span>
                  <strong className="text-white">{selectedQueue.waitingCount} people ahead</strong>
                </div>
                <div className="flex justify-between">
                  <span>Estimated Wait Time:</span>
                  <strong className="text-amber-400">~{Math.round((selectedQueue.estimatedWaitSeconds || 0) / 60)} minutes</strong>
                </div>
              </div>

              <div className="pt-2 flex gap-3">
                <button
                  type="button"
                  onClick={() => setJoinModalOpen(false)}
                  className="w-1/3 btn-secondary py-2.5 text-sm"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-2/3 btn-primary py-2.5 text-sm"
                >
                  {submitting ? 'Generating Token...' : 'Confirm & Join Queue'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Venue / Counter QR Modal */}
      <VenueQRModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        venue={venue}
        counter={qrCounter}
      />
    </div>
  );
};

export default VenueDetailsPage;
