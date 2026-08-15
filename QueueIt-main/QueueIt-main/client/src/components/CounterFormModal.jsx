import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  X,
  Layers,
  Clock,
  Hash,
  Sparkles,
  AlertCircle,
  Play,
  Pause
} from 'lucide-react';

export const CounterFormModal = ({
  isOpen,
  onClose,
  venue,
  counterToEdit,
  onCounterSaved
}) => {
  const isEditing = Boolean(counterToEdit);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('General');
  const [tokenPrefix, setTokenPrefix] = useState('Q');
  const [averageServiceTime, setAverageServiceTime] = useState(120);
  const [description, setDescription] = useState('');
  const [isPaused, setIsPaused] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (counterToEdit) {
      setName(counterToEdit.name || '');
      setCategory(counterToEdit.category || venue?.category || 'General');
      setTokenPrefix(counterToEdit.tokenPrefix || 'Q');
      setAverageServiceTime(counterToEdit.averageServiceTime || 120);
      setDescription(counterToEdit.description || '');
      setIsPaused(Boolean(counterToEdit.isPaused));
    } else {
      setName('');
      setCategory(venue?.category || 'General');
      setTokenPrefix('C');
      setAverageServiceTime(120);
      setDescription('');
      setIsPaused(false);
    }
    setErrorMsg('');
  }, [counterToEdit, venue, isOpen]);

  if (!isOpen || !venue) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !tokenPrefix.trim()) {
      setErrorMsg('Counter name and token prefix are required.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        name: name.trim(),
        category,
        tokenPrefix: tokenPrefix.trim().toUpperCase(),
        averageServiceTime: Number(averageServiceTime) || 120,
        description: description.trim(),
        isPaused
      };

      if (isEditing) {
        await axios.put(`/api/venues/${venue._id}/queues/${counterToEdit._id}`, payload);
      } else {
        await axios.post(`/api/venues/${venue._id}/queues`, payload);
      }

      if (onCounterSaved) onCounterSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save counter. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-lg glass-panel p-6 sm:p-7 border-indigo-500/30 text-left shadow-2xl overflow-y-auto max-h-[90vh]">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 rounded-2xl bg-purple-500/15 text-purple-300">
            <Layers size={24} />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-white">
              {isEditing ? `Edit Counter: ${counterToEdit.name}` : `Add Counter to ${venue.name}`}
            </h3>
            <p className="text-xs text-slate-400">
              Configure token prefix, queue processing speed, and service description
            </p>
          </div>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-950/60 border border-red-500/40 rounded-xl text-xs text-red-200 mb-4 flex items-center gap-2">
            <AlertCircle size={16} className="text-red-400 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          
          {/* Row 1: Counter Name */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Counter / Queue Name <span className="text-rose-400">*</span>
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Veg Meals & Thali Counter, Cardio Zone 1"
              className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Row 2: Token Prefix & Service Time */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Token Prefix <span className="text-rose-400">*</span>
              </label>
              <div className="relative">
                <input
                  type="text"
                  required
                  maxLength={5}
                  value={tokenPrefix}
                  onChange={(e) => setTokenPrefix(e.target.value.toUpperCase())}
                  placeholder="e.g. V, NV, GPU, TM"
                  className="w-full px-3.5 py-2.5 uppercase font-bold tracking-wider bg-slate-900 border border-white/10 rounded-xl text-indigo-300 placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500"
                />
              </div>
              <span className="text-[10px] text-slate-400 mt-1 block">
                Sample token generated: <strong className="text-white">{tokenPrefix || 'Q'}-1</strong>, <strong className="text-white">{tokenPrefix || 'Q'}-2</strong>
              </span>
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Avg Service Duration (Seconds) <span className="text-rose-400">*</span>
              </label>
              <input
                type="number"
                min="10"
                max="3600"
                step="5"
                required
                value={averageServiceTime}
                onChange={(e) => setAverageServiceTime(e.target.value)}
                placeholder="e.g. 120 (2 minutes)"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-purple-500"
              />
              <span className="text-[10px] text-slate-400 mt-1 block">
                ~{Math.round(averageServiceTime / 60 * 10) / 10} min/customer wait factor
              </span>
            </div>
          </div>

          {/* Row 3: Description */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Service Offerings / Instructions
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="e.g. Hot thalis, combo plates, takeaway orders..."
              className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-purple-500"
            />
          </div>

          {/* Row 4: Queue Status */}
          <div className="pt-1">
            <label className="flex items-center gap-2.5 cursor-pointer p-3 rounded-xl bg-slate-900/60 border border-white/5">
              <input
                type="checkbox"
                checked={isPaused}
                onChange={(e) => setIsPaused(e.target.checked)}
                className="w-4 h-4 rounded text-amber-500 bg-slate-900 border-white/20 focus:ring-amber-500"
              />
              <div className="text-xs">
                <span className="font-semibold text-white block">
                  {isPaused ? '⏸️ Line is Paused' : '▶️ Line is Active'}
                </span>
                <span className="text-slate-400 text-[11px]">
                  {isPaused ? 'Visitors cannot join this counter temporarily' : 'Accepting new visitor token registrations'}
                </span>
              </div>
            </label>
          </div>

          {/* Submit Actions */}
          <div className="pt-4 border-t border-white/10 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary py-2.5 px-4 text-xs font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="btn-primary py-2.5 px-6 text-xs font-bold bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-lg shadow-purple-500/25"
            >
              {loading ? 'Saving...' : isEditing ? 'Save Counter' : '+ Add Service Counter'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CounterFormModal;
