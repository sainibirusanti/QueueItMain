import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  ShieldAlert,
  Building,
  Plus,
  Layers,
  Sparkles,
  CheckCircle,
  AlertCircle,
  Trash2,
  Edit,
  Settings,
  Clock,
  Hash,
  Search,
  QrCode,
  Users,
  Eye,
  Power,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  MapPin
} from 'lucide-react';
import { VenueFormModal } from '../components/VenueFormModal.jsx';
import { CounterFormModal } from '../components/CounterFormModal.jsx';
import { VenueQRModal } from '../components/VenueQRModal.jsx';

export const SuperAdminPage = () => {
  const [venues, setVenues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');

  // Modals state
  const [venueModalOpen, setVenueModalOpen] = useState(false);
  const [editingVenue, setEditingVenue] = useState(null);

  const [counterModalOpen, setCounterModalOpen] = useState(false);
  const [counterTargetVenue, setCounterTargetVenue] = useState(null);
  const [editingCounter, setEditingCounter] = useState(null);

  const [qrModalOpen, setQrModalOpen] = useState(false);
  const [qrTargetVenue, setQrTargetVenue] = useState(null);
  const [qrTargetCounter, setQrTargetCounter] = useState(null);

  const [notification, setNotification] = useState({ type: '', message: '' });

  const categories = ['All', 'Cafeteria', 'Gym', 'Lab', 'Hackathon', 'Event', 'Clinic', 'General'];

  useEffect(() => {
    fetchVenues();
  }, [selectedCategory, searchQuery]);

  const fetchVenues = async () => {
    try {
      setLoading(true);
      const res = await axios.get('/api/venues', {
        params: {
          includeInactive: 'true',
          category: selectedCategory !== 'All' ? selectedCategory : undefined,
          search: searchQuery.trim() || undefined
        }
      });
      if (res.data.success) {
        setVenues(res.data.venues);
      }
    } catch (err) {
      console.error('Failed to load venues for superadmin:', err);
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type, message) => {
    setNotification({ type, message });
    setTimeout(() => setNotification({ type: '', message: '' }), 4000);
  };

  // Venue actions
  const handleOpenAddVenue = () => {
    setEditingVenue(null);
    setVenueModalOpen(true);
  };

  const handleOpenEditVenue = (venue) => {
    setEditingVenue(venue);
    setVenueModalOpen(true);
  };

  const handleToggleVenueStatus = async (venueId) => {
    try {
      const res = await axios.patch(`/api/venues/${venueId}/status`);
      if (res.data.success) {
        showNotification('success', res.data.message);
        fetchVenues();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Failed to toggle venue status');
    }
  };

  const handleDeleteVenue = async (venue) => {
    if (!window.confirm(`Are you sure you want to permanently delete "${venue.name}" and all its counters? This cannot be undone.`)) {
      return;
    }

    try {
      const res = await axios.delete(`/api/venues/${venue._id}?permanent=true`);
      if (res.data.success) {
        showNotification('success', 'Venue permanently deleted');
        fetchVenues();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Failed to delete venue');
    }
  };

  // Counter actions
  const handleOpenAddCounter = (venue) => {
    setCounterTargetVenue(venue);
    setEditingCounter(null);
    setCounterModalOpen(true);
  };

  const handleOpenEditCounter = (venue, counter) => {
    setCounterTargetVenue(venue);
    setEditingCounter(counter);
    setCounterModalOpen(true);
  };

  const handleDeleteCounter = async (venue, counter) => {
    if (!window.confirm(`Delete counter "${counter.name}" from ${venue.name}?`)) return;

    try {
      const res = await axios.delete(`/api/venues/${venue._id}/queues/${counter._id}?permanent=true`);
      if (res.data.success) {
        showNotification('success', 'Service counter deleted successfully');
        fetchVenues();
      }
    } catch (err) {
      showNotification('error', err.response?.data?.message || 'Failed to delete counter');
    }
  };

  // QR Modal triggers
  const handleOpenVenueQR = (venue) => {
    setQrTargetVenue(venue);
    setQrTargetCounter(null);
    setQrModalOpen(true);
  };

  const handleOpenCounterQR = (venue, counter) => {
    setQrTargetVenue(venue);
    setQrTargetCounter(counter);
    setQrModalOpen(true);
  };

  // Compute System Totals
  const totalCounters = venues.reduce((acc, v) => acc + (v.queues?.length || 0), 0);
  const totalWaiting = venues.reduce((acc, v) => acc + (v.totalWaitingCount || 0), 0);
  const activeVenuesCount = venues.filter(v => v.isActive !== false).length;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      
      {/* Header & Page Title */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-purple-500/10 border border-purple-500/30 text-purple-300 text-xs font-semibold uppercase tracking-wider mb-2">
            <ShieldAlert size={14} />
            <span>Master Administration Suite</span>
          </div>
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
            Venues & Counters Management
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Create and edit campus locations, add specialized queue counters, generate QR standee posters, and manage global service flows.
          </p>
        </div>

        <button
          onClick={handleOpenAddVenue}
          className="btn-primary py-3 px-5 text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 flex items-center justify-center gap-2 shadow-lg shadow-purple-500/25 self-start md:self-auto"
        >
          <Plus size={18} />
          <span>+ Add New Venue</span>
        </button>
      </div>

      {/* Notification toast */}
      {notification.message && (
        <div
          className={`p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-medium animate-fade-in ${
            notification.type === 'success'
              ? 'bg-emerald-950/80 border border-emerald-500/40 text-emerald-200'
              : 'bg-red-950/80 border border-red-500/40 text-red-200'
          }`}
        >
          {notification.type === 'success' ? (
            <CheckCircle size={18} className="text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle size={18} className="text-red-400 shrink-0" />
          )}
          <span>{notification.message}</span>
        </div>
      )}

      {/* KPI Overview Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-panel p-5 border-purple-500/20">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">Total Venues</span>
            <Building size={18} className="text-purple-400" />
          </div>
          <div className="text-3xl font-black text-white">{venues.length}</div>
          <div className="text-[11px] text-emerald-400 mt-1 font-medium">
            {activeVenuesCount} Active & Operational
          </div>
        </div>

        <div className="glass-panel p-5 border-indigo-500/20">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">Service Counters</span>
            <Layers size={18} className="text-indigo-400" />
          </div>
          <div className="text-3xl font-black text-white">{totalCounters}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Across all campus facilities
          </div>
        </div>

        <div className="glass-panel p-5 border-amber-500/20">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">Live Queue Load</span>
            <Users size={18} className="text-amber-400" />
          </div>
          <div className="text-3xl font-black text-amber-400">{totalWaiting}</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Visitors currently in line
          </div>
        </div>

        <div className="glass-panel p-5 border-cyan-500/20">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs font-semibold uppercase">QR Ecosystem</span>
            <QrCode size={18} className="text-cyan-400" />
          </div>
          <div className="text-3xl font-black text-cyan-400">Ready</div>
          <div className="text-[11px] text-slate-400 mt-1">
            Printable posters & camera scanner
          </div>
        </div>
      </div>

      {/* Search & Category Filter Bar */}
      <div className="flex flex-col sm:flex-row gap-3 items-center justify-between">
        {/* Search */}
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search venues, counters, or locations..."
            className="w-full pl-9 pr-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500"
          />
        </div>

        {/* Category Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto pb-2 sm:pb-0 no-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition ${
                selectedCategory === cat
                  ? 'bg-purple-600 text-white shadow-md'
                  : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Venues & Counters Comprehensive List */}
      {loading ? (
        <div className="text-center py-20 glass-panel">
          <div className="w-10 h-10 border-4 border-purple-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-xs text-slate-400">Loading campus venues & counters catalog...</p>
        </div>
      ) : venues.length === 0 ? (
        <div className="text-center py-16 glass-panel border-dashed p-12">
          <Building size={36} className="mx-auto mb-3 text-slate-500" />
          <h3 className="text-lg font-bold text-white">No venues found</h3>
          <p className="text-xs text-slate-400 mt-1 mb-5">
            Create your first campus venue to start managing virtual queues and generating QR standees.
          </p>
          <button onClick={handleOpenAddVenue} className="btn-primary py-2 px-4 text-xs font-bold">
            + Create New Venue
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {venues.map((venue) => {
            const isVenueActive = venue.isActive !== false;
            const countersList = venue.queues || [];

            return (
              <div
                key={venue._id}
                className={`glass-panel overflow-hidden border transition-all ${
                  isVenueActive ? 'border-white/10 hover:border-purple-500/40' : 'border-red-500/20 opacity-75'
                }`}
              >
                {/* Venue Header Bar */}
                <div className="p-5 sm:p-6 bg-slate-900/80 border-b border-white/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
                  
                  {/* Left: Venue Image & Info */}
                  <div className="flex items-start gap-4">
                    {venue.image ? (
                      <img
                        src={venue.image}
                        alt={venue.name}
                        className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover border border-white/10 shrink-0"
                      />
                    ) : (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-purple-500/20 border border-purple-500/30 flex items-center justify-center text-purple-300 shrink-0">
                        <Building size={32} />
                      </div>
                    )}

                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold uppercase bg-purple-500/20 text-purple-300 border border-purple-500/30">
                          {venue.category}
                        </span>
                        
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            isVenueActive
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                              : 'bg-red-500/20 text-red-300 border border-red-500/30'
                          }`}
                        >
                          {isVenueActive ? 'Active & Open' : 'Paused / Inactive'}
                        </span>

                        {venue.openingHours && (
                          <span className="text-[11px] text-slate-400 flex items-center gap-1">
                            <Clock size={12} /> {venue.openingHours}
                          </span>
                        )}
                      </div>

                      <h3 className="text-xl font-bold text-white tracking-tight">
                        {venue.name}
                      </h3>

                      <p className="text-xs text-indigo-300/90 font-medium flex items-center gap-1 mt-0.5">
                        <MapPin size={13} /> {venue.location}
                      </p>

                      {venue.description && (
                        <p className="text-xs text-slate-400 mt-1 max-w-2xl line-clamp-1">
                          {venue.description}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Right: Venue Actions Toolbar */}
                  <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
                    
                    {/* Venue QR Standee Generator Button */}
                    <button
                      onClick={() => handleOpenVenueQR(venue)}
                      className="px-3 py-2 rounded-xl bg-cyan-500/15 hover:bg-cyan-500/25 text-cyan-200 border border-cyan-500/30 text-xs font-bold flex items-center gap-1.5 transition"
                      title="Generate printable QR Standee Poster for this venue"
                    >
                      <QrCode size={15} className="text-cyan-400" />
                      <span>Venue QR Standee</span>
                    </button>

                    {/* Edit Venue */}
                    <button
                      onClick={() => handleOpenEditVenue(venue)}
                      className="px-3 py-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 text-xs font-semibold flex items-center gap-1.5 transition"
                      title="Edit venue details"
                    >
                      <Edit size={14} />
                      <span>Edit</span>
                    </button>

                    {/* Toggle Active Status */}
                    <button
                      onClick={() => handleToggleVenueStatus(venue._id)}
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition ${
                        isVenueActive
                          ? 'bg-amber-500/10 hover:bg-amber-500/20 text-amber-300 border-amber-500/30'
                          : 'bg-emerald-500/10 hover:bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                      }`}
                      title="Toggle active status"
                    >
                      <Power size={14} />
                      <span>{isVenueActive ? 'Pause' : 'Activate'}</span>
                    </button>

                    {/* Delete Venue */}
                    <button
                      onClick={() => handleDeleteVenue(venue)}
                      className="p-2 rounded-xl bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/30 transition"
                      title="Permanently delete venue"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>

                {/* Venue Counters Section */}
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Layers size={16} className="text-purple-400" />
                      <h4 className="text-sm font-bold text-white uppercase tracking-wider">
                        Service Counters ({countersList.length})
                      </h4>
                    </div>

                    <button
                      onClick={() => handleOpenAddCounter(venue)}
                      className="btn-secondary py-1.5 px-3 text-xs font-bold flex items-center gap-1.5 text-indigo-300 hover:text-white"
                    >
                      <Plus size={14} />
                      <span>+ Add Counter</span>
                    </button>
                  </div>

                  {countersList.length === 0 ? (
                    <div className="p-6 rounded-2xl bg-slate-900/40 border border-dashed border-white/10 text-center text-xs text-slate-400">
                      No service counters configured for this venue yet. Click "+ Add Counter" to create one.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {countersList.map((counter) => {
                        const isCounterPaused = Boolean(counter.isPaused);

                        return (
                          <div
                            key={counter._id}
                            className={`p-4 rounded-2xl bg-slate-900/80 border text-xs flex flex-col justify-between gap-3 transition ${
                              isCounterPaused
                                ? 'border-amber-500/30 bg-amber-950/10'
                                : 'border-white/10 hover:border-indigo-500/30'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-1.5 mb-1">
                                  <span className="px-2 py-0.5 rounded font-black tracking-wider text-[10px] bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                                    Prefix: {counter.tokenPrefix}
                                  </span>
                                  {isCounterPaused && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                      Paused
                                    </span>
                                  )}
                                </div>

                                <div className="text-sm font-bold text-white">
                                  {counter.name}
                                </div>
                                <div className="text-[11px] text-slate-400 mt-0.5">
                                  Avg processing: <strong className="text-slate-200">{counter.averageServiceTime}s</strong>
                                </div>
                              </div>

                              <div className="text-right shrink-0">
                                <span className="badge-status badge-serving text-[10px] font-bold">
                                  Now: {counter.nowServingDisplay || 'None'}
                                </span>
                                <div className="text-[10px] text-slate-400 mt-1">
                                  <strong>{counter.waitingCount || 0}</strong> waiting
                                </div>
                              </div>
                            </div>

                            {/* Counter Actions */}
                            <div className="pt-2 border-t border-white/5 flex items-center justify-between gap-2">
                              <button
                                onClick={() => handleOpenCounterQR(venue, counter)}
                                className="px-2.5 py-1 rounded-lg bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-300 border border-cyan-500/20 text-[11px] font-bold flex items-center gap-1 transition"
                                title="Print or download QR standee for this counter"
                              >
                                <QrCode size={13} />
                                <span>Counter QR Poster</span>
                              </button>

                              <div className="flex items-center gap-1">
                                <button
                                  onClick={() => handleOpenEditCounter(venue, counter)}
                                  className="p-1.5 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white border border-white/5 transition"
                                  title="Edit counter"
                                >
                                  <Edit size={13} />
                                </button>
                                <button
                                  onClick={() => handleDeleteCounter(venue, counter)}
                                  className="p-1.5 rounded-lg bg-red-500/10 hover:bg-red-500/20 text-red-300 border border-red-500/20 transition"
                                  title="Delete counter"
                                >
                                  <Trash2 size={13} />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Venue Form Modal (Create & Edit) */}
      <VenueFormModal
        isOpen={venueModalOpen}
        onClose={() => setVenueModalOpen(false)}
        venueToEdit={editingVenue}
        onVenueSaved={() => {
          showNotification('success', editingVenue ? 'Venue updated successfully!' : 'Venue created successfully!');
          fetchVenues();
        }}
      />

      {/* Counter Form Modal (Create & Edit) */}
      <CounterFormModal
        isOpen={counterModalOpen}
        onClose={() => setCounterModalOpen(false)}
        venue={counterTargetVenue}
        counterToEdit={editingCounter}
        onCounterSaved={() => {
          showNotification('success', editingCounter ? 'Counter updated successfully!' : 'Counter added successfully!');
          fetchVenues();
        }}
      />

      {/* Venue / Counter QR Poster Standee Modal */}
      <VenueQRModal
        isOpen={qrModalOpen}
        onClose={() => setQrModalOpen(false)}
        venue={qrTargetVenue}
        counter={qrTargetCounter}
      />
    </div>
  );
};

export default SuperAdminPage;
