import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
  X,
  Building,
  CheckCircle,
  AlertCircle,
  Image,
  Clock,
  MapPin,
  Users,
  Sparkles
} from 'lucide-react';

const PRESET_IMAGES = [
  { name: 'Cafeteria / Dining', url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=800&auto=format&fit=crop&q=60' },
  { name: 'Gym / Fitness', url: 'https://images.unsplash.com/photo-1534438327276-14e5300c3a48?w=800&auto=format&fit=crop&q=60' },
  { name: 'Lab / Library', url: 'https://images.unsplash.com/photo-1521587760476-6c12a4b040da?w=800&auto=format&fit=crop&q=60' },
  { name: 'Hackathon / Tech', url: 'https://images.unsplash.com/photo-1504384308090-c894fdcc538d?w=800&auto=format&fit=crop&q=60' },
  { name: 'Event / Concert', url: 'https://images.unsplash.com/photo-1492684223066-81342ee5ff30?w=800&auto=format&fit=crop&q=60' },
  { name: 'Medical / Clinic', url: 'https://images.unsplash.com/photo-1586773860418-d37222d8fce3?w=800&auto=format&fit=crop&q=60' }
];

export const VenueFormModal = ({ isOpen, onClose, venueToEdit, onVenueSaved }) => {
  const isEditing = Boolean(venueToEdit);

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Cafeteria');
  const [location, setLocation] = useState('');
  const [description, setDescription] = useState('');
  const [image, setImage] = useState('');
  const [openingHours, setOpeningHours] = useState('8:00 AM - 10:00 PM');
  const [capacity, setCapacity] = useState(100);
  const [contactInfo, setContactInfo] = useState('');
  const [isActive, setIsActive] = useState(true);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (venueToEdit) {
      setName(venueToEdit.name || '');
      setCategory(venueToEdit.category || 'Cafeteria');
      setLocation(venueToEdit.location || '');
      setDescription(venueToEdit.description || '');
      setImage(venueToEdit.image || '');
      setOpeningHours(venueToEdit.openingHours || '8:00 AM - 10:00 PM');
      setCapacity(venueToEdit.capacity || 100);
      setContactInfo(venueToEdit.contactInfo || '');
      setIsActive(venueToEdit.isActive !== false);
    } else {
      setName('');
      setCategory('Cafeteria');
      setLocation('');
      setDescription('');
      setImage(PRESET_IMAGES[0].url);
      setOpeningHours('8:00 AM - 10:00 PM');
      setCapacity(100);
      setContactInfo('');
      setIsActive(true);
    }
    setErrorMsg('');
  }, [venueToEdit, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !location.trim()) {
      setErrorMsg('Venue name and physical location are required.');
      return;
    }

    setLoading(true);
    setErrorMsg('');

    try {
      const payload = {
        name: name.trim(),
        category,
        location: location.trim(),
        description: description.trim(),
        image: image.trim() || PRESET_IMAGES[0].url,
        openingHours: openingHours.trim(),
        capacity: Number(capacity) || 100,
        contactInfo: contactInfo.trim(),
        isActive
      };

      if (isEditing) {
        await axios.put(`/api/venues/${venueToEdit._id}`, payload);
      } else {
        await axios.post('/api/venues', payload);
      }

      if (onVenueSaved) onVenueSaved();
      onClose();
    } catch (err) {
      setErrorMsg(err.response?.data?.message || 'Failed to save venue. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-2xl glass-panel p-6 sm:p-7 border-indigo-500/30 text-left shadow-2xl overflow-y-auto max-h-[90vh]">
        
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10 transition"
        >
          <X size={20} />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="p-3 rounded-2xl bg-indigo-500/15 text-indigo-300">
            <Building size={24} />
          </div>
          <div>
            <h3 className="text-xl font-extrabold text-white">
              {isEditing ? `Edit Venue: ${venueToEdit.name}` : 'Create New Campus Venue'}
            </h3>
            <p className="text-xs text-slate-400">
              {isEditing ? 'Update venue parameters, hours, and image' : 'Add a new location to QueueIt for virtual queueing'}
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
          
          {/* Row 1: Name & Category */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Venue Name <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Science Complex Food Court"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Category <span className="text-rose-400">*</span>
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-indigo-500 cursor-pointer"
              >
                <option value="Cafeteria">Cafeteria / Dining</option>
                <option value="Gym">Gym / Sports Facility</option>
                <option value="Lab">Tech Lab / Workstation</option>
                <option value="Hackathon">Hackathon Arena</option>
                <option value="Event">Fest & Cultural Event</option>
                <option value="Clinic">Medical Clinic / Health</option>
                <option value="General">General Counter</option>
              </select>
            </div>
          </div>

          {/* Row 2: Location & Opening Hours */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Physical Location <span className="text-rose-400">*</span>
              </label>
              <input
                type="text"
                required
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Block C - 2nd Floor, Room 204"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Operating Hours
              </label>
              <input
                type="text"
                value={openingHours}
                onChange={(e) => setOpeningHours(e.target.value)}
                placeholder="e.g. 8:00 AM - 10:00 PM"
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Row 3: Description */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Venue Description & Service Offerings
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this venue's counters, specialties, and guidelines..."
              className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Row 4: Cover Image & Presets */}
          <div>
            <label className="block font-semibold text-slate-300 mb-1">
              Cover Image URL
            </label>
            <div className="flex gap-2">
              <input
                type="url"
                value={image}
                onChange={(e) => setImage(e.target.value)}
                placeholder="https://images.unsplash.com/..."
                className="flex-1 px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            {/* Quick Pick Presets */}
            <div className="mt-2">
              <span className="text-[10px] text-slate-400 font-semibold block mb-1.5 uppercase">Quick Image Presets:</span>
              <div className="flex flex-wrap gap-1.5">
                {PRESET_IMAGES.map((preset) => (
                  <button
                    key={preset.name}
                    type="button"
                    onClick={() => setImage(preset.url)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-semibold border transition ${
                      image === preset.url
                        ? 'bg-indigo-600 text-white border-indigo-400'
                        : 'bg-white/5 text-slate-300 border-white/10 hover:bg-white/10'
                    }`}
                  >
                    {preset.name}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Row 5: Capacity & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Estimated Visitor Capacity
              </label>
              <input
                type="number"
                min="1"
                value={capacity}
                onChange={(e) => setCapacity(e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-900 border border-white/10 rounded-xl text-slate-100 text-xs focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-300 mb-1">
                Venue Intake Status
              </label>
              <div className="flex items-center gap-3 mt-1.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 bg-slate-900 border-white/20 focus:ring-indigo-500"
                  />
                  <span className="text-xs text-slate-200 font-medium">
                    {isActive ? '🟢 Active (Open for queues)' : '🔴 Inactive (Paused)'}
                  </span>
                </label>
              </div>
            </div>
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
              className="btn-primary py-2.5 px-6 text-xs font-bold shadow-lg shadow-indigo-500/25"
            >
              {loading ? 'Saving...' : isEditing ? 'Save Changes' : '+ Create Venue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default VenueFormModal;
