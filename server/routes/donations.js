const express = require('express');
const router = express.Router();
const Donation = require('../models/Donation');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');

router.use(protect);

// ─────────────────────────────────────────
// @route   GET /api/donations
// @desc    Get donation history for current user
// @access  Private
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const filter =
      req.user.role === 'donor'
        ? { donor: req.user._id }
        : { requester: req.user._id };

    const donations = await Donation.find(filter)
      .populate('donor', 'name bloodGroup rating')
      .populate('requester', 'name')
      .populate('bloodRequest', 'hospital urgency')
      .sort({ donatedAt: -1 });

    res.json({ success: true, count: donations.length, donations });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   GET /api/donations/donors
// @desc    Get all donors (with filters: bloodGroup, city, available)
// @access  Public (no auth required)
// ─────────────────────────────────────────
router.get('/donors', async (req, res) => {
  // Remove protect middleware for this one – it's public
});

// ─────────────────────────────────────────
// @route   GET /api/donations/by-request/:requestId
// @desc    Get the donation record tied to a completed blood request
// @access  Private (requester or donor on that donation)
// ─────────────────────────────────────────
router.get('/by-request/:requestId', async (req, res) => {
  try {
    const donation = await Donation.findOne({ bloodRequest: req.params.requestId })
      .populate('donor', 'name bloodGroup rating totalDonations')
      .populate('requester', 'name');

    if (!donation) {
      return res.status(404).json({ success: false, message: 'No donation record found for this request yet.' });
    }

    const isParty =
      donation.requester._id.toString() === req.user._id.toString() ||
      donation.donor._id.toString() === req.user._id.toString();
    if (!isParty) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    res.json({ success: true, donation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   POST /api/donations/:id/rate
// @desc    Requester rates a donor after donation
// @access  Private (requester)
// ─────────────────────────────────────────
router.post('/:id/rate', authorize('requester'), async (req, res) => {
  try {
    const { rating, feedback } = req.body;

    if (!rating || rating < 1 || rating > 5) {
      return res.status(400).json({ success: false, message: 'Rating must be between 1 and 5.' });
    }

    const donation = await Donation.findById(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found.' });

    if (donation.requester.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    donation.rating = rating;
    donation.feedback = feedback || '';
    await donation.save();

    // Recalculate donor's average rating
    const allDonations = await Donation.find({ donor: donation.donor, rating: { $ne: null } });
    const avg = allDonations.reduce((sum, d) => sum + d.rating, 0) / allDonations.length;

    await User.findByIdAndUpdate(donation.donor, {
      rating: Math.round(avg * 10) / 10,
    });

    res.json({ success: true, message: 'Rating submitted. Thank you!', donation });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
