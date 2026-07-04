const mongoose = require('mongoose');

const donationSchema = new mongoose.Schema(
  {
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    bloodRequest: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest',
      required: true,
    },
    bloodGroup: { type: String, required: true },
    unitsDonated: { type: Number, required: true },
    hospital: { type: String, required: true },
    donatedAt: { type: Date, default: Date.now },

    // Feedback from requester after donation
    rating: { type: Number, min: 1, max: 5, default: null },
    feedback: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Donation', donationSchema);
