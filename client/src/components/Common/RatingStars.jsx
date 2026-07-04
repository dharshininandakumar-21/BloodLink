import React, { useState } from 'react';

/**
 * Interactive 1-5 star rating + optional feedback text.
 * Renders a read-only summary once `existingRating` is provided (already rated).
 */
const RatingStars = ({ existingRating, existingFeedback, onSubmit, submitting }) => {
  const [rating, setRating] = useState(existingRating || 0);
  const [hover, setHover] = useState(0);
  const [feedback, setFeedback] = useState(existingFeedback || '');

  const alreadyRated = !!existingRating;

  if (alreadyRated) {
    return (
      <div className="card">
        <h3 className="card-title mb-3">Your Rating</h3>
        <div className="flex items-center gap-1 mb-2">
          {[1, 2, 3, 4, 5].map((n) => (
            <span key={n} className={`text-2xl ${n <= existingRating ? 'text-amber-400' : 'text-dark-300'}`}>★</span>
          ))}
          <span className="ml-2 text-sm text-dark-100">{existingRating}/5</span>
        </div>
        {existingFeedback && <p className="text-sm text-dark-100 italic">"{existingFeedback}"</p>}
        <p className="text-xs text-dark-200 mt-2">Thanks for your feedback — it's now reflected on the donor's profile.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="card-title mb-1">Rate Your Donor</h3>
      <p className="text-xs text-dark-100 mb-4">How was your experience with this donor? Your rating updates their public profile.</p>

      <div className="flex items-center gap-1 mb-4">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n)}
            onMouseEnter={() => setHover(n)}
            onMouseLeave={() => setHover(0)}
            className="text-3xl leading-none transition-transform hover:scale-110"
            aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
          >
            <span className={n <= (hover || rating) ? 'text-amber-400' : 'text-dark-300'}>★</span>
          </button>
        ))}
      </div>

      <textarea
        value={feedback}
        onChange={(e) => setFeedback(e.target.value)}
        placeholder="Optional feedback about the donor's behaviour, punctuality, etc."
        rows={3}
        className="w-full bg-dark-500 border border-white/10 rounded-xl px-3 py-2 text-sm text-dark-50 placeholder-dark-200 focus:outline-none focus:border-blood-500 mb-3 resize-none"
      />

      <button
        onClick={() => onSubmit(rating, feedback)}
        disabled={rating === 0 || submitting}
        className="btn-primary w-full py-2.5 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {submitting ? 'Submitting...' : 'Submit Rating'}
      </button>
    </div>
  );
};

export default RatingStars;
