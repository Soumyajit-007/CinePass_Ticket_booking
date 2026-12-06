const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
  theater: { type: mongoose.Schema.Types.ObjectId, ref: 'Theater', required: true },
  screenNumber: { type: Number, required: true },
  showId: { type: mongoose.Schema.Types.ObjectId, required: true },
  startsAt: { type: Date, required: true },
  ticketCount: { type: Number, required: true, min: 1 },
  status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed' },
  cancelledAt: { type: Date, default: null }
}, { timestamps: true });

bookingSchema.index({ theater: 1, showId: 1, status:  1 });
module.exports = mongoose.model('Booking', bookingSchema);
