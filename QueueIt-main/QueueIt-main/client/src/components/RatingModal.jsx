import React, { useState } from 'react';
import { Star, X, Check, HeartHandshake } from 'lucide-react';
import axios from 'axios';

export const RatingModal = ({ isOpen, onClose, queueId, queueName, tokenNumber, onRated }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [review, setReview] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await axios.post(`/api/queues/${queueId}/rate`, {
        tokenNumber,
        rating,
        review
      });
      setSubmitted(true);
      setTimeout(() => {
        if (onRated) onRated({ rating, review });
        onClose();
      }, 1500);
    } catch (err) {
      console.error('Failed to submit rating:', err);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
      <div className="relative w-full max-w-md glass-panel p-6 border-indigo-500/30 text-center shadow-2xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-2 text-slate-400 hover:text-white rounded-full hover:bg-white/10"
        >
          <X size={20} />
        </button>

        {submitted ? (
          <div className="py-8 animate-scale-up">
            <div className="w-16 h-16 bg-emerald-500/20 text-emerald-400 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/40">
              <Check size={32} />
            </div>
            <h3 className="text-2xl font-bold text-white">Thank You!</h3>
            <p className="text-sm text-slate-300 mt-2">Your feedback helps us continuously improve the queue experience.</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="inline-flex p-3 rounded-2xl bg-amber-500/10 text-amber-400 mb-3">
              <HeartHandshake size={28} />
            </div>

            <h3 className="text-2xl font-bold text-white">Rate Your Experience</h3>
            <p className="text-xs text-slate-400 mt-1 mb-5">
              How was your service at <span className="text-indigo-400 font-semibold">{queueName || 'the counter'}</span>?
            </p>

            {/* Star selector */}
            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 text-slate-600 hover:scale-125 transition-transform duration-150"
                >
                  <Star
                    size={36}
                    className={`transition-colors ${
                      (hoverRating || rating) >= star
                        ? 'fill-amber-400 text-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.5)]'
                        : 'text-slate-600'
                    }`}
                  />
                </button>
              ))}
            </div>

            <div className="mb-5 text-left">
              <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                Leave a comment or suggestion (Optional)
              </label>
              <textarea
                value={review}
                onChange={(e) => setReview(e.target.value)}
                placeholder="E.g., Great speed, friendly staff, seamless experience..."
                rows={3}
                className="w-full px-3.5 py-2.5 bg-slate-900/90 border border-white/10 rounded-xl text-slate-100 placeholder-slate-500 text-sm focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition"
              />
            </div>

            <div className="flex gap-3">
              <button
                type="button"
                onClick={onClose}
                className="w-1/3 btn-secondary py-2.5 text-sm"
              >
                Skip
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="w-2/3 btn-primary py-2.5 text-sm"
              >
                {submitting ? 'Submitting...' : 'Submit Feedback'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default RatingModal;
