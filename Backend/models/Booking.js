const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: false,
    },
    worker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Worker',
      required: false,
    },
    date: {
      type: Date,
      required: false,
    },
    time: {
      type: String,
    },
    location: {
      type: String,
    },
    service: {
      type: String,
    },
    status: {
      type: String,
      enum: ['pending', 'verified', 'confirmed', 'in progress', 'completed', 'cancelled'],
      default: 'pending',
    },
    amount: {
      type: Number,
      default: 0,
    },
    notes: {
      type: String,
    },
    // Custom booking fields
    customerName: {
      type: String,
    },
    customerPhone: {
      type: String,
    },
    customerAddress: {
      type: String,
    },
    workerName: {
      type: String,
    },
    workerPhone: {
      type: String,
    },
    workerService: {
      type: String,
    },
    workerRate: {
      type: Number,
    },
    workerId: {
      type: String,
    },
    bookingDate: {
      type: Date,
    },
    bookingTime: {
      type: String,
    },
    workerCurrentLocation: {
      workerId: { type: mongoose.Schema.Types.ObjectId, ref: 'Worker' },
      latitude: { type: Number },
      longitude: { type: Number },
      updatedAt: { type: Date },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Booking', bookingSchema);

