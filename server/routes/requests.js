const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const Donation = require('../models/Donation');
const User = require('../models/User');
const { protect, authorize } = require('../middleware/auth');
const { sendBulkEmail, sendEmail } = require('../config/email');

// All routes require authentication
router.use(protect);

// ─────────────────────────────────────────
// @route   POST /api/requests
// @desc    Create a new blood request
// @access  Private (requester)
// ─────────────────────────────────────────
router.post('/', authorize('requester'), async (req, res) => {
  try {
    const {
      patientName, patientAge, bloodGroup, unitsNeeded, urgency,
      hospitalName, hospitalAddress, department, contactNumber,
      additionalNotes, hospitalLat, hospitalLng,
    } = req.body;

    const request = await BloodRequest.create({
      requester: req.user._id,
      patientName,
      patientAge,
      bloodGroup,
      unitsNeeded,
      urgency: urgency || 'critical',
      hospital: {
        name: hospitalName,
        address: hospitalAddress || '',
        department: department || '',
        contactNumber: contactNumber || '',
        location: {
          type: 'Point',
          coordinates: [parseFloat(hospitalLng) || 0, parseFloat(hospitalLat) || 0],
        },
      },
      additionalNotes: additionalNotes || '',
    });

    // Find nearby available donors with matching blood group
    const nearbyDonors = await User.find({
      role: 'donor',
      bloodGroup,
      isAvailable: true,
      _id: { $ne: req.user._id },
    }).limit(15);

    // Save notified donors list
    request.notifiedDonors = nearbyDonors.map((d) => ({ donor: d._id }));
    await request.save();

    // Emit real-time notification to each donor via socket
    const io = req.app.get('io');
    if (io) {
      nearbyDonors.forEach((donor) => {
        io.to(`user_${donor._id}`).emit('new_blood_request', {
          requestId: request._id,
          bloodGroup,
          hospital: hospitalName,
          patientName,
          urgency: urgency || 'critical',
        });
      });
    }

    // Send email via Nodemailer/Gmail (best-effort, non-blocking for the response)
    if (nearbyDonors.length) {
      const subject = `🩸 Urgent: ${bloodGroup} blood needed at ${hospitalName}`;
      const text = `BloodLink URGENT: ${bloodGroup} blood needed at ${hospitalName} for ${patientName}. Open the app to respond.`;
      const html = `
        <div style="font-family: Arial, sans-serif; max-width: 480px;">
          <h2 style="color:#dc2626;">🩸 Urgent Blood Request</h2>
          <p><strong>Blood Group:</strong> ${bloodGroup}</p>
          <p><strong>Patient:</strong> ${patientName}</p>
          <p><strong>Hospital:</strong> ${hospitalName}</p>
          <p><strong>Urgency:</strong> ${urgency || 'critical'}</p>
          <p>Open the BloodLink app to accept or decline this request.</p>
        </div>`;
      sendBulkEmail(nearbyDonors.map((d) => d.email), subject, text, html).catch((err) =>
        console.error('Bulk email send error:', err.message)
      );
    }

    res.status(201).json({
      success: true,
      message: `Request created. ${nearbyDonors.length} donors notified.`,
      request,
      notifiedCount: nearbyDonors.length,
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   GET /api/requests
// @desc    Get requests (requester: own | donor: pending matching)
// @access  Private
// ─────────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    let requests;

    if (req.user.role === 'requester') {
      requests = await BloodRequest.find({ requester: req.user._id })
        .populate('assignedDonor', 'name phone bloodGroup rating totalDonations')
        .sort({ createdAt: -1 });
    } else {
      // Donor: see pending requests matching their blood group
      requests = await BloodRequest.find({
        bloodGroup: req.user.bloodGroup,
        status: 'pending',
      })
        .populate('requester', 'name phone')
        .sort({ createdAt: -1 });
    }

    res.json({ success: true, count: requests.length, requests });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   GET /api/requests/:id
// @desc    Get single request details
// @access  Private
// ─────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('requester', 'name phone email')
      .populate('assignedDonor', 'name phone bloodGroup rating totalDonations location');

    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found.' });
    }
    res.json({ success: true, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/requests/:id/accept
// @desc    Donor accepts a blood request
// @access  Private (donor)
// ─────────────────────────────────────────
router.put('/:id/accept', authorize('donor'), async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });
    if (request.status !== 'pending') {
      return res.status(400).json({ success: false, message: 'Request is no longer available.' });
    }

    request.status = 'donor_found';
    request.assignedDonor = req.user._id;

    const note = request.notifiedDonors.find(
      (n) => n.donor.toString() === req.user._id.toString()
    );
    if (note) note.response = 'accepted';

    await request.save();

    // Notify requester via socket
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${request.requester}`).emit('donor_accepted', {
        requestId: request._id,
        donor: {
          _id: req.user._id,
          name: req.user.name,
          phone: req.user.phone,
          bloodGroup: req.user.bloodGroup,
          rating: req.user.rating,
        },
      });
    }

    // Notify requester via email (best-effort)
    {
      const requesterUser = await User.findById(request.requester).select('email');
      if (requesterUser?.email) {
        sendEmail({
          to: requesterUser.email,
          subject: '✅ A donor accepted your blood request',
          text: `BloodLink: ${req.user.name} (${req.user.bloodGroup}) accepted your request for ${request.patientName}. Track live in the app.`,
          html: `<p><strong>${req.user.name}</strong> (${req.user.bloodGroup}) accepted your request for <strong>${request.patientName}</strong>.</p><p>Track the donation live in the BloodLink app.</p>`,
        }).catch((err) => console.error('Email send error:', err.message));
      }
    }

    res.json({ success: true, message: 'Request accepted.', request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   PUT /api/requests/:id/status
// @desc    Update request status (donor_going / donor_arrived / completed)
// @access  Private (donor)
// ─────────────────────────────────────────
router.put('/:id/status', authorize('donor'), async (req, res) => {
  try {
    const { status, lat, lng } = req.body;
    const allowed = ['donor_going', 'donor_arrived', 'completed'];
    if (!allowed.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });

    if (request.assignedDonor?.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    request.status = status;

    if (lat && lng) {
      request.donorLocation = {
        coordinates: [parseFloat(lng), parseFloat(lat)],
        updatedAt: new Date(),
      };
    }

    if (status === 'completed') {
      request.completedAt = new Date();

      // Create donation record
      await Donation.create({
        donor: req.user._id,
        requester: request.requester,
        bloodRequest: request._id,
        bloodGroup: request.bloodGroup,
        unitsDonated: request.unitsNeeded,
        hospital: request.hospital.name,
      });

      // Update donor stats
      await User.findByIdAndUpdate(req.user._id, {
        $inc: { totalDonations: 1 },
        lastDonationDate: new Date(),
      });
    }

    await request.save();

    // Emit to requester
    const io = req.app.get('io');
    if (io) {
      io.to(`user_${request.requester}`).emit('request_status_updated', {
        requestId: request._id,
        status,
        donorLocation: request.donorLocation,
      });
    }

    // Notify requester by email as the donor's status changes (best-effort)
    {
      const statusText = {
        donor_going:   `${req.user.name} is on the way to ${request.hospital.name}.`,
        donor_arrived: `${req.user.name} has arrived at ${request.hospital.name}.`,
        completed:     `Donation completed! ${req.user.name} donated for ${request.patientName}. Thank you.`,
      }[status];

      if (statusText) {
        User.findById(request.requester).select('email').then((requesterUser) => {
          if (requesterUser?.email) {
            sendEmail({
              to: requesterUser.email,
              subject: '🩸 BloodLink status update',
              text: `BloodLink: ${statusText}`,
              html: `<p>${statusText}</p>`,
            }).catch((err) => console.error('Email send error:', err.message));
          }
        }).catch((err) => console.error('Requester lookup error:', err.message));
      }
    }

    res.json({ success: true, message: `Status updated to ${status}.`, request });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// ─────────────────────────────────────────
// @route   DELETE /api/requests/:id
// @desc    Cancel a blood request
// @access  Private (requester)
// ─────────────────────────────────────────
router.delete('/:id', authorize('requester'), async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id);
    if (!request) return res.status(404).json({ success: false, message: 'Request not found.' });

    if (request.requester.toString() !== req.user._id.toString()) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    request.status = 'cancelled';
    await request.save();

    res.json({ success: true, message: 'Request cancelled.' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

module.exports = router;
