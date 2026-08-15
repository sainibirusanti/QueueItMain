import React, { useState } from 'react';
import { UserPlus, X, Hash } from 'lucide-react';
import axios from 'axios';

export const WalkInModal = ({ isOpen, onClose, queueId, queueName, onWalkInCreated }) => {
  const [userName, setUserName] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await axios.post(`/api/admin/queues/${queueId}/walkin`, {
        userName: userName.trim() || undefined,
        notes: notes.trim() || undefined
      });

      if (res.data.success) {
        if (onWalkInCreated) onWalkInCreated(res.data.ticket);
        setUserName('');
        setNotes('');
        onClose();
      }
    } catch (err) {
      console.error('Failed to add walk-in customer:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-md glass-panel p-6 border-indigo-500/30 text-left shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10"
        >
          <X size={20} />
        </button>

        <div className="inline-flex p-3 rounded-2xl bg-indigo-500/10 text-indigo-400 mb-3">
          <UserPlus size={28} />
        </div>

        <h3 className="text-xl font-bold text-white">Add Walk-In Customer</h3>
        <p className="text-xs text-slate-400 mt-1 mb-5">
          Generate an immediate queue token for in-person visitors at <span className="text-indigo-400 font-semibold">{queueName}</span>
        </p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Customer Name / Identifier
            </label>
            <input
              type="text"
              value={userName}
              onChange={(e) => setUserName(e.target.value)}
              placeholder="e.g. John Doe or Walk-In #1"
              className="w-full px-3.5 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1.5">
              Service Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Priority inquiry, Cash payment, Desk 2"
              className="w-full px-3.5 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="pt-2 flex gap-3">
            <button
              type="button"
              onClick={onClose}
              className="w-1/3 btn-secondary py-2.5 text-sm"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="w-2/3 btn-primary py-2.5 text-sm"
            >
              {submitting ? 'Generating...' : 'Issue Token'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default WalkInModal;
