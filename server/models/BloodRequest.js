const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema(
  {
    requester: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    patientName: {
      type: String,
      required: [true, 'Patient name is required'],
      trim: true,
    },
    patientAge: {
      type: Number,
      required: [true, 'Patient age is required'],
    },
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'],
      required: true,
    },
    unitsNeeded: {
      type: Number,
      required: true,
      min: 1,
      max: 10,
    },
    urgency: {
      type: String,
      enum: ['critical', 'high', 'normal'],
      default: 'critical',
    },
    hospital: {
      name: { type: String, required: true },
      address: { type: String, default: '' },
      department: { type: String, default: '' },
      contactNumber: { type: String, default: '' },
      location: {
        type: { type: String, enum: ['Point'], default: 'Point' },
        coordinates: { type: [Number], default: [0, 0] },
      },
    },
    additionalNotes: { type: String, default: '' },

    // Status flow: pending → donor_found → donor_going → donor_arrived → completed
    status: {
      type: String,
      enum: ['pending', 'donor_found', 'donor_going', 'donor_arrived', 'completed', 'cancelled'],
      default: 'pending',
    },

    assignedDonor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },

    // Donors who were notified
    notifiedDonors: [
      {
        donor: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
        response: {
          type: String,
          enum: ['pending', 'accepted', 'declined'],
          default: 'pending',
        },
        notifiedAt: { type: Date, default: Date.now },
      },
    ],

    // Live donor location for tracking
    donorLocation: {
      coordinates: { type: [Number], default: null },
      updatedAt: { type: Date, default: null },
    },

    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

bloodRequestSchema.index({ 'hospital.location': '2dsphere' });

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
