const mongoose = require('mongoose');

const showSchema = new mongoose.Schema({
  movie: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true },
  startsAt: { type: Date, required: true },
  endsAt: { type: Date, required: true },
  capacity: { type: Number, required: true, min: 1 },
  availableSeats: { type: Number, required: true, min: 0 },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

const screenSchema = new mongoose.Schema({
  screenNumber: { type: Number, required: true, min: 1 },
  shows: [showSchema]
});

const theaterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  location: { type: String, required: true, trim: true },
  screens: [screenSchema],
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

theaterSchema.index({ 'screens.shows.movie': 1, 'screens.shows.startsAt': 1 });
module.exports = mongoose.model('Theater', theaterSchema);
