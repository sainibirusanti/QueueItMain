import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { useAuth } from '../context/AuthContext.jsx';
import { RatingModal } from '../components/RatingModal.jsx';
import {
  Ticket,
  Clock,
  CheckCircle,
  XCircle,
  Star,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Calendar
} from 'lucide-react';

export const UserHistoryPage = () => {
  const { user, activeTicket } = useAuth();
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  const [ratingModalData, setRatingModalData] = useState(null);

  useEffect(() => {
    fetchUserHistory();
  }, [user]);

  const fetchUserHistory = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/auth/me');
      if (res.data.success && res.data.user.history) {
        setHistory(res.data.user.history.reverse());
      }
    } catch (err) {
      console.error('Failed to fetch user history:', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header */}
      <div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-2">
          <Ticket size={14} />
          <span>Personal Queue Log</span>
        </div>
        <h1 className="text-2xl sm:text-4xl font-extrabold text-white">My Queue Activity</h1>
        <p className="text-xs text-slate-400 mt-1">
          Review your active virtual passes, past counter transactions, and service reviews.
        </p>
      </div>

      {/* Active Token Banner if any */}
      {activeTicket && activeTicket.status === 'waiting' && (
        <div className="glass-panel p-6 border-amber-500/40 bg-gradient-to-r from-amber-950/40 via-slate-900 to-amber-950/40 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-amber-500/20 border border-amber-500/40 text-amber-400 flex items-center justify-center font-black text-2xl">
              {activeTicket.displayToken}
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400">
                Active Ticket In Line
              </div>
              <h3 className="text-lg font-bold text-white">{activeTicket.queueName}</h3>
              <p className="text-xs text-slate-300">
                Position #{activeTicket.position || 1} • ~{Math.round((activeTicket.estimatedWaitSeconds || 0) / 60)} min wait
              </p>
            </div>
          </div>

          <Link
            to={`/ticket/${activeTicket.queueId}`}
            className="btn-primary py-2.5 px-5 text-xs font-bold flex items-center gap-2 whitespace-nowrap self-stretch sm:self-auto"
          >
            <span>Open Live Ticket</span>
            <ChevronRight size={16} />
          </Link>
        </div>
      )}

      {/* History List */}
      <div className="glass-panel overflow-hidden border-white/10">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-lg font-bold text-white">Past Queue History</h3>
          <span className="text-xs text-slate-400">{history.length} Total Sessions</span>
        </div>

        {loading ? (
          <div className="text-center py-12">
            <div className="w-8 h-8 border-3 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
            <p className="text-xs text-slate-400">Loading history...</p>
          </div>
        ) : history.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs">
            <Ticket size={36} className="mx-auto mb-3 opacity-40 text-indigo-400" />
            <p className="text-sm font-semibold text-white mb-1">No queue history yet</p>
            <p className="mb-4">Browse campus venues and join a line to start using QueueIt.</p>
            <Link to="/" className="btn-primary py-2 px-4 text-xs font-bold inline-flex items-center gap-1.5">
              Explore Venues
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-white/5">
            {history.map((item) => (
              <div key={item._id} className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-white/5 transition">
                <div className="flex items-start gap-3.5">
                  <div className="px-3 py-2 rounded-xl bg-slate-900 border border-white/10 font-extrabold text-white text-base shrink-0">
                    {item.displayToken}
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-sm">{item.queueName}</h4>
                    <p className="text-xs text-slate-400">
                      {item.venueName} • {new Date(item.joinedAt).toLocaleDateString()} at {new Date(item.joinedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 self-end sm:self-auto">
                  <span
                    className={`badge-status ${
                      item.status === 'served'
                        ? 'badge-served'
                        : item.status === 'skipped'
                        ? 'badge-skipped'
                        : item.status === 'waiting'
                        ? 'badge-waiting'
                        : 'badge-skipped'
                    }`}
                  >
                    {item.status}
                  </span>

                  {item.status === 'served' && !item.rating && (
                    <button
                      onClick={() => setRatingModalData({ queueId: item.queueId, queueName: item.queueName, tokenNumber: item.tokenNumber })}
                      className="px-2.5 py-1 rounded bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border border-amber-500/30 text-[11px] font-semibold transition flex items-center gap-1"
                    >
                      <Star size={12} /> Rate
                    </button>
                  )}

                  {item.rating && (
                    <div className="flex items-center gap-1 text-amber-400 text-xs font-bold">
                      <Star size={14} className="fill-amber-400" />
                      <span>{item.rating}/5</span>
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Rating Modal if clicked */}
      {ratingModalData && (
        <RatingModal
          isOpen={!!ratingModalData}
          onClose={() => setRatingModalData(null)}
          queueId={ratingModalData.queueId}
          queueName={ratingModalData.queueName}
          tokenNumber={ratingModalData.tokenNumber}
          onRated={() => fetchUserHistory()}
        />
      )}
    </div>
  );
};

export default UserHistoryPage;
