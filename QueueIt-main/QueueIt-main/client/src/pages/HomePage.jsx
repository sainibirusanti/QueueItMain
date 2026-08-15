import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import {
  Search,
  Users,
  Clock,
  ChevronRight,
  Sparkles,
  UtensilsCrossed,
  Dumbbell,
  Laptop,
  Code2,
  Ticket,
  Building,
  Radio,
  TrendingUp,
  ShieldCheck,
  QrCode
} from 'lucide-react';
import { VenueQRModal } from '../components/VenueQRModal.jsx';

const CATEGORY_ICONS = {
  All: Radio,
  Cafeteria: UtensilsCrossed,
  Gym: Dumbbell,
  Lab: Laptop,
  Hackathon: Code2,
  Event: Ticket,
  General: Building
};

export const HomePage = () => {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Venue QR modal state
  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [selectedQRVenue, setSelectedQRVenue] = useState(null);

  const categories = ['All', 'Cafeteria', 'Gym', 'Lab', 'Hackathon', 'Event'];

  useEffect(() => {
    fetchVenues();
  }, [selectedCategory, searchQuery]);

  const fetchVenues = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/venues', {
        params: {
          category: selectedCategory,
          search: searchQuery.trim() || undefined
        }
      });
      if (res.data.success) {
        setVenues(res.data.venues);
      }
    } catch (err) {
      console.error('Failed to fetch venues:', err);
    } finally {
      setLoading(false);
    }
  };

  const getLoadBadge = (waitingCount) => {
    if (waitingCount === 0) {
      return { label: 'No Wait', class: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30' };
    } else if (waitingCount <= 3) {
      return { label: 'Low Wait', class: 'bg-blue-500/20 text-blue-300 border-blue-500/30' };
    } else if (waitingCount <= 6) {
      return { label: 'Moderate', class: 'bg-amber-500/20 text-amber-300 border-amber-500/30' };
    } else {
      return { label: 'High Rush', class: 'bg-red-500/20 text-red-300 border-red-500/30' };
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      {/* Hero Header */}
      <div className="relative overflow-hidden rounded-3xl p-8 sm:p-12 mb-12 border border-indigo-500/20 bg-gradient-to-br from-slate-900/90 via-indigo-950/40 to-slate-900/90 backdrop-blur-xl shadow-2xl">
        <div className="absolute top-0 right-0 -mr-16 -mt-16 w-80 h-80 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 -ml-16 -mb-16 w-80 h-80 rounded-full bg-violet-600/10 blur-3xl pointer-events-none"></div>

        <div className="relative z-10 max-w-3xl">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 text-xs font-semibold uppercase tracking-wider mb-4">
            <Sparkles size={14} className="text-indigo-400" />
            <span>Eliminate Waiting Lines Forever</span>
          </div>

          <h1 className="text-3xl sm:text-5xl lg:text-6xl font-extrabold text-white tracking-tight leading-tight">
            Skip the physical crowd. <br />
            <span className="bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400 bg-clip-text text-transparent">
              Queue virtually in seconds.
            </span>
          </h1>

          <p className="mt-4 text-base sm:text-lg text-slate-300 leading-relaxed max-w-2xl">
            Join counters at cafeterias, gyms, labs, hackathons, and campus events. 
            Track your live token ETA in real-time, get voice chimes when your turn is called, and show your digital QR ticket.
          </p>

          {/* Search Bar */}
          <div className="mt-8 flex flex-col sm:flex-row gap-3 max-w-xl">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search venues, counters, or locations..."
                className="w-full pl-10 pr-4 py-3 bg-slate-950/70 border border-white/15 rounded-xl text-white placeholder-slate-400 text-sm focus:outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30 shadow-inner"
              />
            </div>
            {searchQuery && (
              <button
                onClick={() => setSearchQuery('')}
                className="btn-secondary text-xs px-4 py-2"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-4 mb-8 no-scrollbar">
        {categories.map((cat) => {
          const Icon = CATEGORY_ICONS[cat] || Building;
          const isSelected = selectedCategory === cat;
          return (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold whitespace-nowrap transition-all ${
                isSelected
                  ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-500/30 scale-105'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
              }`}
            >
              <Icon size={16} />
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Venues Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map((n) => (
            <div key={n} className="glass-panel p-6 h-72 animate-pulse flex flex-col justify-between">
              <div className="h-6 bg-white/10 rounded w-2/3"></div>
              <div className="h-4 bg-white/5 rounded w-1/2 my-2"></div>
              <div className="h-20 bg-white/5 rounded my-4"></div>
              <div className="h-10 bg-white/10 rounded"></div>
            </div>
          ))}
        </div>
      ) : venues.length === 0 ? (
        <div className="text-center py-16 glass-panel border-dashed p-12">
          <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4 text-slate-400">
            <Search size={28} />
          </div>
          <h3 className="text-xl font-bold text-white">No venues found</h3>
          <p className="text-sm text-slate-400 mt-1 mb-6">
            Try adjusting your search query or switching to another category.
          </p>
          <button
            onClick={() => {
              setSelectedCategory('All');
              setSearchQuery('');
            }}
            className="btn-primary"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {venues.map((venue) => {
            const loadBadge = getLoadBadge(venue.totalWaitingCount);
            return (
              <div
                key={venue._id}
                className="glass-card-interactive flex flex-col justify-between overflow-hidden group relative border-white/10"
              >
                {/* Top Image Banner */}
                {venue.image && (
                  <div className="h-36 w-full overflow-hidden relative">
                    <img
                      src={venue.image}
                      alt={venue.name}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/40 to-transparent"></div>
                    
                    <div className="absolute top-3 left-3">
                      <span className="px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider bg-black/60 backdrop-blur-md text-slate-200 border border-white/20">
                        {venue.category}
                      </span>
                    </div>

                    <div className="absolute top-3 right-3">
                      <span className={`px-2.5 py-1 rounded-md text-[11px] font-bold uppercase tracking-wider border backdrop-blur-md ${loadBadge.class}`}>
                        {loadBadge.label}
                      </span>
                    </div>
                  </div>
                )}

                <div className="p-6 flex-1 flex flex-col justify-between">
                  <div>
                    <h3 className="text-xl font-bold text-white group-hover:text-indigo-400 transition-colors">
                      {venue.name}
                    </h3>
                    <p className="text-xs text-indigo-300/80 font-medium mt-0.5 mb-2">
                      📍 {venue.location}
                    </p>
                    <p className="text-xs text-slate-300 line-clamp-2 mb-4">
                      {venue.description}
                    </p>

                    {/* Active Queues Snippet */}
                    <div className="space-y-2 mb-6">
                      <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                        Active Counters ({venue.queues?.length || 0})
                      </div>
                      {venue.queues?.slice(0, 3).map((q) => (
                        <div
                          key={q._id}
                          className="flex items-center justify-between p-2 rounded-lg bg-white/5 border border-white/5 text-xs"
                        >
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-indigo-300">{q.tokenPrefix}</span>
                            <span className="text-slate-200 truncate max-w-[140px]">{q.name}</span>
                          </div>
                          <div className="flex items-center gap-3 text-slate-400">
                            <span>Serving: <strong className="text-emerald-400">{q.nowServingDisplay || 'None'}</strong></span>
                            <span>•</span>
                            <span><strong>{q.waitingCount}</strong> waiting</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Action Link & QR Standee */}
                  <div className="grid grid-cols-5 gap-2">
                    <Link
                      to={`/venue/${venue._id}`}
                      className="col-span-4 btn-primary py-2.5 text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <span>View Counters & Join</span>
                      <ChevronRight size={16} />
                    </Link>

                    <button
                      onClick={() => {
                        setSelectedQRVenue(venue);
                        setQrModalOpen(true);
                      }}
                      className="py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-cyan-300 border border-white/10 flex items-center justify-center transition"
                      title="View & Download Venue QR Standee Poster"
                    >
                      <QrCode size={18} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Venue QR Modal */}
      <VenueQRModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        venue={selectedQRVenue}
      />
    </div>
  );
};

export default HomePage;
