import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { useSocket } from '../context/SocketContext.jsx';
import { WalkInModal } from '../components/WalkInModal.jsx';
import { QRScanModal } from '../components/QRScanModal.jsx';
import { VenueQRModal } from '../components/VenueQRModal.jsx';
import {
  Play,
  SkipForward,
  Pause,
  RotateCcw,
  UserPlus,
  QrCode,
  Users,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  Volume2,
  ChevronDown,
  Layers,
  Sparkles
} from 'lucide-react';

export const AdminDashboard = () => {
  const { user, role } = useAuth();
  const { socket, joinQueueRoom } = useSocket();

  const [venues, setVenues] = useState([]);
  const [selectedVenueId, setSelectedVenueId] = useState('');
  const [selectedQueueId, setSelectedQueueId] = useState('');
  const [queueDetails, setQueueDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);

  const [walkInModalOpen, setWalkInModalOpen] = useState(false);
  const [qrScanModalOpen, setQrScanModalOpen] = useState(false);
  const [qrModalOpen, setQrModalOpen] = useState(false);

  useEffect(() => {
    fetchVenues();
  }, []);

  useEffect(() => {
    if (selectedQueueId) {
      fetchAdminQueueDetails();
      joinQueueRoom(selectedQueueId);
    }
  }, [selectedQueueId]);

  useEffect(() => {
    if (socket) {
      socket.on('queue:updated', (payload) => {
        if (payload.queueId === selectedQueueId) {
          fetchAdminQueueDetails();
        }
      });
    }

    return () => {
      if (socket) {
        socket.off('queue:updated');
      }
    };
  }, [socket, selectedQueueId]);

  const fetchVenues = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/venues');
      if (res.data.success && res.data.venues.length > 0) {
        setVenues(res.data.venues);
        const initialVenue = res.data.venues[0];
        setSelectedVenueId(initialVenue._id);
        if (initialVenue.queues && initialVenue.queues.length > 0) {
          setSelectedQueueId(initialVenue.queues[0]._id);
        }
      }
    } catch (err) {
      console.error('Failed to fetch admin venues:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchAdminQueueDetails = async () => {
    if (!selectedQueueId) return;
    try {
      const res = await axios.get(`/api/admin/queues/${selectedQueueId}`);
      if (res.data.success) {
        setQueueDetails(res.data.queue);
      }
    } catch (err) {
      console.error('Failed to fetch admin queue details:', err);
    }
  };

  const handleVenueChange = (venueId) => {
    setSelectedVenueId(venueId);
    const v = venues.find((x) => x._id === venueId);
    if (v && v.queues && v.queues.length > 0) {
      setSelectedQueueId(v.queues[0]._id);
    } else {
      setSelectedQueueId('');
      setQueueDetails(null);
    }
  };

  const handleServeNext = async () => {
    if (!selectedQueueId) return;
    setActionLoading(true);
    try {
      await axios.patch(`/api/admin/queues/${selectedQueueId}/serve`);
      fetchAdminQueueDetails();
    } catch (err) {
      console.error('Error serving next user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleSkip = async (ticketId) => {
    if (!selectedQueueId) return;
    setActionLoading(true);
    try {
      await axios.patch(`/api/admin/queues/${selectedQueueId}/skip`, { ticketId });
      fetchAdminQueueDetails();
    } catch (err) {
      console.error('Error skipping user:', err);
    } finally {
      setActionLoading(false);
    }
  };

  const handleTogglePause = async () => {
    if (!selectedQueueId) return;
    try {
      await axios.patch(`/api/admin/queues/${selectedQueueId}/pause`);
      fetchAdminQueueDetails();
    } catch (err) {
      console.error('Error toggling queue pause:', err);
    }
  };

  const handleResetQueue = async () => {
    if (!selectedQueueId) return;
    if (!window.confirm('Reset this entire queue and token counter to 0 for today?')) return;

    try {
      await axios.post(`/api/admin/queues/${selectedQueueId}/reset`);
      fetchAdminQueueDetails();
    } catch (err) {
      console.error('Error resetting queue:', err);
    }
  };

  const currentVenue = venues.find((v) => v._id === selectedVenueId);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Header & Venue/Queue Switchers */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <span>Admin Queue Control Desk</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white">Live Operations Hub</h1>
          <p className="text-xs text-slate-400 mt-1">
            Manage active tokens, call customers, issue walk-in passes, and scan verification QR tickets in real-time.
          </p>
        </div>

        {/* Venue & Counter Dropdowns */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-slate-900/90 border border-white/10 p-1.5 rounded-xl">
            <span className="text-xs text-slate-400 pl-2 font-medium">Venue:</span>
            <select
              value={selectedVenueId}
              onChange={(e) => handleVenueChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-white pr-4 py-1.5 focus:outline-none cursor-pointer"
            >
              {venues.map((v) => (
                <option key={v._id} value={v._id} className="bg-slate-900 text-white">
                  {v.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/90 border border-white/10 p-1.5 rounded-xl">
            <span className="text-xs text-slate-400 pl-2 font-medium">Counter:</span>
            <select
              value={selectedQueueId}
              onChange={(e) => setSelectedQueueId(e.target.value)}
              className="bg-transparent text-xs font-bold text-indigo-300 pr-4 py-1.5 focus:outline-none cursor-pointer"
            >
              {currentVenue?.queues?.map((q) => (
                <option key={q._id} value={q._id} className="bg-slate-900 text-white">
                  {q.name} ({q.tokenPrefix})
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {loading || !queueDetails ? (
        <div className="text-center py-20 glass-panel">
          <div className="w-12 h-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-sm text-slate-400">Loading live operational console...</p>
        </div>
      ) : (
        <div className="space-y-8">
          
          {/* Top Real-Time Control Command Deck */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Main "Now Serving" Calling Terminal */}
            <div className="lg:col-span-2 glass-panel p-6 sm:p-8 border-indigo-500/30 flex flex-col justify-between relative overflow-hidden bg-gradient-to-br from-slate-900/95 via-indigo-950/40 to-slate-900/95">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-extrabold uppercase tracking-wider text-indigo-400">
                    Live Counter: {queueDetails.name}
                  </span>
                  {queueDetails.isPaused && (
                    <span className="px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px] font-bold uppercase">
                      Queue Paused
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={handleTogglePause}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border flex items-center gap-1.5 transition ${
                      queueDetails.isPaused
                        ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        : 'bg-white/5 text-slate-300 hover:text-white border-white/10'
                    }`}
                  >
                    {queueDetails.isPaused ? <Play size={14} /> : <Pause size={14} />}
                    <span>{queueDetails.isPaused ? 'Resume Intake' : 'Pause Intake'}</span>
                  </button>

                  <button
                    onClick={handleResetQueue}
                    className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-400 hover:text-red-300 border border-white/10 transition"
                    title="Reset counter for the day"
                  >
                    <RotateCcw size={16} />
                  </button>
                </div>
              </div>

              {/* Now Serving Big Display */}
              <div className="py-6 text-center my-auto">
                <div className="text-xs uppercase tracking-widest text-slate-400 font-bold mb-2">
                  Now Serving At Counter
                </div>
                <div className="text-6xl sm:text-7xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-300 via-teal-200 to-cyan-300 tracking-wider">
                  {queueDetails.nowServingDisplay || 'None'}
                </div>
                {queueDetails.currentServingUser && (
                  <div className="text-sm font-semibold text-slate-200 mt-2">
                    Customer: <span className="text-indigo-400">{queueDetails.currentServingUser.userName}</span>
                  </div>
                )}
              </div>

              {/* Control Action Buttons */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-4 border-t border-white/10">
                <button
                  onClick={handleServeNext}
                  disabled={actionLoading}
                  className="btn-success py-3.5 text-sm font-bold flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/25"
                >
                  <Play size={18} />
                  <span>Call Next Customer (Serve)</span>
                </button>

                <button
                  onClick={() => handleSkip()}
                  disabled={actionLoading || !queueDetails.currentServingUser}
                  className="btn-secondary py-3.5 text-sm font-bold flex items-center justify-center gap-2 text-slate-300 hover:text-red-300"
                >
                  <SkipForward size={18} />
                  <span>Skip Current Token (No-Show)</span>
                </button>
              </div>
            </div>

            {/* Quick Action Tools & Metric Card */}
            <div className="space-y-4 flex flex-col justify-between">
              
              {/* Quick Actions Panel */}
              <div className="glass-panel p-5 space-y-3">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-400 mb-1">
                  Manager Quick Tools
                </div>

                <button
                  onClick={() => setWalkInModalOpen(true)}
                  className="w-full btn-primary py-2.5 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <UserPlus size={16} />
                  <span>+ Issue Walk-In Token</span>
                </button>

                <button
                  onClick={() => setQrScanModalOpen(true)}
                  className="w-full btn-secondary py-2.5 text-xs font-bold flex items-center justify-center gap-2"
                >
                  <QrCode size={16} />
                  <span>Scan & Validate QR Ticket</span>
                </button>

                <button
                  onClick={() => setQrModalOpen(true)}
                  className="w-full py-2.5 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/30 text-xs font-bold flex items-center justify-center gap-2 transition"
                >
                  <Sparkles size={16} className="text-cyan-400" />
                  <span>Generate Counter QR Poster</span>
                </button>
              </div>

              {/* Day Throughput Metrics */}
              <div className="glass-panel p-5 grid grid-cols-3 gap-2 text-center">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Waiting</div>
                  <div className="text-2xl font-black text-amber-400 mt-1">
                    {queueDetails.waitingUsers?.length || 0}
                  </div>
                </div>

                <div className="border-x border-white/10">
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Served</div>
                  <div className="text-2xl font-black text-emerald-400 mt-1">
                    {queueDetails.servedCount || 0}
                  </div>
                </div>

                <div>
                  <div className="text-[10px] text-slate-400 uppercase font-bold">Skipped</div>
                  <div className="text-2xl font-black text-red-400 mt-1">
                    {queueDetails.skippedCount || 0}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Live Waiting Queue Table */}
          <div className="glass-panel overflow-hidden border-white/10">
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <div>
                <h3 className="text-lg font-bold text-white">Live Waiting Queue ({queueDetails.waitingUsers?.length || 0})</h3>
                <p className="text-xs text-slate-400">Real-time list of visitors currently waiting in line</p>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-white/5 border border-white/10 text-indigo-300">
                Avg Service: {queueDetails.averageServiceTime}s
              </span>
            </div>

            {queueDetails.waitingUsers?.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-xs">
                <Users size={32} className="mx-auto mb-2 opacity-50" />
                No visitors currently waiting in this line.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-900/80 text-slate-400 uppercase font-semibold border-b border-white/10">
                    <tr>
                      <th className="py-3 px-4">Position</th>
                      <th className="py-3 px-4">Token #</th>
                      <th className="py-3 px-4">Customer Name</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Joined Time</th>
                      <th className="py-3 px-4">Notes</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-slate-200">
                    {queueDetails.waitingUsers?.map((item, index) => (
                      <tr key={item._id} className="hover:bg-white/5 transition">
                        <td className="py-3 px-4 font-bold text-indigo-400">
                          #{index + 1}
                        </td>
                        <td className="py-3 px-4 font-extrabold text-white text-sm">
                          {item.displayToken}
                        </td>
                        <td className="py-3 px-4 font-medium">
                          {item.userName}
                        </td>
                        <td className="py-3 px-4">
                          {item.isWalkIn ? (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                              Walk-In
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-500/30">
                              Remote App
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-slate-400">
                          {new Date(item.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-4 text-slate-400 italic max-w-xs truncate">
                          {item.notes || '-'}
                        </td>
                        <td className="py-3 px-4 text-right space-x-2">
                          <button
                            onClick={() => handleSkip(item._id)}
                            className="px-2.5 py-1 rounded bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 text-[11px] font-semibold transition"
                          >
                            Skip
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Walk-in Customer Creation Modal */}
      <WalkInModal
        isOpen={walkInModalOpen}
        onClose={() => setWalkInModalOpen(false)}
        queueId={selectedQueueId}
        queueName={queueDetails?.name}
        onWalkInCreated={() => fetchAdminQueueDetails()}
      />

      {/* QR Ticket Validation Modal */}
      <QRScanModal
        isOpen={qrScanModalOpen}
        onClose={() => setQrScanModalOpen(false)}
        queueId={selectedQueueId}
        queueName={queueDetails?.name}
        onTicketValidated={() => fetchAdminQueueDetails()}
      />

      {/* Venue / Counter QR Poster Modal */}
      <VenueQRModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        venue={currentVenue}
        counter={currentVenue?.queues?.find(q => q._id === selectedQueueId)}
      />
    </div>
  );
};

export default AdminDashboard;
