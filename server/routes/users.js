const express = require('express');
const router = express.Router();
const User = require('../models/User');
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const { protect, authorize } = require('../middleware/auth');

// All routes below require authentication
router.use(protect);

// ─────────────────────────────────────────
// @route   GET /api/users/profile
// @desc    Get logged-in user profile
// @access  Private
// ─────────────────────────────────────────
router.get('/profile', async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/users/profile
// @desc    Update user profile
// @access  Private
// ─────────────────────────────────────────
router.put('/profile', async (req, res) => {
  try {
    const { name, phone, bloodGroup, city, address } = req.body;

    const updates = { name, phone };
    if (req.user.role === 'donor' && bloodGroup) updates.bloodGroup = bloodGroup;
    if (city) updates['location.city'] = city;
    if (address) updates['location.address'] = address;

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    }).select('-password');

    res.json({ success: true, message: 'Profile updated.', user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   GET /api/users/stats
// @desc    Get dashboard stats for current user
// @access  Private
// ─────────────────────────────────────────
router.get('/stats', async (req, res) => {
  try {
    const user = await User.findById(req.user._id);

    if (req.user.role === 'donor') {
      const donations = await Donation.find({ donor: req.user._id })
        .populate('requester', 'name')
        .populate('bloodRequest', 'hospital')
        .sort({ donatedAt: -1 });

      return res.json({
        success: true,
        stats: {
          totalDonations: user.totalDonations,
          lastDonationDate: user.lastDonationDate,
          nextEligibleDate: user.nextEligibleDate,
          rating: user.rating,
          isAvailable: user.isAvailable,
          recentDonations: donations.slice(0, 5),
        },
      });
    }

    // Requester stats
    const requests = await BloodRequest.find({ requester: req.user._id }).sort({ createdAt: -1 });
    const active = requests.filter((r) =>
      ['pending', 'donor_found', 'donor_going', 'donor_arrived'].includes(r.status)
    );

    res.json({
      success: true,
      stats: {
        totalRequests: requests.length,
        activeRequests: active.length,
        fulfilledRequests: requests.filter((r) => r.status === 'completed').length,
        recentRequests: requests.slice(0, 5),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/users/availability
// @desc    Toggle donor availability
// @access  Private (donor only)
// ─────────────────────────────────────────
router.put('/availability', authorize('donor'), async (req, res) => {
  try {
    const { isAvailable } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { isAvailable },
      { new: true }
    ).select('-password');
    res.json({ success: true, message: `Status set to ${isAvailable ? 'Available' : 'Unavailable'}.`, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/users/location
// @desc    Update donor GPS location
// @access  Private (donor only)
// ─────────────────────────────────────────
router.put('/location', authorize('donor'), async (req, res) => {
  try {
    const { lat, lng, city, address } = req.body;
    const user = await User.findByIdAndUpdate(
      req.user._id,
      {
        location: {
          type: 'Point',
          coordinates: [parseFloat(lng), parseFloat(lat)],
          city: city || '',
          address: address || '',
        },
      },
      { new: true }
    ).select('-password');
    res.json({ success: true, user });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
